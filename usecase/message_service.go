package usecase

import "forum/domain/repository"

type Messageservice struct{
	userRepo repository.UserRepository
	messageRepo repository.MessageRepository
}