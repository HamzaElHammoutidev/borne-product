import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import authService, { EnterpriseRegisterRequest } from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import RoleBasedAccess from '@/components/RoleBasedAccess';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { PlusCircle, Users } from 'lucide-react';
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
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { DataTable } from '@/components/ui/data-table';
import { useNavigate } from 'react-router-dom';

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

const createEnterpriseSchema = z.object({
  name: z.string().min(1, 'Enterprise name is required'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').optional(),
  ice: z.string().optional(),
  rc: z.string().optional(),
});

type CreateEnterpriseFormValues = z.infer<typeof createEnterpriseSchema>;

const EnterpriseManagement = () => {
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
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

  // Fetch enterprises on component mount
  useEffect(() => {
    const fetchEnterprises = async () => {
      try {
        const data = await authService.getAllEnterprises();
        console.log('Fetched enterprises:', data);
        if (Array.isArray(data)) {
          setEnterprises(data);
        } else {
          throw new Error('Fetched data is not an array');
        }
      } catch (error) {
        console.error('Error fetching enterprises:', error);
        toast('Error', {
          description: 'Failed to load enterprises. Please try again.',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchEnterprises();
  }, []);

  const onSubmit = async (data: CreateEnterpriseFormValues) => {
    try {
      // Ensure that all required fields are included in the request
      const newEnterprise: EnterpriseRegisterRequest = {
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

  const handleViewUsers = (enterpriseId: string) => {
    navigate(`/admin/enterprises/${enterpriseId}/users`);
  };

  const columns = [
    {
      accessorKey: 'name' as keyof Enterprise,
      header: 'Name',
    },
    {
      accessorKey: 'email' as keyof Enterprise,
      header: 'Email',
    },
    {
      accessorKey: 'phone' as keyof Enterprise,
      header: 'Phone',
    },
    {
      accessorKey: 'createdAt' as keyof Enterprise,
      header: 'Created At',
      cell: (enterprise: Enterprise) => {
        const date = new Date(enterprise.createdAt);
        return date.toLocaleDateString();
      },
    },
    {
      accessorKey: 'id' as keyof Enterprise,
      header: 'Actions',
      cell: (enterprise: Enterprise) => (
        <div className="flex items-center gap-2">
          <Button 
            size="sm" 
            variant="ghost" 
            onClick={() => handleViewUsers(enterprise.id)}
          >
            <Users className="h-4 w-4 mr-2" />
            View Users
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <RoleBasedAccess allowedRoles={['superadmin']}>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Enterprise Management</h1>
            <div className="flex gap-2">
              <RoleBasedAccess allowedRoles={['superadmin']}>
                <Button onClick={() => setIsDialogOpen(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Enterprise
                </Button>
              </RoleBasedAccess>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">All Enterprises</h2>
            <p className="mb-6">Manage all enterprises in the system. You can add new enterprises and view their users.</p>
            
            <DataTable<Enterprise>
              columns={columns}
              data={enterprises}
              isLoading={isLoading}
              searchPlaceholder="Search enterprises..."
              keyExtractor={(enterprise) => enterprise.id}
              searchable={true}
            />
          </div>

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
        </div>
      </RoleBasedAccess>
    </DashboardLayout>
  );
};

export default EnterpriseManagement;