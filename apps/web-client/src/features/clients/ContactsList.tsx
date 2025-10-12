import React, { useState } from 'react';
import { format } from 'date-fns';
import { 
  PlusCircle, 
  Edit, 
  Trash2, 
  Star, 
  Mail, 
  Phone, 
  Briefcase,
  StarOff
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
import { useContacts } from '@/shared/hooks/useContacts';
import ContactForm from './ContactForm';
import { Contact } from '@/shared/services/contactService';

interface ContactsListProps {
  clientId: string;
  clientName: string;
}

const ContactsList: React.FC<ContactsListProps> = ({ clientId, clientName }) => {
  const { 
    contacts, 
    isLoading, 
    deleteContact, 
    setPrimaryContact,
    isDeleting,
    isSettingPrimary,
    refetch
  } = useContacts(clientId);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const handleEdit = (contact: Contact) => {
    setSelectedContact(contact);
    setIsFormOpen(true);
  };

  const handleDelete = async (contact: Contact) => {
    if (window.confirm(`Are you sure you want to delete contact "${contact.fullName}"?`)) {
      try {
        deleteContact(contact.id);
      } catch (error) {
        console.error('Error deleting contact:', error);
      }
    }
  };

  const handleSetPrimary = async (contact: Contact) => {
    try {
      setPrimaryContact(contact.id);
    } catch (error) {
      console.error('Error setting primary contact:', error);
    }
  };

  const handleCloseForm = () => {
    setSelectedContact(null);
    setIsFormOpen(false);
    refetch();
  };

  const handleAddNew = () => {
    setSelectedContact(null);
    setIsFormOpen(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Contacts</CardTitle>
          <CardDescription>Loading contacts...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Contacts</CardTitle>
            <CardDescription>
              Manage contact persons for {clientName}
            </CardDescription>
          </div>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleAddNew} size="sm">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Contact
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>
                  {selectedContact ? 'Edit Contact' : 'Add New Contact'}
                </DialogTitle>
              </DialogHeader>
              <ContactForm 
                clientId={clientId} 
                contact={selectedContact} 
                onClose={handleCloseForm}
              />
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {contacts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="mb-4">No contacts yet</p>
            <Button onClick={handleAddNew} variant="outline">
              <PlusCircle className="mr-2 h-4 w-4" />
              Add First Contact
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className={`
                  p-4 rounded-lg border transition-colors
                  ${contact.isPrimary ? 'border-primary bg-primary/5' : 'border-gray-200 bg-white'}
                  hover:bg-gray-50
                `}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Header with name and primary badge */}
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-semibold text-lg">{contact.fullName}</h4>
                      {contact.isPrimary && (
                        <Badge variant="default" className="bg-yellow-500">
                          <Star className="h-3 w-3 mr-1 fill-current" />
                          Primary
                        </Badge>
                      )}
                      {!contact.isActive && (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </div>
                    
                    {/* Contact details */}
                    <div className="space-y-1 text-sm text-gray-600">
                      {contact.position && (
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-3 w-3" />
                          <span>{contact.position}</span>
                        </div>
                      )}
                      {contact.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-3 w-3" />
                          <a 
                            href={`mailto:${contact.email}`}
                            className="text-primary hover:underline"
                          >
                            {contact.email}
                          </a>
                        </div>
                      )}
                      {contact.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-3 w-3" />
                          <a 
                            href={`tel:${contact.phone}`}
                            className="text-primary hover:underline"
                          >
                            {contact.phone}
                          </a>
                        </div>
                      )}
                      {contact.notes && (
                        <div className="mt-2 text-xs text-gray-500 italic">
                          {contact.notes}
                        </div>
                      )}
                      <div className="text-xs text-gray-400 mt-2">
                        Added {format(new Date(contact.createdAt), 'MMM dd, yyyy')}
                      </div>
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex flex-col gap-1 ml-4">
                    {!contact.isPrimary && contact.isActive && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleSetPrimary(contact)}
                        disabled={isSettingPrimary}
                        title="Set as primary contact"
                      >
                        <StarOff className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(contact)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(contact)}
                      disabled={isDeleting}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ContactsList;

