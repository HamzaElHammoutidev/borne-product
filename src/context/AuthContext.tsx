import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import authService, { User, LoginRequest, RegisterRequest } from '@/services/authService';
import userDataService from '@/services/userDataService';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, enterpriseId?: string) => Promise<void>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkUserLoggedIn = async () => {
      console.log("AuthContext: Checking if user is logged in...");
      
      // Initialize userDataService
      userDataService.initialize();
      
      // Try to get user from userDataService first
      const userData = userDataService.getUser();
      if (userData) {
        console.log("AuthContext: Found user in userDataService");
        setUser(userData);
        setIsLoading(false);
        return;
      }
      
      // Check token from userDataService
      const token = userDataService.getToken();
      
      if (token) {
        console.log("AuthContext: Found token, fetching user data from API");
        try {
          const userData = await authService.getCurrentUser();
          setUser(userData);
          userDataService.setUser(userData);
          console.log("AuthContext: Successfully fetched and set user data");
        } catch (error) {
          console.error('Session expired or invalid', error);
          userDataService.setUser(null);
        }
      } else {
        console.log("AuthContext: No token found, user is not logged in");
      }
      
      setIsLoading(false);
    };

    checkUserLoggedIn();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      console.log("AuthContext: Attempting login...");
      const response = await authService.login({ email, password });
      
      // Use userDataService to securely store user data
      userDataService.setUser(response.user, response.token);
      setUser(response.user);
      
      console.log("AuthContext: Login successful for user:", response.user.email);
      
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

  const register = async (email: string, password: string, name: string, enterpriseId?: string) => {
    setIsLoading(true);
    
    try {
      const response = await authService.register({ email, password, name, enterpriseId });
      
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
    console.log("AuthContext: Logging out...");
    
    // Use userDataService for logout
    userDataService.setUser(null);
    setUser(null);
    
    navigate('/login');
    toast("Déconnexion réussie", {
      description: "Vous avez été déconnecté avec succès.",
    });
  };

  const forgotPassword = async (email: string) => {
    setIsLoading(true);
    
    try {
      await authService.forgotPassword(email);
      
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
      await authService.resetPassword(token, password);
      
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
