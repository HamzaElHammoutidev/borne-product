
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import { User } from '@/services/authService';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Check if user is logged in on initial render
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
      }
    }
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      // Simple validation
      if (email.trim() === '' || password.trim() === '') {
        throw new Error('Email and password are required');
      }
      
      // Create a mock user
      const mockUser: User = {
        id: 'user-1',
        email,
        name: email.split('@')[0],
        enterpriseId: 'enterprise-1'
      };
      
      // Store user in localStorage
      localStorage.setItem('user', JSON.stringify(mockUser));
      localStorage.setItem('authToken', 'mock-token-12345');
      
      setUser(mockUser);
      
      toast("Connexion réussie", {
        description: "Bienvenue sur votre espace de gestion.",
      });
      
      navigate('/dashboard');
    } catch (error) {
      console.error('Login error:', error);
      toast("Erreur de connexion", {
        description: error instanceof Error ? error.message : "Identifiants incorrects. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string) => {
    setIsLoading(true);
    
    try {
      // Simple validation
      if (email.trim() === '' || password.trim() === '' || name.trim() === '') {
        throw new Error('All fields are required');
      }
      
      // Create a mock user but don't log them in
      const mockUser: User = {
        id: `user-${Date.now()}`,
        email,
        name,
        enterpriseId: 'enterprise-1'
      };
      
      // Store registered users in localStorage (just for tracking)
      const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
      registeredUsers.push(mockUser);
      localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
      
      toast("Compte créé avec succès", {
        description: "Vous pouvez maintenant vous connecter.",
      });
      
      navigate('/login');
    } catch (error) {
      console.error('Registration error:', error);
      toast("Erreur d'inscription", {
        description: error instanceof Error ? error.message : "Impossible de créer le compte. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
    toast("Déconnexion réussie", {
      description: "Vous avez été déconnecté avec succès.",
    });
  };

  const forgotPassword = async (email: string) => {
    setIsLoading(true);
    
    try {
      // In a real app, this would send a reset link
      if (email.trim() === '') {
        throw new Error('Email is required');
      }
      
      toast("Email envoyé", {
        description: "Un lien de réinitialisation a été envoyé à votre adresse email.",
      });
      
      navigate('/login');
    } catch (error) {
      console.error('Forgot password error:', error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible d'envoyer l'email de réinitialisation.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (token: string, password: string) => {
    setIsLoading(true);
    
    try {
      // In a real app, this would verify the token and update the password
      if (password.trim() === '') {
        throw new Error('Password is required');
      }
      
      toast("Mot de passe réinitialisé", {
        description: "Votre mot de passe a été mis à jour avec succès.",
      });
      
      navigate('/login');
    } catch (error) {
      console.error('Reset password error:', error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de réinitialiser le mot de passe.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
