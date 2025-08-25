export class Post {
    constructor() {
    }

    async createPost(content, categories) {
        try {
            const response = await fetch('/post/create', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ content: content, categories: categories })
            })

            if (response.status === 401) {
                throw new Error("UNAUTHORIZED")
            }

            if (!response.ok) {
                throw new Error(`${response.statusText}`);
            }
            const result = await response.json()
            return result;
        } catch (e) {
            throw new Error(e);
        }
    }

    async getPosts(start, end) {
        try {
            const response = await fetch(`/posts?start=${start}&end=${end}`, {
                method: 'GET'
            }
            );
            return await response.json();
        } catch (e) {
            throw new Error(e);
        }
    }

    async getPostsByFilter(categoriesFilter, postsFilter) {
        const params = new URLSearchParams()
        categoriesFilter.forEach(category => params.append('category-filter', category));
        try {
            const response = await fetch(`/post/filter?category-filter=${params}&postFilter=${postsFilter}`, {
                method: 'GET',
                headers: { 'content-type': 'application/json' }
            })
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }

    async reactToPost(postId, reaction) {
        try {
            const response = await fetch(`/post/reaction?reaction=${reaction}&postId=${postId}`, {
                method: 'PATCH',
                headers: { 'content-type': 'application/json' },
            })
            if (response.status === 401) {
                throw new Error("UNAUTHORIZED")
            }
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }

    async getPostComments(postId) {
        try {
            const response = await fetch(`/post/comments/?postId=${postId}`, {
                method: 'GET',
                headers: { 'content-type': 'application/json' },
            })
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }

    // async commentPost(postId, content) {
    //     try {
    //         const response = await fetch('/post/create', {
    //             method: 'POST',
    //             headers: { 'content-type': 'application/json' },
    //             body: JSON.stringify({ postId: postId, content: content })
    //         })
    //         return await response.json()
    //     } catch (e) {
    //         throw new Error(e)
    //     }
    // }

    async login(userName, password) {
        try {
            const response = await fetch('/login', {
                method: 'POST',
                body: JSON.stringify({ user_name: userName, password: password }),
                headers: { 'content-type': 'application/json' },
            })
            return await response.json()
        } catch (e) {
            throw new Error("Failed to login:", err)
        }
    }

    async signup(userData) {
        try {
            const response = await fetch(`/signup`, {
                method: 'POST',
                body: JSON.stringify(userData),
                headers: { 'content-type': 'application/json' },
            })
            return await response.json()
        } catch (e) {
            throw new Error("Failed to signup:", e)
        }
    }
}
