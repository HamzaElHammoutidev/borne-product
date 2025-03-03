
import React from 'react';

interface BlurryBackgroundProps {
  children: React.ReactNode;
}

const BlurryBackground: React.FC<BlurryBackgroundProps> = ({ children }) => {
  return (
    <div className="relative w-full min-h-screen flex items-center justify-center p-4 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-primary opacity-5 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3"></div>
        <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-primary opacity-5 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10 w-full max-w-md animate-fade-in">
        {children}
      </div>
    </div>
  );
};

export default BlurryBackground;
