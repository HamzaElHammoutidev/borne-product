
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import authService, { User, LoginRequest, RegisterRequest, UserRole } from '@/services/authService';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, enterpriseId?: string) => Promise<void>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
  updateUserRole: (userId: string, role: UserRole) => Promise<void>;
  hasPermission: (requiredRole: UserRole) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Role hierarchy
const roleHierarchy: Record<UserRole, number> = {
  'superadmin': 3,
  'admin': 2,
  'user': 1
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkUserLoggedIn = async () => {
      const token = localStorage.getItem('authToken');
      
      if (token) {
        try {
          const userData = await authService.getCurrentUser();
          setUser(userData);
        } catch (error) {
          console.error('Session expired or invalid', error);
          localStorage.removeItem('authToken');
        }
      }
      
      setIsLoading(false);
    };

    checkUserLoggedIn();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      const response = await authService.login({ email, password });
      
      localStorage.setItem('authToken', response.token);
      setUser(response.user);
      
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
    localStorage.removeItem('authToken');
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

  const updateUserRole = async (userId: string, role: UserRole) => {
    setIsLoading(true);
    
    try {
      await authService.updateUserRole(userId, role);
      
      // If updating own role, refresh user data
      if (user && user.id === userId) {
        const updatedUser = await authService.getCurrentUser();
        setUser(updatedUser);
      }
      
      toast("Rôle mis à jour", {
        description: `Le rôle de l'utilisateur a été modifié avec succès.`,
      });
      
    } catch (error) {
      console.error('Update role error:', error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de mettre à jour le rôle de l'utilisateur.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Check if user has sufficient permissions
  const hasPermission = (requiredRole: UserRole): boolean => {
    if (!user || !user.role) return false;
    
    const userRoleValue = roleHierarchy[user.role] || 0;
    const requiredRoleValue = roleHierarchy[requiredRole] || 0;
    
    return userRoleValue >= requiredRoleValue;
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
        resetPassword,
        updateUserRole,
        hasPermission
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
