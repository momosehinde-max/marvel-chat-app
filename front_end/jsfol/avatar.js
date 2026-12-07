import { apiUrl } from './config.js';

export function setAvatar(element, name, imageUrl) {
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';
  element.replaceChildren();

  if (!imageUrl) {
    element.textContent = initial;
    return;
  }

  const image = document.createElement('img');
  image.src = apiUrl(imageUrl);
  image.alt = '';
  image.addEventListener('error', () => {
    element.replaceChildren();
    element.textContent = initial;
  }, { once: true });
  element.appendChild(image);
}
