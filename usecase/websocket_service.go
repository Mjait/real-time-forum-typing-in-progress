package usecase

import (
	"encoding/json"
	"fmt"
	"log"
	"sync"

	"forum/domain/entity"
	"forum/domain/repository"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

type Client struct {
	ID   uuid.UUID
	Conn *websocket.Conn
}

type WebSocketService struct {
	Clients map[uuid.UUID]*Client
	Mutex   sync.RWMutex
	Pserv   *PostService
	message repository.MessageRepository
}

func NewWebSocketService(Pserv *PostService, message repository.MessageRepository) *WebSocketService {
	return &WebSocketService{
		Clients: make(map[uuid.UUID]*Client),
		Pserv:   Pserv,
		message: message,
	}
}

func (s *WebSocketService) RegisterClient(id uuid.UUID, conn *websocket.Conn) {
	s.Mutex.Lock()
	s.Clients[id] = &Client{ID: id, Conn: conn}
	s.Mutex.Unlock()

	log.Printf("Client connected: %s", id)

	defer s.UnregisterClient(id)

	// Start listening to client messages
	for {
		_, data, err := conn.ReadMessage()
		if err != nil {
			log.Printf("Error reading from %s: %v", id, err)
			break
		}

		fmt.Println(string(data))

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
		} else {
			log.Printf("Unknown message type from %s", id)
		}
	}
}

func (s *WebSocketService) UnregisterClient(id uuid.UUID) {
	s.Mutex.Lock()
	defer s.Mutex.Unlock()
	if client, ok := s.Clients[id]; ok {
		client.Conn.Close()
		delete(s.Clients, id)
		log.Printf("Client disconnected: %s", id)
	}
}

func (s *WebSocketService) SendPrivate(to uuid.UUID, msg entity.Messages) {
	s.Mutex.RLock()
	defer s.Mutex.RUnlock()
	client, ok := s.Clients[to]
	if !ok {
		msg.Delivred = false
	} else {
		data, _ := json.Marshal(msg)
		if err := client.Conn.WriteMessage(websocket.TextMessage, data); err != nil {
			log.Printf("Error sending to %s: %v", to, err)
		} else {
			msg.Delivred = true
		}
	}
	s.message.Creatmessage(msg)
}
