import { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, Trash2, Wallet, CreditCard, Banknote, Printer, FileText } from 'lucide-react';
import { usePayments, PaymentFormData } from '@/hooks/usePayments';
import { useInvoices } from '@/hooks/useInvoices';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel } from '@/lib/export';
import { printPaymentsReport } from '@/lib/printReport';

const paymentMethods = [
  { value: 'transfer', label: 'Transfer Bank' },
  { value: 'cash', label: 'Tunai' },
  { value: 'giro', label: 'Giro/Cek' },
];

export default function Payments() {
  const { payments, loading, addPayment, deletePayment, getTotalPaidForInvoice } = usePayments();
  const { invoices } = useInvoices();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<PaymentFormData>({
    invoice_id: '',
    payment_date: new Date().toISOString().split('T')[0],
    amount: 0,
    payment_method: 'transfer',
    reference_number: '',
    notes: '',
  });

  // Filter unpaid/partially paid invoices
  const unpaidInvoices = invoices.filter(inv => {
    const paid = getTotalPaidForInvoice(inv.id);
    return paid < inv.total;
  });

  // Get invoice details for display
  const getInvoiceDetails = (invoiceId: string) => {
    return invoices.find(inv => inv.id === invoiceId);
  };

  const filteredPayments = payments.filter(payment => {
    const invoice = getInvoiceDetails(payment.invoice_id);
    const searchLower = search.toLowerCase();
    return (
      invoice?.invoice_number.toLowerCase().includes(searchLower) ||
      invoice?.customer_name.toLowerCase().includes(searchLower) ||
      payment.reference_number?.toLowerCase().includes(searchLower)
    );
  });

  const handleSubmit = async () => {
    if (!formData.invoice_id || formData.amount <= 0) {
      return;
    }

    await addPayment(formData);
    setIsDialogOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      invoice_id: '',
      payment_date: new Date().toISOString().split('T')[0],
      amount: 0,
      payment_method: 'transfer',
      reference_number: '',
      notes: '',
    });
  };

  const handleDelete = async () => {
    if (deleteId) {
      await deletePayment(deleteId);
      setDeleteId(null);
    }
  };

  const handleInvoiceSelect = (invoiceId: string) => {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
      const paid = getTotalPaidForInvoice(invoiceId);
      const remaining = invoice.total - paid;
      setFormData(prev => ({
        ...prev,
        invoice_id: invoiceId,
        amount: remaining,
      }));
    }
  };

  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
  const todayPayments = payments
    .filter(p => p.payment_date === new Date().toISOString().split('T')[0])
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pembayaran"
        description="Kelola pembayaran invoice"
      />

      {/* Stats - Compact */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Pembayaran</p>
              <p className="text-lg font-bold">{formatCurrency(totalPayments)}</p>
            </div>
            <Wallet className="h-5 w-5 text-muted-foreground" />
          </div>
        </Card>
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Hari Ini</p>
              <p className="text-lg font-bold">{formatCurrency(todayPayments)}</p>
            </div>
            <CreditCard className="h-5 w-5 text-muted-foreground" />
          </div>
        </Card>
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Belum Lunas</p>
              <p className="text-lg font-bold">{unpaidInvoices.length} Invoice</p>
            </div>
            <Banknote className="h-5 w-5 text-muted-foreground" />
          </div>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Cari pembayaran..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => printPaymentsReport(filteredPayments, invoices)}>
            <Printer className="mr-2 h-4 w-4" />
            Cetak
          </Button>
          <Button variant="outline" onClick={() => {
            const exportData = filteredPayments.map(p => {
              const inv = invoices.find(i => i.id === p.invoice_id);
              return {
                'Tanggal': formatDate(p.payment_date),
                'No. Invoice': inv?.invoice_number || '-',
                'Customer': inv?.customer_name || '-',
                'Metode': p.payment_method === 'transfer' ? 'Transfer Bank' : p.payment_method === 'cash' ? 'Tunai' : 'Giro/Cek',
                'No. Referensi': p.reference_number || '-',
                'Jumlah': p.amount,
              };
            });
            exportToExcel(exportData, 'laporan-pembayaran');
          }}>
            <FileText className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button onClick={() => setIsDialogOpen(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            Tambah
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead className="w-[100px]">Tanggal</TableHead>
                <TableHead className="w-[130px]">No. Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="w-[120px]">Metode</TableHead>
                <TableHead className="w-[130px]">No. Referensi</TableHead>
                <TableHead className="text-right w-[140px]">Jumlah</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    Memuat data...
                  </TableCell>
                </TableRow>
              ) : filteredPayments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Belum ada data pembayaran
                  </TableCell>
                </TableRow>
              ) : (
                filteredPayments.map((payment) => {
                  const invoice = getInvoiceDetails(payment.invoice_id);
                  return (
                    <TableRow key={payment.id}>
                      <TableCell>{formatDate(payment.payment_date)}</TableCell>
                      <TableCell className="font-medium">{invoice?.invoice_number || '-'}</TableCell>
                      <TableCell>{invoice?.customer_name || '-'}</TableCell>
                      <TableCell>
                        {paymentMethods.find(m => m.value === payment.payment_method)?.label || payment.payment_method}
                      </TableCell>
                      <TableCell>{payment.reference_number || '-'}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(payment.amount)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(payment.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Payment Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tambah Pembayaran</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-2">
              <Label>Invoice</Label>
              <Select
                value={formData.invoice_id}
                onValueChange={handleInvoiceSelect}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih invoice" />
                </SelectTrigger>
                <SelectContent>
                  {unpaidInvoices.map((invoice) => {
                    const paid = getTotalPaidForInvoice(invoice.id);
                    const remaining = invoice.total - paid;
                    return (
                      <SelectItem key={invoice.id} value={invoice.id}>
                        {invoice.invoice_number} - {invoice.customer_name} (Sisa: {formatCurrency(remaining)})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tanggal Pembayaran</Label>
              <Input
                type="date"
                value={formData.payment_date}
                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Jumlah Pembayaran</Label>
              <Input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label>Metode Pembayaran</Label>
              <Select
                value={formData.payment_method}
                onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods.map((method) => (
                    <SelectItem key={method.value} value={method.value}>
                      {method.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>No. Referensi</Label>
              <Input
                value={formData.reference_number}
                onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                placeholder="No. transfer/giro"
              />
            </div>
            <div className="space-y-2">
              <Label>Catatan</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Catatan tambahan"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleSubmit}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pembayaran</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus pembayaran ini? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
