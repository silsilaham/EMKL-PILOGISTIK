import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { DataTable } from '@/components/ui/data-table';
import { formatCurrency, formatDate } from '@/lib/format';
import { useJobOrders } from '@/hooks/useJobOrders';
import { useInvoices } from '@/hooks/useInvoices';
import { useOperationalCosts } from '@/hooks/useOperationalCosts';
import {
  Ship,
  FileText,
  TrendingUp,
  Wallet,
  Receipt,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export default function Dashboard() {
  const navigate = useNavigate();
  const { jobOrders, loading: jobLoading } = useJobOrders();
  const { invoices, loading: invoiceLoading } = useInvoices();
  const { operationalCosts, loading: costLoading } = useOperationalCosts();

  const loading = jobLoading || invoiceLoading || costLoading;

  // Calculate stats
  const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
  const totalCosts = operationalCosts.reduce((sum, cost) => sum + Number(cost.amount), 0);
  const totalProfit = totalRevenue - totalCosts;

  // Prepare revenue vs cost chart data (monthly summary)
  const summaryData = [
    { name: 'Pendapatan', value: totalRevenue, fill: 'hsl(var(--success))' },
    { name: 'Biaya', value: totalCosts, fill: 'hsl(var(--destructive))' },
    { name: 'Laba', value: totalProfit, fill: totalProfit >= 0 ? 'hsl(var(--primary))' : 'hsl(var(--warning))' },
  ];

  const formatYAxis = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(0)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toString();
  };

  const recentJobColumns = [
    { header: 'No. Job', accessor: 'job_number' as const },
    { header: 'Tanggal', accessor: (row: typeof jobOrders[0]) => formatDate(row.date) },
    { header: 'Customer', accessor: 'customer_name' as const },
    { header: 'Kapal', accessor: (row: typeof jobOrders[0]) => row.vessel_name || '-' },
  ];

  const recentInvoiceColumns = [
    { header: 'No. Invoice', accessor: 'invoice_number' as const },
    { header: 'Customer', accessor: 'customer_name' as const },
    { header: 'Total', accessor: (row: typeof invoices[0]) => formatCurrency(Number(row.total)) },
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Dashboard"
        description="Selamat datang di EMKL Pro - Sistem Manajemen Ekspedisi Muatan Kapal Laut"
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Pendapatan"
          value={formatCurrency(totalRevenue)}
          subtitle="Semua invoice"
          icon={TrendingUp}
          variant="primary"
        />
        <StatCard
          title="Total Biaya"
          value={formatCurrency(totalCosts)}
          subtitle="Semua biaya operasional"
          icon={Wallet}
          variant="destructive"
        />
        <StatCard
          title="Laba Bersih"
          value={formatCurrency(totalProfit)}
          subtitle="Pendapatan - Biaya"
          icon={TrendingUp}
          variant={totalProfit >= 0 ? 'success' : 'destructive'}
        />
        <StatCard
          title="Total Job Order"
          value={jobOrders.length}
          subtitle={`${invoices.length} invoice`}
          icon={Ship}
        />
      </div>

      {/* Chart */}
      <div className="bg-card border rounded-xl p-6 shadow-card mb-8">
        <h3 className="font-display font-semibold text-lg mb-4">Ringkasan Keuangan</h3>
        {summaryData.some((d) => d.value !== 0) ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryData} margin={{ top: 20, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={formatYAxis} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {summaryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center bg-muted/30 rounded-lg">
            <p className="text-muted-foreground">Belum ada data</p>
          </div>
        )}
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h2 className="text-lg font-display font-semibold mb-4">Job Order Terbaru</h2>
          {jobOrders.length > 0 ? (
            <DataTable
              columns={recentJobColumns}
              data={jobOrders.slice(0, 5)}
              onRowClick={() => navigate(`/job-orders`)}
            />
          ) : (
            <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground">
              Belum ada job order
            </div>
          )}
        </div>
        <div>
          <h2 className="text-lg font-display font-semibold mb-4">Invoice Terbaru</h2>
          {invoices.length > 0 ? (
            <DataTable
              columns={recentInvoiceColumns}
              data={invoices.slice(0, 5)}
              onRowClick={() => navigate(`/invoices`)}
            />
          ) : (
            <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground">
              Belum ada invoice
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
