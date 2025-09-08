package usecase

import (
	"encoding/json"
	"log"
	"sync"

	"forum/domain/entity"
	"forum/domain/repository"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

type Client struct {
	ID   uuid.UUID
	Conn []*websocket.Conn
}

type WebSocketService struct {
	Clients     map[uuid.UUID]*Client
	Mutex       sync.RWMutex
	PostService *PostService
	message     repository.MessageRepository
}

func NewWebSocketService(Pserv *PostService, message repository.MessageRepository) *WebSocketService {
	return &WebSocketService{
		Clients:     make(map[uuid.UUID]*Client),
		PostService: Pserv,
		message:     message,
	}
}

func (s *WebSocketService) RegisterClient(userId uuid.UUID, conn *websocket.Conn) {
	s.Mutex.Lock()

	if exists := s.Clients[userId]; exists != nil {
		s.Clients[userId].Conn = append(s.Clients[userId].Conn, conn)
	} else {
		s.Clients[userId] = &Client{ID: userId, Conn: []*websocket.Conn{conn}}
	}

	var connected entity.FriendConnectionMsg
	user, err := s.PostService.userRepo.GetByID(userId)
	if err != nil {
		log.Println("Error Get user for connected message")
	}
	connected.UserID = userId
	connected.Type = "friend_connected"
	connected.NickName = user.NickName
	s.BroadcastMessage(userId, connected)
	s.Mutex.Unlock()

	log.Printf("Client connected: %s", userId)

	defer s.UnregisterClient(user)

	for {
		_, data, err := conn.ReadMessage()
		if err != nil {
			log.Printf("Error reading from %s: %v", userId, err)
			break
		}

		var msg entity.Messages

		if err := json.Unmarshal(data, &msg); err != nil {
			log.Printf("Invalid message from %s: %v", userId, err)
			continue
		}

		msg.FromUser = userId

		switch msg.Type {
		case "friend_message":
			msg.ID = uuid.New()
			msg.ConversationID = s.message.GenerateConversationID(msg.ToUser, userId)
			s.SendPrivate(msg.ToUser, msg)
		case "friend_typing":
			s.SendPrivate(msg.ToUser, msg)
		}
	}
}

func (s *WebSocketService) UnregisterClient(user *entity.User) {
	s.Mutex.Lock()
	defer s.Mutex.Unlock()

	for _, conn := range s.Clients[user.ID].Conn {
		conn.Close()
		delete(s.Clients, user.ID)
		log.Printf("Client disconnected: %s", user.ID)
	}

	var connected entity.FriendConnectionMsg
	connected.UserID = user.ID
	connected.Type = "friend_disconnected"
	connected.NickName = user.NickName

	s.BroadcastMessage(user.ID, connected)
}

func (s *WebSocketService) SendPrivate(to uuid.UUID, msg entity.Messages) {
	s.Mutex.RLock()
	defer s.Mutex.RUnlock()
	client, ok := s.Clients[to]
	if !ok {
		msg.Delivred = false
	} else {
		data, _ := json.Marshal(msg)

		for _, conn := range client.Conn {
			if err := conn.WriteMessage(websocket.TextMessage, data); err != nil {
				log.Printf("Error sending to %s: %v", to, err)
			} else {
				msg.Delivred = true
			}
		}
	}
	s.message.Creatmessage(msg)
}

func (s *WebSocketService) BroadcastMessage(id uuid.UUID, message entity.FriendConnectionMsg) {
	data, _ := json.Marshal(message)
	for Idcl, client := range s.Clients {
		if Idcl != id {
			for _, conn := range client.Conn {
				if err := conn.WriteMessage(websocket.TextMessage, data); err != nil {
					log.Printf("Error sending to %s: %v", id, err)
				}
			}
		}
	}
}
