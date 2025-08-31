import { Post } from './api_calls.js'
import { Modals } from './modals.js'
import { WS_EVENTS, socket } from "./socket.js";
class ForumApp {
    constructor() {
        console.log(socket);
        // Post = new Post() // api_ calls
        this.modals = new Modals();

        socket.on(WS_EVENTS.friendConnected, () => {
            this.modals.displayFriend(data);
        })

        socket.on(WS_EVENTS.friendDisconnected, () => {
            this.modals.removeFriend(data.userId)
        })

        socket.on(WS_EVENTS.friendMessage, (data) => {
            this.modals.showMessage(data, data.from_userId);
        })

        // Post.connectToSocket(this.modals);
        this.pagination = { start: 1, end: 20, pageSize: 20 }
        this.state = { isFiltered: false, isAuthenticated: false }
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
            const onlineFrineds = await Post.fetchFriends(this.modals)
            onlineFrineds.forEach((friend) => {
                this.modals.displayFriend(friend)
            })

        } catch (e) {
            this.modals.showNotification('Failed to load posts', 'Error')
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

    updatePagination() {
        this.pagination.start = this.pagination.end + 1
        this.pagination.end += this.pagination.pageSize
    }

    clearFilters() {
        if (!this.state.isFiltered) return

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
        if (!content) {
            this.modals.showNotification('Post cannot be empty')
            return false
        }
        return true
    }

    toggleCreateForm() {
        document.querySelector('.create-form').classList.toggle('active')
    }

    handleScroll() {
        if (this.state.isFiltered) return
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 300) {
            this.throttledLoadMore()
        }
    }

    throttledLoadMore = this.throttle(async () => {
        try {
            const posts = await Post.getPosts(this.pagination.start, this.pagination.end)
            posts.forEach(p => this.modals.addPostToFeed(p))
            this.updatePagination()
        } catch (error) {
            console.error('Failed to load more posts:', error)
        }
    }, 300)

    throttle(func, delay) {
        let canCall = true
        return (...args) => {
            if (!canCall) return
            canCall = false
            func(...args)
            setTimeout(() => {
                canCall = true
            }, delay);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => new ForumApp())