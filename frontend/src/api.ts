export const API_BASE = 'http://localhost:8000';

export async function apiCall(endpoint: string, data?: any, isMultipart = false) {
  const url = `${API_BASE}${endpoint}`;
  const options: RequestInit = {
    method: 'POST',
  };

  if (isMultipart) {
    options.body = data; // FormData
  } else if (data) {
    options.headers = {
      'Content-Type': 'application/json',
    };
    options.body = JSON.stringify(data);
  } else {
    // Some endpoints like /sharesync/review/{run_id} are GET if there is no data and method is not specified, wait, the prompt says review and report are GET.
    // We should allow passing the method. Let's fix this.
  }
  
  const response = await fetch(url, options);
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || err.error || `HTTP error ${response.status}`);
  }
  return response.json();
}

export async function apiGet(endpoint: string) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || err.error || `HTTP error ${response.status}`);
  }
  return response.json();
}

export function createWebSocket(run_id: string): WebSocket {
  // Convert http:// to ws://
  const wsUrl = API_BASE.replace(/^http/, 'ws') + `/sharesync/import/${run_id}`;
  return new WebSocket(wsUrl);
}
