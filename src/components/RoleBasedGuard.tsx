
import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/services/authService';

interface RoleBasedGuardProps {
  requiredRole: UserRole;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * A component that conditionally renders children based on user role
 */
const RoleBasedGuard: React.FC<RoleBasedGuardProps> = ({ 
  requiredRole, 
  children, 
  fallback = <NoPermissionMessage />
}) => {
  const { hasPermission, user } = useAuth();
  
  // Allow superadmin to access anything (explicitly check for superadmin role)
  if (user?.role === 'superadmin' || hasPermission(requiredRole)) {
    return <>{children}</>;
  }
  
  return <>{fallback}</>;
};

const NoPermissionMessage = () => (
  <div className="p-6 text-center">
    <h3 className="text-lg font-medium text-red-600 mb-2">Accès restreint</h3>
    <p className="text-slate-600">
      Vous n'avez pas les droits nécessaires pour accéder à cette fonctionnalité.
    </p>
  </div>
);

export default RoleBasedGuard;
