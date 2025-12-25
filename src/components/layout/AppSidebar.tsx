import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Receipt,
  Wallet,
  ClipboardList,
  TrendingUp,
  Ship,
  ChevronLeft,
  ChevronRight,
  Users,
  CreditCard,
  FileBarChart,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Customer', href: '/customers', icon: Users },
  { name: 'Job Order', href: '/job-orders', icon: FileText },
  { name: 'Invoice', href: '/invoices', icon: Receipt },
  { name: 'Pembayaran', href: '/payments', icon: CreditCard },
  { name: 'Laporan Piutang', href: '/receivables', icon: FileBarChart },
  { name: 'Biaya Operasional', href: '/operational-costs', icon: Wallet },
  { name: 'Laporan Kegiatan', href: '/activity-reports', icon: ClipboardList },
  { name: 'Laporan Laba Rugi', href: '/profit-loss', icon: TrendingUp },
];

interface AppSidebarProps {
  currentPath: string;
}

export function AppSidebar({ currentPath }: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className={cn(
        'fixed left-0 top-0 h-screen bg-sidebar transition-all duration-300 z-50 flex flex-col',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-6 border-b border-sidebar-border">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-sidebar-primary">
          <Ship className="w-6 h-6 text-sidebar-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <h1 className="text-lg font-display font-bold text-sidebar-foreground">EMKL Pro</h1>
            <p className="text-xs text-sidebar-foreground/60">Freight Management</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = currentPath === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group',
                isActive
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-lg'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
              )}
            >
              <item.icon
                className={cn(
                  'w-5 h-5 flex-shrink-0 transition-transform duration-200',
                  isActive ? '' : 'group-hover:scale-110'
                )}
              />
              {!collapsed && (
                <span className="font-medium text-sm animate-fade-in">{item.name}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center w-full gap-2 px-3 py-2 rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <>
              <ChevronLeft className="w-5 h-5" />
              <span className="text-sm font-medium">Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
