package controller

import (
	"log"
	"net/http"

	"forum/usecase"

	"github.com/gorilla/websocket"
)

type MessageController struct {
	messageService *usecase.Messageservice
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
}

func NewMessageController(messageService *usecase.Messageservice) *MessageController {
	return &MessageController{
		messageService: messageService,
	}
}

func (Mc *MessageController) HandelwebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("this is Err ",err)
		return
	}
	for {
    messageType, p, err := conn.ReadMessage()
    if err != nil {
        log.Println(err)
        return
    }
    if err := conn.WriteMessage(messageType, p); err != nil {
        log.Println(err)
        return
    }
	log.Println("this conn " ,conn.NetConn().RemoteAddr() ,"send this message ",string(p),"with type ",messageType)
}

}
