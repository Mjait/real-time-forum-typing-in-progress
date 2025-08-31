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

    async fetchConversation(friendId) {
        const mockConversation = {
            "messages": [
                {
                    "content": "Hey! How's your React project going?",
                    "from_userId": "123e4567-e89b-12d3-a456-426614174000",
                    "to_userId": "987fcdeb-51a2-43d7-9f12-123456789abc",
                    "send_at": "2025-08-29T08:30:00Z",
                    "type": "friend_message",
                    "Delivred": true
                },
                {
                    "content": "Pretty good! Just finished the authentication system. What about your game dev course?",
                    "from_userId": "987fcdeb-51a2-43d7-9f12-123456789abc",
                    "to_userId": "123e4567-e89b-12d3-a456-426614174000",
                    "send_at": "2025-08-29T08:35:00Z",
                    "type": "friend_message",
                    "Delivred": true
                },
                {
                    "content": "Amazing! Learning Unity physics. Want to collaborate on a small project?",
                    "from_userId": "123e4567-e89b-12d3-a456-426614174000",
                    "to_userId": "987fcdeb-51a2-43d7-9f12-123456789abc",
                    "send_at": "2025-08-29T09:15:00Z",
                    "type": "friend_message",
                    "Delivred": true
                },
                {
                    "content": "Absolutely! Let's discuss it over coffee tomorrow.",
                    "from_userId": "987fcdeb-51a2-43d7-9f12-123456789abc",
                    "to_userId": "123e4567-e89b-12d3-a456-426614174000",
                    "send_at": "2025-08-29T09:20:00Z",
                    "type": "friend_message",
                    "Delivred": true
                }
            ]
        }
        if (true) {
            return mockConversation
        }
        try {
            const response = await fetch(`/conversations/?friendId=${friendId}`, {
                method: 'GET',
                headers: { 'content-type': 'application/json' },
            })
            return await response.json()
        } catch (e) {
            throw new Error(e);
        }
    }

    async fetchFriends() {
        const f = new Friend()
        try {
            const friends = await f.getAllFriends()
            // this.connectToSocket()
            return friends
        } catch (e) {
            console.error('Error in fetchFriends:', e)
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

    connectToSocket(modals) {
        const wsUrl = 'ws://localhost:8080/ws'

        const socket = new WebSocket(wsUrl)
        window.Socket = socket

        socket.onmessage = function (event) {
            const data = JSON.parse(event.data)

            switch (data.type) {
                case 'friend_connected':
                    modals.displayFriend(data)
                    break;

                case 'friend_disconnected':
                    modals.removeFriend(data.userId)
                    break;

                case 'friend_message':
                    TODO:
                    console.log(data.content)
                    modals.showMessage(data);
                    modals.messageNotification(data.from_userId)
                    break;

                default:
                    break;
            }
        }
        socket.onclose = function () {
            console.log('WebSocket disconnected');
        };

        socket.onerror = function (error) {
            console.error('WebSocket error:', error);
        };
    }
}
