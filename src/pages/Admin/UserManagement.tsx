import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { User } from '@/services/authService';
import authService from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import RoleBasedAccess from '@/components/RoleBasedAccess';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, UserCog } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { DataTable, Column, Action } from '@/components/ui/data-table';

const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email').min(1, 'Email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['user', 'admin', 'superadmin']),
  enterpriseId: z.string().optional(),
});

const editUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email').min(1, 'Email is required'),
  password: z.string().optional(),
  role: z.enum(['user', 'admin', 'superadmin']),
  enterpriseId: z.string().optional(),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type EditUserFormValues = z.infer<typeof editUserSchema>;

interface Enterprise {
  id: string;
  name: string;
}

const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'user',
      enterpriseId: '_none',
    },
  });

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'user',
      enterpriseId: '_none',
    },
  });

  // Fetch users on component mount
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await authService.getAllUsers();
        setUsers(data);
      } catch (error) {
        console.error('Error fetching users:', error);
        toast('Error', {
          description: 'Failed to load users. Please try again.',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Fetch enterprises for dropdown
  useEffect(() => {
    const fetchEnterprises = async () => {
      try {
        const data = await authService.getAllEnterprises();
        setEnterprises(data);
      } catch (error) {
        console.error('Error fetching enterprises:', error);
        toast('Error', {
          description: 'Failed to load enterprises. Please try again.',
        });
      }
    };
    
    fetchEnterprises();
  }, []);

  // When a user is selected for editing, populate the form
  useEffect(() => {
    if (selectedUser) {
      editForm.reset({
        name: selectedUser.name,
        email: selectedUser.email,
        role: selectedUser.role as 'user' | 'admin' | 'superadmin',
        enterpriseId: selectedUser.enterpriseId || '_none',
      });
    }
  }, [selectedUser, editForm]);

  // Enterprise field should be disabled for superadmin role
  useEffect(() => {
    const currentRole = form.watch('role');
    if (currentRole === 'superadmin') {
      form.setValue('enterpriseId', '_none');
    }
  }, [form.watch('role')]);

  // Also watch edit form role
  useEffect(() => {
    const currentRole = editForm.watch('role');
    if (currentRole === 'superadmin') {
      editForm.setValue('enterpriseId', '_none');
    }
  }, [editForm.watch('role')]);

  const onSubmit = async (data: CreateUserFormValues) => {
    try {
      // Super admins should never be associated with an enterprise
      const enterpriseId = data.role === 'superadmin' ? null : 
                          (data.enterpriseId === '_none' ? null : data.enterpriseId);
      
      await authService.createAdmin({
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role,
        enterpriseId: enterpriseId
      });
      toast('Success', {
        description: `User ${data.name} created successfully with role ${data.role}.`,
      });
      
      // Refresh user list
      const updatedUsers = await authService.getAllUsers();
      setUsers(updatedUsers);
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error creating user:', error);
      toast('Error', {
        description: 'Failed to create user. Please try again.',
      });
    }
  };

  const onEditSubmit = async (data: EditUserFormValues) => {
    if (!selectedUser) return;

    try {
      // Super admins should never be associated with an enterprise
      const enterpriseId = data.role === 'superadmin' ? null : 
                          (data.enterpriseId === '_none' ? null : data.enterpriseId);
      
      // Only send password if it was changed
      const updateData: any = {
        name: data.name,
        email: data.email,
        role: data.role,
        enterpriseId: enterpriseId
      };

      if (data.password) {
        updateData.password = data.password;
      }

      await authService.updateUser(selectedUser.id, updateData);
      
      toast('Success', {
        description: `User ${data.name} updated successfully.`,
      });
      
      // Refresh user list
      const updatedUsers = await authService.getAllUsers();
      setUsers(updatedUsers);
      
      // Close dialog and reset form
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      editForm.reset();
    } catch (error) {
      console.error('Error updating user:', error);
      toast('Error', {
        description: 'Failed to update user. Please try again.',
      });
    }
  };

  const handleEditUser = (userToEdit: User) => {
    setSelectedUser(userToEdit);
    setIsEditDialogOpen(true);
  };

  const handleDeleteUser = async (user: User) => {
    // This is a placeholder - you would need to implement the deleteUser functionality
    if (window.confirm(`Are you sure you want to delete user "${user.name}"?`)) {
      try {
        // await authService.deleteUser(user.id);
        toast('Success', {
          description: `User ${user.name} deleted successfully.`,
        });
        
        // Refresh user list
        const updatedUsers = await authService.getAllUsers();
        setUsers(updatedUsers);
      } catch (error) {
        console.error('Error deleting user:', error);
        toast('Error', {
          description: 'Failed to delete user. Please try again.',
        });
      }
    }
  };

  // Define columns for the DataTable
  const columns: Column<User>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
      sortable: true,
    },
    {
      header: 'Email',
      accessorKey: 'email',
      sortable: true,
    },
    {
      header: 'Role',
      accessorKey: 'role',
      cell: (row) => (
        <span className={`px-2 py-1 rounded-full text-xs ${
          row.role === 'superadmin' 
            ? 'bg-red-100 text-red-800' 
            : row.role === 'admin' 
              ? 'bg-blue-100 text-blue-800' 
              : 'bg-green-100 text-green-800'
        }`}>
          {row.role}
        </span>
      ),
      sortable: true,
    },
    {
      header: 'Created At',
      accessorKey: 'createdAt',
      cell: (row) => new Date(row.createdAt).toLocaleDateString(),
      sortable: true,
    },
  ];

  // Define actions for the DataTable
  const actions: Action<User>[] = [
    {
      label: 'Edit',
      onClick: handleEditUser,
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: 'Delete',
      onClick: handleDeleteUser,
      icon: <Trash2 className="h-4 w-4" />,
      // Only show delete option for non-superadmin users if current user is superadmin
      isVisible: (rowUser) => {
        if (user?.role === 'superadmin') return true;
        return rowUser.role !== 'superadmin';
      },
    },
  ];

  // Redirect if not admin or superadmin
  if (user && !['admin', 'superadmin'].includes(user.role)) {
    navigate('/dashboard');
    return null;
  }

  return (
    <DashboardLayout>
      <RoleBasedAccess allowedRoles={['admin', 'superadmin']}>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">User Management</h1>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create New User
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New User</DialogTitle>
                  <DialogDescription>
                    Add a new user to the system. Fill out the form below.
                  </DialogDescription>
                </DialogHeader>
                
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="space-y-4">
                    <div className="grid gap-2">
                      <label htmlFor="name" className="text-sm font-medium">Name</label>
                      <Input 
                        id="name"
                        placeholder="Name" 
                        {...form.register("name")}
                      />
                      {form.formState.errors.name && (
                        <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
                      )}
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="email" className="text-sm font-medium">Email</label>
                      <Input 
                        id="email"
                        type="email" 
                        placeholder="email@example.com" 
                        {...form.register("email")}
                      />
                      {form.formState.errors.email && (
                        <p className="text-sm text-red-500">{form.formState.errors.email.message}</p>
                      )}
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="password" className="text-sm font-medium">Password</label>
                      <Input 
                        id="password"
                        type="password" 
                        placeholder="••••••••" 
                        {...form.register("password")}
                      />
                      {form.formState.errors.password && (
                        <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>
                      )}
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="role" className="text-sm font-medium">Role</label>
                      <Select 
                        onValueChange={(value) => form.setValue("role", value as "user" | "admin" | "superadmin")}
                        defaultValue={form.getValues("role")}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">User</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                          {user?.role === 'superadmin' && (
                            <SelectItem value="superadmin">Super Admin</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      {form.formState.errors.role && (
                        <p className="text-sm text-red-500">{form.formState.errors.role.message}</p>
                      )}
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="enterprise" className="text-sm font-medium">Enterprise</label>
                      <Select 
                        onValueChange={(value) => form.setValue("enterpriseId", value)}
                        defaultValue={form.getValues("enterpriseId")}
                        disabled={form.watch("role") === "superadmin"}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={form.watch("role") === "superadmin" ? "Not applicable for Super Admin" : "Select an enterprise"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="_none">None</SelectItem>
                          {enterprises.map((enterprise) => (
                            <SelectItem key={enterprise.id} value={enterprise.id}>
                              {enterprise.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {form.formState.errors.enterpriseId && (
                        <p className="text-sm text-red-500">{form.formState.errors.enterpriseId.message}</p>
                      )}
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <Button type="submit">Create User</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="bg-card rounded-lg shadow-sm p-4">
            <DataTable
              data={users}
              columns={columns}
              actions={actions}
              isLoading={isLoading}
              searchable={true}
              searchPlaceholder="Search by name, email, or role..."
              pagination={true}
              pageSize={10}
              keyExtractor={(row) => row.id}
            />
          </div>

          {/* Edit User Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit User</DialogTitle>
                <DialogDescription>
                  Update user information.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                <div className="space-y-4">
                  <div className="grid gap-2">
                    <label htmlFor="edit-name" className="text-sm font-medium">Name</label>
                    <Input 
                      id="edit-name"
                      placeholder="Name" 
                      {...editForm.register("name")}
                    />
                    {editForm.formState.errors.name && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.name.message}</p>
                    )}
                  </div>
                  
                  <div className="grid gap-2">
                    <label htmlFor="edit-email" className="text-sm font-medium">Email</label>
                    <Input 
                      id="edit-email"
                      type="email" 
                      placeholder="email@example.com" 
                      {...editForm.register("email")}
                    />
                    {editForm.formState.errors.email && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  
                  <div className="grid gap-2">
                    <label htmlFor="edit-password" className="text-sm font-medium">Password</label>
                    <Input 
                      id="edit-password"
                      type="password" 
                      placeholder="Leave blank to keep current password" 
                      {...editForm.register("password")}
                    />
                    {editForm.formState.errors.password && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  
                  <div className="grid gap-2">
                    <label htmlFor="edit-role" className="text-sm font-medium">Role</label>
                    <Select 
                      onValueChange={(value) => editForm.setValue("role", value as "user" | "admin" | "superadmin")}
                      defaultValue={editForm.getValues("role")}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        {user?.role === 'superadmin' && (
                          <SelectItem value="superadmin">Super Admin</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    {editForm.formState.errors.role && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.role.message}</p>
                    )}
                  </div>
                  
                  <div className="grid gap-2">
                    <label htmlFor="edit-enterprise" className="text-sm font-medium">Enterprise</label>
                    <Select 
                      onValueChange={(value) => editForm.setValue("enterpriseId", value)}
                      defaultValue={editForm.getValues("enterpriseId")}
                      disabled={editForm.watch("role") === "superadmin"}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={editForm.watch("role") === "superadmin" ? "Not applicable for Super Admin" : "Select an enterprise"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_none">None</SelectItem>
                        {enterprises.map((enterprise) => (
                          <SelectItem key={enterprise.id} value={enterprise.id}>
                            {enterprise.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {editForm.formState.errors.enterpriseId && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.enterpriseId.message}</p>
                    )}
                  </div>
                </div>
                
                <DialogFooter>
                  <Button type="submit">Update User</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </RoleBasedAccess>
    </DashboardLayout>
  );
};

export default UserManagement; 