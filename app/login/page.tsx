'use client';

import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authAPI, saveSession } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loginCredentials, setLoginCredentials] = useState<{ email: string; password: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setError('');

    try {
      const response = await authAPI.login(data);
      
      // Check if MFA is required (status field in response)
      if (response.data.status === 'mfa_required' || response.data.mfa_enabled) {
        setMfaRequired(true);
        setLoginCredentials(data);
        setError('');
        setIsLoading(false);
        return;
      }
      saveSession(response.data.data);
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(axios.isAxiosError(err) ? err.response?.data?.error || 'Login failed. Please check your credentials.' : 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const onMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCredentials || !mfaCode) return;

    setIsLoading(true);
    setError('');

    try {
      const response = useBackupCode
        ? await authAPI.loginBackupCode({ ...loginCredentials, backup_code: mfaCode })
        : await authAPI.loginMFA({ ...loginCredentials, code: mfaCode });
      saveSession(response.data.data);
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(axios.isAxiosError(err) ? err.response?.data?.error || 'Invalid verification code. Please try again.' : 'Invalid verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground bg-[radial-gradient(circle_at_top_left,color-mix(in_oklch,var(--color-primary)_16%,transparent),transparent_34%),radial-gradient(circle_at_bottom_right,color-mix(in_oklch,var(--color-accent)_14%,transparent),transparent_32%)]">
      {/* Left side - Hero */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="max-w-lg text-center space-y-6 rounded-[2.5rem] border border-border/70 bg-card/90 p-10 backdrop-blur-2xl shadow-[0_30px_120px_-50px_rgba(0,0,0,0.85)]"
        >
          <motion.div
            className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary/10 mb-4"
          >
            <Shield className="w-12 h-12 text-primary" />
          </motion.div>
          <h2 className="text-4xl font-bold tracking-tight text-foreground">Email that gets through</h2>
          <p className="text-lg text-muted-foreground">
            Your providers, one API, and a backup when one of them is down.
          </p>
          <div className="pt-8 space-y-4">
            {[
              'Switches to a backup provider automatically',
              'Records every delivery attempt',
              'Never sends the same request twice',
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="text-left p-3 rounded-2xl bg-accent/20 backdrop-blur border border-border/70"
              >
                {feature}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md space-y-8 rounded-[2.25rem] border border-border/70 bg-card/90 p-6 md:p-8 backdrop-blur-xl shadow-[0_30px_120px_-50px_rgba(0,0,0,0.85)]"
        >
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-4">
              <Shield className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome back</h1>
            <p className="text-muted-foreground mt-2">
              Sign in to LeapMailr
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-3 rounded-2xl bg-destructive/10 border border-destructive/40 text-destructive text-sm"
            >
              {error}
            </motion.div>
          )}

          {mfaRequired ? (
            /* MFA Verification Form */
            <form onSubmit={onMfaSubmit} className="space-y-6">
              <div className="text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-xl font-semibold mb-2">Two-Factor Authentication</h2>
                <p className="text-sm text-muted-foreground">
                  {useBackupCode
                    ? 'Enter one of your backup codes'
                    : 'Enter the verification code from your authenticator app'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mfa-code">
                  {useBackupCode ? 'Backup Code' : 'Verification Code'}
                </Label>
                <Input
                  id="mfa-code"
                  type="text"
                  maxLength={useBackupCode ? 24 : 6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/[^0-9a-zA-Z-]/g, ''))}
                  placeholder={useBackupCode ? 'XXXX-XXXX-XXXX-XXXX' : '000000'}
                  className={`text-center text-2xl tracking-widest font-mono rounded-2xl bg-accent/20 border-border/70 ${
                    useBackupCode ? '' : 'tracking-wider'
                  }`}
                  autoFocus
                />
              </div>

              <Button type="submit" className="w-full rounded-2xl" size="lg" disabled={isLoading || !mfaCode}>
                {isLoading ? 'Verifying...' : 'Verify and Sign In'}
              </Button>

              <div className="text-center space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setUseBackupCode(!useBackupCode);
                    setMfaCode('');
                  }}
                  className="text-sm text-primary hover:underline"
                >
                  {useBackupCode ? 'Use authenticator app instead' : 'Use backup code instead'}
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setMfaRequired(false);
                      setLoginCredentials(null);
                      setMfaCode('');
                      setUseBackupCode(false);
                    }}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    ← Back to login
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* Regular Login Form */
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="john@example.com"
                  className="pl-9 rounded-2xl bg-accent/20 border-border/70"
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9 rounded-2xl bg-accent/20 border-border/70"
                  {...register('password')}
                />
              </div>
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full rounded-2xl" size="lg" disabled={isLoading}>
              {isLoading ? (
                'Signing in...'
              ) : (
                <>
                  Sign In
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-primary hover:underline font-medium">
                Create one now
              </Link>
            </div>
          </form>
          )}

        </motion.div>
      </div>
    </div>
  );
}