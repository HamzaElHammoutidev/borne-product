import React, { useEffect, useState } from 'react';
import AppLoading from '@/shared/components/AppLoading';
import userDataService from '@/shared/services/userDataService';

interface AppInitializerProps {
  children: React.ReactNode;
  isAuthLoading: boolean; // Pass this from parent instead of using useAuth directly
}

const AppInitializer: React.FC<AppInitializerProps> = ({ children, isAuthLoading }) => {
  const [isInitializing, setIsInitializing] = useState(true);
  
  useEffect(() => {
    // This effect handles any additional initialization needed
    const initializeApp = async () => {
      try {
        // Ensure user data service is initialized
        try {
          console.log('Initializing user data service...');
          userDataService.initialize();
        } catch (error) {
          console.warn('User data service might already be initialized:', error);
        }
        
        // Add any other initialization logic here
        
        // Wait a minimum time to avoid flash of loading state
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error('Error initializing app:', error);
      } finally {
        setIsInitializing(false);
      }
    };
    
    initializeApp();
  }, []);
  
  // Show loading state if auth is loading or app is initializing
  if (isAuthLoading || isInitializing) {
    return <AppLoading />;
  }
  
  // Render children when everything is initialized
  return <>{children}</>;
};

export default AppInitializer; 