package usecase

import (
	"forum/domain/entity"
	"forum/domain/repository"
	"github.com/google/uuid"
)

type UserService struct {
	userRepo    repository.UserRepository
	messageRepo repository.MessageRepository
	Connected   *WebSocketService
}

func NewUserService(userRepo repository.UserRepository, messageRepo repository.MessageRepository, Connected *WebSocketService) *UserService {
	return &UserService{
		userRepo:    userRepo,
		messageRepo: messageRepo,
		Connected:   Connected,
	}
}

func (Us *UserService) GetFriends(Myid uuid.UUID) ([]*entity.Connect, error) {
	Clients, err := Us.userRepo.GetAllConnectes(Myid)
	if err != nil {
	}

	for _, Client := range Clients {
		convId := Us.messageRepo.GenerateConversationID(Myid, Client.Id)
		LastMessage, err := Us.messageRepo.GetLatestMessageByConversationID(convId)
		if err == nil {
			if LastMessage != nil {
				Client.LastMessageTime = LastMessage.SendAt
				Client.HasNewMessage = !LastMessage.Delivred && LastMessage.FromUser != Myid
			}
		}
		if _, ok := Us.Connected.Clients[Client.Id]; ok {
			Client.Connected = true
		}
	}
	return Clients, nil
}
