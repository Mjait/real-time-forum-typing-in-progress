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
        const result = await p.getPostsByFilter(categoriesFilter, postsFilter)
        if (result.succes = true) {
            const feed = document.getElementById('posts-container')
            feed.innerHTML = ''
            result.forEach(post => {
                addPostToFeed(post)
            })
        }
    })

    // create new post
    document.querySelector('.create-form').addEventListener('submit', async (e) => {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categories = formData.getAll('categories')
        const postContent = formData.get('content')
        const post = new Post(postContent, categories)
        const result = await post.createPost()
        if (result.success = true) {
            addPostToFeed(result, true)
        }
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

        const header = document.createElement('div')
        header.className = 'post-header'
        header.innerHTML = `<span class="post-author">u/${post.author.username}</span><span>•</span><span class="post-time">${post.created_at}</span>`

        const text = document.createElement('div')
        text.className = 'post-text'
        text.textContent = post.content

        const footer = document.createElement('div')
        footer.className = 'post-footer'
        const categories = document.createElement('div')
        categories.className = 'post-categories'
        post.categories.forEach(c => {
            categories.innerHTML += `<span class="category-badge">${c.name}</span>`
        })

        const actions = document.createElement('div')
        actions.className = 'post-actions'
        actions.innerHTML = `<button class="action-btn upvote" data-action="like"><span>↑</span><span class="count">21</span>
        <button class="action-btn downvote data-action="dislike"><span>↓</span><span class="count">11</span>
        <button class="action-btn comment-toggle"><span>💬</span><span class="count">8</span>`

        footer.append(actions, categories)

        postContent.append(header, text, footer)
        postCard.append(postContent)

        if (newPost) {
            document.querySelector('.posts-container').prepend(postCard)
        } else {
            document.querySelector('.posts-container').append(postCard)
        }
    }
})