import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToCSV, formatDateForExport, formatCurrencyForExport } from '@/lib/export';
import { useInvoices, Invoice, InvoiceItemFormData } from '@/hooks/useInvoices';
import { useJobOrders } from '@/hooks/useJobOrders';
import { useCustomers } from '@/hooks/useCustomers';
import { InvoicePreviewDialog } from '@/components/InvoicePreviewDialog';
import { Database } from '@/integrations/supabase/types';
import { Plus, Search, Trash2, Download, Pencil, Eye, Loader2 } from 'lucide-react';

type InvoiceTaxType = Database['public']['Enums']['invoice_tax_type'];
type InvoiceStatus = Database['public']['Enums']['invoice_status'];

const taxTypeLabels: Record<InvoiceTaxType, string> = {
  'ppn': 'Kena PPN',
  'non-ppn': 'Tidak PPN',
  'ppn-dibebaskan': 'PPN Dibebaskan',
};

export default function Invoices() {
  const { invoices, loading, addInvoice, updateInvoice, deleteInvoice } = useInvoices();
  const { jobOrders, loading: jobOrdersLoading } = useJobOrders();
  const { customers, loading: customersLoading } = useCustomers();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [deleteInvoiceData, setDeleteInvoiceData] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [selectedJobOrderId, setSelectedJobOrderId] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [taxType, setTaxType] = useState<InvoiceTaxType>('ppn');
  const [invoiceStatus, setInvoiceStatus] = useState<InvoiceStatus>('draft');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [items, setItems] = useState<InvoiceItemFormData[]>([
    { id: '1', description: '', quantity: 1, unit_price: 0, amount: 0 },
  ]);

  const filteredInvoices = invoices.filter(
    (invoice) =>
      invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Auto-populate data when job order is selected
  useEffect(() => {
    if (selectedJobOrderId && !isEditMode) {
      const selectedJob = jobOrders.find(j => j.id === selectedJobOrderId);
      if (selectedJob) {
        // Find customer
        const customer = customers.find(c => c.name === selectedJob.customer_name);
        if (customer) {
          setSelectedCustomerId(customer.id);
        }
        
        // Set tax type based on job order tax type
        if (selectedJob.tax_type === 'ppn') {
          setTaxType('ppn');
        } else if (selectedJob.tax_type === 'non-ppn') {
          setTaxType('non-ppn');
        } else {
          setTaxType('ppn-dibebaskan');
        }
      }
    }
  }, [selectedJobOrderId, jobOrders, customers, isEditMode]);

  const columns = [
    { header: 'No.', accessor: (row: Invoice) => filteredInvoices.indexOf(row) + 1, width: '50px' },
    { header: 'No. Invoice', accessor: 'invoice_number' as const, width: '130px' },
    { header: 'No. Job Order', accessor: 'job_number' as const, width: '130px' },
    { header: 'Tanggal', accessor: (row: Invoice) => formatDate(row.date), width: '100px' },
    { header: 'Customer', accessor: 'customer_name' as const },
    { 
      header: 'Jenis Pajak', 
      accessor: (row: Invoice) => (
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
          row.tax_type === 'ppn' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
          row.tax_type === 'non-ppn' ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400' :
          'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
        }`}>
          {taxTypeLabels[row.tax_type]}
        </span>
      ),
      width: '130px',
    },
    { 
      header: 'Total', 
      accessor: (row: Invoice) => (
        <div className="text-right font-mono font-semibold">{formatCurrency(row.total)}</div>
      ),
      width: '140px',
    },
    {
      header: 'Aksi',
      accessor: (row: Invoice) => (
        <div className="flex justify-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => {
            e.stopPropagation();
            // Convert to old format for preview
            setPreviewInvoice({
              ...row,
              items: row.items.map(item => ({
                ...item,
                unitPrice: item.unit_price,
              })),
            } as any);
          }} title="Preview">
            <Eye className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => {
            e.stopPropagation();
            handleEdit(row);
          }} title="Edit">
            <Pencil className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={(e) => {
            e.stopPropagation();
            setDeleteInvoiceData(row);
          }} title="Hapus">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
      width: '120px',
    },
  ];

  const handleExport = () => {
    const exportColumns = [
      { header: 'No', key: 'index', format: (_: any, row: Invoice) => String(filteredInvoices.indexOf(row) + 1) },
      { header: 'No. Invoice', key: 'invoice_number' },
      { header: 'No. Job Order', key: 'job_number' },
      { header: 'Tanggal', key: 'date', format: (v: string) => formatDateForExport(v) },
      { header: 'Jatuh Tempo', key: 'due_date', format: (v: string) => formatDateForExport(v) },
      { header: 'Customer', key: 'customer_name' },
      { header: 'Jenis Pajak', key: 'tax_type', format: (v: InvoiceTaxType) => taxTypeLabels[v] },
      { header: 'Subtotal', key: 'subtotal', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'PPN', key: 'tax', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'Total', key: 'total', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'Status', key: 'status' },
    ];
    
    exportToCSV(filteredInvoices, exportColumns, `invoices-${new Date().toISOString().split('T')[0]}`);
  };

  const addItem = () => {
    setItems([
      ...items,
      { id: Date.now().toString(), description: '', quantity: 1, unit_price: 0, amount: 0 },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItemFormData, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === 'quantity' || field === 'unit_price') {
            updated.amount = updated.quantity * updated.unit_price;
          }
          return updated;
        }
        return item;
      })
    );
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    let tax = 0;
    if (taxType === 'ppn') {
      tax = subtotal * 0.11;
    }
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const resetForm = () => {
    setSelectedJobOrderId('');
    setSelectedCustomerId('');
    setTaxType('ppn');
    setInvoiceStatus('draft');
    setItems([{ id: '1', description: '', quantity: 1, unit_price: 0, amount: 0 }]);
    setIsEditMode(false);
    setEditingInvoice(null);
  };

  const handleEdit = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setIsEditMode(true);
    setSelectedJobOrderId(invoice.job_order_id || '');
    setSelectedCustomerId(invoice.customer_id || '');
    setTaxType(invoice.tax_type);
    setInvoiceStatus(invoice.status);
    setItems(invoice.items.length > 0 
      ? invoice.items.map(item => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          amount: item.amount,
        }))
      : [{ id: '1', description: '', quantity: 1, unit_price: 0, amount: 0 }]
    );
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (deleteInvoiceData) {
      await deleteInvoice(deleteInvoiceData.id);
      setDeleteInvoiceData(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const jobOrder = jobOrders.find(j => j.id === selectedJobOrderId);
      const customer = customers.find(c => c.id === selectedCustomerId);

      const invoiceData = {
        job_order_id: selectedJobOrderId,
        job_number: jobOrder?.job_number || '',
        customer_id: selectedCustomerId,
        customer_name: customer?.name || jobOrder?.customer_name || '',
        tax_type: taxType,
        status: invoiceStatus,
        items: items.filter(item => item.description && item.amount > 0),
      };

      if (isEditMode && editingInvoice) {
        await updateInvoice(editingInvoice.id, invoiceData);
      } else {
        await addInvoice(invoiceData);
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      // Error handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  const { subtotal, tax, total } = calculateTotals();

  if (loading || jobOrdersLoading || customersLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Invoice"
        description="Kelola tagihan dan invoice pelanggan"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={handleDialogChange}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Buat Invoice
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">
                  {isEditMode ? 'Edit Invoice' : 'Buat Invoice Baru'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6 mt-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Pilih Job Order *</Label>
                    <Select value={selectedJobOrderId} onValueChange={setSelectedJobOrderId} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih job order..." />
                      </SelectTrigger>
                      <SelectContent>
                        {jobOrders.map((job) => (
                          <SelectItem key={job.id} value={job.id}>
                            {job.job_number} - {job.customer_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Customer</Label>
                    <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Otomatis dari Job Order" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.code} - {customer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Jenis Pajak (PPN)</Label>
                    <Select value={taxType} onValueChange={(v) => setTaxType(v as InvoiceTaxType)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih jenis pajak..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ppn">Kena PPN (11%)</SelectItem>
                        <SelectItem value="non-ppn">Tidak Kena PPN</SelectItem>
                        <SelectItem value="ppn-dibebaskan">PPN Dibebaskan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {isEditMode && (
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={invoiceStatus} onValueChange={(v) => setInvoiceStatus(v as InvoiceStatus)}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Pilih status..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="sent">Terkirim</SelectItem>
                        <SelectItem value="paid">Lunas</SelectItem>
                        <SelectItem value="overdue">Jatuh Tempo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-base font-semibold">Item Invoice</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addItem}>
                      <Plus className="w-4 h-4 mr-1" />
                      Tambah Item
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-12 gap-3 items-end">
                        <div className="col-span-5 space-y-1">
                          {index === 0 && <Label className="text-xs">Deskripsi</Label>}
                          <Input
                            placeholder="Deskripsi item..."
                            value={item.description}
                            onChange={(e) => updateItem(item.id!, 'description', e.target.value)}
                          />
                        </div>
                        <div className="col-span-2 space-y-1">
                          {index === 0 && <Label className="text-xs">Qty</Label>}
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id!, 'quantity', Number(e.target.value))}
                          />
                        </div>
                        <div className="col-span-2 space-y-1">
                          {index === 0 && <Label className="text-xs">Harga</Label>}
                          <Input
                            type="number"
                            min="0"
                            value={item.unit_price}
                            onChange={(e) => updateItem(item.id!, 'unit_price', Number(e.target.value))}
                          />
                        </div>
                        <div className="col-span-2 space-y-1">
                          {index === 0 && <Label className="text-xs">Jumlah</Label>}
                          <Input value={formatCurrency(item.amount)} disabled className="bg-muted" />
                        </div>
                        <div className="col-span-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeItem(item.id!)}
                            disabled={items.length === 1}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {taxType === 'ppn' ? 'PPN (11%)' : taxType === 'ppn-dibebaskan' ? 'PPN (Dibebaskan)' : 'PPN'}
                    </span>
                    <span>{formatCurrency(tax)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg border-t pt-2">
                    <span>Total</span>
                    <span className="text-primary">{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => handleDialogChange(false)}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={!selectedJobOrderId || items.every((i) => !i.description) || isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {isEditMode ? 'Simpan Perubahan' : 'Simpan Invoice'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        }
      />

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari invoice..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <DataTable columns={columns} data={filteredInvoices} />

      {/* Invoice Preview Dialog */}
      {previewInvoice && (
        <InvoicePreviewDialog
          invoice={{
            ...previewInvoice,
            invoiceNumber: previewInvoice.invoice_number,
            jobNumber: previewInvoice.job_number,
            customer: previewInvoice.customer_name,
            dueDate: previewInvoice.due_date,
            taxType: previewInvoice.tax_type,
            items: previewInvoice.items.map(item => ({
              id: item.id,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unit_price,
              amount: item.amount,
            })),
          } as any}
          open={!!previewInvoice}
          onOpenChange={(open) => !open && setPreviewInvoice(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteInvoiceData} onOpenChange={(open) => !open && setDeleteInvoiceData(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Invoice</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus invoice <strong>{deleteInvoiceData?.invoice_number}</strong>? 
              Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
