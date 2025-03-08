import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { User } from '@/services/authService';
import authService from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import RoleBasedAccess from '@/components/RoleBasedAccess';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { PlusCircle, ArrowLeft, Trash2, UserCog, Building, Mail, Phone, Globe, FileText, ShieldCheck } from 'lucide-react';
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
import { DataTable, Column, Action } from '@/components/ui/data-table';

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

// Add a function to transfer admin rights
const transferAdminRights = async (enterpriseId: string, currentAdminId: string, newAdminId: string) => {
  try {
    const response = await fetch(`/api/enterprises/${enterpriseId}/transfer-admin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        currentAdminId,
        newAdminId
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to transfer admin rights');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error transferring admin rights:', error);
    throw error;
  }
};

const EnterpriseUsers = () => {
  const { enterpriseId } = useParams<{ enterpriseId: string }>();
  const [users, setUsers] = useState<User[]>([]);
  const [enterprise, setEnterprise] = useState<Enterprise | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'user'
    }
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
        const enterpriseData = await authService.getEnterprise(enterpriseId);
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

  // Find the admin user
  useEffect(() => {
    const admin = users.find(user => user.role === 'admin');
    setAdminUser(admin || null);
  }, [users]);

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
      
      // Update the local state directly instead of fetching again
      setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
    } catch (error) {
      console.error('Error deleting user:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to delete user. Please try again.',
      });
    }
  };

  const handleTransferAdminRights = async () => {
    if (!adminUser || !selectedUserId || !enterpriseId) {
      toast('Error', {
        description: 'Missing required information for admin transfer.',
      });
      return;
    }

    try {
      await transferAdminRights(enterpriseId, adminUser.id, selectedUserId);
      
      toast('Success', {
        description: 'Admin rights transferred successfully.',
      });
      
      // Refresh user list
      if (enterpriseId) {
        const updatedUsers = await authService.getUsersByEnterprise(enterpriseId);
        setUsers(updatedUsers);
      }
      
      // Close dialog and reset selection
      setIsTransferDialogOpen(false);
      setSelectedUserId(null);
    } catch (error) {
      console.error('Error transferring admin rights:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to transfer admin rights. Please try again.',
      });
    }
  };

  const columns: Column<User>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
    },
    {
      header: 'Email',
      accessorKey: 'email',
    },
    {
      header: 'Role',
      accessorKey: 'role',
      cell: (row) => (
        <span className="capitalize">{row.role}</span>
      ),
    },
    {
      header: 'Created At',
      accessorKey: 'createdAt',
      cell: (row) => {
        const date = new Date(row.createdAt);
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
          


          <div className="flex justify-between items-center mb-6">
            <Button variant="outline" className="mr-2" onClick={() => navigate('/admin/enterprises')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Enterprises
            </Button>
            <div className="flex gap-2">
              {/* Only allow adding users if there are fewer than 3 regular users */}
              {users.filter(u => u.role === 'user').length < 3 ? (
                <Button onClick={() => setIsDialogOpen(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add User
                </Button>
              ) : (
                <div className="flex items-center">
                  <UserCog className="h-5 w-5 text-yellow-400 mr-2" />
                  <span className="text-sm text-yellow-700">
                    Maximum 3 users limit reached
                  </span>
                </div>
              )}

              {/* Transfer Admin Button - Only for Super Admins and only if there is an admin */}
              {adminUser && (
                <Button 
                  variant="outline"
                  onClick={() => setIsTransferDialogOpen(true)}
                >
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Transfer Admin Rights
                </Button>
              )}
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Enterprise Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center">
                  <Building className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-base">{enterprise.name}</p>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <Mail className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-base">{enterprise.email || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <Phone className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-base">{enterprise.phone || 'Not provided'}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <Globe className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-base">{enterprise.website || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <FileText className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-base"> ICE : {enterprise.ice || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <FileText className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-base">RC : {enterprise.rc || 'Not provided'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          

          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Users for {enterprise.name}</h2>
            </div>
            
            <DataTable<User>
              columns={columns}
              data={users}
              actions={actions}
              isLoading={isLoading}
              keyExtractor={(user) => user.id}
              searchable={true}
              searchPlaceholder="Search users..."
            />
          </div>

          

          {users.filter(u => u.role === 'user').length >= 3 && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
              <div className="flex">
                <div className="flex-shrink-0">
                  <UserCog className="h-5 w-5 text-yellow-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    This enterprise has reached the maximum limit of 3 users.
                    To add more users, you need to delete existing ones.
                  </p>
                </div>
              </div>
            </div>
          )}

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New User</DialogTitle>
                <DialogDescription>
                  Add a new user to {enterprise.name}. Fill out the form below.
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
                          <Input type="email" placeholder="john@example.com" {...field} />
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
                        <FormControl>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="submit" disabled={isLoading}>Create User</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          {/* Transfer Admin Dialog */}
          <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Transfer Admin Rights</DialogTitle>
                <DialogDescription>
                  Transfer admin rights from {adminUser?.name} to another user.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium mb-2">Current Admin:</h3>
                  <div className="p-3 bg-gray-100 rounded flex items-center">
                    <UserCog className="h-5 w-5 text-blue-500 mr-2" />
                    <div>
                      <p className="font-medium">{adminUser?.name}</p>
                      <p className="text-sm text-gray-500">{adminUser?.email}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium mb-2">New Admin:</h3>
                  <Select 
                    onValueChange={(value) => setSelectedUserId(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a user" />
                    </SelectTrigger>
                    <SelectContent>
                      {users
                        .filter(user => user.role === 'user') // Only regular users can be promoted
                        .map(user => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name} ({user.email})
                          </SelectItem>
                        ))
                      }
                    </SelectContent>
                  </Select>
                </div>

                <div className="bg-amber-50 p-3 rounded border border-amber-200">
                  <p className="text-sm text-amber-800">
                    <strong>Warning:</strong> This action will demote the current admin to a regular user and promote the selected user to admin.
                    This cannot be undone except by another transfer.
                  </p>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsTransferDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleTransferAdminRights}
                  disabled={!selectedUserId}
                  variant="default"
                >
                  Transfer Admin Rights
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </RoleBasedAccess>
    </DashboardLayout>
  );
};

export default EnterpriseUsers; 