import React, { createContext, useContext, useState, useEffect } from 'react';

// Define available languages
export type Language = 'fr' | 'en' | 'ar';

// Define the structure of our translation context
interface TranslationContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
  dir: 'ltr' | 'rtl';
}

// Create the context
const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

// Import translations
import frTranslations from '@/translations/fr.json';
import enTranslations from '@/translations/en.json';
import arTranslations from '@/translations/ar.json';

// Translation maps
const translations = {
  fr: frTranslations,
  en: enTranslations,
  ar: arTranslations,
};

// Provider component
export const TranslationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Get initial language from localStorage or use French as default
  const getInitialLanguage = (): Language => {
    const savedLanguage = localStorage.getItem('language') as Language;
    return savedLanguage && ['fr', 'en', 'ar'].includes(savedLanguage) 
      ? savedLanguage 
      : 'fr';
  };

  const [language, setLanguageState] = useState<Language>(getInitialLanguage());
  
  // Direction based on language (Arabic is RTL)
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  // Update language and save to localStorage
  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage);
    localStorage.setItem('language', newLanguage);
    
    // Update HTML dir attribute for RTL support
    document.documentElement.dir = newLanguage === 'ar' ? 'rtl' : 'ltr';
    
    // Update lang attribute
    document.documentElement.lang = newLanguage;
  };

  // Set initial direction on mount
  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = language;
  }, []);

  // Translation function
  const t = (key: string): string => {
    const keys = key.split('.');
    let result: any = translations[language];
    
    // Navigate through nested keys
    for (const k of keys) {
      if (result && result[k]) {
        result = result[k];
      } else {
        // Fallback to key if translation not found
        return key;
      }
    }
    
    return typeof result === 'string' ? result : key;
  };

  return (
    <TranslationContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </TranslationContext.Provider>
  );
};

// Hook for using translations
export const useTranslation = () => {
  const context = useContext(TranslationContext);
  
  if (context === undefined) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  
  return context;
}; 