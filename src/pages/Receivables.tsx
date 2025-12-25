import { useState, useMemo } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Search, AlertTriangle, Clock, FileText, Printer } from 'lucide-react';
import { useInvoices } from '@/hooks/useInvoices';
import { usePayments } from '@/hooks/usePayments';
import { formatCurrency, formatDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { exportToExcel } from '@/lib/export';
import { printReceivables } from '@/lib/printReceivables';

export default function Receivables() {
  const { invoices, loading } = useInvoices();
  const { getTotalPaidForInvoice } = usePayments();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Calculate receivables data
  const receivablesData = useMemo(() => {
    return invoices.map(invoice => {
      const paid = getTotalPaidForInvoice(invoice.id);
      const remaining = invoice.total - paid;
      const today = new Date();
      const dueDate = new Date(invoice.due_date);
      const daysDiff = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      let status: 'paid' | 'overdue' | 'due_soon' | 'unpaid';
      if (remaining <= 0) {
        status = 'paid';
      } else if (daysDiff < 0) {
        status = 'overdue';
      } else if (daysDiff <= 7) {
        status = 'due_soon';
      } else {
        status = 'unpaid';
      }

      return {
        ...invoice,
        paid,
        remaining,
        daysDiff,
        status,
      };
    });
  }, [invoices, getTotalPaidForInvoice]);

  // Filter data
  const filteredData = useMemo(() => {
    return receivablesData.filter(item => {
      const matchesSearch = 
        item.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        item.customer_name.toLowerCase().includes(search.toLowerCase());
      
      if (filterStatus === 'all') return matchesSearch;
      return matchesSearch && item.status === filterStatus;
    });
  }, [receivablesData, search, filterStatus]);

  // Summary stats
  const stats = useMemo(() => {
    const unpaidItems = receivablesData.filter(r => r.status !== 'paid');
    const overdueItems = receivablesData.filter(r => r.status === 'overdue');
    const dueSoonItems = receivablesData.filter(r => r.status === 'due_soon');

    return {
      totalReceivables: unpaidItems.reduce((sum, r) => sum + r.remaining, 0),
      overdueAmount: overdueItems.reduce((sum, r) => sum + r.remaining, 0),
      overdueCount: overdueItems.length,
      dueSoonAmount: dueSoonItems.reduce((sum, r) => sum + r.remaining, 0),
      dueSoonCount: dueSoonItems.length,
    };
  }, [receivablesData]);

  // Customer summary
  const customerSummary = useMemo(() => {
    const summary: Record<string, { name: string; total: number; paid: number; remaining: number }> = {};
    
    receivablesData.forEach(item => {
      const key = item.customer_name;
      if (!summary[key]) {
        summary[key] = { name: key, total: 0, paid: 0, remaining: 0 };
      }
      summary[key].total += item.total;
      summary[key].paid += item.paid;
      summary[key].remaining += item.remaining;
    });

    return Object.values(summary)
      .filter(s => s.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining);
  }, [receivablesData]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge variant="default" className="bg-green-500">Lunas</Badge>;
      case 'overdue':
        return <Badge variant="destructive">Jatuh Tempo</Badge>;
      case 'due_soon':
        return <Badge variant="secondary" className="bg-yellow-500 text-white">Segera Jatuh Tempo</Badge>;
      default:
        return <Badge variant="outline">Belum Lunas</Badge>;
    }
  };

  const handleExport = () => {
    const exportData = filteredData.map(item => ({
      'No. Invoice': item.invoice_number,
      'No. Job': item.job_number,
      'Customer': item.customer_name,
      'Tanggal Invoice': formatDate(item.date),
      'Jatuh Tempo': formatDate(item.due_date),
      'Total': item.total,
      'Dibayar': item.paid,
      'Sisa Piutang': item.remaining,
      'Status': item.status === 'paid' ? 'Lunas' : 
               item.status === 'overdue' ? 'Jatuh Tempo' :
               item.status === 'due_soon' ? 'Segera Jatuh Tempo' : 'Belum Lunas',
    }));
    exportToExcel(exportData, 'laporan-piutang');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Laporan Piutang"
        description="Pantau piutang dan status pembayaran invoice"
      />

      {/* Stats - Compact */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Piutang</p>
              <p className="text-lg font-bold">{formatCurrency(stats.totalReceivables)}</p>
            </div>
            <FileText className="h-5 w-5 text-muted-foreground" />
          </div>
        </Card>
        <Card className="p-3 border-destructive/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-destructive">Jatuh Tempo</p>
              <p className="text-lg font-bold text-destructive">{formatCurrency(stats.overdueAmount)}</p>
              <p className="text-xs text-muted-foreground">{stats.overdueCount} invoice</p>
            </div>
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </div>
        </Card>
        <Card className="p-3 border-yellow-500/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-yellow-600">Segera Jatuh Tempo</p>
              <p className="text-lg font-bold text-yellow-600">{formatCurrency(stats.dueSoonAmount)}</p>
              <p className="text-xs text-muted-foreground">{stats.dueSoonCount} invoice</p>
            </div>
            <Clock className="h-5 w-5 text-yellow-600" />
          </div>
        </Card>
      </div>

      {/* Customer Summary - Compact */}
      {customerSummary.length > 0 && (
        <Card className="p-3">
          <p className="text-sm font-medium mb-2">Ringkasan per Customer</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="py-2">Customer</TableHead>
                <TableHead className="text-right py-2">Total</TableHead>
                <TableHead className="text-right py-2">Dibayar</TableHead>
                <TableHead className="text-right py-2">Sisa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customerSummary.slice(0, 3).map((customer) => (
                <TableRow key={customer.name}>
                  <TableCell className="py-1.5 font-medium">{customer.name}</TableCell>
                  <TableCell className="py-1.5 text-right">{formatCurrency(customer.total)}</TableCell>
                  <TableCell className="py-1.5 text-right">{formatCurrency(customer.paid)}</TableCell>
                  <TableCell className="py-1.5 text-right font-bold">{formatCurrency(customer.remaining)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex gap-4 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Cari invoice atau customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              <SelectItem value="unpaid">Belum Lunas</SelectItem>
              <SelectItem value="due_soon">Segera Jatuh Tempo</SelectItem>
              <SelectItem value="overdue">Jatuh Tempo</SelectItem>
              <SelectItem value="paid">Lunas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => printReceivables({
            items: filteredData.map(item => ({
              invoice_number: item.invoice_number,
              customer_name: item.customer_name,
              date: item.date,
              due_date: item.due_date,
              total: item.total,
              paid: item.paid,
              remaining: item.remaining,
              status: item.status,
            })),
            customerSummary: customerSummary,
            stats: stats,
            filterStatus: filterStatus,
            printDate: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
          })}>
            <Printer className="mr-2 h-4 w-4" />
            Cetak
          </Button>
          <Button variant="outline" onClick={handleExport}>
            <FileText className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Detail Table */}
      <Card className="overflow-hidden">
        <CardHeader className="py-3">
          <CardTitle className="text-sm font-medium">Detail Piutang</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead className="w-[120px]">No. Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="w-[100px]">Tanggal</TableHead>
                <TableHead className="w-[100px]">Jatuh Tempo</TableHead>
                <TableHead className="text-right w-[130px]">Total</TableHead>
                <TableHead className="text-right w-[130px]">Dibayar</TableHead>
                <TableHead className="text-right w-[130px]">Sisa</TableHead>
                <TableHead className="w-[130px]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    Memuat data...
                  </TableCell>
                </TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Tidak ada data
                  </TableCell>
                </TableRow>
              ) : (
                filteredData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.invoice_number}</TableCell>
                    <TableCell>{item.customer_name}</TableCell>
                    <TableCell>{formatDate(item.date)}</TableCell>
                    <TableCell>{formatDate(item.due_date)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(item.paid)}</TableCell>
                    <TableCell className="text-right font-bold">
                      {formatCurrency(item.remaining)}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
