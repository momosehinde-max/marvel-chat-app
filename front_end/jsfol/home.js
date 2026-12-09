import { SOCKET_URL, apiUrl } from './config.js';
import { setAvatar } from './avatar.js';

const token = localStorage.getItem('marv');
const profilePicture = document.getElementById('profilePicture');
const profileImageInput = document.getElementById('profileImage');
const profileAvatar = document.getElementById('profileAvatar');
const homeUserName = document.getElementById('homeUserName');
const friendsSection = document.querySelector('.section');
const chatSearch = document.getElementById('chatSearch');
let onlineUserIds = [];

document.getElementById('status').addEventListener('click', () => {
  document.location.href = 'status.html';
});

document.getElementById('pelpul').addEventListener('click', () => {
  document.location.href = 'pelpul.html';
});

document.getElementById('reqwest').addEventListener('click', () => {
  document.location.href = 'reqwest.html';
});

function applyOnlineStatuses() {
  document.querySelectorAll('.online-status').forEach((status) => {
    status.textContent = onlineUserIds.includes(status.dataset.userId)
      ? 'Online'
      : 'Offline';
  });
}

async function loadProfile() {
  if (!token) {
    return;
  }

  const response = await fetch(apiUrl('/profile'), {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to load your profile.');
  }

  setAvatar(profileAvatar, data.profile.name, data.profile.profileImage);
  homeUserName.textContent = data.profile.name || 'Your account';
}

loadProfile().catch((error) => {
  console.error('Unable to load your profile:', error);
});

profilePicture.addEventListener('click', () => {
  profileImageInput.click();
});

profileImageInput.addEventListener('change', async () => {
  const file = profileImageInput.files[0];

  if (!file) {
    return;
  }

  if (!file.type.startsWith('image/')) {
    alert('Choose an image file.');
    profileImageInput.value = '';
    return;
  }

  if (!token) {
    alert('Please log in to update your profile photo.');
    return;
  }

  const formData = new FormData();
  formData.append('image', file);
  profilePicture.disabled = true;

  try {
    const response = await fetch(apiUrl('/profile/image'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update your profile photo.');
    }

    setAvatar(profileAvatar, data.profile.name, data.profile.profileImage);
  } catch (error) {
    console.error('Unable to update your profile photo:', error);
    alert(error.message || 'Unable to update your profile photo.');
  } finally {
    profilePicture.disabled = false;
    profileImageInput.value = '';
  }
});

function createFriendCard(friend) {
  const card = document.createElement('div');
  card.className = 'cad';
  card.dataset.id = friend._id;
  card.dataset.searchName = (friend.name || '').toLocaleLowerCase();

  const avatar = document.createElement('div');
  avatar.className = 'imge';
  setAvatar(avatar, friend.name, friend.profileImage);

  const details = document.createElement('div');
  details.className = 'cent';

  const name = document.createElement('p');
  name.className = 'name';
  name.textContent = friend.name || 'Unknown user';

  const onlineStatus = document.createElement('p');
  onlineStatus.className = 'online-status';
  onlineStatus.dataset.userId = friend._id;
  onlineStatus.textContent = 'Offline';

  const preview = document.createElement('p');
  preview.className = 'not';
  preview.textContent = 'Start a conversation';

  details.append(name, onlineStatus, preview);
  card.append(avatar, details);

  card.addEventListener('click', () => {
    localStorage.setItem('chatFriend', friend._id);
    localStorage.setItem('chatFriendName', friend.name || 'Conversation');
    localStorage.setItem('chatFriendImage', friend.profileImage || '');
    document.location.href = 'chat.html';
  });

  return card;
}

async function loadFriends() {
  const response = await fetch(apiUrl('/friends'), {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to load your chats.');
  }

  const friends = Array.isArray(data.friend) ? data.friend : [];
  friendsSection.replaceChildren();

  if (friends.length === 0) {
    const message = document.createElement('p');
    message.className = 'empty-state';
    message.textContent = 'No chats yet. Find people to start a conversation.';
    friendsSection.appendChild(message);
    return;
  }

  friends.forEach((friend) => {
    friendsSection.appendChild(createFriendCard(friend));
  });

  applyOnlineStatuses();
  filterChats();
}

function filterChats() {
  const query = chatSearch.value.trim().toLocaleLowerCase();
  const cards = [...friendsSection.querySelectorAll('.cad')];
  let visibleCount = 0;

  cards.forEach((card) => {
    const matches = card.dataset.searchName.includes(query);
    card.hidden = !matches;
    if (matches) {
      visibleCount += 1;
    }
  });

  let noResults = friendsSection.querySelector('.search-empty');
  if (query && cards.length > 0 && visibleCount === 0) {
    if (!noResults) {
      noResults = document.createElement('p');
      noResults.className = 'empty-state search-empty';
      friendsSection.appendChild(noResults);
    }
    noResults.textContent = `No chats match "${chatSearch.value.trim()}".`;
  } else if (noResults) {
    noResults.remove();
  }
}

chatSearch.addEventListener('input', filterChats);

loadFriends().catch((error) => {
  console.error('Unable to load chats:', error);
  friendsSection.replaceChildren();
  const message = document.createElement('p');
  message.className = 'empty-state';
  message.textContent = error.message || 'Unable to load your chats.';
  friendsSection.appendChild(message);
});

const socket = io(SOCKET_URL, {
  auth: {
    token
  }
});

socket.on('online-users', (userIds) => {
  onlineUserIds = userIds;
  applyOnlineStatuses();
});

socket.on('user-status', (data) => {
  if (data.status === 'online') {
    if (!onlineUserIds.includes(data.userId)) {
      onlineUserIds.push(data.userId);
    }
  } else {
    onlineUserIds = onlineUserIds.filter((id) => id !== data.userId);
  }

  applyOnlineStatuses();
});

document.querySelector('.logout').addEventListener('click', () => {
  localStorage.removeItem('marv');
  localStorage.removeItem('myId');
  localStorage.removeItem('chatFriend');
  localStorage.removeItem('chatFriendName');
  localStorage.removeItem('chatFriendImage');
  document.location.href = 'entring.html';
});
