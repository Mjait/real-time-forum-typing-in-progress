export class Post {
    // the params of this constructor should be the data that will be sent to the api
    #content = '';
    #categories = []

    constructor(content, selectedCategories) {
        this.content = content
        this.categories = selectedCategories
    }

    async createPost(mock = true) {
        if (mock) {
            return {
                succes: true,
                id: "550e8400-e29b-41d4-a716-446655440000",
                content: "Just finished building my first React app! The learning curve was steep but totally worth it.",
                user_id: "550e8400-e29b-41d4-a716-446655440001",
                created_at: "2025-01-19T10:30:00Z",
                author: {
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    username: "john_doe",
                    email: "john@example.com"
                },
                categories: [
                    { id: 1, name: "Technology" },
                    { id: 2, name: "General" }
                ],
                comments: [
                    {
                        id: "550e8400-e29b-41d4-a716-446655440002",
                        content: "Try using React.memo for optimization!",
                        author: { username: "react_dev" },
                        created_at: "2025-01-19T11:00:00Z"
                    }
                ],
                like_count: 24,
                dislike_count: 2
            }
        }
        const response = await fetch('/post/create', {
            method: 'POST',
            body: JSON.stringify({ content: this.#content, categories: this.#categories })
        })
        const result = await response.json()
        return result;
    }

    async getPosts(start, end, mock = true) {
        if (mock) {
            return [
                {
                    id: "550e8400-e29b-41d4-a716-446655440000",
                    content: "Just finished building my first React app! The learning curve was steep but totally worth it.",
                    user_id: "550e8400-e29b-41d4-a716-446655440001",
                    created_at: "2025-01-19T10:30:00Z",
                    author: {
                        id: "550e8400-e29b-41d4-a716-446655440001",
                        username: "john_doe",
                        email: "john@example.com"
                    },
                    categories: [
                        { id: 1, name: "Technology" },
                        { id: 2, name: "General" }
                    ],
                    comments: [
                        {
                            id: "550e8400-e29b-41d4-a716-446655440002",
                            content: "Try using React.memo for optimization!",
                            author: { username: "react_dev" },
                            created_at: "2025-01-19T11:00:00Z"
                        }
                    ],
                    like_count: 24,
                    dislike_count: 2
                }
            ];
        }

        const response = await fetch(`/posts?start=${start}&end=${end}`);
        return await response.json();
    }

    async getPostsByFilter(categoriesFilter, postsFilter) {
        const response = await fetch(`/post/filter?category-filter=${categoriesFilter}&postFilter=${postsFilter}`)
        return await response.json()
    }
}
