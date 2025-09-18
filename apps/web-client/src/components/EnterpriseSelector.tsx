import React from 'react';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { useAuth } from '@/context/AuthProvider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Building2, Loader2 } from 'lucide-react';

const EnterpriseSelector: React.FC = () => {
  const { user } = useAuth();
  const { 
    selectedEnterprise, 
    setSelectedEnterprise, 
    availableEnterprises, 
    isLoading 
  } = useSuperAdmin();

  // Only show for superadmin users
  if (user?.role !== 'superadmin') {
    return null;
  }

  const handleEnterpriseChange = (enterpriseId: string) => {
    const enterprise = availableEnterprises.find(e => e.id === enterpriseId);
    setSelectedEnterprise(enterprise || null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center space-x-2 px-4 py-2 bg-muted rounded-lg">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Loading enterprises...</span>
      </div>
    );
  }

  if (availableEnterprises.length === 0) {
    return (
      <div className="flex items-center space-x-2 px-4 py-2 bg-muted rounded-lg">
        <Building2 className="h-4 w-4" />
        <span className="text-sm text-muted-foreground">No enterprises available</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      <Building2 className="h-4 w-4 text-muted-foreground" />
      <Select
        value={selectedEnterprise?.id || ''}
        onValueChange={handleEnterpriseChange}
      >
        <SelectTrigger className="w-[250px]">
          <SelectValue placeholder="Select an enterprise" />
        </SelectTrigger>
        <SelectContent>
          {availableEnterprises.map((enterprise) => (
            <SelectItem key={enterprise.id} value={enterprise.id}>
              <div className="flex flex-col">
                <span className="font-medium">{enterprise.name}</span>
                <span className="text-xs text-muted-foreground">
                  {enterprise.email}
                </span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default EnterpriseSelector;
