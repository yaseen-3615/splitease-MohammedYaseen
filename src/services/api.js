const rawBaseUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

const API_BASE_URL = rawBaseUrl.endsWith('/api')
  ? rawBaseUrl
  : `${rawBaseUrl}/api`;

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  let response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      `Cannot connect to the server at ${API_BASE_URL}. Make sure the Express backend is running.`
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message || `Request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return data;
}

export function fetchPeople() {
  return request('/people');
}

export function createPerson(name) {
  return request('/people', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function removePerson(id) {
  return request(`/people/${id}`, {
    method: 'DELETE',
  });
}

export function fetchExpenses() {
  return request('/expenses');
}

export function createExpense({ description, amount, paidBy, date }) {
  return request('/expenses', {
    method: 'POST',
    body: JSON.stringify({
      description,
      amount,
      paidBy,
      ...(date ? { date } : {}),
    }),
  });
}

export function editExpense(id, { description, amount, paidBy, date }) {
  return request(`/expenses/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...(description !== undefined ? { description } : {}),
      ...(amount !== undefined ? { amount } : {}),
      ...(paidBy !== undefined ? { paidBy } : {}),
      ...(date !== undefined ? { date } : {}),
    }),
  });
}

export function removeExpense(id) {
  return request(`/expenses/${id}`, {
    method: 'DELETE',
  });
}
