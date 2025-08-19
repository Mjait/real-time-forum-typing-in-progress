class Post {
    constructor(data) {
        this.id = data.id;
        this.content = data.content;
        this.user_id = data.user_id;
        this.created_at = data.created_at;
    }
}

class PostWithDetails {
    constructor(data) {
        this.id = data.id;
        this.content = data.content;
        this.user_id = data.user_id;
        this.created_at = data.created_at;
        this.author = data.author;
        this.comments = data.comments;
        this.categories = data.categories
        this.like_count = data.like_count;
        this.dislike_count = data.dislike_count;
    }
}