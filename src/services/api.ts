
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
let isOfflineMode = false;
let failedRequestsCount = 0;
const MAX_FAILED_REQUESTS = 3;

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
  // If we've already detected we're offline, return mock data
  if (isOfflineMode) {
    console.log(`App is in offline mode. Returning mock data for ${endpoint}`);
    return getMockData(endpoint);
  }
  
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
    failedRequestsCount = 0; // Reset failed requests counter on success
    
    return handleResponse(response);
  } catch (error) {
    console.error(`Error fetching from ${apiUrl}${endpoint}:`, error);
    failedRequestsCount++;
    
    // If we've failed too many times in succession, switch to offline mode
    if (failedRequestsCount >= MAX_FAILED_REQUESTS) {
      console.log(`Switching to offline mode after ${failedRequestsCount} failed attempts`);
      isOfflineMode = true;
      toast.error("Connexion perdue. Mode hors ligne activé.", {
        description: "L'application fonctionnera avec des données limitées jusqu'à ce que la connexion soit rétablie."
      });
      return getMockData(endpoint);
    }
    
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

// Provide mock data for offline mode
function getMockData(endpoint: string) {
  // Basic mock data for common endpoints
  if (endpoint.includes('/quotes')) {
    return [];
  }
  if (endpoint.includes('/clients')) {
    return [];
  }
  if (endpoint.includes('/invoices')) {
    return [];
  }
  if (endpoint.includes('/numbering')) {
    return [
      {
        id: "mock-quote-numbering",
        docType: "Quote",
        year: new Date().getFullYear(),
        prefix: "DEVIS",
        startNumber: 1,
        currentNumber: 1,
        format: "{year}-{prefix}-{number:00000}",
        createdAt: new Date().toISOString()
      },
      {
        id: "mock-invoice-numbering",
        docType: "Invoice",
        year: new Date().getFullYear(),
        prefix: "FACT",
        startNumber: 1,
        currentNumber: 1,
        format: "{year}-{prefix}-{number:00000}",
        createdAt: new Date().toISOString()
      }
    ];
  }
  
  // Default empty response for unknown endpoints
  return {};
}

export default fetchApi;
