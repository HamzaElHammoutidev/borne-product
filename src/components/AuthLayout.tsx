import React from 'react';
import { Link } from 'react-router-dom';
import BlurryBackground from './ui/BlurryBackground';
import { useTranslation } from '@/context/TranslationContext';
import { Button } from './ui/button';
import { Globe } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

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
  const { t, language, setLanguage } = useTranslation();
  
  const languages = [
    { code: 'fr', name: 'Français' },
    { code: 'en', name: 'English' },
    { code: 'ar', name: 'العربية' }
  ];

  return (
    <BlurryBackground>
      <div className="glass-card p-8 animate-slide-up">
        <div className="flex justify-end mb-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <Globe className="h-4 w-4" />
                <span className="sr-only">{t('common.language')}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {languages.map((lang) => (
                <DropdownMenuItem
                  key={lang.code}
                  onClick={() => setLanguage(lang.code as 'fr' | 'en' | 'ar')}
                  className={language === lang.code ? 'bg-accent' : ''}
                >
                  {lang.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground">{t(title)}</h1>
          <p className="mt-1 text-muted-foreground">{t(subtitle)}</p>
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
