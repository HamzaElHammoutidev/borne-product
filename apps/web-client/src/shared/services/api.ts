import { toast } from "sonner";
import userDataService from "./userDataService";

// Use environment variables if available, otherwise default to Java backend
const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3001/api'
    : 'https://ubermensch-staging.com/api';

// Handle response and errors consistently for Java backend
async function handleResponse(response: Response) {
  if (!response.ok) {
    try {
      // Try to parse as JSON first
      const contentType = response.headers.get('Content-Type') || '';
      
      if (contentType.includes('application/json')) {
        const errorData = await response.json();
        // Handle Java backend error format
        if (errorData.success === false) {
          throw new Error(errorData.message || errorData.error || 'Request failed');
        }
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      } else {
        // If not JSON, might be HTML (like a 404 page)
        const text = await response.text();
        console.error('Non-JSON error response:', text.substring(0, 200) + '...');
        throw new Error(`HTTP error! status: ${response.status}. Server did not return JSON.`);
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        console.error('Error parsing error response', error);
        throw new Error(`HTTP error! status: ${response.status}. Could not parse server response.`);
      }
      throw error;
    }
  }
  
  // Check if there's no content (204 status code) or empty response
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return null;
  }
  
  // Check content type
  const contentType = response.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    console.warn('Response is not JSON:', contentType);
    // Try to parse anyway, but log a warning
    const text = await response.text();
    console.warn('Non-JSON response body:', text.substring(0, 200) + '...');
    try {
      return JSON.parse(text);
    } catch (error) {
      console.error('Failed to parse non-JSON response', error);
      throw new Error('Server returned a non-JSON response');
    }
  }
  
  const jsonData = await response.json();
  
  // Handle Java backend success response format
  if (jsonData.success === true && jsonData.data !== undefined) {
    return jsonData.data;
  }
  
  // Handle direct data responses or legacy format
  return jsonData;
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
