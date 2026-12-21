import { apiRequest } from './api';

export function registerUser({ name, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    auth: false,
    body: { name, email, password },
  });
}

export function loginUser({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
}

export function googleLoginUser(credential) {
  return apiRequest('/auth/google', {
    method: 'POST',
    auth: false,
    body: { credential },
  });
}

export function fetchCurrentUser() {
  return apiRequest('/auth/me', {
    method: 'GET',
    auth: true,
  });
}

export function updateCurrentUser(payload) {
  return apiRequest('/auth/me', {
    method: 'PUT',
    auth: true,
    body: payload,
  });
}

export function deleteCurrentUser(payload) {
  return apiRequest('/auth/me', {
    method: 'DELETE',
    auth: true,
    body: payload,
  });
}
