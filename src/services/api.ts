import { toast } from "sonner";
import userDataService from "./userDataService";

const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : 'https://ubermensch-staging.com/api';
// Handle response and errors consistently
async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({
      message: 'An unknown error occurred'
    }));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }
  
  // Check if there's no content (204 status code) or empty response
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return null;
  }
  
  return response.json();
}

// Create a reusable fetch function with common options
async function fetchApi(endpoint: string, options: RequestInit = {}) {
  // Get token from userDataService instead of localStorage
  const token = userDataService.getToken();
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  return handleResponse(response);
}

export default fetchApi;
