package controller

import (
	"encoding/json"
	"fmt"
	"net/http"

	"forum/usecase"
)

type UersController struct {
	userService *usecase.UserService
	postService *usecase.PostService
}

func NewUersController(UserService *usecase.UserService, postService *usecase.PostService) *UersController {
	return &UersController{
		userService: UserService,
		postService: postService,
	}
}

func (Uc *UersController) FriendsHandller(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("session_token")
	if err != nil {
		http.Error(w, "Invalid session cookie", http.StatusBadRequest)
		return
	}
	fmt.Println("Session token:", cookie.Value)
	fmt.Println("this is a new test ")
	user, err := Uc.postService.GetUserFromSessionToken(cookie.Value)
	if err != nil {
		http.Error(w, "Error getting user", http.StatusBadRequest)
		return
	}
	Friends, err := Uc.userService.GetFriends(user.ID)
	if err != nil {
		http.Error(w, "Error getting Friends", http.StatusBadRequest)
		return
	}
	json.NewEncoder(w).Encode(Friends)
}
