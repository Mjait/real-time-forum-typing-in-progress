import { Post } from "./api_calls.js"
import { socket, WS_EVENTS } from "./socket.js"
import { throttle } from "./utils.js"

let startMessages = 0
const messagesPagination = 10

export class Modals {
    constructor() {
        this.state = { canFetchMessages: true, canFetchComments: true }
    }

    createMessageElement(message, isReceived, isPrepend = false) {
        const messageItem = document.createElement('div');
        messageItem.className = `message-item ${isReceived ? 'received' : 'sent'}`;

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = message.content;

        const messageTime = document.createElement('div');
        messageTime.className = 'message-time';
        messageTime.textContent = new Date(message.send_at).toLocaleString();

        messageContent.appendChild(messageTime);
        messageItem.appendChild(messageContent);

        const messagesList = document.querySelector('.modal-messages-list');
        if (isPrepend) {
            messagesList.prepend(messageItem);
        } else {
            messagesList.appendChild(messageItem);
        }
        messagesList.scrollTop = messagesList.scrollHeight
        return messageItem;
    }

    updateFriendStatus(friend, isConnected) {
        const friendContainer = document.querySelector('.friends-container')
        const existingFriend = friendContainer.querySelector(`[data-user-id="${friend.userId}"]`)
        if (existingFriend) {
            const statusElement = existingFriend.querySelector('.friend-status');
            statusElement.textContent = isConnected ? 'Online' : 'Offline';
            statusElement.style.color = isConnected ? '#46A758' : '#999';
            return true;
        } else {
            this.displayFriend(friend)
        }
        return false;
    }

    displayFriend(friend) {
        const friendsContainer = document.querySelector('.friends-container')
        const friendItem = document.createElement('div')
        friendItem.className = 'friend-item'
        friendItem.dataset.userId = friend.id

        friendItem.innerHTML = `
            <div class="friend-avatar">${friend.nickname.substring(0, 2).toUpperCase()}</div>
            <div class="friend-info">
                <span class="friend-name">${friend.nickname}</span>
                <span class="friend-status ${friend.is_connected}">${friend.is_connected ? 'Online' : 'Offline'}</span>
            </div>
            <div class="message-indicator"></div>
        `

        const status = friendItem.querySelector('.friend-status')
        status.textContent == 'Online' ? status.style.color = '#46A758' : status.textContent

        if (friend.has_new_message) { friendItem.querySelector('.message-indicator').style.display = 'block' }

        friendsContainer.appendChild(friendItem)

        friendItem.addEventListener('click', async () => {
            startMessages = 0
            this.state.canFetchMessages = true
            friendItem.querySelector('.message-indicator').style.display = 'none'
            try {
                const conversation = await Post.fetchMessages(friend.id, startMessages)
                this.showConversationModal(friend.id, friend.nickname)

                if (conversation) this.displayConversationMessages(conversation, friend.id)
                conversation ? startMessages += messagesPagination : this.state.canFetchMessages = false
            } catch (e) {
                console.error('Error fetching conversation:', e)
            }
        });
    }

    displayConversationMessages(messages, friendId) {
        const messagesList = document.querySelector('.modal-messages-list')
        messagesList.innerHTML = ''

        messages.forEach(message => {
            const isReceived = message.from_userId === friendId
            this.createMessageElement(message, isReceived, true)
        })

        messagesList.scrollTop = messagesList.scrollHeight
    }

    showConversationModal(friendId, friendUsername) {
        const friendContainer = document.querySelector(`[data-userId="${friendId}"]`)
        if (friendContainer) {
            friendContainer.querySelector('.message-indicator').style.display = 'none'
        }

        const overlay = document.createElement('div')
        overlay.className = 'modal-overlay'

        const container = document.createElement('div')
        container.className = 'conversation-modal'
        container.dataset.userId = friendId

        container.innerHTML = `
            <div class="modal-header">
                <h3>${friendUsername}</h3>
                <button class="modal-close">×</button>
            </div>
            <div class="modal-messages-list"></div>
            <div class="typing-indicator" style="display: none;">
                <span>${friendUsername} is typing...</span>
            </div>
            <form class="modal-message-form">
                <textarea placeholder="Type a message..." class="form-input" rows="2"></textarea>
                <button type="submit" class="btn send-message">Send</button>
            </form>
        `

        overlay.appendChild(container)
        document.body.appendChild(overlay)

        // Event listeners
        container.querySelector('.modal-close').onclick = () => overlay.remove()

        const messagesList = container.querySelector('.modal-messages-list')
        messagesList.addEventListener('scroll', () => this.throttledLoadMoreMessages(messagesList, friendId))

        const messageForm = container.querySelector('.modal-message-form')
        const textarea = messageForm.querySelector('textarea')

        textarea.addEventListener('input', () => {
            if (textarea.value.trim()) {
                this.debounceTyping(friendId)
            }
        })

        messageForm.addEventListener('submit', async (e) => {
            e.preventDefault()
            const content = textarea.value.trim()

            if (!content) {
                this.showNotification('Message cannot be empty.', 'Validation Error')
                return
            }

            if (content.length > 256) {
                this.showNotification('Message cannot exceed 256 characters.', 'Validation Error')
                return
            }

            try {
                const newMessage = {
                    content: content,
                    to_userId: friendId,
                    send_at: new Date().toISOString(),
                }

                socket.emit(WS_EVENTS.friendMessage, newMessage)
                this.createMessageElement(newMessage, false)
                messagesList.scrollTop = messagesList.scrollHeight
                textarea.value = ''

                const friendsContainer = document.querySelector('.friends-container')
                const friendItem = document.querySelector(`[data-user-id="${friendId}"]`)
                if (friendItem && friendsContainer) {
                    friendsContainer.prepend(friendItem)
                }
            } catch (error) {
                this.showNotification(error.message, 'Message Failed')
            }
        })
    }

    debounceTyping = throttle((id) => { socket.emit(WS_EVENTS.typingMessage, { to_userId: id }) }, 1000)

    throttledLoadMoreMessages = throttle(async (element, friendId) => {
        try {
            if (element.scrollTop <= 100 && this.state.canFetchMessages) {
                const messages = await Post.fetchMessages(friendId, startMessages)
                if (!messages) { this.state.canFetchMessages = false; return }
                messages.forEach(message => {
                    const isReceived = message.from_userId === friendId
                    this.createMessageElement(message, isReceived, true)
                })
                startMessages += messagesPagination
            }
        } catch (e) {
            console.error('Error loading more messages:', e)
        }
    }, 500)

    showTypingMessage(data) {
        const conversationModal = document.querySelector('.conversation-modal')
        if (!conversationModal || conversationModal.dataset.userId !== data.from_userId) {
            return
        }

        const typingIndicator = conversationModal.querySelector('.typing-indicator')
        if (typingIndicator) {
            typingIndicator.style.display = 'block'

            if (this.typingTimeout) clearTimeout(this.typingTimeout)

            this.typingTimeout = setTimeout(() => {
                typingIndicator.style.display = 'none'
            }, 2000)
        }
    }

    showMessage(message) {
        const conversationModal = document.querySelector('.conversation-modal')
        if (!conversationModal || message.from_userId != conversationModal.dataset.userId) {
            this.messageNotification(message.from_userId)

            const friendsContainer = document.querySelector('.friends-container')
            const friendItem = document.querySelector(`[data-user-id="${message.from_userId}"]`)
            if (friendItem && friendsContainer) {
                friendsContainer.prepend(friendItem)
            }
            return
        }

        const friendId = conversationModal.dataset.userId
        const isReceived = message.from_userId === friendId
        this.createMessageElement(message, isReceived)
    }

    messageNotification(userId) {
        const friendContainer = document.querySelector('.friends-container')
        const existingFriend = friendContainer.querySelector(`[data-user-id="${userId}"]`)
        if (existingFriend) {
            existingFriend.querySelector('.message-indicator').style.display = 'block'
        }
    }

    addPostToFeed(post, newPost = false) {
        const postCard = document.createElement('div')
        postCard.className = 'post-card'
        postCard.dataset.postId = post.id

        const nickname = post.nickName || post.author?.nickName || 'Anonymous'
        const date = new Date(post.created_at).toDateString()

        const categories = post.categories.map(cat => `<span class="category-badge">${cat}</span>`).join('')

        postCard.innerHTML = `
            <div class="post-content">
                <div class="post-header">
                    <span class="post-author">F/${nickname}</span>
                    <span>•</span>
                    <span class="post-time">${date}</span>
                </div>
                <div class="post-text">${post.content}</div>
                <div class="post-footer">
                    <div class="post-actions">
                        <button class="action-btn upvote" data-action="like" data-post-id="${post.id}">
                            <span>↑</span><span class="count">${post.like_count || 0}</span>
                        </button>
                        <button class="action-btn downvote" data-action="dislike" data-post-id="${post.id}">
                            <span>↓</span><span class="count">${post.dislike_count || 0}</span>
                        </button>
                        <button class="action-btn comment-toggle" data-action="comments" data-post-id="${post.id}">
                            <span>💬</span><span class="count">${post.comments_count || 0}</span>
                        </button>
                    </div>
                    <div class="post-categories">${categories}</div>
                </div>
            </div>
        `

        this.addEventListeners(postCard.querySelectorAll('.action-btn'))

        const postsContainer = document.querySelector('.posts-container')
        if (newPost) {
            postsContainer.prepend(postCard)
        } else {
            postsContainer.append(postCard)
        }
    }

    createFormGroup(label, type, name, required = true) {
        const group = document.createElement('div')
        group.className = 'form-group'

        const labelEl = document.createElement('label')
        labelEl.className = 'form-label'
        labelEl.textContent = label

        const input = type === 'select' ? document.createElement('select') : document.createElement('input')
        if (type !== 'select') input.type = type
        input.name = name
        input.className = 'form-input'
        input.required = required

        group.append(labelEl, input)
        return { group, input }
    }

    showAuthModal(isLogin = true) {
        const overlay = document.createElement('div')
        overlay.className = 'modal-overlay'

        const container = document.createElement('div')
        container.className = 'login-container'

        container.innerHTML = `
            <div class="logo-section">
                <div class="logo">Foroom</div>
                <div class="subtitle">${isLogin ? 'Please log in to continue' : 'Join our community'}</div>
            </div>
            <form id="${isLogin ? 'login' : 'signup'}-form"></form>
        `

        const form = container.querySelector('form')

        if (isLogin) {
            this.setupLoginForm(form, overlay)
        } else {
            this.setupSignupForm(form, overlay)
        }

        overlay.appendChild(container)
        document.body.appendChild(overlay)
    }

    showLoginModal() {
        this.showAuthModal(true)
    }

    showSignupModal() {
        this.showAuthModal(false)
    }

    setupLoginForm(form, overlay) {
        const email = this.createFormGroup('Email', 'email', 'email')
        const password = this.createFormGroup('Password', 'password', 'password')

        form.append(
            email.group,
            password.group,
            this.createSubmitButton('Sign In'),
            this.createAuthLinks(() => {
                overlay.remove()
                this.showSignupModal()
            }, "Don't have an account? ", 'Sign up here', true)
        )

        form.addEventListener('submit', async (e) => {
            e.preventDefault()

            const emailVal = email.input.value.trim()
            const passwordVal = password.input.value.trim()

            if (!emailVal) {
                this.showNotification('Email cannot be empty.', 'Login Error')
                return
            }

            if (!passwordVal) {
                this.showNotification('Password cannot be empty.', 'Login Error')
                return
            }

            try {
                await Post.login(emailVal, passwordVal)
                overlay.remove()
            } catch (e) {
                this.showNotification('Failed To Login', 'Login')
            }
        })
    }

    setupSignupForm(form, overlay) {
        const fields = {
            nickname: this.createFormGroup('Nickname', 'text', 'nickname'),
            firstName: this.createFormGroup('First Name', 'text', 'firstName'),
            lastName: this.createFormGroup('Last Name', 'text', 'lastName'),
            age: this.createFormGroup('Age', 'number', 'age'),
            email: this.createFormGroup('E-mail', 'email', 'email'),
            password: this.createFormGroup('Password', 'password', 'password')
        }

        const genderGroup = this.createFormGroup('Gender', 'select', 'gender')
        const genderSelect = genderGroup.input

            ;['Select Gender', 'Male', 'Female'].forEach((option, i) => {
                const opt = document.createElement('option')
                opt.value = i === 0 ? '' : option.toLowerCase()
                opt.textContent = option
                if (i === 0) opt.disabled = true
                genderSelect.appendChild(opt)
            })

        const formGrid = document.createElement('div')
        formGrid.className = 'form-grid'
        formGrid.append(
            fields.nickname.group,
            fields.firstName.group,
            fields.lastName.group,
            fields.age.group,
            genderGroup.group
        )

        fields.email.group.className += ' full-width'
        fields.password.group.className += ' full-width'

        form.append(
            formGrid,
            fields.email.group,
            fields.password.group,
            this.createSubmitButton('Sign Up'),
            this.createAuthLinks(() => {
                overlay.remove()
                this.showLoginModal()
            }, "Already have an account? ", 'Login here', false)
        )

        form.addEventListener('submit', async (e) => {
            e.preventDefault()

            const values = Object.fromEntries(
                Object.entries(fields).map(([key, field]) => [key, field.input.value.trim()])
            )
            values.gender = genderSelect.value

            const validationErrors = this.validateSignupForm(values)
            if (validationErrors.length > 0) {
                this.showNotification(validationErrors[0], 'Signup Error')
                return
            }

            try {
                await Post.signup({
                    nickName: values.nickname,
                    firstName: values.firstName,
                    lastName: values.lastName,
                    age: values.age,
                    gender: values.gender,
                    email: values.email,
                    password: values.password
                })
                this.showLoginModal()
                overlay.remove()
            } catch (err) {
                this.showNotification('Failed to create account', 'Signup Error')
            }
        })
    }

    validateSignupForm(values) {
        const errors = []

        if (!values.nickname) errors.push('Nickname cannot be empty.')
        if (!values.firstName) errors.push('First Name cannot be empty.')
        if (!values.lastName) errors.push('Last Name cannot be empty.')
        if (!values.age || parseInt(values.age) <= 0) errors.push('Please enter a valid age.')
        if (!values.gender) errors.push('Please select a gender.')
        if (!values.email) errors.push('Email cannot be empty.')

        const emailPattern = /^[a-zA-Z0-9._]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
        if (values.email && !emailPattern.test(values.email)) {
            errors.push('Please enter a valid email address.')
        }

        if (!values.password) errors.push('Password cannot be empty.')
        if (values.password && values.password.length < 6) {
            errors.push('Password must be at least 6 characters long.')
        }
        if (values.password && values.password.length > 64) {
            errors.push('Password must be at max 64 characters long.')
        }

        return errors
    }

    createSubmitButton(text) {
        const btn = document.createElement('button')
        btn.type = 'submit'
        btn.className = 'login-btn'
        btn.textContent = text
        return btn
    }

    createAuthLinks(switchAction, text, linkText, isCancel) {
        const authLinks = document.createElement('div')
        authLinks.className = 'auth-links'

        const textNode = document.createTextNode(text)
        const switchLink = document.createElement('a')
        switchLink.textContent = linkText
        switchLink.className = isCancel ? 'signup-link' : 'login-link'
        switchLink.onclick = switchAction

        const cancelBtn = document.createElement('button')
        cancelBtn.type = 'button'
        cancelBtn.className = 'close-modal'
        cancelBtn.textContent = 'Cancel'
        cancelBtn.addEventListener('click', () => document.querySelector('.modal-overlay').remove())

        authLinks.append(textNode, switchLink, document.createElement('br'), cancelBtn)
        return authLinks
    }

    showNotification(message, title) {
        const notification = document.querySelector('.notification')
        notification.style.display = 'flex'
        notification.innerHTML = `
            <div class="notification-icon">✕</div>
            <div class="notification-content">
                <div class="notification-title">${title}</div>
                <div class="notification-message">${message}</div>
            </div>
        `
        setTimeout(() => {
            notification.style.display = 'none'
        }, 2500)
    }

    showCommentsModal(postId) {
        this.state.canFetchComments = true
        const overlay = document.createElement('div')
        overlay.className = 'modal-overlay'

        const container = document.createElement('div')
        container.className = 'comments-modal'

        container.innerHTML = `
            <div class="modal-header">
                <h3>Comments</h3>
                <button class="modal-close">×</button>
            </div>
            <div class="modal-comments-list"></div>
            <form class="modal-comment-form">
                <textarea placeholder="Write a comment..." class="form-input" rows="3"></textarea>
                <button type="submit" class="btn send-comment">Comment</button>
            </form>
        `

        overlay.appendChild(container)
        document.body.appendChild(overlay)

        const commentsList = container.querySelector('.modal-comments-list')

        container.querySelector('.modal-close').onclick = () => overlay.remove()

        this.fetchComments(postId, commentsList)

        const throttledSubmit = throttle(async () => {
            const textarea = container.querySelector('textarea')
            const commentContent = textarea.value.trim()

            if (!commentContent || commentContent.length <= 12) {
                this.showNotification('Comment should have at least 12 characters', 'Comment Error')
                return
            }

            try {
                const newComment = await Post.createComment(postId, commentContent)
                const commentDiv = this.createCommentElement(newComment)
                commentsList.prepend(commentDiv)
                textarea.value = ''
            } catch (error) {
                this.showNotification(error.message, 'Comments')
            }
        }, 2000)

        container.querySelector('.modal-comment-form').addEventListener('submit', (e) => {
            e.preventDefault()
            throttledSubmit()
        })
    }

    createCommentElement(comment) {
        const commentDiv = document.createElement('div')
        commentDiv.className = 'modal-comment'

        commentDiv.innerHTML = `
            <div class="comment-header">
                <span class="comment-author">F/${comment.author.nickName}</span>
                <span>•</span>
                <span>${new Date(comment.createdat).toDateString()}</span>
            </div>
            <div class="comment-text">${comment.content}</div>
            <div class="comment-actions">
                <button class="action-btn upvote" data-action="like" data-comment-id="${comment.id}">
                    <span>↑</span><span class="count">${comment.like_count || 0}</span>
                </button>
                <button class="action-btn downvote" data-action="dislike" data-comment-id="${comment.id}">
                    <span>↓</span><span class="count">${comment.dislike_count || 0}</span>
                </button>
            </div>
        `

        this.addCommentEventListeners(commentDiv.querySelectorAll('.action-btn'))
        return commentDiv
    }

    async fetchComments(postId, container, start = 1, end = 20) {
        if (start === 1) {
            container.innerHTML = ''
        }

        try {
            const comments = await Post.getPostComments(postId, start, end)
            !comments ? this.state.canFetchComments = false :
                comments.forEach(comment => {
                    const commentDiv = this.createCommentElement(comment)
                    container.appendChild(commentDiv)
                })

            this.setupCommentPagination(container, postId, end)
        } catch (error) {
            this.showNotification('No more comments', 'Error')
        }
    }

    addCommentEventListeners(elements) {
        const throttleReaction = throttle(async (element) => {
            try {
                const r = await Post.reactToComment(element.dataset.commentId, element.dataset.action)
                const comment = element.closest('.modal-comment')
                comment.querySelector('.upvote .count').textContent = r.likes_number
                comment.querySelector('.downvote .count').textContent = r.dislikes_number
            } catch (e) {
                if (e.message.includes('UNAUTHORIZED')) {
                    this.showLoginModal()
                }
            }
        }, 500)

        elements.forEach(element => {
            element.addEventListener('click', () => throttleReaction(element))
        })
    }

    setupCommentPagination(container, postId, cEnd) {
        let nextStart = cEnd + 1
        let nextEnd = cEnd + 20

        const throttleLoad = throttle(async () => {
            await this.fetchComments(postId, container, nextStart, nextEnd)
            nextStart = nextEnd + 1
            nextEnd += 20
        }, 500)

        container.addEventListener('scroll', () => {
            if (this.state.canFetchComments && container.scrollTop + container.clientHeight >= container.scrollHeight - 50) {
                throttleLoad()
            }
        })
    }

    addEventListeners(posts) {
        const handleReaction = async (post, reaction) => {
            try {
                const r = await Post.reactToPost(post.dataset.postId, reaction)
                const postCard = post.closest('.post-card')
                postCard.querySelector('.upvote .count').textContent = r.likes_number
                postCard.querySelector('.downvote .count').textContent = r.dislikes_number
            } catch (e) {
                if (e.message.includes('UNAUTHORIZED')) {
                    this.showLoginModal()
                } else {
                    console.error('Reaction error:', e)
                }
            }
        }

        const throttledReaction = throttle(handleReaction, 500)
        const handleEvents = {
            like: (post) => throttledReaction(post, 'like'),
            dislike: (post) => throttledReaction(post, 'dislike'),
            comments: (post) => this.showCommentsModal(post.dataset.postId)
        }

        posts.forEach(post => {
            post.addEventListener('click', () => {
                const callback = handleEvents[post.dataset.action]
                if (callback) callback(post)
            })
        })
    }
}