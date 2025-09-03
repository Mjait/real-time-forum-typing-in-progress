import { Post } from "./api_calls.js"
import { socket, WS_EVENTS } from "./socket.js"
import { throttle } from "./utils.js"

let start = 1
const messagesPagination = 10

export class Modals {
    constructor() {
    }

    removeFriend(friendId) {
        const friendContainer = document.querySelector(`[data-userId="${friendId}"]`)

        if (friendContainer) {
            friendContainer.remove()
        }
    }

    displayFriend(friend) {
        const friendsContainer = document.querySelector('.friends-container')

        const friendItem = document.createElement('div')
        friendItem.className = 'friend-item'
        friendItem.dataset.userId = friend.user_id

        const friendAvatar = document.createElement('div')
        friendAvatar.className = 'friend-avatar'
        friendAvatar.textContent = friend.nickname.substring(0, 2).toUpperCase()

        const friendInfo = document.createElement('div')
        friendInfo.className = 'friend-info'

        const friendName = document.createElement('span')
        friendName.className = 'friend-name'
        friendName.textContent = friend.nickname

        const friendStatus = document.createElement('span')
        friendStatus.className = `friend-status ${friend.is_connected}`
        friendStatus.textContent = friend.is_connected ? 'Online' : 'Offline'

        const messageIndicator = document.createElement('div')
        messageIndicator.className = 'message-indicator'

        friendInfo.append(friendName, friendStatus)
        friendItem.append(friendAvatar, friendInfo, messageIndicator)
        friendsContainer.appendChild(friendItem)

        friendItem.addEventListener('click', async () => {
            try {
                const conversation = await Post.fetchMessages(friend.user_id, 1)
                this.showConversationModal(friend.user_id, friend.nickname, conversation)

                const messagesList = document.querySelector('.modal-messages-list')
                messagesList.innerHTML = ''
                conversation.forEach((message) => {
                    this.showMessage(message)
                })
            } catch (e) {
                console.error('Error fetching conversation:', e)
            }
        });
    }

    showConversationModal(friendId, friendUsername) {
        const friendContainer = document.querySelector(`[data-userId="${friendId}"]`)
        if (friendContainer) {
            friendContainer.querySelector('.message-indicator').style.display = 'none'
        }

        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        const container = document.createElement('div');
        container.className = 'conversation-modal';
        container.dataset.userId = friendId

        // Header
        const header = document.createElement('div');
        header.className = 'modal-header';

        const title = document.createElement('h3');
        title.textContent = `${friendUsername}`;

        const closeBtn = document.createElement('button');
        closeBtn.className = 'modal-close';
        closeBtn.textContent = '×';
        closeBtn.onclick = () => overlay.remove();

        header.append(title, closeBtn);

        // Messages list
        const messagesList = document.createElement('div');
        messagesList.className = 'modal-messages-list';

        // Message form
        const messageForm = document.createElement('form');
        messageForm.className = 'modal-message-form';

        const textarea = document.createElement('textarea');
        textarea.placeholder = 'Type a message...';
        textarea.className = 'form-input';
        textarea.rows = 2;

        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'btn send-message';
        submitBtn.textContent = 'Send'

        messagesList.addEventListener('scroll', () => this.throttledLoadMore(messagesList, friendId))

        messageForm.append(textarea, submitBtn);
        container.append(header, messagesList, messageForm);
        overlay.appendChild(container);
        document.body.appendChild(overlay);

        messageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const content = textarea.value.trim();

            if (!content) {
                this.showNotification('Message cannot be empty.', 'Validation Error');
                return;
            }

            if (content.length > 256) {
                this.showNotification('Message cannot exceed 256 characters.', 'Validation Error');
                return;
            }

            try {
                const newMessage = {
                    content: content,
                    to_userId: friendId,
                    send_at: new Date().toISOString(),
                };

                socket.emit(WS_EVENTS.friendMessage, newMessage);

                const messageElement = this.showMessage(newMessage, true);
                messagesList.appendChild(messageElement);
                messagesList.scrollTop = messagesList.scrollHeight;
                textarea.value = ''
            } catch (error) {
                this.showNotification(error.message, 'Message Failed');
            }
        });
    }

    throttledLoadMore = throttle(async (element, friendId) => {
        try {
            const scrollTop = element.scrollTop;

            if (scrollTop <= 100) {
                await Post.fetchMessages(friendId, start)
                start += messagesPagination
            }
        } catch (e) {
            console.error('Error loading more messages:', e)
        }
    }, 500);

    showMessage(message, isMyMessage = false, isFetched = false) {
        const conversationModal = document.querySelector('.conversation-modal');
        if (!conversationModal) {
            this.messageNotification(message.from_userId)
            return
        }

        if (!isMyMessage && message.from_userId && message.from_userId != conversationModal.dataset.userId) {
            return
        }

        const friendId = conversationModal.dataset.userId;

        const messageItem = document.createElement('div');
        messageItem.className = `message-item ${message.from_userId === friendId ? 'received' : 'sent'}`;

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = message.content;

        const messageTime = document.createElement('div');
        messageTime.className = 'message-time';
        messageTime.textContent = new Date(message.send_at).toLocaleString();

        messageContent.appendChild(messageTime);
        messageItem.appendChild(messageContent);
        const messagesList = document.querySelector(".modal-messages-list")

        if (isFetched) {
            messagesList.prepend(messageItem);
        } else {
            messagesList.append(messageItem);
        }

        return messageItem;
    }

    messageNotification(userId) {
        const friendContainer = document.querySelector(`[data-userId="${userId}"]`)
        if (friendContainer) {
            friendContainer.querySelector('.message-indicator').style.display = 'block'
        }
    }

    addPostToFeed(post, newPost = false) {
        const postCard = document.createElement('div')
        postCard.className = 'post-card'
        postCard.dataset.postId = post.id

        const postContent = document.createElement('div')
        postContent.className = 'post-content'

        const nickname = post.nickName || post.author?.nickName || 'Anonymous'
        const date = new Date(post.created_at).toDateString()

        const header = document.createElement('div')
        header.className = 'post-header'
        header.innerHTML = `<span class="post-author">F/${nickname}</span><span>•</span><span class="post-time">${date}</span>`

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

        const upvoteBtn = document.createElement('button')
        upvoteBtn.className = 'action-btn upvote'
        upvoteBtn.dataset.action = 'like'
        upvoteBtn.dataset.postId = post.id
        upvoteBtn.innerHTML = `<span>↑</span><span class="count">${post.like_count || 0}</span>`

        const downvoteBtn = document.createElement('button')
        downvoteBtn.className = 'action-btn downvote'
        downvoteBtn.dataset.action = 'dislike'
        downvoteBtn.dataset.postId = post.id
        downvoteBtn.innerHTML = `<span>↓</span><span class="count">${post.dislike_count || 0}</span>`

        const commentsBtn = document.createElement('button')
        commentsBtn.className = 'action-btn comment-toggle'
        commentsBtn.innerHTML = `<span>💬</span><span class="count">${post.comments_count || 0}</span>`
        commentsBtn.dataset.action = 'comments'
        commentsBtn.dataset.postId = post.id

        actions.append(upvoteBtn, downvoteBtn, commentsBtn)

        this.addEventListeners([upvoteBtn, downvoteBtn, commentsBtn])

        footer.append(actions, categories)
        postContent.append(header, text, footer)
        postCard.append(postContent)

        const postsContainer = document.querySelector('.posts-container')
        if (newPost) {
            postsContainer.prepend(postCard)
        } else {
            postsContainer.append(postCard)
        }
    }

    showLoginModal() {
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
        signupLink.textContent = 'Sign up here';
        signupLink.className = 'signup-link'
        signupLink.onclick = () => {
            overlay.remove()
            this.showSignupModal()
        }

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'close-modal';
        cancelBtn.textContent = 'Cancel';

        authLinks.append(signupText, signupLink, document.createElement('br'), cancelBtn);

        form.append(emailGroup, passwordGroup, submitBtn, authLinks);
        container.append(logoSection, form);
        overlay.appendChild(container);

        document.body.appendChild(overlay);

        cancelBtn.addEventListener('click', () => overlay.remove());
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = emailInput.value.trim();
            const password = passwordInput.value.trim();

            if (!email) {
                this.showNotification('Email cannot be empty.', 'Login Error');
                return;
            }

            if (!password) {
                this.showNotification('Password cannot be empty.', 'Login Error');
                return;
            }

            try {
                await Post.login(email, password)
                overlay.remove()
            } catch (e) {
                this.showNotification('Failed To Login', 'Login')
            }
        });
    }

    showNotification(message, title) {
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

    showSignupModal() {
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
        subtitle.textContent = 'Join our community';

        logoSection.append(logo, subtitle);

        const form = document.createElement('form');
        form.id = 'signup-form';

        const createFormGroup = (label, type, name, required = true) => {
            const group = document.createElement('div');
            group.className = 'form-group';

            const labelEl = document.createElement('label');
            labelEl.className = 'form-label';
            labelEl.textContent = label;

            const input = type === 'select' ? document.createElement('select') : document.createElement('input');
            if (type !== 'select') input.type = type;
            input.name = name;
            input.className = 'form-input';
            input.required = required;

            group.append(labelEl, input);
            return { group, input };
        };

        const nickname = createFormGroup('Nickname', 'text', 'nickname');
        const firstName = createFormGroup('First Name', 'text', 'firstName');
        const lastName = createFormGroup('Last Name', 'text', 'lastName');
        const age = createFormGroup('Age', 'number', 'age');
        const email = createFormGroup('E-mail', 'email', 'email');
        const password = createFormGroup('Password', 'password', 'password');

        const genderGroup = document.createElement('div');
        genderGroup.className = 'form-group';
        const genderLabel = document.createElement('label');
        genderLabel.className = 'form-label';
        genderLabel.textContent = 'Gender';
        const genderSelect = document.createElement('select');
        genderSelect.name = 'gender';
        genderSelect.className = 'form-input';
        genderSelect.required = true;

        ['Select Gender', 'Male', 'Female'].forEach((option, i) => {
            const opt = document.createElement('option');
            opt.value = i === 0 ? '' : option.toLowerCase();
            opt.textContent = option;
            if (i === 0) opt.disabled = true;
            genderSelect.appendChild(opt);
        });

        genderGroup.append(genderLabel, genderSelect);

        const formGrid = document.createElement('div');
        formGrid.className = 'form-grid';

        formGrid.append(
            nickname.group,
            firstName.group,
            lastName.group,
            age.group,
            genderGroup
        );

        email.group.className += ' full-width';
        password.group.className += ' full-width';

        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'login-btn';
        submitBtn.textContent = 'Sign Up';

        const authLinks = document.createElement('div');
        authLinks.className = 'auth-links';

        const loginText = document.createTextNode("Already have an account? ");
        const loginLink = document.createElement('a');
        loginLink.textContent = 'Login here';
        loginLink.className = 'login-link'
        loginLink.onclick = () => {
            overlay.remove();
            this.showLoginModal();
        };

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'close-modal';
        cancelBtn.textContent = 'Cancel';

        authLinks.append(loginText, loginLink, document.createElement('br'), cancelBtn);

        form.append(
            formGrid,
            email.group,
            password.group,
            submitBtn,
            authLinks
        );

        container.append(logoSection, form);
        overlay.appendChild(container);
        document.body.appendChild(overlay);

        cancelBtn.addEventListener('click', () => overlay.remove());
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const nick = nickname.input.value.trim();
            const fName = firstName.input.value.trim();
            const lName = lastName.input.value.trim();
            const userAge = age.input.value.trim();
            const gender = genderSelect.value;
            const userEmail = email.input.value.trim();
            const userPassword = password.input.value.trim();

            if (!nick) {
                this.showNotification('Nickname cannot be empty.', 'Signup Error');
                return;
            }

            if (!fName) {
                this.showNotification('First Name cannot be empty.', 'Signup Error');
                return;
            }

            if (!lName) {
                this.showNotification('Last Name cannot be empty.', 'Signup Error');
                return;
            }

            if (!userAge || parseInt(userAge) <= 0) {
                this.showNotification('Please enter a valid age.', 'Signup Error');
                return;
            }

            if (!gender) {
                this.showNotification('Please select a gender.', 'Signup Error');
                return;
            }

            if (!userEmail) {
                this.showNotification('Email cannot be empty.', 'Signup Error');
                return;
            }

            const emailPattern = /^[a-zA-Z0-9._]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            if (!emailPattern.test(userEmail)) {
                this.showNotification('Please enter a valid email address.', 'Signup Error');
                return;
            }

            if (!userPassword) {
                this.showNotification('Password cannot be empty.', 'Signup Error');
                return;
            }

            if (userPassword.length < 6) {
                this.showNotification('Password must be at least 6 characters long.', 'Signup Error');
                return;
            }

            if (userPassword.length > 64) {
                this.showNotification('Password must be at max 64 characters long.', 'Signup Error');
                return;
            }

            try {
                await Post.signup({
                    nickName: nick,
                    firstName: fName,
                    lastName: lName,
                    age: userAge,
                    gender,
                    email: userEmail,
                    password: userPassword
                });
                this.showLoginModal();
                overlay.remove();
            } catch (err) {
                this.showNotification('Failed to create account', 'Signup Error');
            }
        });
    }

    showCommentsModal(postId) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        const container = document.createElement('div');
        container.className = 'comments-modal';

        const header = document.createElement('div');
        header.className = 'modal-header';

        const title = document.createElement('h3');
        title.textContent = 'Comments';

        const closeBtn = document.createElement('button');
        closeBtn.className = 'modal-close';
        closeBtn.textContent = '×';
        closeBtn.onclick = () => overlay.remove();

        header.append(title, closeBtn);

        const commentsList = document.createElement('div');
        commentsList.className = 'modal-comments-list';

        const commentForm = document.createElement('form');
        commentForm.className = 'modal-comment-form';

        const textarea = document.createElement('textarea');
        textarea.placeholder = 'Write a comment...';
        textarea.className = 'form-input';
        textarea.rows = 3;

        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'btn send-comment';
        submitBtn.textContent = 'Comment';

        commentForm.append(textarea, submitBtn);
        container.append(header, commentsList, commentForm);
        overlay.appendChild(container);
        document.body.appendChild(overlay);

        this.fetchComments(postId, commentsList);

        const throttledSubmit = throttle(async (e) => {
            e.preventDefault();
            const commentContent = textarea.value.trim();

            if (!commentContent || commentContent.length <= 12) {
                this.showNotification('Comment should have at least 12 characters', 'Comment Error');
                return;
            }

            try {
                const newComment = await Post.createComment(postId, commentContent);
                console.log(newComment)
                const commentDiv = this.createCommentElement(newComment);
                commentsList.prepend(commentDiv);
                textarea.value = '';
            } catch (error) {
                this.showNotification(error.message, 'Comments');
            }
        }, 2000);

        commentForm.addEventListener('submit', throttledSubmit);
    }

    createCommentElement(comment) {
        const commentDiv = document.createElement('div');
        commentDiv.className = 'modal-comment';

        const commentHeader = document.createElement('div');
        commentHeader.className = 'comment-header';
        commentHeader.innerHTML = `<span class="comment-author">F/${comment.author.nickName}</span><span>•</span><span>${new Date(comment.createdat).toDateString()}</span>`;

        const commentText = document.createElement('div');
        commentText.className = 'comment-text';
        commentText.textContent = comment.content;

        const commentActions = document.createElement('div');
        commentActions.className = 'comment-actions';

        const upvoteBtn = document.createElement('button');
        upvoteBtn.className = 'action-btn upvote';
        upvoteBtn.dataset.action = 'like';
        upvoteBtn.dataset.commentId = comment.id;
        upvoteBtn.innerHTML = `<span>↑</span><span class="count">${comment.like_count || 0}</span>`;

        const downvoteBtn = document.createElement('button');
        downvoteBtn.className = 'action-btn downvote';
        downvoteBtn.dataset.action = 'dislike';
        downvoteBtn.dataset.commentId = comment.id;
        downvoteBtn.innerHTML = `<span>↓</span><span class="count">${comment.dislike_count || 0}</span>`;

        commentActions.append(upvoteBtn, downvoteBtn);
        commentDiv.append(commentHeader, commentText, commentActions);

        this.addCommentEventListeners([upvoteBtn, downvoteBtn]);

        return commentDiv;
    }

    async fetchComments(postId, container, start = 1, end = 20) {
        if (start === 1) {
            container.innerHTML = '';
        }

        try {
            const comments = await Post.getPostComments(postId, start, end);

            comments.forEach(comment => {
                const commentDiv = this.createCommentElement(comment);
                container.appendChild(commentDiv);
            });

            this.setupCommentPagination(container, postId, end);
        } catch (error) {
            this.showNotification('No more comments', 'Error');
        }
    }

    addCommentEventListeners(elements) {
        const throttleReaction = throttle(async (element) => {
            try {
                const r = await Post.reactToComment(element.dataset.commentId, element.dataset.action);
                const comment = element.closest('.modal-comment');
                const likeSpan = comment.querySelector('.upvote .count');
                const dislikeSpan = comment.querySelector('.downvote .count');
                likeSpan.textContent = r.likes_number;
                dislikeSpan.textContent = r.dislikes_number;
            } catch (e) {
                if (e.message.includes('UNAUTHORIZED')) {
                    this.showLoginModal();
                }
            }
        }, 500)

        elements.forEach(element => {
            element.addEventListener('click', () => {
                throttleReaction(element)
            })
        })
    }

    setupCommentPagination(container, postId, cEnd) {
        let nextStart = cEnd + 1;
        let nextEnd = cEnd + 20

        const throttleLoad = throttle(async () => {
            await this.fetchComments(postId, container, nextStart, nextEnd)
            nextStart = nextEnd + 1
            nextEnd += 20
        }, 500)

        container.addEventListener('scroll', () => {
            if (container.scrollTop + container.clientHeight >= container.scrollHeight - 50) {
                throttleLoad();
            }
        })
    }

    addEventListeners(posts) {
        const handleReaction = async (post, reaction) => {
            try {
                const r = await Post.reactToPost(post.dataset.postId, reaction)
                const postCard = post.closest('.post-card');
                postCard.querySelector('.upvote .count').textContent = r.likes_number;
                postCard.querySelector('.downvote .count').textContent = r.dislikes_number;
            } catch (e) {
                if (e.message.includes('UNAUTHORIZED')) {
                    this.showLoginModal()
                } else {
                    console.error('Reaction error:', e)
                }
            }
        }

        const throttledReaction = throttle(handleReaction, 500)
        const handleComments = (post) => this.showCommentsModal(post.dataset.postId)

        const handlePostEvents = {
            like: (post) => throttledReaction(post, 'like'),
            dislike: (post) => throttledReaction(post, 'dislike'),
            comments: handleComments
        };

        posts.forEach(post => {
            post.addEventListener('click', () => {
                const callback = handlePostEvents[post.dataset.action];
                if (callback) {
                    callback(post)
                }
            });
        });
    }
}