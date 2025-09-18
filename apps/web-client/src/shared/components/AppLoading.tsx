import React from 'react';

const AppLoading: React.FC = () => {
  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-background">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-muted animate-ping"></div>
        <div className="absolute inset-2 rounded-full border-4 border-foreground animate-pulse"></div>
      </div>
      <p className="mt-4 text-lg font-medium text-foreground">Chargement de l'application...</p>
      <p className="mt-2 text-sm text-muted-foreground">Veuillez patienter</p>
    </div>
  );
};

export default AppLoading; 