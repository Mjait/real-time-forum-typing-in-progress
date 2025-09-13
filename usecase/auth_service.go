package usecase

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"log"
	"strings"
	"time"

	"forum/domain/entity"
	"forum/domain/repository"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type AuthService struct {
	userRepo      repository.UserRepository
	sessionRepo   repository.UserSessionRepository
	socketservice WebSocketService
}

func NewAuthService(userRepo repository.UserRepository, sessionRepo repository.UserSessionRepository, socketservice *WebSocketService) *AuthService {
	return &AuthService{
		userRepo:      userRepo,
		sessionRepo:   sessionRepo,
		socketservice: *socketservice,
	}
}

func (s *AuthService) Signup(nickname, firstName, lastName string, age uint8, gender string, email, password string) (*entity.User, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if !isValidEmail(email) {
		return nil, errors.New("invalid email format")
	}

	_, err := s.userRepo.GetByEmail(email)
	if err == nil {
		return nil, errors.New("user already exists")
	}

	nickname = strings.TrimSpace(nickname)
	if len(nickname) < 3 || len(nickname) > 20 {
		return nil, errors.New("nickname should be between 3 and 20 characters")
	}

	firstName = strings.TrimSpace(firstName)
	if len(firstName) < 2 || len(firstName) > 50 {
		return nil, errors.New("first name should be between 2 and 50 characters")
	}

	lastName = strings.TrimSpace(lastName)
	if len(lastName) < 2 || len(lastName) > 50 {
		return nil, errors.New("last name should be between 2 and 50 characters")
	}

	if age < 13 || age > 120 {
		return nil, errors.New("age must be between 13 and 120")
	}

	if gender != "m" && gender != "f" {
		return nil, errors.New("gender must be male or female")
	}

	password = strings.TrimSpace(password)
	if len(password) < 6 || len(password) > 64 {
		return nil, errors.New("password should be between 6 and 64 characters")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &entity.User{
		NickName:     nickname,
		FirstName:    firstName,
		LastName:     lastName,
		Age:          age,
		Gender:       gender,
		Email:        email,
		PasswordHash: string(hashedPassword),
		CreatedAt:    time.Now(),
	}

	err = s.userRepo.Create(user)
	if err != nil {
		return nil, err
	}
	return user, nil
}

func (s *AuthService) Login(email, password string) (string, *entity.User, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if !isValidEmail(email) {
		return "", nil, errors.New("invalid email format. Make sure it follows the pattern: name@domain.com")
	}

	user, err := s.userRepo.GetByEmail(email)
	if err != nil {
		return "", nil, errors.New("invalid credentials")
	}

	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
	if err != nil {
		return "", nil, errors.New("incorrect password")
	}

	log.Print(user.ID)

	s.sessionRepo.DeleteAllUserSessions(user.ID)
	if client := s.socketservice.Clients[user.ID]; client != nil {
		for _, conn := range client.Conn {
			conn.Close()
		}
	}

	token, err := s.generateSessionToken()
	if err != nil {
		return "", nil, err
	}

	session := &entity.UserSession{
		UserID:       user.ID,
		SessionToken: token,
		ExpiresAt:    time.Now().Add(24 * time.Hour),
		CreatedAt:    time.Now(),
	}

	err = s.sessionRepo.Create(session)
	if err != nil {
		return "", nil, err
	}

	return token, user, nil
}

func (s *AuthService) Logout(userID uuid.UUID) error {
	return s.sessionRepo.DeleteAllUserSessions(userID)
}

func (s *AuthService) ValidateSession(token string) (*entity.UserSession, error) {
	session, err := s.sessionRepo.GetByToken(token)
	if err != nil || session == nil {
		return nil, errors.New("invalid session")
	}
	if session.ExpiresAt.Before(time.Now()) {
		return nil, errors.New("session expired")
	}
	return session, nil
}

func (s *AuthService) GetUserFromSessionToken(token string) (*entity.User, error) {
	session, err := s.sessionRepo.GetByToken(token)
	if err != nil || session == nil {
		return nil, err
	}

	if session.ExpiresAt.Before(time.Now()) {
		return nil, errors.New("session expired")
	}

	user, err := s.userRepo.GetByID(session.UserID)
	if err != nil {
		return nil, err
	}

	return user, nil
}

func (s *AuthService) generateSessionToken() (string, error) {
	bytes := make([]byte, 32)
	_, err := rand.Read(bytes)
	if err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}
