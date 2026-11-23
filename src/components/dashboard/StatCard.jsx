import React from 'react';
import Card, { CardContent } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  variant = 'default',
  trend,
  className,
}) {
  const iconVariants = {
    default: "bg-slate-100 text-slate-700",
    primary: "bg-railway-100 text-railway-800",
    warning: "bg-amber-100 text-amber-800",
    danger: "bg-red-100 text-red-700",
    success: "bg-emerald-100 text-emerald-800",
    info: "bg-blue-100 text-blue-800",
  };

  return (
    <Card className={cn("hover:shadow-md transition-shadow", className)}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{title}</p>
            <h4 className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">{value}</h4>
            {description && (
              <p className="text-xs text-slate-500 mt-1">{description}</p>
            )}
            {trend && (
              <p className="text-xs font-medium text-emerald-600 mt-1 flex items-center gap-1">
                <span>{trend}</span>
              </p>
            )}
          </div>
          {Icon && (
            <div className={cn("p-3 rounded-xl shrink-0", iconVariants[variant] || iconVariants.default)}>
              <Icon className="w-5 h-5" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

