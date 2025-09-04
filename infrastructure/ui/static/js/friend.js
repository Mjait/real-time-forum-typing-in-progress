export class Friend {
    constructor() {

    }

    async getAllFriends() {
        return [
            {
                userId: "123e4567-e89b-12d3-a456-426614174000",
                username: "john_doe",
                fullName: "John Doe",
                status: "online"
            },
            {
                userId: "456e7890-e12b-34c5-d678-901234567890",
                username: "jane_smith",
                fullName: "Jane Smith",
                status: "online"
            },
            {
                userId: "789e0123-e45f-67g8-h901-234567890123",
                username: "mike_wilson",
                fullName: "Mike Wilson",
                status: "offline"
            }
        ];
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