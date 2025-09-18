import { useState, useCallback } from 'react';
import { z } from 'zod';

interface ValidationError {
  field: string;
  message: string;
  code?: string;
}

interface UseFormValidationOptions<T> {
  schema: z.ZodSchema<T>;
  onSubmit: (data: T) => Promise<void> | void;
  onError?: (errors: ValidationError[]) => void;
}

interface UseFormValidationReturn<T> {
  values: Partial<T>;
  errors: Record<string, string>;
  isSubmitting: boolean;
  isValid: boolean;
  setValue: (field: keyof T, value: any) => void;
  setValues: (values: Partial<T>) => void;
  setError: (field: keyof T, message: string) => void;
  clearError: (field: keyof T) => void;
  clearErrors: () => void;
  validate: (field?: keyof T) => boolean;
  handleSubmit: (e?: React.FormEvent) => Promise<void>;
  reset: () => void;
}

export function useFormValidation<T extends Record<string, any>>({
  schema,
  onSubmit,
  onError
}: UseFormValidationOptions<T>): UseFormValidationReturn<T> {
  const [values, setValues] = useState<Partial<T>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setValue = useCallback((field: keyof T, value: any) => {
    setValues(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field as string]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field as string];
        return newErrors;
      });
    }
  }, [errors]);

  const setValuesCallback = useCallback((newValues: Partial<T>) => {
    setValues(prev => ({ ...prev, ...newValues }));
  }, []);

  const setError = useCallback((field: keyof T, message: string) => {
    setErrors(prev => ({ ...prev, [field as string]: message }));
  }, []);

  const clearError = useCallback((field: keyof T) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field as string];
      return newErrors;
    });
  }, []);

  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  const validate = useCallback((field?: keyof T): boolean => {
    try {
      if (field) {
        // Validate single field
        const fieldSchema = schema.shape[field as string];
        if (fieldSchema) {
          fieldSchema.parse(values[field]);
          clearError(field);
          return true;
        }
      } else {
        // Validate all fields
        schema.parse(values);
        clearErrors();
        return true;
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const validationErrors: Record<string, string> = {};
        
        error.errors.forEach(err => {
          const fieldName = err.path.join('.');
          if (!field || fieldName === field) {
            validationErrors[fieldName] = err.message;
          }
        });

        if (field) {
          if (validationErrors[field as string]) {
            setError(field, validationErrors[field as string]);
          }
        } else {
          setErrors(validationErrors);
        }

        // Call onError callback if provided
        if (onError) {
          const errorList: ValidationError[] = Object.entries(validationErrors).map(([field, message]) => ({
            field,
            message,
            code: 'VALIDATION_ERROR'
          }));
          onError(errorList);
        }
      }
      return false;
    }
    return true;
  }, [values, schema, clearError, clearErrors, setError, onError]);

  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }

    setIsSubmitting(true);

    try {
      // Validate all fields
      if (!validate()) {
        return;
      }

      // Submit form
      await onSubmit(values as T);
    } catch (error) {
      console.error('Form submission error:', error);
      
      // Handle server validation errors
      if (error && typeof error === 'object' && 'details' in error) {
        const serverErrors = error.details as ValidationError[];
        const errorMap: Record<string, string> = {};
        
        serverErrors.forEach(err => {
          errorMap[err.field] = err.message;
        });
        
        setErrors(errorMap);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [values, validate, onSubmit]);

  const reset = useCallback(() => {
    setValues({});
    setErrors({});
    setIsSubmitting(false);
  }, []);

  const isValid = Object.keys(errors).length === 0 && Object.keys(values).length > 0;

  return {
    values,
    errors,
    isSubmitting,
    isValid,
    setValue,
    setValues: setValuesCallback,
    setError,
    clearError,
    clearErrors,
    validate,
    handleSubmit,
    reset
  };
}

// Predefined validation schemas
export const authSchemas = {
  login: z.object({
    email: z.string().email('Please enter a valid email address').min(1, 'Email is required'),
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().optional()
  }),

  register: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must not exceed 100 characters'),
    email: z.string().email('Please enter a valid email address').min(1, 'Email is required'),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must not exceed 128 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    enterpriseId: z.string().min(1, 'Enterprise ID is required')
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  }),

  forgotPassword: z.object({
    email: z.string().email('Please enter a valid email address').min(1, 'Email is required')
  }),

  resetPassword: z.object({
    token: z.string().min(1, 'Reset token is required'),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must not exceed 128 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password')
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  }),

  changePassword: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must not exceed 128 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password')
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  })
};
