
import { toast } from "sonner";

const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : 'https://ubermensch-staging.com/api';

// Handle response and errors consistently
async function handleResponse(response: Response) {
  // For 204 No Content responses, return null instead of trying to parse JSON
  if (response.status === 204) {
    return null;
  }
  
  if (!response.ok) {
    try {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    } catch (jsonError) {
      // If we can't parse JSON, use a generic error message
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  }
  
  // For successful responses with content, parse as JSON
  try {
    return await response.json();
  } catch (jsonError) {
    // If there's no JSON but the request was successful, return an empty object
    return {};
  }
}

// Create a reusable fetch function with common options
async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('authToken');
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    return handleResponse(response);
  } catch (error) {
    console.error(`API error for ${endpoint}:`, error);
    throw error;
  }
}

export default fetchApi;
