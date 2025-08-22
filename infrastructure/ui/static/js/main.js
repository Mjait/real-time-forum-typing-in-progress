import { Friend } from './friend.js'
import { Post } from './post.js'

document.addEventListener('DOMContentLoaded', () => {
    const cancelCreatePost = document.querySelector('.cancel-create-Post')
    const createToggle = document.querySelector('.create-post-toggle')
    let post = new Post();
    let START = 1
    let END = 20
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
        console.log("IIII")
        try {
            const posts = await post.getPosts(start, end)
            posts.forEach(post => addPostToFeed(post));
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


        console.log(post);

        let user_name = post.user_name
        if (post.user_name == undefined || post.user_name == '') {
            user_name = post.author.user_name
        }
        const date = new Date(post.created_at).toDateString()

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
        signupLink.textContent = 'Sign up here';
        signupLink.className = 'signup-link'
        signupLink.onclick = () => {
            showSignupModal()
        }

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
        form.addEventListener('submit', async (e) => {
            e.preventDefault()
            try {
                await post.login(emailInput.value, passwordInput.value)
                overlay.remove()
            } catch (e) {
                showNotification('Failed To Login', 'Login')
            }
        });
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

    function showSignupModal() {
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

        // Helper function to create form groups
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

        // Gender dropdown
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
            showLoginModal();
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
            try {
                await post.signup({
                    nickname: nickname.input.value,
                    firstName: firstName.input.value,
                    lastName: lastName.input.value,
                    age: age.input.value,
                    gender: genderSelect.value,
                    email: email.input.value,
                    password: password.input.value
                });
                overlay.remove();
            } catch (e) {
                showNotification('Failed to create account', 'Signup Error');
            }
        });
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
            canCall = false
            func(...args)
            setTimeout(() => {
                canCall = true
            }, throttleDelay)
        }
    }

    const throttledFetch = throttleFetch(fetchPosts)

    window.addEventListener('scroll', () => {
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 300) {
            throttledFetch(START, END)
        }
    })
})