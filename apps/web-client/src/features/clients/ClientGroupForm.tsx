import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ClientGroup, CreateGroupRequest, UpdateGroupRequest } from '@/shared/services/clientGroupService';
import { useClientGroups } from '@/shared/hooks/useClientGroups';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

interface ClientGroupFormProps {
  group?: ClientGroup | null;
  onClose: () => void;
}

const ClientGroupForm: React.FC<ClientGroupFormProps> = ({ group, onClose }) => {
  const { createGroup, updateGroup, isCreating, isUpdating } = useClientGroups();
  
  const [formData, setFormData] = useState<CreateGroupRequest>({
    name: '',
    description: '',
    groupType: 'MANUAL',
    color: '#3B82F6',
    icon: 'users',
    tags: [],
    sortOrder: 0,
  });
  
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load existing group data for editing
  useEffect(() => {
    if (group) {
      setFormData({
        name: group.name,
        description: group.description || '',
        groupType: group.groupType || 'MANUAL',
        color: group.color || '#3B82F6',
        icon: group.icon || 'users',
        tags: group.tags || [],
        sortOrder: group.sortOrder || 0,
      });
    }
  }, [group]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Group name is required';
    }

    if (formData.name.length > 100) {
      newErrors.name = 'Group name must not exceed 100 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      if (group) {
        // Update existing group
        const updateData: UpdateGroupRequest = {
          name: formData.name,
          description: formData.description || undefined,
          groupType: formData.groupType,
          color: formData.color,
          icon: formData.icon,
          tags: formData.tags,
          sortOrder: formData.sortOrder,
        };
        
        updateGroup({ groupId: group.id, data: updateData });
      } else {
        // Create new group
        createGroup(formData);
      }
      
      onClose();
    } catch (error) {
      console.error('Error submitting group form:', error);
    }
  };

  const handleChange = (field: keyof CreateGroupRequest, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim().toLowerCase();
    if (trimmedTag && !formData.tags?.includes(trimmedTag)) {
      handleChange('tags', [...(formData.tags || []), trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    handleChange('tags', formData.tags?.filter(tag => tag !== tagToRemove) || []);
  };

  const handleTagInputKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const isSubmitting = isCreating || isUpdating;

  // Predefined color options
  const colorOptions = [
    { value: '#3B82F6', label: 'Blue' },
    { value: '#10B981', label: 'Green' },
    { value: '#F59E0B', label: 'Orange' },
    { value: '#EF4444', label: 'Red' },
    { value: '#8B5CF6', label: 'Purple' },
    { value: '#EC4899', label: 'Pink' },
    { value: '#6366F1', label: 'Indigo' },
    { value: '#14B8A6', label: 'Teal' },
  ];

  // Predefined icon options
  const iconOptions = [
    { value: 'users', label: 'Users' },
    { value: 'star', label: 'Star' },
    { value: 'building', label: 'Building' },
    { value: 'briefcase', label: 'Briefcase' },
    { value: 'tag', label: 'Tag' },
    { value: 'folder', label: 'Folder' },
    { value: 'target', label: 'Target' },
    { value: 'award', label: 'Award' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Group Name */}
      <div className="space-y-2">
        <Label htmlFor="name">
          Group Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="e.g., VIP Clients, Enterprise, SMB"
          className={errors.name ? 'border-red-500' : ''}
          disabled={isSubmitting}
        />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name}</p>
        )}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Describe this client group..."
          rows={3}
          disabled={isSubmitting}
        />
      </div>

      {/* Color Picker */}
      <div className="space-y-2">
        <Label>Color</Label>
        <div className="flex gap-2 flex-wrap">
          {colorOptions.map((color) => (
            <button
              key={color.value}
              type="button"
              onClick={() => handleChange('color', color.value)}
              className={`
                w-10 h-10 rounded-full border-2 transition-all
                ${formData.color === color.value ? 'border-gray-900 scale-110' : 'border-gray-300'}
              `}
              style={{ backgroundColor: color.value }}
              title={color.label}
              disabled={isSubmitting}
            />
          ))}
        </div>
      </div>

      {/* Icon Selector */}
      <div className="space-y-2">
        <Label htmlFor="icon">Icon</Label>
        <select
          id="icon"
          value={formData.icon}
          onChange={(e) => handleChange('icon', e.target.value)}
          className="w-full px-3 py-2 border rounded-md"
          disabled={isSubmitting}
        >
          {iconOptions.map((icon) => (
            <option key={icon.value} value={icon.value}>
              {icon.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <Label htmlFor="tagInput">Tags</Label>
        <div className="flex gap-2">
          <Input
            id="tagInput"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyPress={handleTagInputKeyPress}
            placeholder="Add tags (press Enter)"
            disabled={isSubmitting}
          />
          <Button
            type="button"
            onClick={handleAddTag}
            variant="outline"
            disabled={isSubmitting || !tagInput.trim()}
          >
            Add
          </Button>
        </div>
        
        {formData.tags && formData.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {formData.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-sm">
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="ml-1 hover:text-red-600"
                  disabled={isSubmitting}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Sort Order */}
      <div className="space-y-2">
        <Label htmlFor="sortOrder">Sort Order</Label>
        <Input
          id="sortOrder"
          type="number"
          value={formData.sortOrder}
          onChange={(e) => handleChange('sortOrder', parseInt(e.target.value) || 0)}
          placeholder="0"
          min="0"
          disabled={isSubmitting}
        />
        <p className="text-xs text-gray-500">Lower numbers appear first in lists</p>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-2 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              {group ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            group ? 'Update Group' : 'Create Group'
          )}
        </Button>
      </div>
    </form>
  );
};

export default ClientGroupForm;

