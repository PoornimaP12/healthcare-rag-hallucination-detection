import React from 'react';
import { ShieldCheckIcon, ExclamationTriangleIcon, ShieldExclamationIcon } from '@heroicons/react/24/solid';

interface RiskBadgeProps {
  level: 'LOW' | 'MEDIUM' | 'HIGH' | string;
  probability?: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function RiskBadge({ level, probability, size = 'md' }: RiskBadgeProps) {
  const normLevel = (level || 'LOW').toUpperCase();

  const config = {
    LOW: {
      bg: 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300',
      dot: 'bg-emerald-400',
      icon: ShieldCheckIcon,
      label: 'Low Risk',
      threshold: '< 0.40',
    },
    MEDIUM: {
      bg: 'bg-amber-950/60 border-amber-500/40 text-amber-300',
      dot: 'bg-amber-400',
      icon: ExclamationTriangleIcon,
      label: 'Medium Risk',
      threshold: '0.40 - 0.69',
    },
    HIGH: {
      bg: 'bg-rose-950/60 border-rose-500/40 text-rose-300',
      dot: 'bg-rose-400',
      icon: ShieldExclamationIcon,
      label: 'High Risk',
      threshold: '>= 0.70',
    },
  }[normLevel] || {
    bg: 'bg-slate-800 border-slate-600 text-slate-300',
    dot: 'bg-slate-400',
    icon: ShieldCheckIcon,
    label: normLevel,
    threshold: '',
  };

  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1.5',
    md: 'text-xs font-medium px-2.5 py-1 gap-1.5',
    lg: 'text-sm font-semibold px-3 py-1.5 gap-2',
  }[size];

  return (
    <span className={`inline-flex items-center rounded-full border shadow-sm ${config.bg} ${sizeClasses}`}>
      <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span>{config.label}</span>
      {probability !== undefined && (
        <span className="font-mono font-bold opacity-90 pl-1 border-l border-current/30">
          {(probability * 100).toFixed(1)}%
        </span>
      )}
    </span>
  );
}
