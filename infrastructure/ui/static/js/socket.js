const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
const wsUrl = isLocalhost ? 'ws://localhost:8080/ws' : 'ws://10.1.1.1:8080/ws'
export const WS_EVENTS = {
    friendConnected: "friend_connected",
    friendDisconnected: "friend_disconnected",
    friendMessage: "friend_message",
    typingMessage: "friend_typing",
}

class Socket {
    constructor() {
        this.socket = new WebSocket(wsUrl);
        this.events = new Map();
        this.socket.onmessage = this.onMessage.bind(this);
    }
    onMessage(event) {
        const data = JSON.parse(event.data)
        if (this.events.has(data.type)) {
            this.events.get(data.type)(data);
        } else {
            throw new Error("invalid event type");
        }
    }

    on(eventName, callback) {
        this.events.set(eventName, callback);
    }

    emit(eventName, data) {
        this.socket.send(JSON.stringify({
            type: eventName,
            ...data
        }))
    }
}

export const socket = new Socket();

