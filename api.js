// Tiny fetch wrapper. Cookies (JWT) are sent automatically via `credentials: 'include'`.
// Non-2xx responses throw an ApiError whose message is the server's error text.

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(url, { json, formData, method = 'GET' } = {}) {
  const init = { method, credentials: 'include', headers: {} };

  if (json !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(json);
  } else if (formData) {
    init.body = formData; // browser sets the multipart boundary
  }

  let response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError('Server error. Is the API server running?', 0);
  }

  const text = await response.text();
  let data = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // plain-text response (error messages)
  }

  if (!response.ok) {
    const message = typeof data === 'string' && data ? data : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return data;
}

export const api = {
  get: (url) => request(url),
  post: (url, json) => request(url, { method: 'POST', json }),
  put: (url, json) => request(url, { method: 'PUT', json }),
  del: (url) => request(url, { method: 'DELETE' }),
  postForm: (url, formData) => request(url, { method: 'POST', formData }),
  putForm: (url, formData) => request(url, { method: 'PUT', formData }),
};
