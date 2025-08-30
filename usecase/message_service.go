package usecase

import (
	"forum/domain/repository"

	"github.com/google/uuid"
)

type Messageservice struct{
	userRepo repository.UserRepository
	messageRepo repository.MessageRepository
}

func NewMessageservice(userRrpo repository.UserRepository, messageRepo repository.MessageRepository) *Messageservice{
	return &Messageservice{
		userRepo: userRrpo,
		messageRepo: messageRepo,
	}
}

func (M *Messageservice) SendMessage(FromUser uuid.UUID, message string , ToUser uuid.UUID){
	
	// check if thers a conversattion between this to User
	// now we ignore this focusing on istablish mesaages between users first

}


