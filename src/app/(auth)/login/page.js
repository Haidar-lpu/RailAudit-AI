'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, Lock, Mail, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import Card, { CardContent } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';

const DEMO_CREDENTIALS = {
  passenger: {
    email: 'passenger.arjun@railaudit.prototype.sample',
    password: 'Passenger@2026',
    label: 'Passenger (Arjun Verma)',
  },
  admin: {
    email: 'admin.central@railaudit.prototype.sample',
    password: 'Admin@2026',
    label: 'Central Administrator',
  },
  auditor: {
    email: 'auditor.rajesh@railaudit.prototype.sample',
    password: 'Auditor@2026',
    label: 'Audit Officer (Insp. Rajesh Kumar)',
  },
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const errorParam = searchParams.get('error');

  const { login } = useAuth();

  const [selectedRole, setSelectedRole] = useState('passenger');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    errorParam === 'unauthorized' ? 'Access denied. You do not have permission for that area.' : ''
  );

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setErrorMessage('');
  };

  const handleFillDemo = (role) => {
    const creds = DEMO_CREDENTIALS[role];
    if (creds) {
      setEmail(creds.email);
      setPassword(creds.password);
      setErrorMessage('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const result = await login(email, password);
      const destination = redirectParam || result.redirectTo || '/passenger/dashboard';
      router.push(destination);
      router.refresh();
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 sm:p-8 space-y-6">
        {/* Role Tab Selection */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Select Role &amp; Quick-Fill
            </label>
            <button
              type="button"
              onClick={() => handleFillDemo(selectedRole)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-railway-700 hover:text-railway-900 hover:underline"
            >
              <Sparkles className="w-3 h-3 text-amber-500" />
              Fill Demo Creds
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['passenger', 'admin', 'auditor'].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSelect(role)}
                className={`py-2 px-3 text-xs font-semibold rounded-lg border capitalize transition-all ${
                  selectedRole === role
                    ? 'border-railway-800 bg-railway-50 text-railway-900 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={
              selectedRole === 'passenger'
                ? 'passenger.arjun@railaudit.prototype.sample'
                : selectedRole === 'admin'
                ? 'admin.central@railaudit.prototype.sample'
                : 'auditor.rajesh@railaudit.prototype.sample'
            }
            icon={Mail}
            required
            disabled={isSubmitting}
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            icon={Lock}
            required
            disabled={isSubmitting}
          />

          <div className="flex items-center justify-between text-xs">
            <Link
              href="/forgot-password"
              className="text-[12px] font-medium text-railway-800 hover:text-railway-950 hover:underline transition-colors"
            >
              Forgot Password?
            </Link>
            <span className="text-[11px] text-slate-400">
              Secure Session
            </span>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            className="w-full justify-center"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Signing in...
              </span>
            ) : (
              <>
                Sign In to {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Portal
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </>
            )}
          </Button>
        </form>

        <div className="text-center text-xs text-slate-600 pt-2 border-t border-slate-100">
          New passenger reporting an issue?{' '}
          <Link href="/register" className="font-semibold text-railway-800 hover:underline">
            Create an account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <Link href="/" className="inline-flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-railway-900 flex items-center justify-center text-white">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">RailAudit AI</span>
        </Link>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Sign In to Audit Portal
        </h2>
        <p className="text-xs text-slate-500">
          Access your passenger complaints or audit officer assignments
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Suspense
          fallback={
            <div className="p-8 text-center text-xs text-slate-500">
              Loading authentication form...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
