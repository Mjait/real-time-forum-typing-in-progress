package entity

type PostWithDetails struct {
	Post
	Author       User     `json:"author"`
	Categories   []string `json:"categories,omitempty"`
	Comments     int      `json:"comments_count,omitempty"`
	LikeCount    int      `json:"like_count"`
	DislikeCount int      `json:"dislike_count"`
}
