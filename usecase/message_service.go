package usecase

import (
	"forum/domain/entity"
	"forum/domain/repository"

	"github.com/google/uuid"
)

type Messageservice struct {
	userRepo    repository.UserRepository
	messageRepo repository.MessageRepository
}

func NewMessageservice(userRrpo repository.UserRepository, messageRepo repository.MessageRepository) *Messageservice {
	return &Messageservice{
		userRepo:    userRrpo,
		messageRepo: messageRepo,
	}
}

func (m *Messageservice) GetMessagebyFriendID(Myid uuid.UUID, FrindID uuid.UUID, ofsset int) ([]entity.Messages, error) {
	ConvId := m.messageRepo.GenerateConversationID(Myid, FrindID)
	Messages, err := m.messageRepo.GetByConversationID(ConvId, ofsset)
	if err != nil {
		return nil, err
	}
	m.messageRepo.MarkAsDelivered(ConvId)
	return Messages, nil
}
