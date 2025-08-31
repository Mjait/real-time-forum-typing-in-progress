package controller

import (
	"fmt"
	"log"
	"net/http"

	"forum/usecase"

	"github.com/gorilla/websocket"
)

type websocketcontroller struct {
	WebSocketService *usecase.WebSocketService
}

func Newwebsocketcontroller(WebSocketService *usecase.WebSocketService) *websocketcontroller {
	return &websocketcontroller{
		WebSocketService: WebSocketService,
	}
}

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func (ws *websocketcontroller) HandleWebSocket(w http.ResponseWriter, r *http.Request) {
	//return func(w http.ResponseWriter, r *http.Request) {
		// 1. Retrieve session token cookie BEFORE upgrading
		cookie, err := r.Cookie("session_token")
		if err != nil {
			http.Error(w, "Invalid session cookie", http.StatusBadRequest)
			return
		}
		fmt.Println("Session token:", cookie.Value)

		// 2. Validate session token and get user
		user, err := ws.WebSocketService.Pserv.GetUserFromSessionToken(cookie.Value)
		if err != nil {
			http.Error(w, "Error getting user", http.StatusBadRequest)
			return
		}
		fmt.Println("User:", user)

		// 3. Upgrade connection
		conn, err := upgrader.Upgrade(w, r, nil)
		if err != nil {
			log.Println("WebSocket upgrade error:", err)
			return
		}
		//defer conn.Close()

		// 4. Pass off to service to handle connection lifecycle
		fmt.Println(user.ID)
		go ws.WebSocketService.RegisterClient(user.ID, conn)
	//}
}
