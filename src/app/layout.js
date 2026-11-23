import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata = {
  title: 'RailAudit AI - Railway Food Quality & Hygiene Audit Platform',
  description: 'AI-Powered centralized food quality reporting, inspection management, and passenger grievance audit platform for railway catering.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-railway-800 selection:text-white">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
