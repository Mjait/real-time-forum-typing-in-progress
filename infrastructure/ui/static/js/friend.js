export class Friend {
    constructor() {

    }

    async getAllFriends(isMock = true) {
        if (isMock) {
            return [
                { fullName: "Abdnour Boudchar", },
                { fullName: "Mohammed Mait" },
                { fullName: "Carl Jung" }
            ]
        }
        try {
            const response = fetch('/friends')
            return await response.json()
        } catch (error) {
            console.error('Failed to fetch friends:', error)
        }
    }
}