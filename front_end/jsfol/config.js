const API_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:3500'
  : 'https://marvel-chat-app.onrender.com';

export const SOCKET_URL = API_URL;

export function apiUrl(path) {
  return new URL(path, `${API_URL}/`).href;
}