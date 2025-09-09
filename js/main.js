'use strict';

const usernamePage = document.querySelector('#username-page');
const chatPage = document.querySelector('#chat-page');
const usernameForm = document.querySelector('#usernameForm');
const messageForm = document.querySelector('#messageForm');
const messageInput = document.querySelector('#message');
const connectingElement = document.querySelector('.connecting');
const chatArea = document.querySelector('#chat-messages');
const logout = document.querySelector('#logout');
const typingBox = document.querySelector('#typingBox');

let stompClient = null;
let nickname = null;
let fullname = null;
let selectedUserId = null;

function connect(event) {
    nickname = document.querySelector('#nickname').value.trim();
    fullname = document.querySelector('#fullname').value.trim();

    if (nickname && fullname) {
        usernamePage.classList.add('hidden');
        chatPage.classList.remove('hidden');

    const socket = new SockJS('https://dev2-notification-api.growthemr.com/ws');
        stompClient = Stomp.over(socket);

        stompClient.connect({
            'Authorization': 'Bearer eyJraWQiOiJybHRsNnVmQTFGSEcra2Q4aGIxY2hDa2NLTkRjVGQ3OUg0bmFhb1lBS3p3PSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiI3YTU1ZTEzYS04ZGY0LTQzNDktYmMwNi02YTdmOGQ4YThmMGIiLCJjdXN0b206cm9sZXMiOiJBZG1pbiIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0yLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMl9lN0U0RVBuUlgiLCJjb2duaXRvOnVzZXJuYW1lIjoibWVodWwua290aGFyaUBncm93dGg5OS5jb20iLCJjdXN0b206YnVzaW5lc3NfaWQiOiIxOTY0IiwiYXVkIjoiMXBhcGw4ZTFtMWNzZ3R0bjdpM2dhMzh1bGIiLCJldmVudF9pZCI6ImRiNDQ2MGFjLTE2ZWQtNDM4My04ZWViLWI2MThkNWY4ZWUyZCIsInRva2VuX3VzZSI6ImlkIiwiYXV0aF90aW1lIjoxNzUyMjA2NzUzLCJuYW1lIjoiTWVodWwiLCJleHAiOjE3NTIyNDk5NTMsImlhdCI6MTc1MjIwNjc1MywiZmFtaWx5X25hbWUiOiJLb3RoYXJpIiwiZW1haWwiOiJtZWh1bC5rb3RoYXJpQGdyb3d0aDk5LmNvbSJ9.K-7DqH5c1MC_063ai3PbLXe8Xka6ljNiv2978hKFlldO7X5CcRQJl1MfyxsUv_MGBpkRPp9GsmvE2phrDOR1RJf3GQ85cBhOWaW6fEM6rotV4HW8-RbDyQtCLC2bHnZJlk6v5hZdLKKuaQWL8mWr3appCb_IKy0gnxdFyR_nMBzFPqITJRc_S1Lml9-x1RYVM_RgAZEDVOIu_mwRMIWVpP_WrUPie4-_yM4if__Ab5NjiDDhniv2K07VAq_xBu3EbVnIR1ccbPqWHL47cmn3WKQcz0iQQILC7CYgo2-F_j49ckjaofEoE-M54wpHrKhPl_9Gu3KniB2Z7Jk0pG4DcA',
        }, onConnected, onError);
    }
    event.preventDefault();
}


function onConnected() {
    const businessId = '1418'; // Replace with dynamic value if needed
    // stompClient.subscribe(`/user/${businessId}/queue/messages`, onMessageReceived);

    stompClient.subscribe(`/user/${nickname}/queue/messages`, onMessageReceived);
    // stompClient.subscribe(`/user/public`, onMessageReceived);

    document.querySelector('#connected-user-fullname').textContent = fullname;
    // findAndDisplayConnectedUsers().then();
}



function appendUserElement(user, connectedUsersList) {
    const listItem = document.createElement('li');
    listItem.classList.add('user-item');
    listItem.id = user.nickName;

    const userImage = document.createElement('img');
    userImage.src = '../img/user_icon.png';
    userImage.alt = user.fullName;

    const usernameSpan = document.createElement('span');
    usernameSpan.textContent = user.fullName;

    const receivedMsgs = document.createElement('span');
    receivedMsgs.textContent = '0';
    receivedMsgs.classList.add('nbr-msg', 'hidden');

    listItem.appendChild(userImage);
    listItem.appendChild(usernameSpan);
    listItem.appendChild(receivedMsgs);

    listItem.addEventListener('click', userItemClick);

    connectedUsersList.appendChild(listItem);
}

function userItemClick(event) {
    document.querySelectorAll('.user-item').forEach(item => {
        item.classList.remove('active');
    });
    messageForm.classList.remove('hidden');

    const clickedUser = event.currentTarget;
    clickedUser.classList.add('active');

    selectedUserId = clickedUser.getAttribute('id');
    fetchAndDisplayUserChat().then();

    const nbrMsg = clickedUser.querySelector('.nbr-msg');
    nbrMsg.classList.add('hidden');
    nbrMsg.textContent = '0';

}

function displayMessage(senderId, content) {
    const messageContainer = document.createElement('div');
    messageContainer.classList.add('message');
    if (senderId === nickname) {
        messageContainer.classList.add('sender');
    } else {
        messageContainer.classList.add('receiver');
    }
    const message = document.createElement('p');
    message.textContent = content;
    messageContainer.appendChild(message);
    chatArea.appendChild(messageContainer);
}

function displayTyping(senderId, content) {
    typingBox.textContent = senderId + ' ' + content;
}

async function fetchAndDisplayUserChat() {
    const userChatResponse = await fetch(`/messages/${nickname}/${selectedUserId}`);
    const userChat = await userChatResponse.json();
    chatArea.innerHTML = '';
    userChat.forEach(chat => {
        displayMessage(chat.senderId, chat.content);
    });
    chatArea.scrollTop = chatArea.scrollHeight;
}


function onError(error) {
    console.error('WebSocket connection error:', error);
    if(connectingElement) {
    connectingElement.textContent = 'Could not connect to WebSocket server. Please refresh this page to try again!';
    connectingElement.style.color = 'red';
    }
}

function sendTyping(event){
    const messageContent = messageInput.value.trim();
    if (messageContent && stompClient) {
        const chatMessage = {
            senderId: nickname,
            recipientId: selectedUserId,
            timestamp: new Date(),
            content: 'User is typing...',
            type: 'TYPING'
        };
        stompClient.send("/app/chat", {}, JSON.stringify(chatMessage));
    }
}

function sendMessage(event) {
    const messageContent = messageInput.value.trim();
    if (messageContent && stompClient) {
        const chatMessage = {
            senderId: nickname,
            recipientId: selectedUserId,
            content: messageInput.value.trim(),
            timestamp: new Date(),
            type: 'MESSAGE'
        };
        stompClient.send("/app/chat", {}, JSON.stringify(chatMessage));
        displayMessage(nickname, messageInput.value.trim());
        messageInput.value = '';
    }
    chatArea.scrollTop = chatArea.scrollHeight;
    event.preventDefault();
}


async function onMessageReceived(payload) {
    // await findAndDisplayConnectedUsers();
    const message = JSON.parse(payload.body);
    console.log('Message Type:', message.type);
    if (selectedUserId && selectedUserId === message.senderId) {
        if(message.type == 'MESSAGE'){
            displayMessage(message.senderId, message.content);
            chatArea.scrollTop = chatArea.scrollHeight;
        }else{
            displayTyping(message.senderId, 'is typing...');
        }
    }

    if (selectedUserId) {
        document.querySelector(`#${selectedUserId}`).classList.add('active');
    } else {
        messageForm.classList.add('hidden');
    }

    // const notifiedUser = document.querySelector(`#${message.senderId}`);
    // if (notifiedUser && !notifiedUser.classList.contains('active')) {
    //     const nbrMsg = notifiedUser.querySelector('.nbr-msg');
    //     nbrMsg.classList.remove('hidden');
    //     nbrMsg.textContent = '';
    // }
}

function onLogout() {
    stompClient.send("/app/user.disconnectUser",
        {},
        JSON.stringify({nickName: nickname, fullName: fullname, status: 'OFFLINE'})
    );
    window.location.reload();
}

usernameForm.addEventListener('submit', connect, true); // step 1
messageForm.addEventListener('submit', sendMessage, true);
messageInput.addEventListener('keydown', sendTyping, true);
logout.addEventListener('click', onLogout, true);
window.onbeforeunload = () => onLogout();
