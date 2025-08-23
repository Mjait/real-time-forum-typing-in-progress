import { Friend } from './friend.js'
import { Post } from './api_calls.js'
import { Modals } from './modals.js'

document.addEventListener('DOMContentLoaded', () => {
    const feed = document.querySelector('.posts-container')
    const cancelCreatePost = document.querySelector('.cancel-create-Post')
    const createToggle = document.querySelector('.create-post-toggle')
    const cancelFiltersBtn = document.querySelector('.btn.all-posts')
    let post = new Post();
    let modals = new Modals(post)
    let START = 1
    let END = 20
    const throttleDelay = 2500
    let isFiltered = false

    fetchPosts(START, END)
    fetchFriends()

    cancelFiltersBtn.addEventListener('click', () => {
        fetchPosts(START = 1, END = 20)
        isFiltered = false
        feed.innerHTML = ``
    })

    createToggle.addEventListener('click', () => {
        toggleCreateForm()
    })

    cancelCreatePost.addEventListener('click', () => {
        toggleCreateForm()
    })

    // filter posts
    document.querySelector('.filter-form').addEventListener('submit', async (e) => {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categoriesFilter = formData.getAll('category-filter')
        const postsFilter = formData.getAll('postFilter')

        try {
            const result = await post.getPostsByFilter(categoriesFilter, postsFilter)
            if (result == null) {
                modals.showNotification('No Posts Available', 'No Posts')
                return
            }
            feed.innerHTML = ``
            result.forEach(post => {
                modals.addPostToFeed(post)
            })
            isFiltered = true
        } catch (e) {
            modals.showNotification(e)
        }
    })

    // create new post
    document.querySelector('.create-form').addEventListener('submit', async (e) => {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categories = formData.getAll('categories')
        let postContent = formData.get('content')
        if (categories.length == 0) {
            modals.showNotification('Please Pick At Least One Category For Your Post.')
            return
        }
        postContent = postContent.trim()
        if (postContent.length == 0) {
            modals.showNotification('Post Can\'t Be Empty.')
            return
        }

        try {
            const result = await post.createPost(postContent, categories)
            modals.addPostToFeed(result, true)
        } catch (e) {
            if (e.message.includes("UNAUTHORIZED")) {
                modals.showLoginModal()
                return
            }
            modals.showNotification(e, 'Post Failed')
            return
        }
        modals.showNotification('Post was successfuly created', 'successfuly')
    })

    function toggleCreateForm() {
        const form = document.querySelector('.create-form')
        form.classList.toggle('active')
    }

    async function fetchPosts(start, end) {
        try {
            const posts = await post.getPosts(start, end)
            posts.forEach(post => modals.addPostToFeed(post));
            START = end + 1
            END = end + 15
        } catch (e) {
            console.error(e)
        }
    }

    async function fetchFriends() {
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

    function throttleFetch(func) {
        let canCall = true
        return function (...args) {
            if (!canCall) return
            canCall = false
            func(...args)
            setTimeout(() => {
                canCall = true
            }, throttleDelay)
        }
    }

    const throttledFetch = throttleFetch(fetchPosts)

    window.addEventListener('scroll', () => {
        if (!isFiltered && (window.innerHeight + window.scrollY >= document.body.offsetHeight - 300)) {
            throttledFetch(START, END)
        }
    })
})