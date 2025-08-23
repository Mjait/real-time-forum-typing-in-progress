package controller

import (
	"encoding/json"
	"fmt"
	"html/template"
	"log"
	"net/http"
	"strconv"
	"strings"

	"forum/domain/entity"
	"forum/usecase"

	"github.com/google/uuid"
)

type PostController struct {
	postService     *usecase.PostService
	commentService  *usecase.CommentService
	categoryService *usecase.CategoryService
	authService     *usecase.AuthService
	templates       *template.Template
}

func NewPostController(postService *usecase.PostService, commentService *usecase.CommentService,
	categoryService *usecase.CategoryService, authService *usecase.AuthService, templates *template.Template,
) *PostController {
	return &PostController{
		postService:     postService,
		commentService:  commentService,
		categoryService: categoryService,
		authService:     authService,
		templates:       templates,
	}
}

func (pc *PostController) HandleCreatePost(w http.ResponseWriter, r *http.Request) {
	// Check authentication
	cookie, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		http.Redirect(w, r, "/login", http.StatusSeeOther)
		return
	} else if err != nil {
		http.Error(w, "Invalid session cookie", http.StatusBadRequest)
		return
	}

	// Validate method
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Validate content type
	if r.Header.Get("Content-Type") != "application/json" {
		http.Error(w, "Content-Type must be application/json", http.StatusUnsupportedMediaType)
		return
	}

	// Decode JSON request
	var post entity.Post
	if err := json.NewDecoder(r.Body).Decode(&post); err != nil {
		http.Error(w, "Invalid JSON format", http.StatusBadRequest)
		return
	}
	defer r.Body.Close()

	// Validate user session
	user, err := pc.postService.GetUserFromSessionToken(cookie.Value)
	if err != nil {
		http.Error(w, "Invalid session", http.StatusUnauthorized)
		return
	}
	if user == nil {
		http.Error(w, "User not found", http.StatusUnauthorized)
		return
	}

	// Validate input
	if post.Content == "" {
		http.Error(w, "Content cannot be empty", http.StatusBadRequest)
		return
	}
	if len(post.Categories) == 0 {
		http.Error(w, "At least one category is required", http.StatusBadRequest)
		return
	}

	// Process categories
	categoriesIDs := make([]*uuid.UUID, 0, len(post.Categories))
	for _, category := range post.Categories {
		c, err := pc.categoryService.GetCategoryByName(category)
		if err != nil {
			http.Error(w, fmt.Sprintf("Invalid category: %s", category), http.StatusBadRequest)
			return
		}
		categoriesIDs = append(categoriesIDs, &c.ID)
	}

	// Create post
	newPost, err := pc.postService.CreatePost(cookie.Value, post.Content, categoriesIDs)
	if err != nil {
		log.Printf("Error creating post: %v", err)

		statusCode := http.StatusInternalServerError
		message := "Failed to create post"

		if strings.Contains(err.Error(), "wait a bit") {
			statusCode = http.StatusTooManyRequests
			message = "Too many requests. Please wait before posting again"
		} else if strings.Contains(err.Error(), "content") {
			statusCode = http.StatusBadRequest
			message = "Invalid content"
		}

		http.Error(w, message, statusCode)
		return
	}

	// Set response header and encode
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(newPost); err != nil {
		log.Printf("Error encoding response: %v", err)
		http.Error(w, "Failed to encode response", http.StatusInternalServerError)
	}
}

func (pc PostController) HandleReactToPost(w http.ResponseWriter, r *http.Request) {
	token, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		http.Redirect(w, r, "/login", http.StatusSeeOther)
		return
	} else if err != nil {
		return
	}

	if r.Method != http.MethodPatch {
		return
	}

	id := r.URL.Query().Get("postId")
	reaction := r.URL.Query().Get("reaction")
	ID, err := uuid.Parse(id)
	if err != nil {
		fmt.Printf("Failed to parse this ID %v to UUID: %v\n", id, err)
		return
	}
	like := true
	if reaction == "dislike" {
		like = false
	}

	_, err = pc.postService.ReactToPost(ID, token.Value, like)
	if err != nil {
		return
	}
	likes, dislikes, err := pc.postService.GetPostReactions(&ID)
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

func (pc *PostController) HandleFilteredPosts(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		return
	}

	var userID *uuid.UUID

	cookie, err := r.Cookie("session_token")
	if err == nil {
		user, err := pc.postService.GetUserFromSessionToken(cookie.Value)
		if err == nil && user != nil {
			userID = &user.ID
		}
	}

	selectedCategoryNames := r.URL.Query()["category-filter"]
	Radio := r.URL.Query().Get("postFilter")
	var likedPosts, myPosts bool = false, false
	switch Radio {
	case "myPosts":
		myPosts = true
	case "likedPosts":
		likedPosts = true
	case "":
	default:
		return
	}

	scn := make([]string, 0)
	for _, selected := range selectedCategoryNames {
		_, s, _ := strings.Cut(selected, "category-filter=")
		if s == "" {
			s = selected
			break
		}
		scn = append(scn, s)
	}

	hasFilters := len(selectedCategoryNames) > 0 || myPosts || likedPosts
	if !hasFilters {
		return
	}

	categories, err := pc.categoryService.GetAllCategories()
	if err != nil {
		return
	}

	// Convert category names to IDs
	var selectedIDs []uuid.UUID
	if len(scn) > 0 {
		for _, selected := range scn {
			found := false
			for _, cat := range categories {
				if cat.Name == selected {
					found = true
					selectedIDs = append(selectedIDs, cat.ID)
					break
				}
			}
			if !found {
				return
			}
		}
	}

	filter := entity.PostFilter{
		CategoryIDs: selectedIDs,
		MyPosts:     myPosts,
		LikedPosts:  likedPosts,
		AuthorID:    userID,
	}

	filteredPosts, err := pc.postService.GetFilteredPostsWithDetails(filter)
	if err != nil {
		log.Print(err)
		return
	}

	json.NewEncoder(w).Encode(filteredPosts)
}

func (c *PostController) ShowErrorPage(w http.ResponseWriter, data ErrorMessage) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(data.StatusCode)
	err := c.templates.ExecuteTemplate(w, "error.html", data)
	if err != nil {
		http.Error(w, data.Error, data.StatusCode)
	}
}

func (c *PostController) HandleFetchPosts(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		return
	}
	log.Print(r.Body)

	postsStart := r.URL.Query().Get("start")
	postsEnd := r.URL.Query().Get("end")

	ps, _ := strconv.Atoi(postsStart)
	pe, _ := strconv.Atoi(postsEnd)

	limit := (pe - ps) + 1
	offset := ps - 1

	posts, err := c.postService.GetPostsWithPagination(uint32(limit), uint32(offset))
	if err != nil {
		return
	}
	log.Print(posts)
	json.NewEncoder(w).Encode(posts)
}
