import React from 'react';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardContent } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Shield, Phone, Mail, Award, Save } from 'lucide-react';

export const metadata = {
  title: 'Officer Profile - Audit Officer Portal',
  description: 'Manage officer credentials, zone assignment, and audit authorization.',
};

export default function AuditorProfilePage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Audit Officer Profile &amp; Credentials"
        description="Official railway food inspector credentials, zonal jurisdiction, and audit authorization badge."
      />

      <Card>
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-slate-900 text-white font-bold text-xl flex items-center justify-center">
              RK
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">Insp. Rajesh Kumar</h3>
                <Badge variant="warning" size="sm">Field Inspector</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Northern Railway (NR) • Officer Badge #NR-AUD-084</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Designation / Rank"
              defaultValue="Senior Food Safety & Hygiene Inspector"
              disabled
            />
            <Input
              label="Zonal Jurisdiction"
              defaultValue="Northern Railway (Delhi Division)"
              disabled
            />
            <Input
              label="Official Contact Number"
              defaultValue="+91 98765 11223"
            />
            <Input
              label="Official Railnet Email"
              defaultValue="rajesh.kumar@audit.railway.sample"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Shield className="w-4 h-4 text-railway-800" />
              <span>Inspection Authority Delegation</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Authorized to conduct unscheduled inspections across pantry cars, base kitchens, and onboard catering trolleys pursuant to Railway Food Safety and Standards Regulations.
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <Button variant="primary" icon={Save}>
              Save Profile Updates (Mock)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

