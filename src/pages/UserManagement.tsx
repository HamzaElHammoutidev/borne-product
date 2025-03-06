
import React, { useState } from 'react';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { UserCheck, UserX, Shield, AlertTriangle } from 'lucide-react';
import userService from '@/services/userService';
import { toast } from 'sonner';

const UserManagement = () => {
  const { user, updateUserRole, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  
  // Fetch all users (admin only feature)
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => userService.getAllUsers(),
    // Enable the query for both admin and superadmin roles
    enabled: !!user && (user.role === 'admin' || user.role === 'superadmin')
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

  // Mutation to delete a user
  const deleteUserMutation = useMutation({
    mutationFn: (userId: string) => userService.deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success("Utilisateur supprimé avec succès");
      setDeleteUserId(null);
    },
    onError: (error) => {
      toast.error(`Erreur lors de la suppression: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      setDeleteUserId(null);
    }
  });
  
  const handleRoleChange = (userId: string, newRole: UserRole) => {
    updateRoleMutation.mutate({ userId, role: newRole });
  };

  const confirmDeleteUser = (userId: string) => {
    setDeleteUserId(userId);
  };

  const handleDeleteUser = () => {
    if (deleteUserId) {
      deleteUserMutation.mutate(deleteUserId);
    }
  };
  
  return (
    <DashboardLayout>
      {/* Allow both admin and superadmin roles */}
      <RoleBasedGuard requiredRole="admin">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Gestion des utilisateurs</h1>
            <Shield className="h-6 w-6 text-blue-500" />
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
                          <div className="flex items-center space-x-2">
                            {/* Only superadmins can modify other superadmins */}
                            {(user?.id !== userItem.id && 
                              (userItem.role !== 'superadmin' || user?.role === 'superadmin')) && (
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
                                  {user?.role === 'superadmin' && (
                                    <SelectItem value="superadmin">Super Admin</SelectItem>
                                  )}
                                </SelectContent>
                              </Select>
                            )}
                            
                            {/* Delete user button - not available for your own account or for superadmins unless you're superadmin */}
                            {user?.id !== userItem.id && 
                             (userItem.role !== 'superadmin' || user?.role === 'superadmin') && (
                              <Button 
                                variant="destructive" 
                                size="sm"
                                onClick={() => confirmDeleteUser(userItem.id)}
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            )}
                            
                            {/* Can't change your own role or superadmin unless you're superadmin */}
                            {(user?.id === userItem.id || 
                              (userItem.role === 'superadmin' && user?.role !== 'superadmin')) && (
                              <span className="text-sm text-muted-foreground italic">
                                Non modifiable
                              </span>
                            )}
                          </div>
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

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteUserId} onOpenChange={(open) => !open && setDeleteUserId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irreversible.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-4">
            <AlertTriangle className="h-12 w-12 text-red-500" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUserId(null)}>
              Annuler
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteUser}
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending ? 'Suppression...' : 'Supprimer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
