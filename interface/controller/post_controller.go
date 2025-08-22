package controller

import (
	"encoding/json"
	"fmt"
	"html/template"
	"log"
	"net/http"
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

func (c *PostController) renderTemplate(w http.ResponseWriter, template string, data interface{}) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	err := c.templates.ExecuteTemplate(w, template, data)
	if err != nil {
		c.ShowErrorPage(w, ErrorMessage{
			StatusCode: http.StatusInternalServerError,
			Error:      "Error rendering page",
		})
	}
}

func (pc *PostController) HandleCreatePost(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		http.Redirect(w, r, "/login", http.StatusSeeOther)
		return
	} else if err != nil {
		pc.ShowErrorPage(w, ErrorMessage{
			StatusCode: http.StatusInternalServerError,
			Error:      "Unexpected Error While Reading Cookie",
		})
		return
	}

	if r.Method != http.MethodPost {
		pc.ShowErrorPage(w, ErrorMessage{
			StatusCode: http.StatusMethodNotAllowed,
			Error:      "Method not allowed",
		})
		return
	}

	var post entity.Post
	json.NewDecoder(r.Body).Decode(&post)

	log.Print(post.Categories[0])

	content := post.Content
	categories := post.Categories
	user, err := pc.postService.GetUserFromSessionToken(cookie.Value)
	if err == nil && user != nil {
		// username = user.UserName
		// isAuthenticated = true
	}

	if len(categories) == 0 {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	if content == "" {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	categoriesIDs := make([]*uuid.UUID, 0, len(categories))
	for _, category := range categories {
		c, err := pc.categoryService.GetCategoryByName(category)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		categoriesIDs = append(categoriesIDs, &c.ID)
	}

	newPost, err := pc.postService.CreatePost(cookie.Value, content, categoriesIDs)
	if err != nil {
		statusCode := http.StatusInternalServerError
		if strings.Contains(err.Error(), "wait a bit") {
			statusCode = http.StatusTooManyRequests
		} else if strings.Contains(err.Error(), "content") {
			statusCode = http.StatusBadRequest
		}
		w.WriteHeader(statusCode)
		return
	}

	json.NewEncoder(w).Encode(newPost)
}

func (pc PostController) HandleReactToPost(w http.ResponseWriter, r *http.Request) {
	token, err := r.Cookie("session_token")
	if err == http.ErrNoCookie {
		http.Redirect(w, r, "/login", http.StatusSeeOther)
		return
	} else if err != nil {
		pc.ShowErrorPage(w, ErrorMessage{
			StatusCode: http.StatusInternalServerError,
			Error:      "Unexpected Error While Reading Cookie",
		})
		return
	}

	if r.Method != http.MethodPost {
		pc.ShowErrorPage(w, ErrorMessage{
			StatusCode: http.StatusMethodNotAllowed,
			Error:      "Method not allowed",
		})
		return
	}
	id := r.FormValue("postId")
	ID, err := uuid.Parse(id)
	if err != nil {
		fmt.Printf("Failed to parse this ID %v to UUID: %v\n", id, err)
		return
	}
	like := true
	if r.FormValue("isLike") == "0" {
		like = false
	}
	pc.postService.ReactToPost(ID, token.Value, like)
	http.Redirect(w, r, "/", http.StatusSeeOther)
}

func (pc *PostController) HandleFilteredPosts(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		return
	}

	var userID *uuid.UUID
	// var isAuthenticated bool
	// var username string

	cookie, err := r.Cookie("session_token")
	if err == nil {
		user, err := pc.postService.GetUserFromSessionToken(cookie.Value)
		if err == nil && user != nil {
			// isAuthenticated = true
			userID = &user.ID
			// username = user.UserName
		}
	}

	// posts, err := pc.postService.GetPosts()
	// if err != nil {
	// 	return
	// }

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
	selectedMap := make(map[string]bool)
	for _, selected := range selectedCategoryNames {
		found := false
		for _, cat := range categories {
			if cat.Name == selected {
				found = true
				selectedIDs = append(selectedIDs, cat.ID)
				selectedMap[selected] = true
				break
			}
		}
		if !found {
			return
		}
	}

	filter := &entity.PostFilter{
		CategoryIDs: selectedIDs,
		MyPosts:     myPosts,
		LikedPosts:  likedPosts,
		AuthorID:    userID,
	}

	filteredPosts, err := pc.postService.GetFilteredPostsWithDetails(*filter)
	if err != nil {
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
