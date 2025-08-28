package controller

import (
	"encoding/json"
	"fmt"
	"html/template"
	"net/http"
	"strconv"
	"strings"

	"forum/usecase"

	"github.com/google/uuid"
)

type CommentController struct {
	postService     *usecase.PostService
	commentService  *usecase.CommentService
	categoryService *usecase.CategoryService
	templates       *template.Template
}

func NewCommentController(postService *usecase.PostService, commentService *usecase.CommentService,
	categoryService *usecase.CategoryService, templates *template.Template,
) *CommentController {
	return &CommentController{
		postService:     postService,
		commentService:  commentService,
		categoryService: categoryService,
		templates:       templates,
	}
}

func (cc *CommentController) HandleCreateComment(w http.ResponseWriter, r *http.Request) {
	// Only allow POST
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Validate session cookie
	cookie, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		http.Redirect(w, r, "/login", http.StatusSeeOther)
		return
	} else if err != nil {
		http.Error(w, "Failed to read session cookie", http.StatusBadRequest)
		return
	}

	// Get user from session
	user, err := cc.postService.GetUserFromSessionToken(cookie.Value)
	if err != nil || user == nil {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	// Parse request body
	type commentCreation struct {
		PostID  string `json:"postId"`
		Content string `json:"content"`
	}
	var comment commentCreation
	if err := json.NewDecoder(r.Body).Decode(&comment); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}
	defer r.Body.Close()

	postID, err := uuid.Parse(comment.PostID)
	if err != nil {
		http.Error(w, "Invalid post ID", http.StatusBadRequest)
		return
	}
	if _, err := cc.postService.GetPosts(); err != nil {
		http.Error(w, "Failed to fetch posts", http.StatusInternalServerError)
		return
	}

	if _, err := cc.commentService.CreateComment(&postID, cookie.Value, comment.Content); err != nil {
		switch {
		case strings.Contains(err.Error(), "not found"):
			http.Error(w, "Post not found", http.StatusNotFound)
		case strings.Contains(err.Error(), "character"), strings.Contains(err.Error(), "empty"):
			http.Error(w, "Invalid comment content", http.StatusBadRequest)
		default:
			http.Error(w, err.Error(), http.StatusTooManyRequests)
		}
		return
	}

	// Success response
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

func (cc *CommentController) HandleReactToComment(w http.ResponseWriter, r *http.Request) {
	token, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		return
	} else if err != nil {
		return
	}

	if r.Method != http.MethodPatch {
		return
	}
	id := r.URL.Query().Get("commentId")
	ID, err := uuid.Parse(id)
	if err != nil {
		fmt.Printf("Failed to parse this ID %v to UUID: %v\n", id, err)
		return
	}

	reaction := r.URL.Query().Get("reaction")
	like := true
	if reaction == "dislike" {
		like = false
	}
	cc.commentService.ReactToComment(&ID, token.Value, like)

	likes, dislikes, err := cc.commentService.GetCommentReactionsCount(&ID)
	if err != nil {
		return
	}

	type response struct {
		Likes    int `json:"likes_number"`
		Dislikes int `json:"dislikes_number"`
	}

	res := response{
		Likes:    likes,
		Dislikes: dislikes,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(&res)
}

func (cc *CommentController) HandleGetComments(w http.ResponseWriter, r *http.Request) {
	postId := r.URL.Query().Get("postId")
	start := r.URL.Query().Get("start")
	end := r.URL.Query().Get("end")

	cs, _ := strconv.Atoi(start)
	ce, _ := strconv.Atoi(end)

	limit := (ce - cs) + 1
	offset := cs - 1

	comments, err := cc.commentService.GetComments(&postId, uint32(limit), uint32(offset))
	if err != nil {
		return
	}
	json.NewEncoder(w).Encode(comments)
}
