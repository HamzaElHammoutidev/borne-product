
import { toast } from "sonner";

// Define API URLs - main and fallback
const API_URLS = {
  main: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : 'https://ubermensch-staging.com/api',
  fallback: 'https://ubermensch-staging.com/api'
};

// Track failed attempts to main API
let mainApiFailedAttempts = 0;
const MAX_MAIN_API_FAILURES = 2;
let isUsingFallbackApi = false;

// Handle response and errors consistently
async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({
      message: `HTTP error! status: ${response.status}`
    }));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }
  return response.json();
}

// Create a reusable fetch function with common options and fallback mechanism
async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('authToken');
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  // Determine which API URL to use
  const apiUrl = isUsingFallbackApi ? API_URLS.fallback : API_URLS.main;
  
  try {
    console.log(`Attempting to fetch from ${apiUrl}${endpoint}`);
    const response = await fetch(`${apiUrl}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });
    
    // If successful with main API, reset failure counter
    if (!isUsingFallbackApi) {
      mainApiFailedAttempts = 0;
    }
    
    return handleResponse(response);
  } catch (error) {
    console.error(`Error fetching from ${apiUrl}${endpoint}:`, error);
    
    // If using main API and it failed, try fallback
    if (!isUsingFallbackApi) {
      mainApiFailedAttempts++;
      
      if (mainApiFailedAttempts >= MAX_MAIN_API_FAILURES) {
        console.log(`Switching to fallback API after ${mainApiFailedAttempts} failed attempts`);
        isUsingFallbackApi = true;
        
        // If we're now using fallback, try again with fallback
        try {
          console.log(`Attempting to fetch from fallback: ${API_URLS.fallback}${endpoint}`);
          const fallbackResponse = await fetch(`${API_URLS.fallback}${endpoint}`, {
            ...options,
            headers: {
              ...defaultHeaders,
              ...options.headers,
            },
          });
          
          return handleResponse(fallbackResponse);
        } catch (fallbackError) {
          console.error(`Error fetching from fallback API:`, fallbackError);
          throw fallbackError;
        }
      }
    }
    
    // Re-throw the original error if we didn't handle it above
    throw error;
  }
}

export default fetchApi;
