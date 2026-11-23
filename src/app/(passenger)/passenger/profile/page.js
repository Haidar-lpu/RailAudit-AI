import React from 'react';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardContent } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { User, Phone, Mail, ShieldCheck, Save } from 'lucide-react';

export const metadata = {
  title: 'Passenger Profile - RailAudit AI',
  description: 'Manage your passenger identity and contact preferences for complaint updates.',
};

export default function PassengerProfilePage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Passenger Profile &amp; Contact Details"
        description="Verify your passenger details used for IRCTC grievance status notifications."
      />

      <Card>
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-railway-800 text-white font-bold text-xl flex items-center justify-center">
              AV
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">Arjun Verma</h3>
                <Badge variant="success" size="sm">Verified Passenger</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">IRCTC Registered Passenger #920184</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              defaultValue="Arjun Verma"
              icon={User}
            />
            <Input
              label="Registered Mobile Number"
              defaultValue="+91 98765 43210"
              icon={Phone}
            />
            <Input
              label="Email Address"
              defaultValue="arjun.verma@example.com"
              icon={Mail}
            />
            <Input
              label="Emergency Contact"
              defaultValue="+91 98111 22334"
              icon={Phone}
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <Button variant="primary" icon={Save}>
              Save Profile Changes (Mock)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

