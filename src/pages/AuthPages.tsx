import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { isSupabaseConfigured } from '@/services/supabaseClient';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name.'),
    email: z.string().email('Enter a valid email address.'),
    institution: z.string().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
});

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const AuthShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="flex min-h-screen flex-col justify-between bg-[#F7F8F8] px-4 py-10">
    <div className="mx-auto w-full max-w-md">
      <div className="mb-8 flex justify-center">
        <Link to="/">
          <BrandLogo />
        </Link>
      </div>

      <div className="rounded-md border border-[#DFE5E4] bg-white p-6 sm:p-8">
        <h1 className="text-[22px] font-semibold text-[#202A2A]">{title}</h1>
        <p className="mt-1 text-[13px] text-[#667575]">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>

      {!isSupabaseConfigured && (
        <div className="mt-4 rounded-md border border-[#DFE5E4] bg-white px-4 py-3 text-[11px] text-[#667575]">
          <span className="font-semibold text-[#202A2A]">Local Storage Mode:</span> Supabase
          environment variables are not configured. Accounts use salted PBKDF2-SHA256 hashing in
          browser storage. Configure <code className="text-[#155E59]">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-[#155E59]">VITE_SUPABASE_ANON_KEY</code> for cloud PostgreSQL sync.
        </div>
      )}
    </div>

    <p className="mt-8 text-center text-[11px] text-[#929C9B]">
      Research Gap Finder — Academic Literature Comparison Platform
    </p>
  </div>
);

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setServerError(null);
    const res = await login(values.email, values.password);
    if (res.error) {
      setServerError(res.error);
      return;
    }
    navigate(fromPath, { replace: true });
  };

  return (
    <AuthShell
      title="Sign In"
      subtitle="Access your research projects, literature matrices, and documented gaps."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            className="rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3 py-2 text-[12px] text-[#A84444]"
            role="alert"
          >
            {serverError}
          </div>
        )}

        <FormField label="Email Address" htmlFor="login-email" required error={errors.email?.message}>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="researcher@university.edu"
            className={inputBaseClass}
            {...register('email')}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          required
          error={errors.password?.message}
        >
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className={inputBaseClass}
            {...register('password')}
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link to="/forgot-password" className="text-[12px] font-medium text-[#155E59] hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Sign In
        </Button>

        <p className="pt-2 text-center text-[12px] text-[#667575]">
          New to Research Gap Finder?{' '}
          <Link to="/register" className="font-medium text-[#155E59] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setServerError(null);
    setConfirmationNotice(null);
    const res = await registerUser({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      institution: values.institution,
    });
    if (res.error) {
      setServerError(res.error);
      return;
    }
    if (res.requiresEmailConfirmation) {
      setConfirmationNotice(
        'Account created. Please check your email inbox to confirm your address before signing in.'
      );
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  return (
    <AuthShell
      title="Create Researcher Account"
      subtitle="Set up a private workspace for your academic literature analysis."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            className="rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3 py-2 text-[12px] text-[#A84444]"
            role="alert"
          >
            {serverError}
          </div>
        )}

        {confirmationNotice && (
          <div className="rounded border border-[#CBE0DC] bg-[#EAF3F1] px-3 py-2.5 text-[12px] text-[#155E59]">
            {confirmationNotice}
          </div>
        )}

        <FormField
          label="Full Name"
          htmlFor="reg-name"
          required
          error={errors.fullName?.message}
        >
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Dr. A. Sharma / Student Name"
            className={inputBaseClass}
            {...register('fullName')}
          />
        </FormField>

        <FormField label="Email Address" htmlFor="reg-email" required error={errors.email?.message}>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="researcher@university.edu"
            className={inputBaseClass}
            {...register('email')}
          />
        </FormField>

        <FormField
          label="Institution / Affiliation"
          htmlFor="reg-institution"
          hint="Optional — included in exported report headers."
        >
          <input
            id="reg-institution"
            type="text"
            placeholder="Department of Electrical & Computer Engineering"
            className={inputBaseClass}
            {...register('institution')}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="reg-password"
          required
          hint="Minimum 8 characters."
          error={errors.password?.message}
        >
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            className={inputBaseClass}
            {...register('password')}
          />
        </FormField>

        <FormField
          label="Confirm Password"
          htmlFor="reg-confirm"
          required
          error={errors.confirmPassword?.message}
        >
          <input
            id="reg-confirm"
            type="password"
            autoComplete="new-password"
            className={inputBaseClass}
            {...register('confirmPassword')}
          />
        </FormField>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Create Account
        </Button>

        <p className="pt-2 text-center text-[12px] text-[#667575]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#155E59] hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: z.infer<typeof forgotSchema>) => {
    setServerError(null);
    setSuccessMsg(null);
    const res = await authService.requestPasswordReset(values.email);
    if (res.error) setServerError(res.error);
    if (res.message) setSuccessMsg(res.message);
  };

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Enter your registered email to receive password recovery instructions."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            className="rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3 py-2 text-[12px] text-[#A84444]"
            role="alert"
          >
            {serverError}
          </div>
        )}
        {successMsg && (
          <div className="rounded border border-[#CBE0DC] bg-[#EAF3F1] px-3 py-2 text-[12px] text-[#155E59]">
            {successMsg}
          </div>
        )}

        <FormField label="Email Address" htmlFor="fp-email" required error={errors.email?.message}>
          <input
            id="fp-email"
            type="email"
            autoComplete="email"
            className={inputBaseClass}
            {...register('email')}
          />
        </FormField>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Send Recovery Link
        </Button>

        <p className="pt-2 text-center text-[12px] text-[#667575]">
          <Link to="/login" className="font-medium text-[#155E59] hover:underline">
            Return to Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (values: z.infer<typeof resetSchema>) => {
    setServerError(null);
    const res = await authService.updatePassword(values.password);
    if (res.error) {
      setServerError(res.error);
      return;
    }
    setSuccessMsg('Password updated successfully. Redirecting to sign in…');
    window.setTimeout(() => navigate('/login'), 1500);
  };

  return (
    <AuthShell title="Set New Password" subtitle="Choose a strong password for your account.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            className="rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3 py-2 text-[12px] text-[#A84444]"
            role="alert"
          >
            {serverError}
          </div>
        )}
        {successMsg && (
          <div className="rounded border border-[#CBE0DC] bg-[#EAF3F1] px-3 py-2 text-[12px] text-[#155E59]">
            {successMsg}
          </div>
        )}

        <FormField
          label="New Password"
          htmlFor="rp-password"
          required
          error={errors.password?.message}
        >
          <input
            id="rp-password"
            type="password"
            className={inputBaseClass}
            {...register('password')}
          />
        </FormField>

        <FormField
          label="Confirm New Password"
          htmlFor="rp-confirm"
          required
          error={errors.confirmPassword?.message}
        >
          <input
            id="rp-confirm"
            type="password"
            className={inputBaseClass}
            {...register('confirmPassword')}
          />
        </FormField>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Update Password
        </Button>
      </form>
    </AuthShell>
  );
};
