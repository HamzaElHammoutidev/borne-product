import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import { getAuthService } from '@/services/serviceConfig';

const authService = getAuthService();
import userDataService from '@/services/userDataService';
import { User, LoginInput, RegisterUserInput, LoginResponse } from '@bizsecure/shared';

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
      
      try {
        // Check if we have user data
        const userData = userDataService.getUser();
        
        if (userData) {
          console.log("User found in userDataService:", userData.email);
          setUser(userData);
        } else {
          console.log("No user found in userDataService");
        }
      } catch (error) {
        console.error("Error checking login status:", error);
        // On error, ensure user is logged out
        userDataService.setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    
    checkUserLoggedIn();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const loginData: LoginInput = { email, password };
      const response = await authService.login(loginData);
      
      // Store token and user data securely
      userDataService.setUser(response.user, response.token);
      
      // Update state
      setUser(response.user);
      
      // Redirect to dashboard
      navigate('/dashboard');
      
      toast.success("Connexion réussie!");
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Échec de connexion. Vérifiez vos identifiants.");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string, enterpriseId?: string) => {
    setIsLoading(true);
    try {
      const userData: RegisterUserInput = {
        email,
        password,
        name,
        enterpriseId
      };
      
      const response = await authService.register(userData);
      
      // Store token and user data securely
      userDataService.setUser(response.user, response.token);
      
      // Update state
      setUser(response.user);
      
      // Redirect to dashboard
      navigate('/dashboard');
      
      toast.success("Inscription réussie!");
    } catch (error) {
      console.error("Registration error:", error);
      toast.error("Échec de l'inscription. Veuillez réessayer.");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    // Clear user data
    userDataService.setUser(null);
    
    // Update state
    setUser(null);
    
    // Redirect to login
    navigate('/login');
    
    toast.success("Déconnexion réussie!");
  };

  const forgotPassword = async (email: string) => {
    setIsLoading(true);
    try {
      await authService.requestPasswordReset(email);
      toast.success("Instructions de réinitialisation envoyées à votre email.");
    } catch (error) {
      console.error("Forgot password error:", error);
      toast.error("Échec de l'envoi des instructions. Vérifiez votre email.");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (token: string, password: string) => {
    setIsLoading(true);
    try {
      await authService.resetPassword(token, password);
      toast.success("Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.");
      navigate('/login');
    } catch (error) {
      console.error("Reset password error:", error);
      toast.error("Échec de la réinitialisation du mot de passe. Veuillez réessayer.");
      throw error;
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
