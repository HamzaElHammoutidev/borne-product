import React from 'react';
import { useAuth } from '@/context/AuthProvider';

interface RoleBasedAccessProps {
  allowedRoles: string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Component that conditionally renders children based on user role
 * 
 * @param allowedRoles - Array of roles that are allowed to see the children
 * @param children - Content to show if user has permission
 * @param fallback - Optional content to show if user doesn't have permission
 */
const RoleBasedAccess: React.FC<RoleBasedAccessProps> = ({
  allowedRoles,
  children,
  fallback = null,
}) => {
  const { user } = useAuth();

  // If user has required role, render children
  if (user && allowedRoles.includes(user.role)) {
    return <>{children}</>;
  }

  // Otherwise, render fallback or null
  return <>{fallback}</>;
};

export default RoleBasedAccess; 