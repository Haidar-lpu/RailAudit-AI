import React from 'react';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { ComplaintTrendChart, CategoryDistributionChart } from '@/components/dashboard/DashboardCharts';
import { Download, FileSpreadsheet, Calendar, CheckCircle } from 'lucide-react';

export const metadata = {
  title: 'Reports & Analytics - RailAudit AI Admin',
  description: 'Download audit summary reports, compliance breakdowns, and zone inspections.',
};

export default function AdminReportsPage() {
  const reportTemplates = [
    {
      title: "Monthly Zonal Food Hygiene Audit Summary",
      period: "October 2026",
      size: "2.4 MB (PDF)",
      status: "Available",
    },
    {
      title: "Pantry Vendor Penalty & Fine Registry",
      period: "Q3 2026",
      size: "1.1 MB (XLSX)",
      status: "Available",
    },
    {
      title: "Foreign Object & Health Contamination Incident Report",
      period: "Past 90 Days",
      size: "840 KB (PDF)",
      status: "Available",
    },
    {
      title: "Audit Officer Field Inspection Turnaround Time",
      period: "Current Month",
      size: "620 KB (CSV)",
      status: "Generating",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Reports &amp; Food Quality Intelligence"
        description="Download compliance summaries, penalty ledgers, and zonal inspection metrics."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Daily Incident Volume</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <ComplaintTrendChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Severity Distribution Across Menu Items</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <CategoryDistributionChart />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-900">Standard Audit Reports</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reportTemplates.map((rep, idx) => (
            <Card key={idx} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-railway-50 text-railway-800 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{rep.title}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span>{rep.period}</span>
                    <span>•</span>
                    <span>{rep.size}</span>
                  </div>
                </div>
              </div>
              <Button variant="outline" size="sm" icon={Download}>
                Download
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

