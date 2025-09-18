import React, { useState, useEffect } from 'react';
import { setUseMockServices, getServiceConfig } from '../services/serviceConfig';

/**
 * A toggle component to switch between mock and real API services
 * Only shown in development mode
 */
const MockToggle: React.FC = () => {
  const [useMock, setUseMock] = useState(getServiceConfig().useMockServices);
  
  // Only show in development mode
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }
  
  const handleToggle = () => {
    const newValue = !useMock;
    setUseMock(newValue);
    setUseMockServices(newValue);
    
    // Force reload to ensure all components use the new services
    window.location.reload();
  };
  
  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg z-50 flex items-center space-x-2">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {useMock ? 'Using Mock Data' : 'Using Real API'}
      </span>
      <button
        onClick={handleToggle}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          useMock ? 'bg-blue-600' : 'bg-gray-200'
        }`}
      >
        <span className="sr-only">Use mock data</span>
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            useMock ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
};

export default MockToggle; 