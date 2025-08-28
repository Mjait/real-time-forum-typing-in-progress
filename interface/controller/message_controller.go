package controller

import "forum/usecase"


type MessageController struct {
	authService *usecase.AuthService
}

func NewMessageController(authService *usecase.AuthService) *MessageController{
	return &MessageController{
		authService: authService,
	}
}

//func (Mc *MessageController) HandelwebSocket()