import { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToCSV, formatDateForExport, formatCurrencyForExport } from '@/lib/export';
import { useOperationalCosts, OperationalCost } from '@/hooks/useOperationalCosts';
import { useJobOrders } from '@/hooks/useJobOrders';
import { Plus, Search, Download, Pencil, Trash2, Printer } from 'lucide-react';
import { printOperationalCostReport } from '@/lib/printReport';
import { toast } from 'sonner';

export default function OperationalCosts() {
  const { operationalCosts, loading, addOperationalCost, updateOperationalCost, deleteOperationalCost } = useOperationalCosts();
  const { jobOrders } = useJobOrders();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<OperationalCost | null>(null);
  const [formData, setFormData] = useState<{
    jobOrderId?: string;
    date?: string;
    description?: string;
    amount?: number;
    notes?: string;
  }>({});

  const filteredCosts = operationalCosts.filter(
    (cost) =>
      cost.job_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cost.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCosts = filteredCosts.reduce((sum, cost) => sum + Number(cost.amount), 0);

  const handleEdit = (cost: OperationalCost) => {
    setEditingCost(cost);
    setFormData({
      jobOrderId: cost.job_order_id,
      date: cost.date,
      description: cost.description,
      amount: Number(cost.amount),
      notes: cost.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (cost: OperationalCost) => {
    if (confirm('Yakin ingin menghapus biaya ini?')) {
      await deleteOperationalCost(cost.id);
    }
  };

  const columns = [
    { header: 'No.', accessor: (row: OperationalCost) => filteredCosts.indexOf(row) + 1, width: '50px' },
    { header: 'Tanggal', accessor: (row: OperationalCost) => formatDate(row.date), width: '100px' },
    { header: 'No. Job Order', accessor: 'job_number' as const, width: '130px' },
    { header: 'Deskripsi', accessor: 'description' as const },
    { 
      header: 'Jumlah', 
      accessor: (row: OperationalCost) => (
        <div className="text-right font-mono font-semibold text-destructive">{formatCurrency(Number(row.amount))}</div>
      ),
      width: '140px',
    },
    {
      header: 'Aksi',
      accessor: (row: OperationalCost) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => handleEdit(row)}>
            <Pencil className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleDelete(row)}>
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      ),
      width: '100px',
    },
  ];

  const handleExport = () => {
    const exportColumns = [
      { header: 'No', key: 'index', format: (_: any, row: OperationalCost) => String(filteredCosts.indexOf(row) + 1) },
      { header: 'Tanggal', key: 'date', format: (v: string) => formatDateForExport(v) },
      { header: 'No. Job Order', key: 'job_number' },
      { header: 'Deskripsi', key: 'description' },
      { header: 'Jumlah', key: 'amount', format: (v: number) => formatCurrencyForExport(v) },
      { header: 'Catatan', key: 'notes' },
    ];
    
    exportToCSV(filteredCosts, exportColumns, `biaya-operasional-${new Date().toISOString().split('T')[0]}`);
    toast.success('Data berhasil di-export ke CSV!');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const jobOrder = jobOrders.find((j) => j.id === formData.jobOrderId);
    if (!jobOrder) return;

    try {
      const costData = {
        jobOrderId: formData.jobOrderId || '',
        jobNumber: jobOrder.job_number,
        date: formData.date || new Date().toISOString().split('T')[0],
        description: formData.description || '',
        amount: formData.amount || 0,
        notes: formData.notes,
      };

      if (editingCost) {
        await updateOperationalCost(editingCost.id, costData);
      } else {
        await addOperationalCost(costData);
      }

      setIsDialogOpen(false);
      setEditingCost(null);
      setFormData({});
    } catch (error) {
      // Error already handled in hook
    }
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setEditingCost(null);
      setFormData({});
    }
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
        title="Biaya Operasional"
        description="Kelola semua biaya operasional per job order"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2" onClick={() => printOperationalCostReport(filteredCosts, totalCosts)}>
              <Printer className="w-4 h-4" />
              Cetak
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Tambah Biaya
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="font-display">
                  {editingCost ? 'Edit Biaya' : 'Tambah Biaya'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-3 mt-2">
                {/* Job Order */}
                <Select
                  value={formData.jobOrderId}
                  onValueChange={(value) => setFormData({ ...formData, jobOrderId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Job Order" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobOrders.map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.job_number} - {job.customer_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Tanggal */}
                <Input
                  type="date"
                  value={formData.date || ''}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />

                {/* Deskripsi */}
                <Input
                  placeholder="Deskripsi biaya"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />

                {/* Row 2: Jumlah + Catatan */}
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Jumlah (Rp)"
                    min="0"
                    value={formData.amount || ''}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    required
                  />
                  <Input
                    placeholder="Catatan (opsional)"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => handleDialogClose(false)}>
                    Batal
                  </Button>
                  <Button type="submit" size="sm">{editingCost ? 'Update' : 'Simpan'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        }
      />

      {/* Summary Card */}
      <div className="mb-6">
        <div className="bg-card border rounded-xl p-4 shadow-card max-w-xs">
          <p className="text-sm text-muted-foreground">Total Biaya</p>
          <p className="text-2xl font-display font-bold text-foreground">{formatCurrency(totalCosts)}</p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari biaya..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <DataTable columns={columns} data={filteredCosts} />
    </div>
  );
}
