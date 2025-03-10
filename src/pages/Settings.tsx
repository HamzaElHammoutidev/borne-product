
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardLayout from '@/components/DashboardLayout';
import UserProfileSettings from '@/components/settings/UserProfileSettings';
import BusinessSettings from '@/components/settings/BusinessSettings';
import AppearanceSettings from '@/components/settings/AppearanceSettings';
import DocumentSettings from '@/components/settings/DocumentSettings';

const Settings = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Paramètres</h1>
          <p className="text-muted-foreground">Gérez vos paramètres et préférences</p>
        </div>
        
        <Tabs defaultValue="profile" className="space-y-4">
          <TabsList className="grid w-full md:w-auto grid-cols-4 h-auto">
            <TabsTrigger value="profile">Profil</TabsTrigger>
            <TabsTrigger value="business">Entreprise</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="appearance">Apparence</TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Profil Utilisateur</CardTitle>
                <CardDescription>
                  Gérez votre profil et informations personnelles
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UserProfileSettings />
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="business">
            <Card>
              <CardHeader>
                <CardTitle>Informations d'Entreprise</CardTitle>
                <CardDescription>
                  Gérez les détails de votre entreprise qui apparaîtront sur vos devis et factures
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BusinessSettings />
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle>Paramètres des Documents</CardTitle>
                <CardDescription>
                  Configurez les paramètres par défaut pour les devis et factures
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DocumentSettings />
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Apparence</CardTitle>
                <CardDescription>
                  Personnalisez l'apparence de votre interface
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AppearanceSettings />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
