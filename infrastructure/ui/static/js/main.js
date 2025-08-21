import { Friend } from './friend.js'
import { Post } from './post.js'

document.addEventListener('DOMContentLoaded', () => {
    const cancelCreatePost = document.querySelector('.cancel-create-Post')
    const createToggle = document.querySelector('.create-post-toggle')
    let post = new Post();
    let START = 1
    let END = 15
    const throttleDelay = 2500

    // fetch posts from the api for the feed
    fetchPosts(START, END)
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

        try {
            const result = await post.getPostsByFilter(categoriesFilter, postsFilter)
            if (result == null) {
                showNotification('No Posts Available', 'No Posts')
                return
            }
            const feed = document.querySelector('.posts-container')
            feed.innerHTML = ``
            result.forEach(post => {
                addPostToFeed(post)
            })
        } catch (e) {
            console.log(e);
            showNotification(e)
        }
    })

    // create new post
    document.querySelector('.create-form').addEventListener('submit', async (e) => {
        e.preventDefault()
        const formData = new FormData(e.target)
        const categories = formData.getAll('categories')
        let postContent = formData.get('content')
        if (categories.length == 0) {
            showNotification('Please Pick At Least One Category For Your Post.')
            return
        }
        postContent = postContent.trim()
        if (postContent.length == 0) {
            showNotification('Post Can\'t Be Empty.')
            return
        }

        try {
            const result = await post.createPost(postContent, categories)
            addPostToFeed(result, true)
        } catch (e) {
            if (e.message.includes("UNAUTHORIZED")) {
                showLoginModal()
                return
            }
            showNotification(e, 'Post Failed')
            return
        }
        showNotification('Post was successfuly created', 'successfuly')
    })

    function toggleCreateForm() {
        const form = document.querySelector('.create-form')
        form.classList.toggle('active')
    }

    async function fetchPosts(start, end) {
        try {
            const posts = await post.getPosts(start, end)
            posts.forEach(post => {
                addPostToFeed(post)
            });
        } catch (e) {
            console.error(e)
        }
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
            if (e.message.includes("UNAUTHORIZED")) {
                showLoginModal()
                return
            }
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

        let user_name = post.user_name
        if (post.user_name == undefined || post.user_name == '') {
            user_name = post.author.user_name
        }

        const header = document.createElement('div')
        header.className = 'post-header'
        header.innerHTML = `<span class="post-author">F/${user_name}</span><span>•</span><span class="post-time">${date}</span>`

        const text = document.createElement('div')
        text.className = 'post-text'
        text.textContent = post.content

        const footer = document.createElement('div')
        footer.className = 'post-footer'
        const categories = document.createElement('div')
        categories.className = 'post-categories'
        post.categories.forEach(category => {
            categories.innerHTML += `<span class="category-badge">${category}</span>`
        })

        const actions = document.createElement('div')
        actions.className = 'post-actions'
        // dislike btn
        const upvoteBtn = document.createElement('button')
        upvoteBtn.className = 'action-btn upvote'
        upvoteBtn.dataset.action = 'like'
        upvoteBtn.dataset.postId = post.id
        upvoteBtn.innerHTML = `<span>↑</span><span class="count">0</span>`
        // like btn
        const downvoteBtn = document.createElement('button')
        downvoteBtn.className = 'action-btn downvote'
        downvoteBtn.dataset.action = 'dislike'
        downvoteBtn.dataset.postId = post.id
        downvoteBtn.innerHTML = `<span>↓</span><span class="count">0</span>`
        // comments btn
        const commentsBtn = document.createElement('button')
        commentsBtn.className = 'action-btn comment-toggle'
        commentsBtn.innerHTML = `<span>💬</span><span class="count">0</span>`
        commentsBtn.dataset.action = 'comments'
        commentsBtn.dataset.postId = post.id

        actions.append(upvoteBtn, downvoteBtn, commentsBtn)

        addEventListeners([upvoteBtn, downvoteBtn, commentsBtn])

        footer.append(actions, categories)

        postContent.append(header, text, footer)
        postCard.append(postContent)

        document.addEventListener('click', () => {

        })

        if (newPost) {
            document.querySelector('.posts-container').prepend(postCard)
        } else {
            document.querySelector('.posts-container').append(postCard)
        }
    }

    function showLoginModal() {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        const container = document.createElement('div');
        container.className = 'login-container';

        const logoSection = document.createElement('div');
        logoSection.className = 'logo-section';

        const logo = document.createElement('div');
        logo.className = 'logo';
        logo.textContent = 'Foroom';

        const subtitle = document.createElement('div');
        subtitle.className = 'subtitle';
        subtitle.textContent = 'Please log in to continue';

        logoSection.append(logo, subtitle);

        const form = document.createElement('form');
        form.id = 'login-form';

        const emailGroup = document.createElement('div');
        emailGroup.className = 'form-group';

        const emailLabel = document.createElement('label');
        emailLabel.className = 'form-label';
        emailLabel.textContent = 'Email';

        const emailInput = document.createElement('input');
        emailInput.type = 'email';
        emailInput.name = 'email';
        emailInput.className = 'form-input';
        emailInput.required = true;

        emailGroup.append(emailLabel, emailInput);

        const passwordGroup = document.createElement('div');
        passwordGroup.className = 'form-group';

        const passwordLabel = document.createElement('label');
        passwordLabel.className = 'form-label';
        passwordLabel.textContent = 'Password';

        const passwordInput = document.createElement('input');
        passwordInput.type = 'password';
        passwordInput.name = 'password';
        passwordInput.className = 'form-input';
        passwordInput.required = true;

        passwordGroup.append(passwordLabel, passwordInput);

        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'login-btn';
        submitBtn.textContent = 'Sign In';

        const authLinks = document.createElement('div');
        authLinks.className = 'auth-links';

        const signupText = document.createTextNode("Don't have an account? ");
        const signupLink = document.createElement('a');
        signupLink.href = '/signup';
        signupLink.textContent = 'Sign up here';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'close-modal';
        cancelBtn.textContent = 'Cancel';

        authLinks.append(signupText, signupLink, document.createElement('br'), cancelBtn);

        // Assemble
        form.append(emailGroup, passwordGroup, submitBtn, authLinks);
        container.append(logoSection, form);
        overlay.appendChild(container);

        document.body.appendChild(overlay);

        cancelBtn.addEventListener('click', () => overlay.remove());
        form.addEventListener('submit', handleLogin);
    }

    function showNotification(message, title) {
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

    function addEventListeners(elements) {
        for (let index = 0; index < elements.length; index++) {
            const element = elements[index];
            element.addEventListener('click', () => {
                switch (element.dataset.action) {
                    case 'like':
                        try {
                            post.reactToPost(element.dataset.postId, 'like')
                        } catch (e) {
                            if (e.message.includes('UNAUTHORIZED')) {
                                showLoginModal()
                            }
                        }
                        break;
                    case 'dislike':
                        try {
                            post.reactToPost(element.dataset.postId, 'dislike')
                        } catch (e) {
                            if (e.message.includes('UNAUTHORIZED')) {
                                showLoginModal()
                            }
                        }
                        break;
                    case 'comments':
                        try {
                            post.getPostComments(element.dataset.postId)
                        } catch (e) {
                            if (e.message.includes('UNAUTHORIZED')) {
                                showLoginModal()
                            }
                        }
                        break;
                }
            })
        }
    }

    function throttleFetch(func) {
        let canCall = true
        return function (...args) {
            if (!canCall) return
            START += 15
            END += 15
            canCall = false
            func(...args)
            setTimeout(() => {
                canCall = true
                console.log(...args)
            }, throttleDelay)
        }
    }

    const throttledFetch = throttleFetch(fetchPosts)

    window.addEventListener('scroll', () => {
        throttledFetch(START, END)
    })
})