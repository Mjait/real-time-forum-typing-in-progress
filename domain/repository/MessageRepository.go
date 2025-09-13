package repository

import (
	"forum/domain/entity"

	"github.com/google/uuid"
)

type MessageRepository interface {
	Creatmessage(message entity.Messages) error
	GetByConversationID(id uuid.UUID, offset int) ([]entity.Messages, error)
	MarkAsDelivered(conversationID uuid.UUID) error
	GenerateConversationID(userID1, userID2 uuid.UUID) uuid.UUID
	GetLatestMessageByConversationID(id uuid.UUID) (*entity.Messages, error) 
}
