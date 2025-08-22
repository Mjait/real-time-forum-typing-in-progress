import { Friend } from './friend.js'
import { Post } from './post.js'

document.addEventListener('DOMContentLoaded', () => {
    const cancelCreatePost = document.querySelector('.cancel-create-Post')
    const createToggle = document.querySelector('.create-post-toggle')

    // fetch some posts from the api for the feed
    fetchPosts(0, 15)
    fetchFriends()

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
        const p = new Post()

        try {
            const result = await p.getPostsByFilter(categoriesFilter, postsFilter)
            const feed = document.querySelector('.posts-container')
            console.log(result);
            
            feed.innerHTML = ``
            result.forEach(post => {
                addPostToFeed(post)
            })
        } catch (e) {
            showNotication(e)
        }
    })

    // create new post
    document.querySelector('.create-form').addEventListener('submit', async (e) => {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categories = formData.getAll('categories')
        let postContent = formData.get('content')
        if (categories.length == 0) {
            showNotication('Please pick atleast one category for your post.')
            return
        }
        postContent = postContent.trim()
        if (postContent.length == 0) {
            showNotication('Post can\'t be empty.')
            return
        }
        const post = new Post(postContent, categories)
        try {
            const result = await post.createPost()
            addPostToFeed(result, true)
        } catch (e) {
            showNotication(e, 'Post Failed')
            return
        }
        showNotication('Post was successfuly created', 'successfuly')
    })

    function toggleCreateForm() {
        const form = document.querySelector('.create-form')
        form.classList.toggle('active')
    }

    async function fetchPosts(start, end) {
        const p = new Post()
        const posts = await p.getPosts(start, end)
        posts.forEach(post => {
            addPostToFeed(post)
        });
    }

    async function fetchFriends() {
        const f = new Friend()
        try {
            const friends = await f.getAllFriends()
            friends.forEach(friend => {
                console.log(friend);

                displayFriend(friend)
            })
        } catch (e) {
            console.error(e)
        }
    }

    function displayFriend(friend) {
        const friendsContainer = document.querySelector('.friends-container')

        const friendItem = document.createElement('div')
        friendItem.className = 'friend-item'

        const friendAvatar = document.createElement('div')
        friendAvatar.className = 'friend-avatar'
        friendAvatar.textContent = friend.fullName.substring(0, 2).toUpperCase()

        const friendInfo = document.createElement('div')
        friendInfo.className = 'friend-info'

        const friendName = document.createElement('span')
        friendName.className = 'friend-name'
        friendName.textContent = friend.fullName

        const friendStatus = document.createElement('span')
        friendStatus.className = 'friend-status online'
        friendStatus.textContent = 'Online'

        friendInfo.append(friendName, friendStatus)
        friendItem.append(friendAvatar, friendInfo)
        friendsContainer.appendChild(friendItem)
    }

    function addPostToFeed(post, newPost = false) {
        const postCard = document.createElement('div')
        postCard.className = 'post-card'
        postCard.dataset.postId = post.id

        const postContent = document.createElement('div')
        postContent.className = 'post-content'

        const date = new Date(post.created_at).toDateString()

        const header = document.createElement('div')
        header.className = 'post-header'
        header.innerHTML = `<span class="post-author">u/${post.user_name}</span><span>•</span><span class="post-time">${date}</span>`

        const text = document.createElement('div')
        text.className = 'post-text'
        text.textContent = post.content

        const footer = document.createElement('div')
        footer.className = 'post-footer'
        const categories = document.createElement('div')
        categories.className = 'post-categories'
        post.categories.forEach(category => {
            categories.innerHTML += `<span class="category-badge">${category.name}</span>`
        })

        const actions = document.createElement('div')
        actions.className = 'post-actions'
        actions.innerHTML = `<button class="action-btn upvote" data-action="like"><span>↑</span><span class="count">0</span>
        <button class="action-btn downvote data-action="dislike"><span>↓</span><span class="count">0</span>
        <button class="action-btn comment-toggle"><span>💬</span><span class="count">0</span>`

        footer.append(actions, categories)

        postContent.append(header, text, footer)
        postCard.append(postContent)

        if (newPost) {
            document.querySelector('.posts-container').prepend(postCard)
        } else {
            document.querySelector('.posts-container').append(postCard)
        }
    }

    function showNotication(message, title) {
        const notification = document.querySelector('.notification');
        notification.style.display = 'flex'
        notification.innerHTML = `
            <div class="notification-icon">✕</div>
            <div class="notification-content">
                <div class="notification-title">${title}</div>
                <div class="notification-message">${message}</div>
            </div>
        `
        setTimeout(() => {
            notification.style.display = 'none';
        }, 2500);

    }
})