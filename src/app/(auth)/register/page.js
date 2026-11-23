'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, User, Mail, Phone, Lock, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import Card, { CardContent } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errorMessage) setErrorMessage('');
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    // Client-side quick checks
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setErrorMessage('Password must be at least 8 characters and include a letter and a number');
      return;
    }

    setIsSubmitting(true);

    try {
      await register(formData);
      router.push('/passenger/dashboard');
      router.refresh();
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please check your information.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
          Create Passenger Account
        </h2>
        <p className="text-xs text-slate-500">
          Register to file complaints, upload photos, and track audit resolutions
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          <CardContent className="p-6 sm:p-8 space-y-6">
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="e.g. Arjun Verma"
                icon={User}
                required
                value={formData.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                disabled={isSubmitting}
              />

              <Input
                label="Email Address"
                type="email"
                placeholder="arjun.verma@example.com"
                icon={Mail}
                required
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                disabled={isSubmitting}
              />

              <Input
                label="Mobile Number (Optional)"
                type="tel"
                placeholder="+91 98765 43210"
                icon={Phone}
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                disabled={isSubmitting}
              />

              <Input
                label="Create Password"
                type="password"
                placeholder="Min 8 characters (letters & numbers)"
                icon={Lock}
                required
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                disabled={isSubmitting}
              />

              <Input
                label="Confirm Password"
                type="password"
                placeholder="Repeat password"
                icon={Lock}
                required
                value={formData.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                disabled={isSubmitting}
              />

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
                    Creating Passenger Account...
                  </span>
                ) : (
                  <>
                    Register &amp; Proceed to Dashboard
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </>
                )}
              </Button>
            </form>

            <div className="p-3 bg-emerald-50/60 border border-emerald-200/60 rounded-lg text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Verified Passenger Access
              </div>
              <p className="text-[11px] text-emerald-700 leading-normal">
                Self-registration safely grants immediate passenger privileges to file food quality complaints and track inspections.
              </p>
            </div>

            <div className="text-center text-xs text-slate-600 pt-2 border-t border-slate-100">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-railway-800 hover:underline">
                Sign in here
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
