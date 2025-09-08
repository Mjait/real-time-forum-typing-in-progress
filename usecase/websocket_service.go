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
	Conn []websocket.Conn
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

func (s *WebSocketService) RegisterClient(id uuid.UUID, conn *websocket.Conn) {
	s.Mutex.Lock()
	if client, ok := s.Clients[id]; ok {
		client.Conn = append(client.Conn, *conn)
	} else {
		s.Clients[id] = &Client{ID: id, Conn: []websocket.Conn{*conn}}
	}
	var connected entity.FriendConnectionMsg
	user, err := s.PostService.userRepo.GetByID(id)
	if err != nil {
		log.Println("Error Get user for cooncted message")
	}
	connected.UserID = id
	connected.Type = "friend_connected"
	connected.NickName = user.NickName
	s.BrodcastMessage(id, connected)
	s.Mutex.Unlock()

	log.Printf("Client connected: %s", id)

	defer s.UnregisterClient(user)

	for {
		_, data, err := conn.ReadMessage()
		if err != nil {
			log.Printf("Error reading from %s: %v", id, err)
			break
		}

		var msg entity.Messages

		if err := json.Unmarshal(data, &msg); err != nil {
			log.Printf("Invalid message from %s: %v", id, err)
			continue
		}

		msg.FromUser = id

		if msg.Type == "friend_message" {
			msg.ID = uuid.New()
			msg.ConversationID = s.message.GenerateConversationID(msg.ToUser, id)
			s.SendPrivate(msg.ToUser, msg)
		} else if msg.Type == "friend_typing" {
			s.SendPrivate(msg.ToUser, msg)
			log.Printf("Unknown message type from %s", id)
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

	s.BrodcastMessage(user.ID, connected)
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

func (s *WebSocketService) BrodcastMessage(id uuid.UUID, message entity.FriendConnectionMsg) {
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
