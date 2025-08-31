const wsUrl = 'ws://localhost:8080/ws'

export const WS_EVENTS = {
    friendConnected : "friend_connected",
    friendDisconnected: "friend_disconnected",
    friendMessage: "friend_message",
}

class Socket {
    constructor() {
        this.socket = new WebSocket(wsUrl);
        this.events = new Map(); // event function
        this.socket.onmessage = this.onMessage.bind(this);
    }
    onMessage(event) {
        console.log("hello",this);
        const data = JSON.parse(event.data)
            // console.log(data, modals.showMessage);
        if (this.events.has(data.type)) {
            this.events.get(data.type)(data);
        } else {
            throw new Error("invalid event type");
        }
            // switch (data.type) {
            //     case 'friend_connected':
            //         modals.displayFriend(data)
            //         break;

            //     case 'friend_disconnected':
            //         modals.removeFriend(data.userId)
            //         break;

            //     case 'friend_message':
            //         // TODO:
                    
            //         modals.showMessage(data, data.from_userId);

            //        // modals
            //        // this.showMessage((data, data.from_userId))
            //         // modals.showMessage(data, data.from_userId)
            //         // modals.showMessage(data)
            //         // this.modals.messageNotification(data.from_userId)
            //         break;

            //     default:
            //         break;
            // }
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

export const socket =  new Socket();

