package entity

import (
	"time"

	"github.com/google/uuid"
)

type Messages struct {
	ID       uuid.UUID `json:"id" db:"id"`
	Content  string    `json:"content" db:"content"`
	FromUser uuid.UUID `json:"from_user_id" db:"from_user_id"`
	ToUser   uuid.UUID `json:"to_user_id" db:"to_user_id"`
	SendAt   time.Time `json:"send_at" db:"send_at"`
	Delivred bool 	   `json:"Delivred" db:"Delivred"` // true for Delivred
}

type FriendConnectionMsg struct {
    Type     string    `json:"type"` // 'friend_connected' or 'friend_disconnected'
    UserID   uuid.UUID `json:"userId"`
    Username string    `json:"username"`
}