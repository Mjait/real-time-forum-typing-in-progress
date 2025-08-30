package repository

import (
	"forum/domain/entity"
)

type MessageRepository interface {
	Creatmessage(message entity.Messages) error 
}
