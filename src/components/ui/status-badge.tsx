import { cn } from '@/lib/utils';

type StatusType =
  | 'pending'
  | 'in-progress'
  | 'completed'
  | 'cancelled'
  | 'draft'
  | 'sent'
  | 'paid'
  | 'overdue'
  | 'unpaid';

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
}

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'bg-warning/10 text-warning border-warning/20',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-secondary/10 text-secondary border-secondary/20',
  },
  completed: {
    label: 'Completed',
    className: 'bg-success/10 text-success border-success/20',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-muted text-muted-foreground border-border',
  },
  draft: {
    label: 'Draft',
    className: 'bg-muted text-muted-foreground border-border',
  },
  sent: {
    label: 'Terkirim',
    className: 'bg-secondary/10 text-secondary border-secondary/20',
  },
  paid: {
    label: 'Lunas',
    className: 'bg-success/10 text-success border-success/20',
  },
  overdue: {
    label: 'Jatuh Tempo',
    className: 'bg-destructive/10 text-destructive border-destructive/20',
  },
  unpaid: {
    label: 'Belum Bayar',
    className: 'bg-warning/10 text-warning border-warning/20',
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
}
