package controller

import (
	"encoding/json"
	"html/template"
	"log"
	"net/http"
	"strconv"

	"forum/domain/entity"
	"forum/usecase"
)

type AuthController struct {
	authService *usecase.AuthService
	postService *usecase.PostService
	templates   *template.Template
}

func NewAuthController(authService *usecase.AuthService, postService *usecase.PostService, templates *template.Template) *AuthController {
	return &AuthController{
		authService: authService,
		postService: postService,
		templates:   templates,
	}
}

func (c *AuthController) HandleSignup(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		return
	}

	type signupRequest struct {
		Nickname  string `json:"nickName"`
		FirstName string `json:"firstName"`
		LastName  string `json:"lastName"`
		Age       string `json:"age"`
		Gender    string `json:"gender"`
		Email     string `json:"email"`
		Password  string `json:"password"`
	}

	var req signupRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Print(err)
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}
	defer r.Body.Close()

	var gender string = string(req.Gender[0])
	age, _ := strconv.Atoi(req.Age)
	_, err := c.authService.Signup(req.Nickname, req.FirstName, req.LastName, uint8(age), gender, req.Email, req.Password)
	if err != nil {
		log.Print(err)
		http.Error(w, "Signup failed", http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

func (c *AuthController) HandleLogin(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		return
	}

	type log struct {
		Email    string `json:"nickName"`
		Password string `json:"password"`
	}
	l := log{}

	json.NewDecoder(r.Body).Decode(&l)
	defer r.Body.Close()

	email := l.Email
	password := l.Password

	token, _, err := c.authService.Login(email, password)
	if err != nil {
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    token,
		Path:     "/",
		MaxAge:   86400,
		HttpOnly: true,
	})

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

func (c *AuthController) HandleMainPage(w http.ResponseWriter, r *http.Request) {
	c.ShowMainPage(w, r)
}

func (c *AuthController) HandleRoot(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path == "/" && r.Method == http.MethodGet {
		c.ShowMainPage(w, r)
	}
}

func (c *AuthController) HandleLogout(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value("user").(*entity.User)
	if ok {
		c.authService.Logout(user.ID)
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

func (c *AuthController) CheckAuthStatus(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("session_token")
	if err != nil {
		json.NewEncoder(w).Encode(map[string]bool{"authenticated": false})
		return
	}
	_, err = c.authService.ValidateSession(cookie.Value)
	if err != nil {
		json.NewEncoder(w).Encode(map[string]bool{"authenticated": false})
		return
	}
	json.NewEncoder(w).Encode(map[string]bool{"authenticated": true})
}
