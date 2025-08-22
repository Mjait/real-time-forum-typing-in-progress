package infra_repository

import (
	"database/sql"
	"time"

	"forum/domain/entity"
	"forum/domain/repository"

	"github.com/google/uuid"
)

type SQLiteMessageRepository struct {
	db *sql.DB
}

func NewSQLiteMessageRepository(db *sql.DB) repository.MessageRepository {
	return &SQLiteMessageRepository{db: db}
}

func (M *SQLiteMessageRepository) Creatmessage(message entity.Messages) error {
	message.ID = uuid.New()
	message.SendAt = time.Now()
	query := `INSERT INTO messages (id, from, to, content, created_at)
			  VALUES (?, ?, ?, ?)`
	_, err := M.db.Exec(query, message.ID, message.FromUser, message.ToUser, message.Content, message.SendAt)
	
	return err
}
