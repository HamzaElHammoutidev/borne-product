import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthProvider';
import AppLoading from '@/shared/components/AppLoading';

interface RoleBasedRouteProps {
  allowedRoles: string[];
}

const RoleBasedRoute: React.FC<RoleBasedRouteProps> = ({ allowedRoles }) => {
  const { user, isLoading, hasRole } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return <AppLoading />;
  }

  // Check if user has required role
  if (!user || !allowedRoles.some(role => hasRole(role))) {
    return <Navigate to="/dashboard" replace />;
  }

  // Render child routes if user has required role
  return <Outlet />;
};

export default RoleBasedRoute; 