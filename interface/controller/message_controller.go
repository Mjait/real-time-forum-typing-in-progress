package controller

import (
	"log"
	"net/http"
	"sync"

	"forum/usecase"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

type MessageController struct {
	messageService *usecase.Messageservice
	postService    *usecase.PostService
}

var (
	connID     = make(map[uuid.UUID]*websocket.Conn)
	connIDLock = sync.RWMutex{}
)

// var upgrader = websocket.Upgrader{
// 	ReadBufferSize:  1024,
// 	WriteBufferSize: 1024,
// }

func NewMessageController(messageService *usecase.Messageservice, postService *usecase.PostService) *MessageController {
	return &MessageController{
		messageService: messageService,
		postService:    postService,
	}
}

func (mc *MessageController) HandelwebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("WebSocket upgrade error:", err)
		return
	}

	// Retrieve session token from cookie
	cookie, err := r.Cookie("session_token")
	if err != nil {
		http.Error(w, "Invalid session cookie", http.StatusBadRequest)
		conn.Close()
		return
	}

	// Get user associated with session token
	user, err := mc.postService.GetUserFromSessionToken(cookie.Value)
	if err != nil {
		http.Error(w, "Error getting user", http.StatusBadRequest)
		conn.Close()
		return
	}

	// Store connection
	connIDLock.Lock()
	connID[user.ID] = conn
	connIDLock.Unlock()

	// for {
	// 	messageType, p, err := conn.ReadMessage()
	// 	if err != nil {
	// 		log.Println(err)
	// 		return
	// 	}
	// 	if err := conn.WriteMessage(messageType, p); err != nil {
	// 		log.Println(err)
	// 		return
	// 	}
	// 	log.Println("this conn ", conn.NetConn().RemoteAddr(), "send this message ", string(p), "with type ", messageType)
	// }
}
