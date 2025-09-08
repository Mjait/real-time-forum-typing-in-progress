import { Post } from './api_calls.js'
import { Modals } from './modals.js'
import { WS_EVENTS, socket } from "./socket.js";
import { throttle, debounce } from './utils.js';
class ForumApp {
    constructor() {
        this.modals = new Modals();

        socket.on(WS_EVENTS.friendConnected, (data) => {
            this.modals.updateFriendStatus(data, true);
        })

        socket.on(WS_EVENTS.friendDisconnected, (data) => {
            this.modals.updateFriendStatus(data, false);
        })

        socket.on(WS_EVENTS.friendMessage, (data) => {
            this.modals.showMessage(data);
        })

        socket.on(WS_EVENTS.typingMessage, (data) => {
            this.modals.showTypingMessage(data);
        })

        this.pagination = { start: 1, end: 20, pageSize: 20 }
        this.state = { isFiltered: false, isAuthenticated: false, canFetchPosts: true, }
        this.initializeElements()
        this.bindEvents()
        this.loadInitialData()
    }

    initializeElements() {
        this.elements = {
            feed: document.querySelector('.posts-container'),
            cancelCreatePost: document.querySelector('.cancel-create-Post'),
            createToggle: document.querySelector('.create-post-toggle'),
            cancelFiltersBtn: document.querySelector('.btn.all-posts'),
            filterForm: document.querySelector('.filter-form'),
            createForm: document.querySelector('.create-form'),
            authButton: document.querySelector('#auth-toggle'),
            friendsSection: document.querySelector('.friends-container')
        }
    }

    bindEvents() {
        this.elements.cancelFiltersBtn.addEventListener('click', () => this.clearFilters())
        this.elements.createToggle.addEventListener('click', () => this.toggleCreateForm())
        this.elements.authButton.addEventListener('click', () => this.handleAuth())
        this.elements.cancelCreatePost.addEventListener('click', () => this.toggleCreateForm())
        this.elements.filterForm.addEventListener('submit', (e) => this.handleFilter(e))
        this.elements.createForm.addEventListener('submit', (e) => this.handleCreatePost(e))
        window.addEventListener('scroll', () => this.handleScroll())
    }

    handleAuth() {
        if (!this.state.isAuthenticated) {
            this.modals.showLoginModal()
        } else {
            Post.logout()
            window.location.reload();
        }
    }

    async loadInitialData() {

        this.elements.friendsSection.innerHTML = ''
        await this.updateAuthButton()
        this.throttledLoadMore()
        try {
            let onlineFriends = await Post.fetchFriends()
            onlineFriends = onlineFriends.sort((a, b) => {
                const dateA = new Date(a.last_message_time)
                const dateB = new Date(b.last_message_time)

                const isValidA = dateA.getFullYear() > 0
                const isValidB = dateB.getFullYear() > 0

                if (isValidA && isValidB) {
                    return dateB - dateA
                }

                if (isValidA && !isValidB) return -1
                if (!isValidA && isValidB) return 1

                return a.nickname.localeCompare(b.nickname)
            })
            onlineFriends.forEach((friend) => {
                this.modals.displayFriend(friend)
            })
        } catch (e) {
            if (e.message.includes("UNAUTHORIZED")) {
                this.modals.showNotification('Unable to load friends list. You need to login.', 'Load Friends')
            } else {
                this.modals.showNotification('Unable to load friends list. Please try again later.', 'Load Friends')
            }
        }
    }

    async updateAuthButton() {
        try {
            const authStatus = await Post.checkAuthStatus();
            this.elements.authButton.textContent = authStatus.authenticated ? 'Logout' : 'Login';
            this.state.isAuthenticated = authStatus.authenticated;
        } catch (error) {
            this.elements.authButton.textContent = 'Login';
            this.state.isAuthenticated = false;
        }
    }

    clearFilters() {
        if (!this.state.isFiltered) return
        const form = document.querySelector('.filter-form');
        const inputs = form.querySelectorAll('input[type="checkbox"], input[type="radio"]');

        inputs.forEach(input => {
            input.checked = false;
        });
        this.elements.feed.innerHTML = ''
        this.pagination = { start: 1, end: 20, pageSize: 20 }
        this.state.isFiltered = false
        this.loadInitialData()
    }

    async handleFilter(e) {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categoriesFilter = formData.getAll('category-filter')
        const postsFilter = formData.getAll('postFilter')

        if (categoriesFilter.length == 0 && postsFilter.length == 0) { return }

        try {
            const result = await Post.getPostsByFilter(categoriesFilter, postsFilter)
            if (!result || result.length === 0) {
                this.modals.showNotification('No Posts Available', 'No Posts')
                return
            }

            this.elements.feed.innerHTML = ''
            this.state.isFiltered = true
            result.forEach(postData => this.modals.addPostToFeed(postData))
        } catch (error) {
            this.modals.showNotification('Filter failed', 'Error')
        }
    }

    async handleCreatePost(e) {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categories = formData.getAll('categories')
        const postContent = formData.get('content')?.trim()

        if (!this.validatePostInput(categories, postContent)) return

        try {
            const result = await Post.createPost(postContent, categories)
            this.modals.addPostToFeed(result, true)
            this.modals.showNotification('Post created successfully', 'Success')
            e.target.reset()
        } catch (error) {
            if (error.message.includes("UNAUTHORIZED")) {
                this.modals.showLoginModal()
            } else {
                this.modals.showNotification('Post creation failed', 'Error')
            }
        }
    }

    validatePostInput(categories, content) {
        if (!categories.length) {
            this.modals.showNotification('Please select at least one category')
            return false
        }
        if (!content || content.length <= 24) {
            this.modals.showNotification('Post should contain at least 24 character')
            return false
        }
        return true
    }

    toggleCreateForm() {
        document.querySelector('.create-form').classList.toggle('active')
    }

    handleScroll() {
        if (this.state.isFiltered) return
        if (!this.state.isAuthenticated) return
        if ((window.innerHeight + window.scrollY >= document.body.offsetHeight - 300)) {
            this.throttledLoadMore()
        }
    }

    updatePagination() {
        this.pagination.start = this.pagination.end + 1
        this.pagination.end += this.pagination.pageSize
    }

    throttledLoadMore = throttle(async () => {
        try {
            if (this.state.canFetchPosts) {
                const posts = await Post.getPosts(this.pagination.start, this.pagination.end)
                posts == null ? this.state.canFetchPosts = false : this.state.canFetchPosts = true
                posts.forEach(p => this.modals.addPostToFeed(p))
            }
            this.updatePagination()
        } catch (error) {
            console.error('Failed to load more posts:', error)
        }
    }, 300)
}

document.addEventListener('DOMContentLoaded', () => new ForumApp())