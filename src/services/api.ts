import { toast } from "sonner";

// Mock API service that uses localStorage instead of real API calls
const mockApi = (endpoint: string, options: RequestInit = {}) => {
  console.log(`Mock API call to ${endpoint}`, options);
  
  // Extract the entity type from the endpoint
  const entityType = endpoint.split('/')[1]; // e.g., '/users' -> 'users'
  
  // Simulate a delay to mimic network request
  return new Promise((resolve) => {
    setTimeout(() => {
      // Handle different HTTP methods
      const method = options.method || 'GET';
      
      switch (method) {
        case 'GET': {
          const data = localStorage.getItem(entityType);
          resolve(data ? JSON.parse(data) : []);
          break;
        }
        case 'POST': {
          const body = options.body ? JSON.parse(options.body as string) : {};
          const existingData = localStorage.getItem(entityType);
          const items = existingData ? JSON.parse(existingData) : [];
          
          // Add id and other fields
          const newItem = {
            ...body,
            id: `mock-${Date.now()}`,
            createdAt: new Date().toISOString()
          };
          
          items.push(newItem);
          localStorage.setItem(entityType, JSON.stringify(items));
          resolve(newItem);
          break;
        }
        case 'PUT': {
          const id = endpoint.split('/')[2]; // e.g., '/users/123' -> '123'
          const body = options.body ? JSON.parse(options.body as string) : {};
          
          const existingData = localStorage.getItem(entityType);
          const items = existingData ? JSON.parse(existingData) : [];
          
          const updatedItems = items.map((item: any) => 
            item.id === id ? { ...item, ...body } : item
          );
          
          localStorage.setItem(entityType, JSON.stringify(updatedItems));
          resolve({ ...body, id });
          break;
        }
        case 'DELETE': {
          const id = endpoint.split('/')[2]; // e.g., '/users/123' -> '123'
          
          const existingData = localStorage.getItem(entityType);
          const items = existingData ? JSON.parse(existingData) : [];
          
          const filteredItems = items.filter((item: any) => item.id !== id);
          
          localStorage.setItem(entityType, JSON.stringify(filteredItems));
          resolve({ success: true });
          break;
        }
        default:
          resolve([]);
      }
    }, 300); // 300ms delay to simulate network
  });
};

// We'll keep the function signature the same, but use mock implementation
async function fetchApi(endpoint: string, options: RequestInit = {}) {
  try {
    console.log(`Intercepted API call to ${endpoint}`);
    // Use mock implementation instead of real API
    const result = await mockApi(endpoint, options);
    return result;
  } catch (error) {
    console.error("Error in mock API:", error);
    toast.error("An error occurred with the mock API");
    throw error;
  }
}

export default fetchApi;
