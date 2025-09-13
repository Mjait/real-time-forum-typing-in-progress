package entity

import (
	"time"

	"github.com/google/uuid"
)

type Messages struct {
	ID             uuid.UUID `json:"-" db:"id"`
	Type           string    `json:"type" db:"-"` //'friend_message'
	ConversationID uuid.UUID `json:"conversation_id" db:"conversation_id"`
	Content        string    `json:"content" db:"content"`
	FromUser       uuid.UUID `json:"from_userId" db:"from_userId"`
	ToUser         uuid.UUID `json:"to_userId" db:"to_userId"`
	SendAt         time.Time `json:"send_at" db:"send_at"`
	Delivred       bool      `json:"delivred" db:"Delivred"`
}

type FriendConnectionMsg struct {
	Type     string    `json:"type"` //'friend_connected' or 'friend_disconnected'
	UserID   uuid.UUID `json:"userId"`
	NickName  string `json:"nickName"`
}

// type Typing struct{
// 	Type     string    `json:"type"` //'friend_connected' or 'friend_disconnected'
// 	UserID   uuid.UUID `json:"userId"`
// }