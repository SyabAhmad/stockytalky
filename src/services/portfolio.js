const API_BASE_URL = 'http://localhost:8000';

// Helper: read current user id (set on login/signup for dev)
const getCurrentUserId = () => {
  // For dev testing you can set: localStorage.setItem('userId', '42')
  return localStorage.getItem('userId') || null;
};

async function fetchJson(url, options = {}) {
  // ensure cookies/session are sent (needed if backend uses session cookies)
  if (!('credentials' in options)) options.credentials = 'include';

  const res = await fetch(url, options).catch((err) => {
    // network/CORS error
    throw new Error('Network error: ' + (err.message || 'Failed to fetch'));
  });

  const contentType = res.headers.get('content-type') || '';
  const bodyText = await res.text();

  if (!res.ok) {
    let errMsg = `Request failed ${res.status}`;
    try {
      const json = contentType.includes('application/json') ? JSON.parse(bodyText) : null;
      if (json && (json.error || json.message)) errMsg = json.error || json.message;
      else if (json) errMsg = JSON.stringify(json);
      else errMsg = bodyText || errMsg;
    } catch (e) {
      errMsg = bodyText || errMsg;
    }
    throw new Error(errMsg);
  }

  if (!contentType.includes('application/json')) {
    throw new Error('Expected JSON response but got: ' + contentType);
  }

  return JSON.parse(bodyText);
}

export async function fetchPortfolio() {
  const userId = getCurrentUserId();
  const headers = { 'Content-Type': 'application/json' };
  if (userId) headers['X-User-Id'] = userId;

  return fetchJson(`${API_BASE_URL}/api/portfolio`, {
    method: 'GET',
    headers,
    credentials: 'include',
  });
}

export async function addToPortfolio(symbol, amount) {
  const userId = getCurrentUserId();
  const headers = { 'Content-Type': 'application/json' };
  if (userId) headers['X-User-Id'] = userId;

  return fetchJson(`${API_BASE_URL}/api/portfolio`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ symbol, amount }),
    credentials: 'include',
  });
}

// new: delete asset for current user
export async function deleteFromPortfolio(symbol) {
  if (!symbol) throw new Error('Missing symbol');
  const userId = getCurrentUserId();
  const headers = { 'Content-Type': 'application/json' };
  if (userId) headers['X-User-Id'] = userId;

  // send symbol as query param to avoid DELETE body issues
  return fetchJson(`${API_BASE_URL}/api/portfolio?symbol=${encodeURIComponent(symbol)}`, {
    method: 'DELETE',
    headers,
    credentials: 'include',
  });
}

// keep legacy name if some files import getPortfolio
export { fetchPortfolio as getPortfolio };
