import { apiUrl } from './config.js';
import { setAvatar } from './avatar.js';

const token = localStorage.getItem('marv');
const section = document.querySelector('.section');

document.querySelector('.back').addEventListener('click', () => {
  document.location.href = 'home.html';
});

function showMessage(message) {
  section.replaceChildren();

  const notice = document.createElement('p');
  notice.className = 'empty-state';
  notice.textContent = message;
  section.appendChild(notice);
}

function renderRequests(requests) {
  section.replaceChildren();

  if (requests.length === 0) {
    showMessage('No friend requests right now.');
    return;
  }

  requests.forEach((request) => {
    const row = document.createElement('div');
    row.className = 'users';

    const avatar = document.createElement('div');
    avatar.className = 'img avatar';
    avatar.setAttribute('aria-hidden', 'true');
    setAvatar(avatar, request.name, request.profileImage);

    const name = document.createElement('p');
    name.className = 'name';
    name.textContent = request.name || 'Unknown user';

    const actions = document.createElement('div');
    actions.className = 'request';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'asept';
    button.textContent = 'Accept request';
    button.addEventListener('click', () => acceptRequest(request._id, button));

    actions.appendChild(button);
    row.append(avatar, name, actions);
    section.appendChild(row);
  });
}

async function loadRequests() {
  const response = await fetch(apiUrl('/reqwest'), {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to load friend requests.');
  }

  renderRequests(Array.isArray(data.request) ? data.request : []);
}

async function acceptRequest(id, button) {
  button.disabled = true;
  button.textContent = 'Accepting…';

  try {
    const response = await fetch(apiUrl(`/asept/${encodeURIComponent(id)}`), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to accept this request.');
    }

    await loadRequests();
  } catch (error) {
    console.error('Unable to accept friend request:', error);
    button.disabled = false;
    button.textContent = 'Accept request';

    const notice = document.createElement('p');
    notice.className = 'empty-state';
    notice.textContent = error.message || 'Unable to accept this request.';
    section.prepend(notice);
  }
}

loadRequests().catch((error) => {
  console.error('Unable to load friend requests:', error);
  showMessage(error.message || 'Unable to load friend requests.');
});
