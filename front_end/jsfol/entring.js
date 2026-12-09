
import { apiUrl } from './config.js';

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('error', isError);
}

async function singin() {
  const inputa = document.querySelector('.name');
  const inputb = document.querySelector('.number');
  const inputc = document.querySelector('.pine');
  const message = inputa.closest('.all').querySelector('.form-message');

  showMessage(message, '');

  try {
    const response = await fetch(apiUrl('/register'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: inputa.value,
        number: inputb.value,
        pine: inputc.value
      })
    });
    const result = await response.json();

    if (!response.ok || !result.token) {
      showMessage(
        message,
        result.messages || result.message || 'Unable to create your account.',
        true
      );
      return;
    }

    showMessage(message, result.messages || 'Account created successfully.');
    localStorage.setItem('marv', result.token);
    localStorage.setItem('myId', result.id);
    inputa.value = '';
    inputb.value = '';
    inputc.value = '';
    setTimeout(() => {
      document.location.href = './home.html';
    }, 1000);
  } catch (error) {
    console.error(error);
    showMessage(message, 'Unable to reach the server. Please try again.', true);
  }
}

document.querySelector('.sing')
.addEventListener('click',()=>{
  singin();
})


async function loginUser() {
  const inputb = document.querySelector('.nuamberb');
  const inputc = document.querySelector('.pineb');
  const message = inputb.closest('.all').querySelector('.form-message');

  showMessage(message, '');

  try {
    const response = await fetch(apiUrl('/login'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        number: inputb.value,
        pine: inputc.value
      })
    });
    const result = await response.json();

    if (!response.ok || !result.token) {
      showMessage(
        message,
        result.messages || result.message || 'Unable to log in.',
        true
      );
      return;
    }

    showMessage(message, result.messages || 'Logged in successfully.');
    localStorage.setItem('marv', result.token);
    localStorage.setItem('myId', result.id);
    inputb.value = '';
    inputc.value = '';
    setTimeout(() => {
      document.location.href = './home.html';
    }, 1000);


  } catch (error) {
    console.error(error);
    showMessage(message, 'Unable to reach the server. Please try again.', true);
  }
}

document.querySelector('.singb')
.addEventListener('click',()=>{
  loginUser();
});

