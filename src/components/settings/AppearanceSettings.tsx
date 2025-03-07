import React, { useState } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from '@/context/TranslationContext';

const appearanceFormSchema = z.object({
  theme: z.enum(["light", "dark", "system"], {
    required_error: "Veuillez sélectionner un thème",
  }),
  fontSize: z.enum(["small", "default", "large"], {
    required_error: "Veuillez sélectionner une taille de police",
  }),
  densityMode: z.enum(["compact", "default", "comfortable"], {
    required_error: "Veuillez sélectionner un mode de densité",
  }),
  language: z.enum(["fr", "en", "ar"], {
    required_error: "Veuillez sélectionner une langue",
  }),
  animationsEnabled: z.boolean().default(true),
  autoSave: z.boolean().default(true),
});

type AppearanceFormValues = z.infer<typeof appearanceFormSchema>;

const AppearanceSettings = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const { language, setLanguage, t } = useTranslation();

  const form = useForm<AppearanceFormValues>({
    resolver: zodResolver(appearanceFormSchema),
    defaultValues: {
      theme: "system",
      fontSize: "default",
      densityMode: "default",
      language: language as "fr" | "en" | "ar",
      animationsEnabled: true,
      autoSave: true,
    },
  });

  const onSubmit = async (data: AppearanceFormValues) => {
    setIsLoading(true);
    
    try {
      // Apply language change
      if (data.language !== language) {
        setLanguage(data.language);
      }
      
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: t('settings.success'),
        description: t('settings.appearanceUpdated'),
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: t('settings.appearanceUpdateError'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="theme"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('settings.theme')}</FormLabel>
              <FormDescription>
                {t('settings.themeDescription')}
              </FormDescription>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className="grid grid-cols-3 gap-4"
                >
                  <FormItem>
                    <FormControl>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="light" id="theme-light" />
                        <label htmlFor="theme-light" className="text-sm font-medium">
                          {t('settings.light')}
                        </label>
                      </div>
                    </FormControl>
                  </FormItem>
                  <FormItem>
                    <FormControl>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="dark" id="theme-dark" />
                        <label htmlFor="theme-dark" className="text-sm font-medium">
                          {t('settings.dark')}
                        </label>
                      </div>
                    </FormControl>
                  </FormItem>
                  <FormItem>
                    <FormControl>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="system" id="theme-system" />
                        <label htmlFor="theme-system" className="text-sm font-medium">
                          {t('settings.system')}
                        </label>
                      </div>
                    </FormControl>
                  </FormItem>
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="language"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('settings.language')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('settings.selectLanguage')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="fr">{t('settings.french')}</SelectItem>
                  <SelectItem value="en">{t('settings.english')}</SelectItem>
                  <SelectItem value="ar">{t('settings.arabic')}</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                {t('settings.languageDescription')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="fontSize"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('settings.fontSize')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('settings.selectFontSize')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="small">{t('settings.small')}</SelectItem>
                  <SelectItem value="default">{t('settings.default')}</SelectItem>
                  <SelectItem value="large">{t('settings.large')}</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                {t('settings.fontSizeDescription')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="densityMode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('settings.density')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('settings.selectDensity')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="compact">{t('settings.compact')}</SelectItem>
                  <SelectItem value="default">{t('settings.default')}</SelectItem>
                  <SelectItem value="comfortable">{t('settings.comfortable')}</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                {t('settings.densityDescription')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="animationsEnabled"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">{t('settings.animations')}</FormLabel>
                <FormDescription>
                  {t('settings.animationsDescription')}
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="autoSave"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">{t('settings.autoSave')}</FormLabel>
                <FormDescription>
                  {t('settings.autoSaveDescription')}
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isLoading}>
          {isLoading ? t('common.saving') : t('common.save')}
        </Button>
      </form>
    </Form>
  );
};

export default AppearanceSettings;
