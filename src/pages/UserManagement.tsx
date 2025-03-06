
import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import RoleBasedGuard from '@/components/RoleBasedGuard';
import { User, UserRole } from '@/services/authService';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserCheck } from 'lucide-react';
import userService from '@/services/userService';
import { toast } from 'sonner';

const UserManagement = () => {
  const { user, updateUserRole, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  
  // Fetch all users (admin only feature)
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => userService.getAllUsers(),
    // Enable the query for both admin and superadmin roles
    enabled: !!user && (hasPermission('admin') || hasPermission('superadmin'))
  });
  
  // Mutation to update user role
  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) => 
      updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success("Rôle de l'utilisateur mis à jour avec succès");
    },
    onError: (error) => {
      toast.error(`Erreur lors de la mise à jour du rôle: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  });
  
  const handleRoleChange = (userId: string, newRole: UserRole) => {
    updateRoleMutation.mutate({ userId, role: newRole });
  };
  
  return (
    <DashboardLayout>
      {/* Allow both admin and superadmin roles */}
      <RoleBasedGuard requiredRole="admin">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Gestion des utilisateurs</h1>
          </div>
          
          {isLoading ? (
            <div className="text-center py-10">
              <p>Chargement des utilisateurs...</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rôle actuel</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                        Aucun utilisateur trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((userItem: User) => (
                      <TableRow key={userItem.id}>
                        <TableCell>{userItem.name}</TableCell>
                        <TableCell>{userItem.email}</TableCell>
                        <TableCell>
                          <RoleBadge role={userItem.role || 'user'} />
                        </TableCell>
                        <TableCell>
                          {/* Only superadmins can modify other superadmins */}
                          {(user?.id !== userItem.id && 
                            (userItem.role !== 'superadmin' || hasPermission('superadmin'))) && (
                            <Select
                              disabled={updateRoleMutation.isPending}
                              defaultValue={userItem.role || 'user'}
                              onValueChange={(value: string) => 
                                handleRoleChange(userItem.id, value as UserRole)
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue placeholder="Sélectionner un rôle" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="user">Utilisateur</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                                {hasPermission('superadmin') && (
                                  <SelectItem value="superadmin">Super Admin</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          )}
                          {/* Can't change your own role or superadmin unless you're superadmin */}
                          {(user?.id === userItem.id || 
                            (userItem.role === 'superadmin' && !hasPermission('superadmin'))) && (
                            <span className="text-sm text-muted-foreground italic">
                              Non modifiable
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </RoleBasedGuard>
    </DashboardLayout>
  );
};

interface RoleBadgeProps {
  role: UserRole;
}

const RoleBadge: React.FC<RoleBadgeProps> = ({ role }) => {
  const getBadgeClasses = () => {
    switch (role) {
      case 'superadmin':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'admin':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'user':
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };
  
  const getRoleLabel = () => {
    switch (role) {
      case 'superadmin':
        return 'Super Admin';
      case 'admin':
        return 'Admin';
      case 'user':
      default:
        return 'Utilisateur';
    }
  };
  
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getBadgeClasses()}`}>
      <UserCheck className="w-3 h-3 mr-1" />
      {getRoleLabel()}
    </span>
  );
};

export default UserManagement;
