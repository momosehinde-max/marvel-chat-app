import { SOCKET_URL, apiUrl } from './config.js';
import { setAvatar } from './avatar.js';

document.querySelector('.back').addEventListener('click', () => {
  document.location.href = 'home.html';
});

const send = document.querySelector('.send');
const text = document.querySelector('.input');
const friendId = localStorage.getItem('chatFriend');
const friendName = localStorage.getItem('chatFriendName') || 'Conversation';
const currentUserId = localStorage.getItem('myId');
const friendNameElement = document.getElementById('friendName');
const friendAvatar = document.querySelector('.mede .avatar');
const messages = document.querySelector('.messages');
const notice = document.querySelector('.chat-notice');
const token = localStorage.getItem('marv');

friendNameElement.textContent = friendName;
setAvatar(friendAvatar, friendName, localStorage.getItem('chatFriendImage'));
document.title = `${friendName} | Marvellous Chat`;

function showNotice(message) {
  notice.textContent = message;
  notice.hidden = !message;
}

function scrollToLatest() {
  messages.scrollTop = messages.scrollHeight;
}

function findMessage(id) {
  return [...messages.querySelectorAll('[data-message-id]')]
    .find((message) => message.dataset.messageId === id);
}

function hideMessageActions() {
  messages.querySelectorAll('.message-actions').forEach((actions) => {
    actions.hidden = true;
  });
}

function showMessageActions(bubble) {
  hideMessageActions();
  const actions = bubble.querySelector('.message-actions');
  if (actions) {
    actions.hidden = false;
  }
}

function appendMessage({ id, senderId, message }, isMine) {
  if (id && findMessage(id)) {
    return findMessage(id);
  }

  const bubble = document.createElement('p');
  bubble.className = isMine ? 'my-message' : 'friend-message';
  bubble.tabIndex = isMine ? 0 : -1;
  if (id) {
    bubble.dataset.messageId = id;
  }
  if (senderId) {
    bubble.dataset.senderId = senderId;
  }

  const content = document.createElement('span');
  content.textContent = message;
  bubble.appendChild(content);

  if (isMine) {
    const actions = document.createElement('span');
    actions.className = 'message-actions';
    actions.hidden = true;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-message';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => {
      deleteButton.disabled = true;
      socket.emit('delete-message', {
        messageId: bubble.dataset.messageId
      }, (result) => {
        if (result && result.id) {
          bubble.remove();
          showNotice('');
        } else {
          deleteButton.disabled = false;
          showNotice(result?.message || 'Unable to delete this message.');
        }
      });
    });

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', hideMessageActions);

    actions.append(deleteButton, cancelButton);
    bubble.appendChild(actions);
  }

  messages.appendChild(bubble);
  return bubble;
}

let pressTimer;
let pressedBubble;

function clearPressTimer() {
  clearTimeout(pressTimer);
  pressTimer = undefined;
  pressedBubble = undefined;
}

messages.addEventListener('pointerdown', (event) => {
  const bubble = event.target.closest('.my-message');
  if (!bubble || !bubble.dataset.messageId) {
    return;
  }

  clearPressTimer();
  pressedBubble = bubble;
  pressTimer = setTimeout(() => {
    showMessageActions(pressedBubble);
  }, 550);
});

messages.addEventListener('pointerup', clearPressTimer);
messages.addEventListener('pointercancel', clearPressTimer);
messages.addEventListener('pointerleave', clearPressTimer);
messages.addEventListener('contextmenu', (event) => {
  const bubble = event.target.closest('.my-message');
  if (bubble && bubble.dataset.messageId) {
    event.preventDefault();
    showMessageActions(bubble);
  }
});

messages.addEventListener('keydown', (event) => {
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) {
    return;
  }

  const bubble = event.target.closest('.my-message');
  if (bubble && bubble.dataset.messageId) {
    event.preventDefault();
    showMessageActions(bubble);
  }
});

const socket = io(SOCKET_URL, {
  auth: {
    token
  }
});

async function loadMessages() {
  try {
    const response = await fetch(apiUrl(`/messages/${encodeURIComponent(friendId)}`), {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load messages.');
    }

    (Array.isArray(data.messages) ? data.messages : []).forEach((message) => {
      appendMessage({
        id: message._id,
        senderId: message.sender,
        message: message.message
      }, message.sender === currentUserId);
    });
    scrollToLatest();
  } catch (error) {
    console.error('Unable to load messages:', error);
    showNotice(error.message || 'Unable to load messages.');
  }
}

loadMessages();

send.addEventListener('click', () => {
  const message = text.value.trim();
  if (!message) {
    return;
  }

  const bubble = appendMessage({ message }, true);
  text.value = '';
  showNotice('');
  scrollToLatest();

  socket.emit('message', {
    friendId,
    message
  }, (result) => {
    if (result && result.id) {
      bubble.dataset.messageId = result.id;
    } else {
      bubble.remove();
      showNotice(result?.message || 'Message could not be sent.');
    }
  });
});

text.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    send.click();
  }
});

socket.on('message', (data) => {
  const bubble = appendMessage({
    id: data.id,
    senderId: data.senderId,
    message: data.message
  }, false);
  if (bubble) {
    scrollToLatest();
  }
});

socket.on('message-deleted', (data) => {
  const bubble = data && data.id ? findMessage(data.id) : null;
  if (bubble) {
    bubble.remove();
  }
});

socket.on('connect_error', (error) => {
  console.error('Unable to connect to chat:', error);
  showNotice('Chat connection lost. Please try again.');
});
