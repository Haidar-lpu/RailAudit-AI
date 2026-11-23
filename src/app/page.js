import React from 'react';
import Link from 'next/link';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Card, { CardContent } from '@/components/ui/Card';
import {
  ShieldCheck,
  AlertCircle,
  FileCheck2,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  Camera,
  Users,
  Building2,
  ArrowRight,
  TrendingUp,
  FileText,
  Utensils,
  ChevronRight,
  Check
} from 'lucide-react';

export default function HomePage() {
  const howItWorksSteps = [
    {
      step: '01',
      title: 'Submit Complaint',
      description: 'Enter your PNR, train details, coach/seat numbers, meal issue description, and upload photo evidence directly from your device.',
      icon: FileText,
    },
    {
      step: '02',
      title: 'Complaint Review',
      description: 'Central rail audit administrators review complaint severity, verify passenger credentials, and prioritize critical food contamination risks.',
      icon: Search,
    },
    {
      step: '03',
      title: 'Field Investigation',
      description: 'Designated Railway Audit Officers conduct physical inspections at base kitchens and onboard pantries to verify compliance.',
      icon: ShieldCheck,
    },
    {
      step: '04',
      title: 'Strict Resolution',
      description: 'Vendor penalties are issued, corrective kitchen sanitization is mandated, and passenger grievance status is updated in real-time.',
      icon: CheckCircle2,
    },
  ];

  const features = [
    {
      title: 'Passenger Feedback Portal',
      description: 'Easy-to-use intake interface tailored for fast on-train reporting without complex navigation.',
      icon: Utensils,
      status: 'Live Feature',
    },
    {
      title: 'Food Image Submissions',
      description: 'Attach photo evidence of spoiled meals, undercooked rations, or foreign debris for verifiable audit trails.',
      icon: Camera,
      status: 'Live Feature',
    },
    {
      title: 'AI Complaint Classification',
      description: 'Automated natural language food grievance categorization and severity assessment using trained inference models.',
      icon: Sparkles,
      status: 'Live Feature',
      badgeVariant: 'primary',
    },
    {
      title: 'Centralized Audit Management',
      description: 'Role-based command center for administrators to assign inspectors and track vendor non-compliance records.',
      icon: Building2,
      status: 'Live Feature',
    },
    {
      title: 'Transparent Case Tracking',
      description: 'Real-time visibility into complaint progression from initial filing to officer resolution.',
      icon: Clock,
      status: 'Live Feature',
    },
  ];

  const pillars = [
    {
      title: 'Total Transparency',
      desc: 'No swept-under-the-rug complaints. Every passenger report generates a permanent audit trail accessible across regional cells.',
    },
    {
      title: 'Direct Vendor Accountability',
      desc: 'Repeated quality failures automatically hurt pantry contractor compliance scores, encouraging hygienic standards.',
    },
    {
      title: 'Rapid Complaint Review',
      desc: 'Critical health hazards like foreign particles or spoiled food trigger fast-track officer assignments.',
    },
    {
      title: 'Proactive Quality Monitoring',
      desc: 'Systemic reporting helps railway administration detect faulty catering chains before outbreaks occur.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Headlines & CTA */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-railway-50 border border-railway-200 text-railway-800 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Onboard Railway Hygiene &amp; Food Quality Standard</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                  Safeguarding Every Meal on <span className="text-railway-800">Every Track</span>
                </h1>

                <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
                  Empowering railway passengers to report stale, unhygienic, or contaminated food in real-time. Enabling administrators and audit officers to rapidly inspect pantries, enforce vendor accountability, and safeguard passenger health.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <Link href="/passenger/complaints/new">
                    <Button variant="primary" size="lg" className="w-full sm:w-auto" icon={ArrowRight} iconPosition="right">
                      Submit Food Complaint
                    </Button>
                  </Link>
                  <Link href="/passenger/complaints">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto" icon={Search}>
                      Track My Complaint
                    </Button>
                  </Link>
                </div>

                {/* Quick stats under Hero */}
                <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-100">
                  <div>
                    <div className="text-2xl font-bold text-slate-900">100%</div>
                    <div className="text-xs text-slate-500 font-medium mt-0.5">PNR-Verified Intake</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">&lt; 2 hrs</div>
                    <div className="text-xs text-slate-500 font-medium mt-0.5">Critical Case Triage</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">Multi-Role</div>
                    <div className="text-xs text-slate-500 font-medium mt-0.5">Officer Audit Trail</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Visual Platform Showcase */}
              <div className="lg:col-span-5">
                <div className="relative mx-auto max-w-md rounded-2xl bg-slate-900 p-2 shadow-2xl ring-1 ring-slate-800">
                  <div className="rounded-xl bg-slate-800/90 p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500" />
                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                        <span className="text-xs font-mono text-slate-400 ml-2">RailAudit Engine</span>
                      </div>
                      <Badge variant="primary" size="sm">Live Triage</Badge>
                    </div>

                    <div className="space-y-3">
                      <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-mono text-railway-300">#CMP-2026-0891</span>
                          <span className="text-[10px] bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded font-semibold">Priority: High</span>
                        </div>
                        <p className="text-xs font-medium text-white">Rajdhani Express • Coach B4/32</p>
                        <p className="text-[11px] text-slate-400 mt-1">Stale chapati &amp; sour odor reported with photo evidence.</p>
                      </div>

                      <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-mono text-railway-300">#CMP-2026-0889</span>
                          <span className="text-[10px] bg-red-600/30 text-red-200 px-1.5 py-0.5 rounded font-semibold">Critical Hazard</span>
                        </div>
                        <p className="text-xs font-medium text-white">Vande Bharat (NDLS-BSB)</p>
                        <p className="text-[11px] text-slate-400 mt-1">Foreign object found in dinner meal. Officer assigned for base kitchen audit.</p>
                      </div>

                      <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-700">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-mono text-railway-300">#CMP-2026-0885</span>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-semibold">Resolved</span>
                        </div>
                        <p className="text-xs font-medium text-white">Howrah Rajdhani • Coach A1</p>
                        <p className="text-[11px] text-slate-400 mt-1">Late meal resolved with vendor compensation and pantry notice.</p>
                      </div>
                    </div>

                    <div className="p-3 bg-railway-900/90 rounded-lg border border-railway-700/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span className="text-slate-300 font-medium">AI Audit Classifier:</span>
                      </div>
                      <span className="text-amber-300 font-semibold text-[11px]">Roadmap Phase 5</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS SECTION */}
        <section id="how-it-works" className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-xs font-bold uppercase tracking-wider text-railway-700 bg-railway-100 px-3 py-1 rounded-full">
                Step-by-Step Flow
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-4 tracking-tight">
                How Food Quality Audits Work
              </h2>
              <p className="text-slate-600 mt-3 text-base">
                A structured, accountable lifecycle ensuring no passenger grievance is lost or ignored.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {howItWorksSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.step} className="relative border-slate-200 hover:border-railway-300 transition-colors">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="w-12 h-12 rounded-xl bg-railway-100 text-railway-800 flex items-center justify-center">
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-mono font-extrabold text-slate-300">
                          {step.step}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">{step.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* PLATFORM FEATURES SECTION */}
        <section className="py-20 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-xs font-bold uppercase tracking-wider text-railway-700 bg-railway-100 px-3 py-1 rounded-full">
                Architectural Capabilities
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-4 tracking-tight">
                Engineered for Modern Railway Operations
              </h2>
              <p className="text-slate-600 mt-3 text-base">
                Designed to cover every operational touchpoint across passengers, officers, and administrators.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card key={feat.title} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-lg bg-railway-800 text-white flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <Badge variant={feat.badgeVariant || 'primary'} size="sm">
                          {feat.status}
                        </Badge>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-2">{feat.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* WHY THIS PLATFORM SECTION */}
        <section className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5 space-y-5">
                <span className="text-xs font-bold uppercase tracking-wider text-railway-700 bg-railway-100 px-3 py-1 rounded-full">
                  Systemic Impact
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Why Railways Need Dedicated Food Quality Auditing
                </h2>
                <p className="text-slate-600 text-base leading-relaxed">
                  General grievance portals often submerge food poisoning and hygiene risks under train delay tickets. RailAudit AI isolates and elevates food hygiene complaints for immediate inspection.
                </p>
                <div className="pt-2">
                  <Link href="/passenger/dashboard">
                    <Button variant="primary" size="md" icon={ChevronRight} iconPosition="right">
                      Explore Passenger Dashboard
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pillars.map((item, idx) => (
                  <div key={idx} className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                      <Check className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ROLE PORTALS PREVIEW CTA BANNER */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-gradient-to-r from-railway-900 via-railway-800 to-slate-900 p-8 sm:p-12 text-white shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <Badge variant="primary" size="sm" className="bg-white/10 text-white border-white/20">
                  Role-Based Architecture
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Access Integrated Operational Workspaces
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed">
                  Unified operations connecting Passengers, Railway Administration, and Field Audit Officers for real-time catering quality compliance.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link href="/passenger/dashboard">
                  <Button variant="secondary" size="md">
                    Passenger Portal
                  </Button>
                </Link>
                <Link href="/admin/dashboard">
                  <Button variant="secondary" size="md">
                    Admin Console
                  </Button>
                </Link>
                <Link href="/auditor/dashboard">
                  <Button variant="secondary" size="md">
                    Officer Desk
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

