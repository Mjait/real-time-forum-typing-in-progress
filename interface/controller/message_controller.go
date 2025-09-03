package controller

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"

	"forum/usecase"

	"github.com/google/uuid"
)

type MessageController struct {
	messageService *usecase.Messageservice
	postService    *usecase.PostService
}

func NewMessageController(messageService *usecase.Messageservice, postService *usecase.PostService) *MessageController {
	return &MessageController{
		messageService: messageService,
		postService:    postService,
	}
}

func (mc *MessageController) GetConversationMessage(w http.ResponseWriter, r *http.Request) {
	token, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		return
	} else if err != nil {
		return
	}

	fmt.Println("##############")
	friendId, _ := uuid.Parse(r.URL.Query().Get("friendId"))
	start, _ := strconv.Atoi(r.URL.Query().Get("start"))

	User, err := mc.postService.GetUserFromSessionToken(token.Value)
	if err != nil {
		log.Println("ERROR : GetUserFromSessionToken")
	}
	Messages, err := mc.messageService.GetMessagebyFrindID(User.ID, friendId, start)
	if err != nil {
		log.Println("ERROR : GetMessagebyFrindID")
	}
	json.NewEncoder(w).Encode(Messages)
}
