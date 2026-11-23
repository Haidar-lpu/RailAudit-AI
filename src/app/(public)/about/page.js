import React from 'react';
import Link from 'next/link';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import Button from '@/components/ui/Button';
import { FileText, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'About RailAudit AI — Railway Food Quality Audit Platform',
  description:
    'RailAudit AI is a digital platform designed to improve transparency, accountability, and responsiveness in railway catering quality management.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Header Section */}
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              About RailAudit AI
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
              RailAudit AI is a digital platform designed to improve transparency,
              accountability, and responsiveness in railway catering quality
              management. It enables passengers to report food-related concerns
              and provides a structured workflow for complaint monitoring,
              inspection, and resolution.
            </p>
          </div>

          {/* Product Capabilities Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Passenger Grievance Reporting */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-railway-50 text-railway-800 flex items-center justify-center border border-railway-200">
                  <FileText className="w-5 h-5 text-railway-800" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Passenger Grievance Reporting
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Passengers can submit food quality complaints with journey
                  details, descriptions, and supporting photographs, and track the
                  progress of their submissions.
                </p>
              </div>
            </div>

            {/* Structured Inspection & Auditing */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-200">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Structured Inspection &amp; Auditing
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Authorized administrators can manage complaints and assign
                  cases to auditors. Auditors can inspect assigned cases, record
                  findings, and submit investigation outcomes.
                </p>
              </div>
            </div>

            {/* AI-Assisted Complaint Classification */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center border border-blue-200">
                  <Sparkles className="w-5 h-5 text-blue-700" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  AI-Assisted Complaint Classification
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  The platform uses text-based AI classification to help
                  categorize reported food quality concerns and support complaint
                  review. AI-generated classifications are advisory and do not
                  replace human inspection or decisions.
                </p>
              </div>
            </div>
          </div>

          {/* Action Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 shadow-xs">
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Experience the Platform
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Lodge a food quality grievance or sign in to track existing case investigations.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/passenger/complaints/new">
                <Button variant="primary" size="sm" icon={ArrowRight}>
                  Lodge Complaint
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="sm">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
