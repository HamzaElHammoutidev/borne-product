import React, { useState, useEffect } from 'react';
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
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { DataTable, Column, Action } from '@/components/ui/data-table';
import { useEnterprise } from '@/context/EnterpriseContext';

const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email').min(1, 'Email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

const EnterpriseUserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const { user } = useAuth();
  const { enterprise } = useEnterprise();

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  // Fetch users on component mount
  useEffect(() => {
    const fetchUsers = async () => {
      if (!user?.enterpriseId) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await authService.getUsersByEnterprise(user.enterpriseId);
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
  }, [user?.enterpriseId]);

  const onSubmit = async (data: CreateUserFormValues) => {
    if (!user?.enterpriseId) {
      toast('Error', {
        description: 'Enterprise ID not found.',
      });
      return;
    }

    try {
      await authService.createEnterpriseUser(user.enterpriseId, {
        name: data.name,
        email: data.email,
        password: data.password,
        role: 'user',
      });
      
      toast('Success', {
        description: `User ${data.name} created successfully.`,
      });
      
      // Refresh user list
      const updatedUsers = await authService.getUsersByEnterprise(user.enterpriseId);
      setUsers(updatedUsers);
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error creating user:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to create user. Please try again.',
      });
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await authService.deleteUser(userId);
      
      toast('Success', {
        description: 'User deleted successfully.',
      });
      
      // Refresh user list
      if (user?.enterpriseId) {
        const updatedUsers = await authService.getUsersByEnterprise(user.enterpriseId);
        setUsers(updatedUsers);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to delete user. Please try again.',
      });
    }
  };

  const columns: Column<User>[] = [
    {
      id: 'name',
      header: 'Name',
      accessorKey: 'name',
    },
    {
      id: 'email',
      header: 'Email',
      accessorKey: 'email',
    },
    {
      id: 'role',
      header: 'Role',
      accessorKey: 'role',
      cell: ({ row }) => {
        const role = row.original.role;
        return (
          <span className="capitalize">{role}</span>
        );
      },
    },
    {
      id: 'createdAt',
      header: 'Created At',
      accessorKey: 'createdAt',
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
        return date.toLocaleDateString();
      },
    },
  ];

  const actions: Action<User>[] = [
    {
      label: 'Delete',
      icon: <Trash2 className="h-4 w-4" />,
      onClick: (user) => handleDeleteUser(user.id),
    },
  ];

  const regularUsers = users.filter(u => u.role === 'user');
  const canAddMoreUsers = regularUsers.length < 3;

  return (
    <DashboardLayout>
      <RoleBasedAccess allowedRoles={['admin']}>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">User Management</h1>
            <div className="flex gap-2">
              <Button 
                onClick={() => setIsDialogOpen(true)} 
                disabled={!canAddMoreUsers}
                title={canAddMoreUsers ? 'Add new user' : 'Maximum of 3 users reached'}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add User
              </Button>
            </div>
          </div>

          {!canAddMoreUsers && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
              <div className="flex">
                <div className="flex-shrink-0">
                  <UserCog className="h-5 w-5 text-yellow-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    You have reached the maximum limit of 3 users for your enterprise.
                    To add more users, you need to delete existing ones.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Enterprise: {enterprise?.name}</h2>
            <p className="mb-6">Manage users for your enterprise. You can add up to 3 users.</p>
            
            <DataTable
              columns={columns}
              data={users.filter(u => u.role === 'user')}
              actions={actions}
              isLoading={isLoading}
              searchPlaceholder="Search users..."
              searchColumn="name"
            />
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New User</DialogTitle>
                <DialogDescription>
                  Create a new user for your enterprise. You can add up to 3 users.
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

                  <DialogFooter>
                    <Button type="submit">Create User</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </RoleBasedAccess>
    </DashboardLayout>
  );
};

export default EnterpriseUserManagement; 