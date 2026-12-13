const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export const getToken = () => localStorage.getItem('token');

export function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  // File uploads (FormData) set their own content type
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // response had no JSON body
  }

  // Expired or invalid session: go back to the login page
  if (res.status === 401 && token) {
    clearSession();
    window.location.href = '/login';
  }

  if (!res.ok) throw new Error((data && data.error) || 'Request failed');
  return data;
}

// Downloads a protected file by sending the token, then saving the result
export async function downloadFile(path, filename) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) throw new Error('File could not be downloaded');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}