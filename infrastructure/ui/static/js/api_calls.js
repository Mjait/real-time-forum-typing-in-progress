import { Friend } from './friend.js'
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
                method: 'GET',
                headers: { 'content-type': 'application/json' }
            })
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

    async reactToComment(commentId, reaction) {
        try {
            const response = await fetch(`/comment/reaction?reaction=${reaction}&commentId=${commentId}`, {
                method: 'PATCH',
                headers: { 'content-type': 'application/json' }
            })

            if (response.status === 401) {
                throw new Error("UNAUTHORIZED")
            }
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }

    async getPostComments(postId, start, end) {
        try {
            const response = await fetch(`/post/comments?postId=${postId}&start=${start}&end=${end}`, {
                method: 'GET',
                headers: { 'content-type': 'application/json' },
            })
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }

    async fetchFriends() {
        const f = new Friend()
        try {
            const friends = await f.getAllFriends()
            friends.forEach(friend => {
                modals.displayFriend(friend)
            })
        } catch (e) {
            if (e.message.includes("UNAUTHORIZED")) {
                modals.showLoginModal()
                return
            }
        }
    }

    async createComment(postId, content) {
        try {
            const response = await fetch('/comment/create', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ postId: postId, content: content })
            })
            if (response.status === 401) {
                throw new Error("UNAUTHORIZED")
            }
            if (response.status === 429) {
                throw new Error("Too many requests")
            }
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }

    async login(userName, password) {
        try {
            const response = await fetch('/login', {
                method: 'POST',
                body: JSON.stringify({ nickName: userName, password: password }),
                headers: { 'content-type': 'application/json' },
            })
            window.location.reload();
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

    async logout() {
        try {
            const response = await fetch(`/logout`, {
                method: 'POST',
                headers: { 'content-type': 'appplication/json' },
            })
            window.location.reload();
            return await response.json()
        } catch (error) {
            throw new Error(error);

        }
    }

    async checkAuthStatus() {
        try {
            const response = await fetch('/auth/status', {
                method: 'POST',
                headers: { 'content-type': 'appplication/json' },
            })
            return await response.json()
        } catch (error) {
            throw new Error(error);

        }
    }
}
