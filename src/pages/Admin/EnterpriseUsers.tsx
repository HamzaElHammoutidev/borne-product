import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { User } from '@/services/authService';
import authService from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import RoleBasedAccess from '@/components/RoleBasedAccess';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { PlusCircle, ArrowLeft, Trash2, UserCog } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { DataTable } from '@/components/ui/data-table';

interface Enterprise {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  taxId?: string;
  logo?: string;
  ice?: string;
  rc?: string;
  createdAt: string;
}

const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email').min(1, 'Email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['user', 'admin']),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

const EnterpriseUsers = () => {
  const { enterpriseId } = useParams<{ enterpriseId: string }>();
  const [users, setUsers] = useState<User[]>([]);
  const [enterprise, setEnterprise] = useState<Enterprise | null>(null);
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

  // Fetch enterprise and its users on component mount
  useEffect(() => {
    const fetchData = async () => {
      if (!enterpriseId) {
        setIsLoading(false);
        return;
      }

      try {
        // Fetch enterprise details
        const enterpriseData = await fetch(`/api/enterprises/${enterpriseId}`).then(res => res.json());
        setEnterprise(enterpriseData);

        // Fetch users for this enterprise
        const usersData = await authService.getUsersByEnterprise(enterpriseId);
        setUsers(usersData);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast('Error', {
          description: 'Failed to load enterprise data. Please try again.',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [enterpriseId]);

  const onSubmit = async (data: CreateUserFormValues) => {
    if (!enterpriseId) {
      toast('Error', {
        description: 'Enterprise ID not found.',
      });
      return;
    }

    try {
      await authService.createEnterpriseUser(enterpriseId, {
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role,
        enterpriseId,
      });
      
      toast('Success', {
        description: `User ${data.name} created successfully with role ${data.role}.`,
      });
      
      // Refresh user list
      const updatedUsers = await authService.getUsersByEnterprise(enterpriseId);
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
      if (enterpriseId) {
        const updatedUsers = await authService.getUsersByEnterprise(enterpriseId);
        setUsers(updatedUsers);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to delete user. Please try again.',
      });
    }
  };

  const columns = [
    {
      accessorKey: 'name',
      header: 'Name',
    },
    {
      accessorKey: 'email',
      header: 'Email',
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }: any) => {
        const role = row.original.role;
        return (
          <span className="capitalize">{role}</span>
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: 'Created At',
      cell: ({ row }: any) => {
        const date = new Date(row.original.createdAt);
        return date.toLocaleDateString();
      },
    },
  ];

  const actions = [
    {
      label: 'Delete',
      icon: <Trash2 className="h-4 w-4" />,
      onClick: (user: User) => handleDeleteUser(user.id),
    },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button variant="outline" className="mr-2" onClick={() => navigate('/admin/enterprises')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Enterprises
            </Button>
            <h1 className="text-3xl font-bold">Loading...</h1>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!enterprise) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button variant="outline" className="mr-2" onClick={() => navigate('/admin/enterprises')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Enterprises
            </Button>
            <h1 className="text-3xl font-bold">Enterprise Not Found</h1>
          </div>
          <p>The enterprise you are looking for does not exist or you don't have permission to view it.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <RoleBasedAccess allowedRoles={['superadmin']}>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button variant="outline" className="mr-2" onClick={() => navigate('/admin/enterprises')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Enterprises
            </Button>
            <h1 className="text-3xl font-bold">Users for {enterprise.name}</h1>
          </div>

          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-gray-600">
                {enterprise.address && <span className="block">{enterprise.address}</span>}
                {enterprise.email && <span className="block">{enterprise.email}</span>}
                {enterprise.phone && <span className="block">{enterprise.phone}</span>}
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setIsDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add User
              </Button>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Enterprise Users</h2>
            <p className="mb-6">Manage users for this enterprise. You can add both regular users and admin users.</p>
            
            <DataTable
              columns={columns}
              data={users}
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
                  Create a new user for {enterprise.name}.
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
      </RoleBasedAccess>
    </DashboardLayout>
  );
};

export default EnterpriseUsers; 