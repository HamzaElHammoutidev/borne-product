import React, { useState } from 'react';
import { format } from 'date-fns';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  Users, 
  Tag,
  Folder,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useClientGroups } from '@/shared/hooks/useClientGroups';
import ClientGroupForm from './ClientGroupForm';
import { ClientGroup } from '@/shared/services/clientGroupService';

const ClientGroupsList: React.FC = () => {
  const { 
    groups, 
    isLoading, 
    deleteGroup, 
    isDeleting,
    refetch
  } = useClientGroups();
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<ClientGroup | null>(null);

  const handleEdit = (group: ClientGroup) => {
    setSelectedGroup(group);
    setIsFormOpen(true);
  };

  const handleDelete = async (group: ClientGroup) => {
    if (window.confirm(`Are you sure you want to delete group "${group.name}"?`)) {
      try {
        deleteGroup(group.id);
      } catch (error) {
        console.error('Error deleting group:', error);
      }
    }
  };

  const handleCloseForm = () => {
    setSelectedGroup(null);
    setIsFormOpen(false);
    refetch();
  };

  const handleAddNew = () => {
    setSelectedGroup(null);
    setIsFormOpen(true);
  };

  // Get icon component based on icon name
  const getIconComponent = (iconName?: string) => {
    switch (iconName) {
      case 'users': return <Users className="h-5 w-5" />;
      case 'folder': return <Folder className="h-5 w-5" />;
      case 'tag': return <Tag className="h-5 w-5" />;
      default: return <Users className="h-5 w-5" />;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Client Groups</CardTitle>
          <CardDescription>Loading groups...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Sort groups by sortOrder
  const sortedGroups = [...groups].sort((a, b) => 
    (a.sortOrder || 0) - (b.sortOrder || 0)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Client Groups</h2>
          <p className="text-muted-foreground">
            Organize clients into groups for better segmentation
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAddNew}>
              <PlusCircle className="mr-2 h-4 w-4" />
              New Group
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {selectedGroup ? 'Edit Client Group' : 'Create New Group'}
              </DialogTitle>
            </DialogHeader>
            <ClientGroupForm 
              group={selectedGroup} 
              onClose={handleCloseForm}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Groups Grid */}
      {sortedGroups.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Folder className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium text-gray-600 mb-2">No groups yet</p>
            <p className="text-sm text-muted-foreground mb-6">
              Create your first client group to start organizing your clients
            </p>
            <Button onClick={handleAddNew} variant="outline">
              <PlusCircle className="mr-2 h-4 w-4" />
              Create First Group
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedGroups.map((group) => (
            <Card 
              key={group.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              style={{ borderLeftWidth: '4px', borderLeftColor: group.color }}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `${group.color}20` }}
                    >
                      <div style={{ color: group.color }}>
                        {getIconComponent(group.icon)}
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-lg">{group.name}</CardTitle>
                      <CardDescription className="text-xs mt-1">
                        {group.memberCount} {group.memberCount === 1 ? 'client' : 'clients'}
                      </CardDescription>
                    </div>
                  </div>
                  
                  {!group.isActive && (
                    <Badge variant="secondary" className="text-xs">Inactive</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Description */}
                {group.description && (
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {group.description}
                  </p>
                )}
                
                {/* Tags */}
                {group.tags && group.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {group.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {group.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{group.tags.length - 3} more
                      </Badge>
                    )}
                  </div>
                )}
                
                {/* Group Type */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{group.groupType}</span>
                  <span>Created {format(new Date(group.createdAt), 'MMM dd')}</span>
                </div>
                
                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(group)}
                    className="flex-1"
                  >
                    <Edit className="mr-2 h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(group)}
                    disabled={isDeleting}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="View members (coming soon)"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClientGroupsList;

