import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Enterprise, User } from '@/types/shared';
import authService from '@/services/authService';
import { useAuth } from '@/context/AuthProvider';
import RoleBasedAccess from '@/components/RoleBasedAccess';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { PlusCircle, Users, UserPlus } from 'lucide-react';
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
import { useNavigate } from 'react-router-dom';

const createEnterpriseSchema = z.object({
  name: z.string().min(1, 'Enterprise name is required'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').optional(),
  ice: z.string().optional(),
  rc: z.string().optional(),
});

const assignUserSchema = z.object({
  userId: z.string().min(1, 'User is required'),
  enterpriseId: z.string().min(1, 'Enterprise is required'),
});

type CreateEnterpriseFormValues = z.infer<typeof createEnterpriseSchema>;
type AssignUserFormValues = z.infer<typeof assignUserSchema>;

const EnterpriseManagement = () => {
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedEnterprise, setSelectedEnterprise] = useState<Enterprise | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const form = useForm<CreateEnterpriseFormValues>({
    resolver: zodResolver(createEnterpriseSchema),
    defaultValues: {
      name: '',
      address: '',
      phone: '',
      email: '',
      ice: '',
      rc: '',
    },
  });

  const assignForm = useForm<AssignUserFormValues>({
    resolver: zodResolver(assignUserSchema),
    defaultValues: {
      userId: '',
      enterpriseId: '',
    },
  });

  // Fetch enterprises on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch enterprises
        const enterprisesData = await authService.getAllEnterprises();
        console.log('Fetched enterprises:', enterprisesData);
        if (Array.isArray(enterprisesData)) {
          setEnterprises(enterprisesData);
        } else {
          throw new Error('Fetched data is not an array');
        }

        // Fetch all users (for superadmin)
        if (user?.role === 'superadmin') {
          const usersData = await authService.getAllUsers();
          setAllUsers(usersData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast('Error', {
          description: 'Failed to load data. Please try again.',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user?.role]);

  const onSubmit = async (data: CreateEnterpriseFormValues) => {
    try {
      // Ensure that all required fields are included in the request
      const newEnterprise: CreateEnterpriseInput = {
        name: data.name, // Ensure 'name' is required
        address: data.address,
        phone: data.phone,
        email: data.email,
        ice: data.ice,
        rc: data.rc,
      };

      const createdEnterprise = await authService.createEnterprise(newEnterprise);
      
      toast('Success', {
        description: `Enterprise ${data.name} created successfully.`,
      });
      
      // Refresh enterprise list
      const updatedEnterprises = await authService.getAllEnterprises();
      setEnterprises(updatedEnterprises);
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error creating enterprise:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to create enterprise. Please try again.',
      });
    }
  };

  const handleAssignUser = async (data: AssignUserFormValues) => {
    try {
      await authService.addUserToEnterprise(data.userId, data.enterpriseId);
      
      toast('Success', {
        description: 'User assigned to enterprise successfully.',
      });
      
      // Refresh user list
      const updatedUsers = await authService.getAllUsers();
      setAllUsers(updatedUsers);
      
      // Close dialog and reset form
      setIsAssignDialogOpen(false);
      assignForm.reset();
    } catch (error) {
      console.error('Error assigning user to enterprise:', error);
      toast('Error', {
        description: error instanceof Error ? error.message : 'Failed to assign user to enterprise. Please try again.',
      });
    }
  };

  const handleViewUsers = (enterprise: Enterprise) => {
    navigate(`/admin/enterprises/${enterprise.id}/users`);
  };

  const columns: Column<Enterprise>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
    },
    {
      header: 'Email',
      accessorKey: 'email',
    },
    {
      header: 'Phone',
      accessorKey: 'phone',
    },
    {
      header: 'Created At',
      accessorKey: 'createdAt',
      cell: (enterprise) => {
        const date = new Date(enterprise.createdAt);
        return date.toLocaleDateString();
      },
    },
  ];

  const actions: Action<Enterprise>[] = [
    {
      label: 'View Users',
      icon: <Users className="h-4 w-4" />,
      onClick: handleViewUsers,
    },
  ];

  return (
    <DashboardLayout>
      <RoleBasedAccess allowedRoles={['superadmin']}>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Enterprise Management</h1>
            <div className="flex gap-2">
              <Button onClick={() => setIsDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Enterprise
              </Button>
              <Button onClick={() => setIsAssignDialogOpen(true)} variant="outline">
                <UserPlus className="mr-2 h-4 w-4" />
                Assign User
              </Button>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">All Enterprises</h2>
            <p className="mb-6">Manage all enterprises in the system. You can add new enterprises and view their users.</p>
            
            <DataTable<Enterprise>
              columns={columns}
              data={enterprises}
              actions={actions}
              isLoading={isLoading}
              searchPlaceholder="Search enterprises..."
              keyExtractor={(enterprise) => enterprise.id}
              searchable={true}
            />
          </div>

          {/* Add Enterprise Dialog */}
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Enterprise</DialogTitle>
                <DialogDescription>
                  Create a new enterprise in the system.
                </DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Enterprise Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Acme Inc." {...field} />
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
                          <Input placeholder="contact@acme.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="+212 5XX XXXXXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Input placeholder="123 Business St, City" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="ice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ICE</FormLabel>
                          <FormControl>
                            <Input placeholder="ICE Number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="rc"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>RC</FormLabel>
                          <FormControl>
                            <Input placeholder="RC Number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <DialogFooter>
                    <Button type="submit">Create Enterprise</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          {/* Assign User to Enterprise Dialog */}
          <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Assign User to Enterprise</DialogTitle>
                <DialogDescription>
                  Associate an existing user with an enterprise.
                </DialogDescription>
              </DialogHeader>

              <Form {...assignForm}>
                <form onSubmit={assignForm.handleSubmit(handleAssignUser)} className="space-y-4">
                  <FormField
                    control={assignForm.control}
                    name="userId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>User</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a user" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {allUsers
                              .filter(u => u.role !== 'superadmin') // Don't show superadmins
                              .map(user => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.name} ({user.email}) - {user.enterpriseId ? 'Has Enterprise' : 'No Enterprise'}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={assignForm.control}
                    name="enterpriseId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Enterprise</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select an enterprise" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {enterprises.map(enterprise => (
                              <SelectItem key={enterprise.id} value={enterprise.id}>
                                {enterprise.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button type="submit">Assign User</Button>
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

export default EnterpriseManagement;