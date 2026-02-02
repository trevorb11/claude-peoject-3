const API_BASE = process.env.REACT_APP_API_URL || '';

function getToken() {
  return localStorage.getItem('battlecard_token');
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function login(email, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Login failed');
  }
  return res.json();
}

export async function register(email, password, role) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify({ email, password, role }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Registration failed');
  }
  return res.json();
}

export async function getMe() {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Not authenticated');
  return res.json();
}

export async function getClientInfo() {
  const res = await fetch(`${API_BASE}/api/clients/me`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to load client info');
  return res.json();
}

export async function getDocuments() {
  const res = await fetch(`${API_BASE}/api/documents`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to load documents');
  return res.json();
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append('document', file);
  const res = await fetch(`${API_BASE}/api/documents/upload`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Upload failed');
  }
  return res.json();
}

export async function toggleDocument(id) {
  const res = await fetch(`${API_BASE}/api/documents/${id}/toggle`, {
    method: 'PATCH',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to toggle document');
  return res.json();
}

export async function deleteDocument(id) {
  const res = await fetch(`${API_BASE}/api/documents/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete document');
  return res.json();
}

export async function getChatHistory(limit = 50) {
  const res = await fetch(`${API_BASE}/api/chat/history?limit=${limit}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to load history');
  return res.json();
}

export async function getChatStats() {
  const res = await fetch(`${API_BASE}/api/chat/stats`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to load stats');
  return res.json();
}

/**
 * Stream a battle card query. Returns an abort function.
 */
export function streamQuery(question, conversationHistory, onChunk, onDone, onError) {
  const token = getToken();
  const controller = new AbortController();

  fetch(`${API_BASE}/api/chat/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ question, conversationHistory }),
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error('Query failed');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      function read() {
        reader.read().then(({ done, value }) => {
          if (done) {
            onDone();
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.done) {
                  onDone(data.usage);
                  return;
                }
                if (data.error) {
                  onError(data.error);
                  return;
                }
                if (data.text) {
                  onChunk(data.text);
                }
              } catch {
                // skip malformed chunks
              }
            }
          }

          read();
        });
      }

      read();
    })
    .catch((err) => {
      if (err.name === 'AbortError') return; // cancelled by user
      onError(err.message);
    });

  // Return abort function for cleanup
  return () => controller.abort();
}
