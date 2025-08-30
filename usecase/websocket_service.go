package usecase

import (
	"encoding/json"
	"log"
	"sync"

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
}

type Message struct {
	Type    string `json:"type"`    // "private"
	From    uuid.UUID `json:"from"`    // filled by server
	To      uuid.UUID `json:"to"`      // target user
	Message string `json:"message"` // actual content
}

func NewWebSocketService(Pserv  *PostService) *WebSocketService {
	return &WebSocketService{
		Clients: make(map[uuid.UUID]*Client),
		Pserv: Pserv,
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

		var msg Message
		if err := json.Unmarshal(data, &msg); err != nil {
			log.Printf("Invalid message from %s: %v", id, err)
			continue
		}

		msg.From = id // enforce sender identity

		if msg.Type == "private" {
			s.SendPrivate(msg.To, msg)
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

func (s *WebSocketService) SendPrivate(to uuid.UUID, msg Message) {
	s.Mutex.RLock()
	defer s.Mutex.RUnlock()

	client, ok := s.Clients[to]
	if !ok {
		log.Printf("Client %s not found", to)
		return
	}

	data, _ := json.Marshal(msg)
	if err := client.Conn.WriteMessage(websocket.TextMessage, data); err != nil {
		log.Printf("Error sending to %s: %v", to, err)
	}
}
