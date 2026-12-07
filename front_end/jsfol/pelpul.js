import { SOCKET_URL, apiUrl } from './config.js';
import { setAvatar } from './avatar.js';

const token = localStorage.getItem('marv');
const section = document.querySelector('.section');
const currentUserId = localStorage.getItem('myId') || getUserIdFromToken();
const sentRequestsKey = currentUserId
  ? `sentFriendRequests:${currentUserId}`
  : '';

document.querySelector('.back').addEventListener('click', () => {
  document.location.href = 'home.html';
});

function getUserIdFromToken() {
  const payload = token && token.split('.')[1];

  if (!payload) {
    return '';
  }

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const data = JSON.parse(window.atob(paddedBase64));
    return String(data.id || '');
  } catch (error) {
    console.error('Unable to read the current user from the session token:', error);
    return '';
  }
}

function filterPeople(people) {
  const sentRequestIds = getSentRequestIds();

  return people.filter((person) => {
    const personId = String(person._id);
    return personId !== currentUserId && !sentRequestIds.has(personId);
  });
}

function getSentRequestIds() {
  if (!sentRequestsKey) {
    return new Set();
  }

  try {
    const savedIds = JSON.parse(localStorage.getItem(sentRequestsKey) || '[]');
    return new Set(Array.isArray(savedIds) ? savedIds.map(String) : []);
  } catch (error) {
    console.error('Unable to read sent friend requests from this browser:', error);
    return new Set();
  }
}

function rememberSentRequest(id) {
  const sentRequestIds = getSentRequestIds();
  sentRequestIds.add(String(id));

  if (sentRequestsKey) {
    localStorage.setItem(sentRequestsKey, JSON.stringify([...sentRequestIds]));
  }
}

function showMessage(message) {
  section.replaceChildren();

  const notice = document.createElement('p');
  notice.className = 'empty-state';
  notice.textContent = message;
  section.appendChild(notice);
}

function renderPeople(people) {
  section.replaceChildren();

  if (people.length === 0) {
    showMessage('No new people to connect with right now.');
    return;
  }

  people.forEach((person) => {
    const row = document.createElement('div');
    row.className = 'users';
    row.dataset.id = person._id;

    const avatar = document.createElement('div');
    avatar.className = 'img';
    avatar.classList.add('avatar');
    avatar.setAttribute('aria-hidden', 'true');
    setAvatar(avatar, person.name, person.profileImage);

    const name = document.createElement('p');
    name.className = 'name';
    name.textContent = person.name || 'Unknown user';

    const actions = document.createElement('div');
    actions.className = 'request';

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Send request';
    button.addEventListener('click', () => sendRequest(person._id, button));

    actions.appendChild(button);
    row.append(avatar, name, actions);
    section.appendChild(row);
  });
}

async function loadPeople() {
  const response = await fetch(apiUrl('/user'), {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to load people.');
  }

  const people = Array.isArray(data.user) ? filterPeople(data.user) : [];
  renderPeople(people);
}

async function sendRequest(id, button) {
  button.disabled = true;
  button.textContent = 'Sending…';

  try {
    const response = await fetch(apiUrl(`/request/${encodeURIComponent(id)}`), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const data = await response.json();

    if (response.status === 409) {
      rememberSentRequest(id);
      await loadPeople();
      return;
    }

    if (!response.ok) {
      throw new Error(data.message || 'Unable to send the friend request.');
    }

    rememberSentRequest(id);
    button.textContent = 'Request sent';
    await loadPeople();
  } catch (error) {
    console.error('Friend request failed:', error);
    button.disabled = false;
    button.textContent = 'Send request';

    const notice = document.createElement('p');
    notice.className = 'empty-state';
    notice.textContent = error.message || 'Unable to send the friend request.';
    section.prepend(notice);
  }
}

loadPeople().catch((error) => {
  console.error('Unable to load people:', error);
  showMessage(error.message || 'Unable to load people. Please refresh and try again.');
});

const socket = io(SOCKET_URL, {
  auth: {
    token
  }
});
