import React from 'react';
import { cn } from '@/lib/utils/cn';

export default function Badge({
  children,
  variant = 'default',
  size = 'md',
  className,
}) {
  const baseStyles = "inline-flex items-center font-medium rounded-full";

  const variants = {
    default: "bg-slate-100 text-slate-700 border border-slate-200",
    primary: "bg-railway-100 text-railway-900 border border-railway-200",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border border-amber-200",
    danger: "bg-red-50 text-red-700 border border-red-200",
    info: "bg-blue-50 text-blue-700 border border-blue-200",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1 text-sm",
  };

  // Helper map for complaint statuses and priorities
  let autoVariant = variant;
  if (typeof children === 'string') {
    const text = children.toLowerCase();
    if (text.includes('resolved') || text.includes('compliant') || text.includes('completed')) {
      autoVariant = 'success';
    } else if (text.includes('pending') || text.includes('medium') || text.includes('progress')) {
      autoVariant = 'warning';
    } else if (text.includes('critical') || text.includes('high') || text.includes('notice')) {
      autoVariant = 'danger';
    } else if (text.includes('investigation') || text.includes('assigned') || text.includes('field')) {
      autoVariant = 'info';
    } else if (text.includes('low')) {
      autoVariant = 'default';
    }
  }

  return (
    <span className={cn(baseStyles, variants[autoVariant] || variants.default, sizes[size], className)}>
      {children}
    </span>
  );
}

