import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle, User, Building2 } from 'lucide-react';

import { useAuth } from '@/context/AuthProvider';
import AuthLayout from '@/components/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFormValidation, authSchemas } from '@/shared/hooks/useFormValidation';

interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  enterpriseId: string;
}

const EnhancedRegister: React.FC = () => {
  const { register: registerUser, isRegistering, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  const {
    values,
    errors,
    isSubmitting,
    setValue,
    validate,
    handleSubmit,
    reset
  } = useFormValidation<RegisterFormData>({
    schema: authSchemas.register,
    onSubmit: async (data) => {
      await registerUser({
        email: data.email,
        password: data.password,
        name: data.name,
        enterpriseId: data.enterpriseId
      });
      
      // Navigate to dashboard after successful registration
      navigate('/dashboard');
    },
    onError: (validationErrors) => {
      console.log('Validation errors:', validationErrors);
    }
  });

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const loading = isRegistering || isSubmitting;

  // Password strength indicator
  const getPasswordStrength = (password: string) => {
    if (!password) return { score: 0, label: '', color: '' };
    
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z\d]/.test(password)) score++;

    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500'];
    
    return {
      score,
      label: labels[Math.min(score, 4)],
      color: colors[Math.min(score, 4)]
    };
  };

  const passwordStrength = getPasswordStrength(values.password || '');

  return (
    <AuthLayout 
      title="Create Account" 
      subtitle="Join our platform and start managing your business"
      footerText="Already have an account?"
      footerLink={{ text: "Sign In", to: "/login" }}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Name Field */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
            Full Name
          </label>
          <div className="relative">
            <Input
              id="name"
              type="text"
              value={values.name || ''}
              onChange={(e) => setValue('name', e.target.value)}
              onBlur={() => validate('name')}
              placeholder="Enter your full name"
              className={`w-full pl-10 ${errors.name ? 'border-red-500 focus:border-red-500' : ''}`}
              disabled={loading}
              autoComplete="name"
              autoFocus
            />
            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            {errors.name && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <AlertCircle className="h-5 w-5 text-red-500" />
              </div>
            )}
          </div>
          {errors.name && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="h-4 w-4 mr-1" />
              {errors.name}
            </p>
          )}
        </div>

        {/* Email Field */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email Address
          </label>
          <div className="relative">
            <Input
              id="email"
              type="email"
              value={values.email || ''}
              onChange={(e) => setValue('email', e.target.value)}
              onBlur={() => validate('email')}
              placeholder="Enter your email address"
              className={`w-full ${errors.email ? 'border-red-500 focus:border-red-500' : ''}`}
              disabled={loading}
              autoComplete="email"
            />
            {errors.email && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <AlertCircle className="h-5 w-5 text-red-500" />
              </div>
            )}
          </div>
          {errors.email && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="h-4 w-4 mr-1" />
              {errors.email}
            </p>
          )}
        </div>

        {/* Enterprise ID Field */}
        <div>
          <label htmlFor="enterpriseId" className="block text-sm font-medium text-gray-700 mb-2">
            Enterprise ID
          </label>
          <div className="relative">
            <Input
              id="enterpriseId"
              type="text"
              value={values.enterpriseId || ''}
              onChange={(e) => setValue('enterpriseId', e.target.value)}
              onBlur={() => validate('enterpriseId')}
              placeholder="Enter your enterprise ID"
              className={`w-full pl-10 ${errors.enterpriseId ? 'border-red-500 focus:border-red-500' : ''}`}
              disabled={loading}
              autoComplete="organization"
            />
            <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            {errors.enterpriseId && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <AlertCircle className="h-5 w-5 text-red-500" />
              </div>
            )}
          </div>
          {errors.enterpriseId && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="h-4 w-4 mr-1" />
              {errors.enterpriseId}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
            Password
          </label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={values.password || ''}
              onChange={(e) => setValue('password', e.target.value)}
              onBlur={() => validate('password')}
              placeholder="Create a strong password"
              className={`w-full pr-10 ${errors.password ? 'border-red-500 focus:border-red-500' : ''}`}
              disabled={loading}
              autoComplete="new-password"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              )}
            </button>
          </div>
          
          {/* Password Strength Indicator */}
          {values.password && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">Password strength:</span>
                <span className={`font-medium ${
                  passwordStrength.score >= 4 ? 'text-green-600' : 
                  passwordStrength.score >= 3 ? 'text-blue-600' :
                  passwordStrength.score >= 2 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {passwordStrength.label}
                </span>
              </div>
              <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${passwordStrength.color}`}
                  style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                />
              </div>
            </div>
          )}
          
          {errors.password && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="h-4 w-4 mr-1" />
              {errors.password}
            </p>
          )}
        </div>

        {/* Confirm Password Field */}
        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
            Confirm Password
          </label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              value={values.confirmPassword || ''}
              onChange={(e) => setValue('confirmPassword', e.target.value)}
              onBlur={() => validate('confirmPassword')}
              placeholder="Confirm your password"
              className={`w-full pr-10 ${errors.confirmPassword ? 'border-red-500 focus:border-red-500' : ''}`}
              disabled={loading}
              autoComplete="new-password"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={loading}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              )}
            </button>
            {values.confirmPassword && values.password === values.confirmPassword && (
              <div className="absolute inset-y-0 right-10 pr-3 flex items-center pointer-events-none">
                <CheckCircle className="h-5 w-5 text-green-500" />
              </div>
            )}
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="h-4 w-4 mr-1" />
              {errors.confirmPassword}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating Account...
            </>
          ) : (
            'Create Account'
          )}
        </Button>

        {/* Development Reset Button */}
        {process.env.NODE_ENV === 'development' && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={reset}
            disabled={loading}
          >
            Reset Form
          </Button>
        )}
      </form>

      {/* Terms and Privacy */}
      <div className="mt-6 text-center">
        <p className="text-xs text-gray-600">
          By creating an account, you agree to our{' '}
          <Link to="/terms" className="text-blue-600 hover:text-blue-500">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="text-blue-600 hover:text-blue-500">
            Privacy Policy
          </Link>
        </p>
      </div>

      {/* Additional Links */}
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:text-blue-500"
          >
            Sign In
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default EnhancedRegister;
