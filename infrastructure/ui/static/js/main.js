document.addEventListener('DOMContentLoaded', () => {
    const cancelCreatePost = document.querySelector('.cancel-create-Post')
    const filterPosts = document.querySelector('filter-posts')
    const textArea = document.getElementsByName('content')
    const createToggle = document.querySelector('.create-post-toggle')

    createToggle.addEventListener('click', () => {
        toggleCreateForm()
    })

    cancelCreatePost.addEventListener('click', () => {
        toggleCreateForm()
    })

    document.querySelector('form').addEventListener('submit', () => {
        const formData = new FormData(this)
        const catgeories = formData.getAll('categories')
        const postContent = formData.get('content')
        console.log(formData)
    })

    function toggleCreateForm() {
        const form = document.querySelector('.create-form')
        form.classList.toggle('active')
    }
})