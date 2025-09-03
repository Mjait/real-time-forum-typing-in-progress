export class Friend {
    constructor() {

    }

    async getAllFriends() {
        try {
            const response = await fetch('/friends', {
                method: 'GET',
                headers: { 'content-type': 'application/json' },
            })
            if (response.status === 401) {
                throw new Error("UNAUTHORIZED")
            }
            return await response.json()
        } catch (error) {
            throw new Error("Failed to fetch friends:", error)
        }
    }
}