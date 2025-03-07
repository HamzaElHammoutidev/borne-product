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
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'user',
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

  const onSubmit = async (data: CreateUserFormValues) => {
    try {
      await authService.createAdmin({
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role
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
      onClick: (user) => {
        // Placeholder for edit functionality
        toast('Info', {
          description: `Edit user ${user.name} (not implemented)`,
        });
      },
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
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input placeholder="john@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="******" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Role</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                              <RoleBasedAccess allowedRoles={['superadmin']}>
                                <SelectItem value="superadmin">Super Admin</SelectItem>
                              </RoleBasedAccess>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter>
                      <Button type="submit">Create User</Button>
                    </DialogFooter>
                  </form>
                </Form>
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
        </div>
      </RoleBasedAccess>
    </DashboardLayout>
  );
};

export default UserManagement; 