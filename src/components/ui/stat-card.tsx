import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'destructive';
  className?: string;
}

const variantStyles = {
  default: {
    card: 'bg-card border-border',
    icon: 'bg-muted text-muted-foreground',
  },
  primary: {
    card: 'bg-gradient-ocean text-primary-foreground border-transparent',
    icon: 'bg-primary-foreground/20 text-primary-foreground',
  },
  success: {
    card: 'bg-card border-success/20',
    icon: 'bg-success/10 text-success',
  },
  warning: {
    card: 'bg-card border-warning/20',
    icon: 'bg-warning/10 text-warning',
  },
  destructive: {
    card: 'bg-card border-destructive/20',
    icon: 'bg-destructive/10 text-destructive',
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  className,
}: StatCardProps) {
  const styles = variantStyles[variant];

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-6 shadow-card transition-all duration-300 hover:shadow-elevated animate-fade-in',
        styles.card,
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p
            className={cn(
              'text-sm font-medium',
              variant === 'primary' ? 'text-primary-foreground/80' : 'text-muted-foreground'
            )}
          >
            {title}
          </p>
          <p className="text-2xl font-display font-bold">{value}</p>
          {subtitle && (
            <p
              className={cn(
                'text-xs',
                variant === 'primary' ? 'text-primary-foreground/60' : 'text-muted-foreground'
              )}
            >
              {subtitle}
            </p>
          )}
          {trend && (
            <div className="flex items-center gap-1">
              <span
                className={cn(
                  'text-xs font-medium',
                  trend.isPositive ? 'text-success' : 'text-destructive'
                )}
              >
                {trend.isPositive ? '+' : ''}
                {trend.value}%
              </span>
              <span
                className={cn(
                  'text-xs',
                  variant === 'primary' ? 'text-primary-foreground/60' : 'text-muted-foreground'
                )}
              >
                vs bulan lalu
              </span>
            </div>
          )}
        </div>
        <div className={cn('rounded-xl p-3', styles.icon)}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
