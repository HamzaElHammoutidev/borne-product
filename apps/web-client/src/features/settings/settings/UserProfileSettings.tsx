import React, { useState } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { toast } from "sonner";
import { useAuth } from '@/context/AuthProvider';
import userService from '@/services/userService';
import { useTranslation } from '@/context/TranslationContext';
import { User } from '@/shared/types/userProfile';
import { validationSchemas } from '@/shared/validation/validationSchemas';
import { ValidationMiddleware } from '@/shared/validation/validationMiddleware';
import { useLoadingState } from '@/shared/hooks/useLoadingState';
import { LoadingButton, LoadingOverlay } from '@/shared/components/ui/loading';
import { useToastNotification } from '@/shared/components/ui/feedback';

// Use the centralized validation schema with password change support
const profileFormSchema = validationSchemas.profile.updateProfile.extend({
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
}).refine(data => {
  if (data.password && !data.confirmPassword) return false;
  if (!data.password && data.confirmPassword) return false;
  if (data.password && data.confirmPassword && data.password !== data.confirmPassword) return false;
  return true;
}, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"],
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const UserProfileSettings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  
  // Enhanced loading state management
  const [loadingState, loadingActions] = useLoadingState({
    timeout: 30000,
    showProgress: true,
    estimatedDuration: 5000,
    onTimeout: () => {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: t('settings.timeoutError'),
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: error.message,
      });
    },
    onSuccess: () => {
      toast({
        title: t('settings.success'),
        description: t('settings.profileDescription'),
      });
    }
  });
  
  // Enhanced notification system
  const { success, error, warning, info } = useToastNotification();
  
  // Initialize validation middleware
  const validationMiddleware = ValidationMiddleware.createStrict();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: ProfileFormValues) => {
    if (!user?.id) {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: t('settings.appearanceUpdateError'),
      });
      return;
    }

    // Start loading with progress tracking
    loadingActions.start(t('settings.updatingProfile'));
    
    try {
      const updateData: {
        name?: string;
        email?: string;
        password?: string;
      } = {
        name: data.name,
        email: data.email,
      };
      
      // Only include password if it was provided
      if (data.password) {
        updateData.password = data.password;
        loadingActions.setProgress(25, t('settings.validatingPassword'));
      }
      
      loadingActions.setProgress(50, t('settings.updatingProfile'));
      
      // Use validation middleware to wrap the API call
      await validationMiddleware.wrapApiCall(
        (validatedData) => userService.updateProfile(validatedData),
        updateData,
        validationSchemas.profile.updateProfile,
        validationSchemas.profile.updateProfile
      );
      
      loadingActions.setProgress(100, t('settings.profileUpdated'));
      
      // Show success notification
      success(t('settings.profileUpdated'), {
        title: t('settings.success'),
        duration: 3000
      });
      
      // Reset password fields
      form.setValue('password', '');
      form.setValue('confirmPassword', '');
      
      // Stop loading after a brief delay to show completion
      setTimeout(() => {
        loadingActions.stop(true);
      }, 500);
      
    } catch (error) {
      console.error('Profile update error:', error);
      
      // Show error notification with retry option
      error(t('settings.profileUpdateError'), {
        title: t('common.error'),
        persistent: true,
        actions: [
          {
            label: t('common.retry'),
            action: () => onSubmit(data),
            variant: 'outline',
            icon: <RefreshCw className="h-4 w-4" />
          }
        ]
      });
      
      loadingActions.setError(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map(n => n[0])
        .join("")
        .toUpperCase()
    : "U";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src="" alt={user?.name || "User"} />
          <AvatarFallback className="text-lg">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <h3 className="text-lg font-medium">{user?.name}</h3>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
        </div>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('clients.name')}</FormLabel>
                <FormControl>
                  <Input {...field} disabled={loadingState.isLoading} />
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
                <FormLabel>{t('auth.email')}</FormLabel>
                <FormControl>
                  <Input type="email" {...field} disabled={loadingState.isLoading} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('settings.newPassword')}</FormLabel>
                  <FormControl>
                    <Input type="password" {...field} disabled={loadingState.isLoading} />
                  </FormControl>
                  <FormDescription>
                    {t('settings.changePassword')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('settings.confirmNewPassword')}</FormLabel>
                  <FormControl>
                    <Input type="password" {...field} disabled={loadingState.isLoading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <LoadingButton 
            type="submit" 
            isLoading={loadingState.isLoading}
            loadingText={loadingState.message || t('common.saving')}
            disabled={loadingState.isLoading}
          >
            {t('common.save')}
          </LoadingButton>
          
          {/* Show status message if there's an error */}
          {loadingState.error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-800">{loadingState.error}</p>
                </div>
                <div className="ml-auto pl-3">
                  <div className="-mx-1.5 -my-1.5">
                    <button
                      type="button"
                      onClick={() => loadingActions.reset()}
                      className="inline-flex bg-red-50 rounded-md p-1.5 text-red-500 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-red-50 focus:ring-red-600"
                    >
                      <span className="sr-only">Dismiss</span>
                      <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
};

export default UserProfileSettings;
