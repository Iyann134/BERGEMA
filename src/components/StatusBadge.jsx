'use strict';
import React from 'react';
import { Clock, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { getStatusConfig } from '@/lib/utils/statusHelper';
import { cn } from '@/lib/utils/cn';

export default function StatusBadge({ status, size = 'md', showIcon = true, className = '' }) {
  const config = getStatusConfig(status);

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs font-medium px-2.5 py-1 gap-1.5',
    lg: 'text-sm font-semibold px-3 py-1.5 gap-2',
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  const renderIcon = () => {
    if (!showIcon) return null;
    const iconSize = iconSizes[size] || 14;

    switch (config.key) {
      case 'PENDING':
        return <Clock size={iconSize} className="text-amber-600 flex-shrink-0" />;
      case 'IN_REVIEW':
        return <Loader2 size={iconSize} className="text-sky-600 animate-spin flex-shrink-0" />;
      case 'RESOLVED':
        return <CheckCircle2 size={iconSize} className="text-sage-700 flex-shrink-0" />;
      case 'REJECTED':
        return <XCircle size={iconSize} className="text-rose-600 flex-shrink-0" />;
      default:
        return <Clock size={iconSize} className="flex-shrink-0" />;
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border shadow-sm transition-colors',
        config.badgeClass,
        sizeClasses[size] || sizeClasses.md,
        className
      )}
    >
      {renderIcon()}
      <span>{config.label}</span>
    </span>
  );
}
