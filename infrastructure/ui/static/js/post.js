export class Post {
    constructor(content, selectedCategories) {
        this.content = content
        this.categories = selectedCategories
    }

    async createPost() {
        try {
            const response = await fetch('/post/create', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ content: this.content, categories: this.categories })
            })
            if (!response.ok) {
                throw new Error(`${response.statusText}`);
            }
            const result = await response.json()
            return result;
        } catch (e) {
            throw new Error(e);
        }
    }

    async getPosts(start, end) {
        const response = await fetch(`/posts?start=${start}&end=${end}`,
            {
                method: 'GET'
            }
        );
        return await response.json();
    }

    async getPostsByFilter(categoriesFilter, postsFilter) {
        try {
            const response = await fetch(`/post/filter?category-filter=${categoriesFilter}&postFilter=${postsFilter}`, {
                method: 'GET',
                headers: { 'content-type': 'application/json' }
            })
            return await response.json()
        } catch (e) {
            throw new Error(e)
        }
    }
}
