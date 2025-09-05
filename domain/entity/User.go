package entity

import (
	"time"

	"github.com/google/uuid"
)

type User struct {
	ID           uuid.UUID `json:"id" db:"id"`
	NickName     string    `json:"nickName" db:"nickName"`
	FirstName    string    `json:"firstName" db:"firstName"`
	LastName     string    `json:"lastName" db:"lastName"`
	Age          uint8     `json:"age" db:"age"`
	Gender       string    `json:"gender" db:"gender"`
	Email        string    `json:"email" db:"email"`
	PasswordHash string    `json:"-" db:"password_hash"`
	CreatedAt    time.Time `json:"created_at" db:"created_at"`
}

type Connecte struct {
	Id        uuid.UUID `json:"id"`
	NickName  string `json:"nickName"`
	Connected bool `json:"Connected"`
	LastMessage time.Time `json:"lastMessage"`
	NewMessage bool `json:"newMessage"`
}
