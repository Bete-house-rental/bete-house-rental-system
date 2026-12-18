import React from 'react';
import { ListingStatus } from '../types';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

export const StatusBadge: React.FC<{ status: ListingStatus; size?: 'sm' | 'md' }> = ({
  status,
  size = 'sm',
}) => {
  const { language } = useApp();

  const config: Record<ListingStatus, { label: string; classes: string; dot: string }> = {
    available: {
      label: t(language, 'statusAvailable'),
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    reserved: {
      label: t(language, 'statusReserved'),
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    rented: {
      label: t(language, 'statusRented'),
      classes: 'bg-slate-100 text-slate-600 border-slate-300',
      dot: 'bg-slate-400',
    },
  };

  const c = config[status];
  const pad = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${pad} ${c.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
};
