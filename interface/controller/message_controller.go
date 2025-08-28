package controller

import "forum/usecase"


type MessageController struct {
	messageService *usecase.Messageservice
}

func NewMessageController(messageService *usecase.Messageservice) *MessageController{
	return &MessageController{
		messageService: messageService,
	}
}

//func (Mc *MessageController) HandelwebSocket()