import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Contact, CreateContactRequest, UpdateContactRequest } from '@/shared/services/contactService';
import { useContacts } from '@/shared/hooks/useContacts';

interface ContactFormProps {
  clientId: string;
  contact?: Contact | null;
  onClose: () => void;
}

const ContactForm: React.FC<ContactFormProps> = ({ clientId, contact, onClose }) => {
  const { createContact, updateContact, isCreating, isUpdating } = useContacts(clientId);
  
  const [formData, setFormData] = useState<CreateContactRequest>({
    fullName: '',
    email: '',
    phone: '',
    position: '',
    isPrimary: false,
    notes: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load existing contact data for editing
  useEffect(() => {
    if (contact) {
      setFormData({
        fullName: contact.fullName,
        email: contact.email || '',
        phone: contact.phone || '',
        position: contact.position || '',
        isPrimary: contact.isPrimary,
        notes: contact.notes || '',
      });
    }
  }, [contact]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (formData.phone && !/^[+]?[\d\s\-\(\)]{7,20}$/.test(formData.phone)) {
      newErrors.phone = 'Invalid phone format';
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
      if (contact) {
        // Update existing contact
        const updateData: UpdateContactRequest = {
          fullName: formData.fullName,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          position: formData.position || undefined,
          notes: formData.notes || undefined,
        };
        
        updateContact({ contactId: contact.id, data: updateData });
      } else {
        // Create new contact
        createContact(formData);
      }
      
      onClose();
    } catch (error) {
      console.error('Error submitting contact form:', error);
    }
  };

  const handleChange = (field: keyof CreateContactRequest, value: any) => {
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

  const isSubmitting = isCreating || isUpdating;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Full Name */}
      <div className="space-y-2">
        <Label htmlFor="fullName">
          Full Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="fullName"
          value={formData.fullName}
          onChange={(e) => handleChange('fullName', e.target.value)}
          placeholder="e.g., Hassan Alami"
          className={errors.fullName ? 'border-red-500' : ''}
          disabled={isSubmitting}
        />
        {errors.fullName && (
          <p className="text-sm text-red-500">{errors.fullName}</p>
        )}
      </div>

      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => handleChange('email', e.target.value)}
          placeholder="e.g., hassan@company.ma"
          className={errors.email ? 'border-red-500' : ''}
          disabled={isSubmitting}
        />
        {errors.email && (
          <p className="text-sm text-red-500">{errors.email}</p>
        )}
      </div>

      {/* Phone */}
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          value={formData.phone}
          onChange={(e) => handleChange('phone', e.target.value)}
          placeholder="e.g., +212 661 123 456"
          className={errors.phone ? 'border-red-500' : ''}
          disabled={isSubmitting}
        />
        {errors.phone && (
          <p className="text-sm text-red-500">{errors.phone}</p>
        )}
      </div>

      {/* Position */}
      <div className="space-y-2">
        <Label htmlFor="position">Position / Role</Label>
        <Input
          id="position"
          value={formData.position}
          onChange={(e) => handleChange('position', e.target.value)}
          placeholder="e.g., CEO, CFO, Manager"
          disabled={isSubmitting}
        />
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => handleChange('notes', e.target.value)}
          placeholder="Additional notes about this contact"
          rows={3}
          disabled={isSubmitting}
        />
      </div>

      {/* Is Primary */}
      <div className="flex items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <Label htmlFor="isPrimary" className="text-base">
            Primary Contact
          </Label>
          <p className="text-sm text-muted-foreground">
            Set this as the main point of contact for the client
          </p>
        </div>
        <Switch
          id="isPrimary"
          checked={formData.isPrimary}
          onCheckedChange={(checked) => handleChange('isPrimary', checked)}
          disabled={isSubmitting}
        />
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
              {contact ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            contact ? 'Update Contact' : 'Create Contact'
          )}
        </Button>
      </div>
    </form>
  );
};

export default ContactForm;

