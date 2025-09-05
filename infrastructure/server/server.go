package server

import (
	"database/sql"
	"html/template"
	"log"
	"net/http"

	infra_repository "forum/infrastructure/repository"
	"forum/interface/controller"
	"forum/interface/middleware"
	"forum/usecase"
	//"github.com/gorilla/websocket"
)

var tmpl1 *template.Template

func init() {
	var err error
	tmpl1, err = template.ParseGlob("./infrastructure/ui/template/*.html")
	if err != nil {
		log.Printf("Warning: Failed to initialize templates: %v", err)
	}
}

func MyServer(db *sql.DB) *http.Server {
	mux := http.NewServeMux()

	// Entity layer

	user_infra_repo := infra_repository.NewSQLiteUserRepository(db)
	session_infra_repo := infra_repository.NewSQLiteUserSessionRepository(db)
	post_infra_repo := infra_repository.NewSQLitePostRepository(db)
	postCategory_infra_repo := infra_repository.NewSQLitePostCategoryRepository(db)
	category_infra_repo := infra_repository.NewSQLiteCategoryRepository(db)
	post_reaction_infra_repo := infra_repository.NewSQLitePostReactionRepository(db)
	// test messges
	message_infra_repo := infra_repository.NewSQLiteMessageRepository(db)
	//

	comment_reaction_infra_repo := infra_repository.NewSQLiteCommentReactionRepository(db)

	comment_infra_repo := infra_repository.NewSQLiteCommentRepository(db, &user_infra_repo, &comment_reaction_infra_repo)

	post_category_infra_repo := infra_repository.NewSQLitePostAggregateRepository(db, &post_infra_repo, &postCategory_infra_repo,
		&user_infra_repo, &post_reaction_infra_repo, &comment_infra_repo)

	auth_usecase := usecase.NewAuthService(user_infra_repo, session_infra_repo)
	post_rate_limiter := usecase.NewPostRateLimiter()
	post_usecase := usecase.NewPostService(&post_infra_repo, &user_infra_repo, &category_infra_repo, &post_category_infra_repo, &post_reaction_infra_repo, &session_infra_repo, post_rate_limiter)
	comment_rate_limiter := usecase.NewCommentRateLimiter()
	comment_usecase := usecase.NewCommentService(user_infra_repo, comment_infra_repo, post_infra_repo, session_infra_repo, comment_reaction_infra_repo, comment_rate_limiter)
	category_usecase := usecase.NewCategoryService(category_infra_repo, postCategory_infra_repo, session_infra_repo, user_infra_repo)
	
	// message service
	 message_service := usecase.NewMessageservice(user_infra_repo, message_infra_repo)
	websocket_service := usecase.NewWebSocketService(post_usecase, message_infra_repo)
	user_service := usecase.NewUserService(user_infra_repo ,message_infra_repo,websocket_service)
	//

	auth_controller := controller.NewAuthController(auth_usecase, post_usecase, tmpl1)

	post_controller := controller.NewPostController(post_usecase, comment_usecase, category_usecase, auth_usecase, tmpl1)

	comment_controller := controller.NewCommentController(post_usecase, comment_usecase, category_usecase, tmpl1)

	// message controler
	message_controler := controller.NewMessageController(message_service,post_usecase)
	user_conroller := controller.NewUersController(user_service,post_usecase)
	//

	websocket_controller := controller.Newwebsocketcontroller(websocket_service)

	middleware := middleware.NewAuthMiddleware(auth_usecase)

	mux.HandleFunc("/signup", middleware.GuestOnly(auth_controller.HandleSignup))
	mux.HandleFunc("/login", middleware.GuestOnly(auth_controller.HandleLogin))
	// mux.HandleFunc("/ws", message_controler.HandelwebSocket)
	mux.HandleFunc("/ws", websocket_controller.HandleWebSocket)
	mux.HandleFunc("/logout", auth_controller.HandleLogout)
	mux.HandleFunc("/post/create", middleware.VerifiedAuth(post_controller.HandleCreatePost))
	mux.HandleFunc("/post/filter", middleware.VerifiedAuth(post_controller.HandleFilteredPosts))
	mux.HandleFunc("/post/reaction", middleware.VerifiedAuth(post_controller.HandleReactToPost))
	mux.HandleFunc("/comment/reaction", middleware.VerifiedAuth(comment_controller.HandleReactToComment))
	mux.HandleFunc("/comment/create", middleware.VerifiedAuth(comment_controller.HandleCreateComment))
	mux.HandleFunc("/post/comments", comment_controller.HandleGetComments)
	mux.HandleFunc("/posts", middleware.VerifiedAuth(post_controller.HandleFetchPosts))
	mux.HandleFunc("/auth/status", auth_controller.CheckAuthStatus)
	mux.HandleFunc("/conversations/",message_controler.GetConversationMessage)
	mux.HandleFunc("/friends",user_conroller.FriendsHandller)
	// mux.HandleFunc("/ws", message_controler.HandelwebSocket)
	mux.HandleFunc("/", auth_controller.HandleRoot)
	mux.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("infrastructure/ui/static"))))

	server := &http.Server{
		Addr:    ":8080",
		Handler: middleware.Log(mux),
	}

	return server
}
