import { SOCKET_URL, apiUrl } from './config.js';
import { setAvatar } from './avatar.js';

document.getElementById('chat').addEventListener('click', () => {
  document.location.href = 'home.html';
});

const statusFile = document.getElementById('statusFile');
const statusPreview = document.getElementById('statusPreview');
const photoPreview = document.getElementById('photoPreview');
const videoPreview = document.getElementById('videoPreview');
const postStatusButton = document.getElementById('postStatus');
const statusImage = document.getElementById('statusImage');
const statusVideo = document.getElementById('statusVideo');
const statusMessage = document.getElementById('statusMessage');
const statusName = document.getElementById('statusName');
const statusAvatar = document.getElementById('statusAvatar');
const statusTime = document.getElementById('statusTime');
const statusCount = document.getElementById('statusCount');
const statusProgress = document.getElementById('statusProgress');
const previousStatusButton = document.getElementById('previousStatus');
const nextStatusButton = document.getElementById('nextStatus');

const statusDuration = 10000;
let statuses = [];
let currentStatusIndex = 0;
let advanceTimer;
let previewUrl;

function stopCurrentStatus() {
  window.clearTimeout(advanceTimer);
  statusVideo.pause();
}

function showStatusMessage(message) {
  stopCurrentStatus();
  statusImage.hidden = true;
  statusVideo.hidden = true;
  statusMessage.hidden = false;
  statusMessage.textContent = message;
  statusCount.textContent = '';
  statusProgress.style.width = '0%';
  previousStatusButton.disabled = true;
  nextStatusButton.disabled = true;
}

function finishStatuses() {
  stopCurrentStatus();
  statusImage.hidden = true;
  statusVideo.hidden = true;
  statusMessage.hidden = false;
  statusMessage.textContent = "You're all caught up.";
  statusCount.textContent = `${statuses.length} updates`;
  statusProgress.style.width = '100%';
  previousStatusButton.disabled = statuses.length === 0;
  nextStatusButton.disabled = true;
}

function showStatus(index) {
  if (index < 0 || index >= statuses.length) {
    finishStatuses();
    return;
  }

  stopCurrentStatus();
  currentStatusIndex = index;

  const status = statuses[index];
  const ownerName = status.user && status.user.name
    ? status.user.name
    : 'Unknown user';

  statusName.textContent = ownerName;
  setAvatar(
    statusAvatar,
    ownerName,
    status.user && status.user.profileImage
  );

  statusTime.textContent = status.createdAt
    ? new Date(status.createdAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit'
      })
    : '';
  statusCount.textContent = `${index + 1} / ${statuses.length}`;
  statusMessage.hidden = true;
  statusImage.hidden = true;
  statusVideo.hidden = true;

  if (status.mediaType === 'image') {
    statusImage.src = apiUrl(status.mediaUrl);
    statusImage.alt = `${ownerName}'s status update`;
    statusImage.hidden = false;
  } else if (status.mediaType === 'video') {
    statusVideo.src = apiUrl(status.mediaUrl);
    statusVideo.hidden = false;
    statusVideo.currentTime = 0;
    statusVideo.play().catch((error) => {
      console.info('Video autoplay is unavailable; use the player controls.', error);
    });
  } else {
    statusMessage.textContent = 'This update cannot be displayed.';
    statusMessage.hidden = false;
  }

  previousStatusButton.disabled = index === 0;
  nextStatusButton.disabled = index === statuses.length - 1;
  statusProgress.style.transition = 'none';
  statusProgress.style.width = '0%';
  statusProgress.offsetWidth;
  statusProgress.style.transition = `width ${statusDuration}ms linear`;
  statusProgress.style.width = '100%';

  advanceTimer = window.setTimeout(() => {
    showStatus(index + 1);
  }, statusDuration);
}

previousStatusButton.addEventListener('click', () => {
  showStatus(currentStatusIndex - 1);
});

nextStatusButton.addEventListener('click', () => {
  showStatus(currentStatusIndex + 1);
});

async function loadStatuses() {
  const token = localStorage.getItem('marv');

  if (!token) {
    showStatusMessage('Please log in to view updates.');
    return;
  }

  try {
    const response = await fetch(apiUrl('/statuses'), {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load updates.');
    }

    statuses = Array.isArray(data.statuses) ? data.statuses : [];

    if (statuses.length === 0) {
      showStatusMessage('There are no updates to view yet.');
      return;
    }

    showStatus(0);
  } catch (error) {
    console.error('Unable to load updates:', error);
    showStatusMessage(error.message || 'Unable to load updates.');
  }
}

function closePreview() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
  }

  statusPreview.hidden = true;
  statusFile.value = '';
  photoPreview.hidden = true;
  photoPreview.removeAttribute('src');
  videoPreview.pause();
  videoPreview.removeAttribute('src');
  videoPreview.load();
  videoPreview.hidden = true;
  postStatusButton.hidden = true;
}

document.getElementById('addStatus').addEventListener('click', () => {
  statusFile.click();
});

document.getElementById('cancelPreview').addEventListener('click', closePreview);

statusFile.addEventListener('change', () => {
  const file = statusFile.files[0];

  if (!file) {
    return;
  }

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
  }

  previewUrl = URL.createObjectURL(file);
  statusPreview.hidden = false;
  postStatusButton.hidden = false;

  if (file.type.startsWith('image/')) {
    photoPreview.src = previewUrl;
    photoPreview.hidden = false;
    videoPreview.hidden = true;
    videoPreview.pause();
    videoPreview.removeAttribute('src');
  } else if (file.type.startsWith('video/')) {
    videoPreview.src = previewUrl;
    videoPreview.hidden = false;
    photoPreview.hidden = true;
    photoPreview.removeAttribute('src');
  } else {
    closePreview();
    alert('Choose an image or video file.');
  }
});

postStatusButton.addEventListener('click', async () => {
  const file = statusFile.files[0];

  if (!file) {
    alert('Please select a photo or video.');
    return;
  }

  const token = localStorage.getItem('marv');

  if (!token) {
    alert('Please log in first.');
    return;
  }

  const formData = new FormData();
  formData.append('status', file);

  try {
    const response = await fetch(apiUrl('/status'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to post this update.');
    }

    closePreview();
    await loadStatuses();
  } catch (error) {
    console.error('Unable to post update:', error);
    alert(error.message || 'Could not connect to the server.');
  }
});

const token = localStorage.getItem('marv');
const socket = io(SOCKET_URL, {
  auth: {
    token
  }
});

loadStatuses();
