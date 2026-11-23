import React from 'react';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import Card, { CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import { Mail, Phone, MapPin, Send } from 'lucide-react';

export const metadata = {
  title: 'Contact - RailAudit AI',
  description: 'Reach the support desk and administrative cell of RailAudit AI platform.',
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="flex-1 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Contact &amp; Support Desk
            </h1>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Have questions regarding the audit platform, grievance submission workflow, or inspection procedures? Get in touch with our team.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="text-center p-6 space-y-2">
              <div className="w-10 h-10 rounded-full bg-railway-100 text-railway-800 flex items-center justify-center mx-auto mb-2">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Email Inquiry</h3>
              <p className="text-xs text-slate-500">support@railaudit.ai</p>
            </Card>

            <Card className="text-center p-6 space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto mb-2">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Desk Helpline</h3>
              <p className="text-xs text-slate-500">+91 (11) 2338-0000</p>
            </Card>

            <Card className="text-center p-6 space-y-2">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center mx-auto mb-2">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Central Operations Desk</h3>
              <p className="text-xs text-slate-500">Northern Railway Regional Cell, New Delhi</p>
            </Card>
          </div>

          <Card>
            <CardContent className="p-6 sm:p-8 space-y-5">
              <h3 className="text-lg font-bold text-slate-900">Send an Inquiry or Feedback</h3>
              <form className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Your Full Name" placeholder="e.g. Arjun Verma" required />
                  <Input label="Email Address" type="email" placeholder="name@example.com" required />
                </div>
                <Input label="Subject / Topic" placeholder="e.g. Question regarding vendor inspection audit workflow" required />
                <Textarea label="Message" rows={4} placeholder="Write your inquiry here..." required />
                <div className="flex justify-end pt-2">
                  <Button variant="primary" icon={Send} iconPosition="right">
                    Submit Inquiry
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

