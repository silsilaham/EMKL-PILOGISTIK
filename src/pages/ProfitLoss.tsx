import { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/format';
import { exportToCSV, formatCurrencyForExport } from '@/lib/export';
import { useJobOrders } from '@/hooks/useJobOrders';
import { useInvoices } from '@/hooks/useInvoices';
import { useOperationalCosts } from '@/hooks/useOperationalCosts';
import { ProfitLossData } from '@/types/emkl';
import { Search, TrendingUp, TrendingDown, DollarSign, Percent, Download, Printer } from 'lucide-react';
import { printProfitLossReport } from '@/lib/printReport';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export default function ProfitLoss() {
  const { jobOrders, loading: jobLoading } = useJobOrders();
  const { invoices, loading: invoiceLoading } = useInvoices();
  const { operationalCosts, loading: costLoading } = useOperationalCosts();
  const [searchTerm, setSearchTerm] = useState('');

  const loading = jobLoading || invoiceLoading || costLoading;

  // Calculate profit/loss per job order
  const profitLossData: ProfitLossData[] = jobOrders.map((job) => {
    const jobInvoices = invoices.filter((inv) => inv.job_order_id === job.id);
    const jobCosts = operationalCosts.filter((cost) => cost.job_order_id === job.id);

    const totalRevenue = jobInvoices.reduce((sum, inv) => sum + Number(inv.total), 0);
    const totalCost = jobCosts.reduce((sum, cost) => sum + Number(cost.amount), 0);
    const profit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

    return {
      id: job.id,
      jobOrderId: job.id,
      jobNumber: job.job_number,
      customer: job.customer_name,
      totalRevenue,
      totalCost,
      profit,
      profitMargin,
    };
  });

  const filteredData = profitLossData.filter(
    (data) =>
      data.jobNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      data.customer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate totals
  const totals = filteredData.reduce(
    (acc, data) => ({
      revenue: acc.revenue + data.totalRevenue,
      cost: acc.cost + data.totalCost,
      profit: acc.profit + data.profit,
    }),
    { revenue: 0, cost: 0, profit: 0 }
  );

  const overallMargin = totals.revenue > 0 ? (totals.profit / totals.revenue) * 100 : 0;

  // Prepare chart data (top 10 by revenue)
  const chartData = [...profitLossData]
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 10)
    .map((item) => ({
      name: item.jobNumber.replace('JO-', ''),
      Pendapatan: item.totalRevenue,
      Biaya: item.totalCost,
      Laba: item.profit,
    }));

  const columns = [
    { header: 'No.', accessor: (row: ProfitLossData) => filteredData.indexOf(row) + 1, width: '50px' },
    { header: 'No. Job Order', accessor: 'jobNumber' as const, width: '130px' },
    { header: 'Customer', accessor: 'customer' as const },
    {
      header: 'Pendapatan',
      accessor: (row: ProfitLossData) => (
        <div className="text-right font-mono font-semibold text-success">{formatCurrency(row.totalRevenue)}</div>
      ),
      width: '150px',
    },
    {
      header: 'Biaya',
      accessor: (row: ProfitLossData) => (
        <div className="text-right font-mono font-semibold text-destructive">{formatCurrency(row.totalCost)}</div>
      ),
      width: '150px',
    },
    {
      header: 'Laba/Rugi',
      accessor: (row: ProfitLossData) => (
        <div
          className={cn(
            'text-right font-mono font-bold',
            row.profit >= 0 ? 'text-success' : 'text-destructive'
          )}
        >
          {formatCurrency(row.profit)}
        </div>
      ),
      width: '150px',
    },
    {
      header: 'Margin',
      accessor: (row: ProfitLossData) => (
        <div className="flex items-center justify-end gap-1">
          {row.profitMargin >= 0 ? (
            <TrendingUp className="w-4 h-4 text-success" />
          ) : (
            <TrendingDown className="w-4 h-4 text-destructive" />
          )}
          <span
            className={cn(
              'font-mono font-semibold',
              row.profitMargin >= 0 ? 'text-success' : 'text-destructive'
            )}
          >
            {row.profitMargin.toFixed(1)}%
          </span>
        </div>
      ),
      width: '100px',
    },
  ];

  const handleExport = () => {
    const exportColumns = [
      { header: 'No', key: 'index', format: (_: any, row: ProfitLossData) => String(filteredData.indexOf(row) + 1) },
      { header: 'No. Job Order', key: 'jobNumber' },
      { header: 'Customer', key: 'customer' },
      { header: 'Pendapatan', key: 'totalRevenue', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'Biaya', key: 'totalCost', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'Laba/Rugi', key: 'profit', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'Margin (%)', key: 'profitMargin', format: (v: number) => v.toFixed(1) },
    ];
    
    exportToCSV(filteredData, exportColumns, `laporan-laba-rugi-${new Date().toISOString().split('T')[0]}`);
    toast.success('Data berhasil di-export ke CSV!');
  };

  const formatYAxis = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(0)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toString();
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Laporan Laba Rugi"
        description="Analisis profitabilitas per job order"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={() => printProfitLossReport(filteredData, totals)}>
              <Printer className="w-4 h-4" />
              Cetak
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Pendapatan"
          value={formatCurrency(totals.revenue)}
          icon={DollarSign}
          variant="primary"
        />
        <StatCard
          title="Total Biaya"
          value={formatCurrency(totals.cost)}
          icon={TrendingDown}
          variant="destructive"
        />
        <StatCard
          title="Total Laba"
          value={formatCurrency(totals.profit)}
          icon={TrendingUp}
          variant={totals.profit >= 0 ? 'success' : 'destructive'}
        />
        <StatCard
          title="Margin Keseluruhan"
          value={`${overallMargin.toFixed(1)}%`}
          icon={Percent}
          variant={overallMargin >= 0 ? 'success' : 'warning'}
        />
      </div>

      {/* Chart */}
      <div className="bg-card border rounded-xl p-6 mb-6 shadow-card">
        <h3 className="font-display font-semibold text-lg mb-4">Grafik Laba Rugi per Job Order</h3>
        {chartData.length > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tickFormatter={formatYAxis}
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Legend />
                <Bar dataKey="Pendapatan" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Biaya" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Laba" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.Laba >= 0 ? 'hsl(var(--primary))' : 'hsl(var(--warning))'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center bg-muted/30 rounded-lg">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-muted-foreground">Belum ada data untuk ditampilkan</p>
            </div>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari job order..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <DataTable columns={columns} data={filteredData} />

      {/* Totals Row */}
      <div className="mt-4 bg-card border rounded-xl p-4 shadow-card">
        <div className="grid grid-cols-5 gap-4 text-sm font-semibold">
          <div className="col-span-2">TOTAL</div>
          <div>{formatCurrency(totals.revenue)}</div>
          <div className="text-destructive">{formatCurrency(totals.cost)}</div>
          <div className={cn(totals.profit >= 0 ? 'text-success' : 'text-destructive')}>
            {formatCurrency(totals.profit)}
          </div>
        </div>
      </div>
    </div>
  );
}
