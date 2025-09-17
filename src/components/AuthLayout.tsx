
import React from 'react';
import { Link } from 'react-router-dom';
import BlurryBackground from './ui/BlurryBackground';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  footerText?: string;
  footerLink?: {
    text: string;
    to: string;
  };
}

const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title,
  subtitle,
  footerText,
  footerLink
}) => {
  return (
    <BlurryBackground>
      <div className="glass-card p-8 animate-slide-up">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-1 text-muted-foreground">{subtitle}</p>
        </div>
        
        {children}
        
        {(footerText || footerLink) && (
          <div className="mt-6 text-center text-sm">
            {footerText}{' '}
            {footerLink && (
              <Link to={footerLink.to} className="text-primary hover:underline transition-all">
                {footerLink.text}
              </Link>
            )}
          </div>
        )}
      </div>
    </BlurryBackground>
  );
};

export default AuthLayout;
