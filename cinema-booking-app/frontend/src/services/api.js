const API_BASE = '/api';

async function request(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Wystąpił błąd podczas komunikacji z serwerem.');
  }

  return data;
}

export function getScreenings() {
  return request('/screenings');
}

export function getScreening(id) {
  return request(`/screenings/${id}`);
}

export function getReservations() {
  return request('/reservations');
}

export function createReservation(payload) {
  return request('/reservations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteReservation(id) {
  return request(`/reservations/${id}`, {
    method: 'DELETE',
  });
}
