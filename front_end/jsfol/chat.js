
import { SOCKET_URL, apiUrl } from './config.js';
import { setAvatar } from './avatar.js';

document.querySelector('.back')
.addEventListener('click',() => {
  document.location.href='home.html'
});

let send = document.querySelector('.send');

let text = document.querySelector('.input');

let friendId = localStorage.getItem('chatFriend');
let friendName = localStorage.getItem('chatFriendName') || 'Conversation';
let friendNameElement = document.getElementById('friendName');
let friendAvatar = document.querySelector('.mede .avatar');

friendNameElement.textContent = friendName;
setAvatar(friendAvatar, friendName, localStorage.getItem('chatFriendImage'));

document.title = `${friendName} | Marvellous Chat`;

let token = localStorage.getItem('marv');

let messages = document.querySelector('.messages');



fetch(apiUrl(`/messages/${friendId}`), {
  headers: {
    Authorization: `Bearer ${token}`
  }
})
.then(res => res.json())
.then(data => {

  data.messages.forEach(msg => {

    if (msg.sender === localStorage.getItem('myId')) {
      messages.innerHTML += `
        <p class="my-message">${msg.message}</p>
      `;
    } else {
      messages.innerHTML += `
        <p class="friend-message">${msg.message}</p>
      `;
    }

  });

  messages.scrollTop = messages.scrollHeight;

});


 const socket = io(SOCKET_URL, {


  auth: {
    token: token
  }

 });

send.addEventListener('click', () => {

  if (text.value.trim() === '') {
    return;
  }

  messages.innerHTML += `
    <p class="my-message">${text.value}</p>
  `;

  socket.emit('message', {
    friendId: friendId,
    message: text.value
  });

  text.value = '';

  messages.scrollTop = messages.scrollHeight;

});

text.addEventListener('keydown', (event) => {

  if (event.key === 'Enter') {
    send.click();
  }

});

socket.on('message', (data) => {
  messages.innerHTML += `
    <p class="friend-message">${data.message}</p>
  `;

  messages.scrollTop = messages.scrollHeight;

});