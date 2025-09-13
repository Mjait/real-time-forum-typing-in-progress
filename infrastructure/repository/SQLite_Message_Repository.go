package infra_repository

import (
	"database/sql"
	"errors"
	"fmt"
	"sort"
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
	query := `INSERT INTO messages (id, conversation_id, content, from_userId, to_userId, send_at, delivred)
          VALUES (?, ?, ?, ?, ?, ?, ?)`
	_, err := M.db.Exec(query, message.ID, message.ConversationID, message.Content, message.FromUser, message.ToUser, message.SendAt, message.Delivred)

	return err
}

func (M *SQLiteMessageRepository) GetByConversationID(id uuid.UUID, offset int) ([]entity.Messages, error) {
	query := `
		SELECT id, conversation_id, content, from_userId, to_userId, send_at, delivred
		FROM messages
		WHERE conversation_id = ?
		ORDER BY send_at DESC
		LIMIT 10 OFFSET ?
	`

	rows, err := M.db.Query(query, id, offset)
	if err != nil {
		return nil, fmt.Errorf("failed to query messages: %w", err)
	}
	defer rows.Close()

	var messages []entity.Messages

	for rows.Next() {
		var msg entity.Messages
		var idStr, convIDStr, fromUserStr, toUserStr string

		err := rows.Scan(
			&idStr,
			&convIDStr,
			&msg.Content,
			&fromUserStr,
			&toUserStr,
			&msg.SendAt,
			&msg.Delivred,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan row: %w", err)
		}

		msg.ID, _ = uuid.Parse(idStr)
		msg.ConversationID, _ = uuid.Parse(convIDStr)
		msg.FromUser, _ = uuid.Parse(fromUserStr)
		msg.ToUser, _ = uuid.Parse(toUserStr)

		messages = append(messages, msg)
	}

	if err = rows.Err(); err != nil {
		return nil, fmt.Errorf("row iteration error: %w", err)
	}

	return messages, nil
}

func (M *SQLiteMessageRepository) MarkAsDelivered(conversationID uuid.UUID) error {
	query := `
		UPDATE messages
		SET delivred = true
		WHERE conversation_id = ? AND delivred = false
	`
	result, err := M.db.Exec(query, conversationID)
	if err != nil {
		return fmt.Errorf("failed to update messages as delivered: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to retrieve affected rows: %w", err)
	}

	fmt.Printf("Marked %d messages as delivered.\n", rowsAffected)
	return nil
}

func (M *SQLiteMessageRepository) GetLatestMessageByConversationID(id uuid.UUID) (*entity.Messages, error) {
	query := `
		SELECT id, conversation_id, content, from_userId, to_userId, send_at, delivred
		FROM messages
		WHERE conversation_id = ?
		ORDER BY send_at DESC
		LIMIT 1
	`

	row := M.db.QueryRow(query, id)

	var msg entity.Messages
	var idStr, convIDStr, fromUserStr, toUserStr string

	err := row.Scan(
		&idStr,
		&convIDStr,
		&msg.Content,
		&fromUserStr,
		&toUserStr,
		&msg.SendAt,
		&msg.Delivred,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil // No message found
		}
		return nil, fmt.Errorf("failed to scan latest message: %w", err)
	}

	// Parse UUIDs
	if msg.ID, err = uuid.Parse(idStr); err != nil {
		return nil, fmt.Errorf("invalid message ID: %w", err)
	}
	if msg.ConversationID, err = uuid.Parse(convIDStr); err != nil {
		return nil, fmt.Errorf("invalid conversation ID: %w", err)
	}
	if msg.FromUser, err = uuid.Parse(fromUserStr); err != nil {
		return nil, fmt.Errorf("invalid from_user ID: %w", err)
	}
	if msg.ToUser, err = uuid.Parse(toUserStr); err != nil {
		return nil, fmt.Errorf("invalid to_user ID: %w", err)
	}

	return &msg, nil
}

func (M *SQLiteMessageRepository) GenerateConversationID(userID1, userID2 uuid.UUID) uuid.UUID {
	ids := []string{userID1.String(), userID2.String()}
	sort.Strings(ids)
	name := ids[0] + "-" + ids[1]
	namespace := uuid.MustParse("6ba7b810-9dad-11d1-80b4-00c04fd430c8")
	return uuid.NewSHA1(namespace, []byte(name))
}
