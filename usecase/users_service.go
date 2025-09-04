package usecase

import (
	"forum/domain/entity"
	"forum/domain/repository"

	"github.com/google/uuid"
)

type UserService struct {
	userRepo  repository.UserRepository
	Connected *WebSocketService
}

func NewUserService(userRepo repository.UserRepository, Connected *WebSocketService) *UserService {
	return &UserService{
		userRepo:  userRepo,
		Connected: Connected,
	}
}

// add id to avoid it
func (Us *UserService) GetFrinds(Myid uuid.UUID) ([]*entity.Connecte, error) {
	Clients, err := Us.userRepo.GetAllConnectes(Myid)
	if err != nil {
	}
	for _, Client := range Clients {
		if _, ok := Us.Connected.Clients[Client.Id]; ok {
			Client.Connected = true
		}
	}
	return Clients, nil
}
