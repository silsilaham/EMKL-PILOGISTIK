import { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { formatDate, formatNumber } from '@/lib/format';
import { exportToCSV, formatDateForExport } from '@/lib/export';
import { useJobOrders, JobOrder, ContainerFormData } from '@/hooks/useJobOrders';
import { useCustomers } from '@/hooks/useCustomers';
import { Database } from '@/integrations/supabase/types';
import { Plus, Search, Trash2, Container, User, Eye, Pencil, Download, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type JobTaxType = Database['public']['Enums']['job_tax_type'];
type JobStatus = Database['public']['Enums']['job_status'];

const emptyContainer: ContainerFormData = {
  container_number: '',
  container_size: '20ft',
  seal_number: '',
  weight: 0,
  driver_name: '',
  driver_phone: '',
  truck_number: '',
  license_number: '',
};

export default function JobOrders() {
  const { jobOrders, loading, addJobOrder, updateJobOrder, deleteJobOrder } = useJobOrders();
  const { customers, loading: customersLoading } = useCustomers();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobOrder | null>(null);
  const [editingJob, setEditingJob] = useState<JobOrder | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    tax_type: 'ppn' as JobTaxType,
    customer_name: '',
    shipper: '',
    consignee: '',
    vessel_name: '',
    voyage_number: '',
    port_of_loading: '',
    port_of_discharge: '',
    commodity: '',
    status: 'pending' as JobStatus,
    notes: '',
  });
  const [containers, setContainers] = useState<ContainerFormData[]>([
    { ...emptyContainer, id: Date.now().toString() },
  ]);

  const filteredOrders = jobOrders.filter(
    (order) =>
      order.job_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.vessel_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const taxTypeLabels: Record<JobTaxType, string> = {
    'ppn': 'PPN',
    'non-ppn': 'Non-PPN',
    'ppn-dibebaskan': 'PPN Dibebaskan',
  };

  const taxTypeStyles: Record<JobTaxType, string> = {
    'ppn': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    'non-ppn': 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
    'ppn-dibebaskan': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  };

  const columns = [
    { header: 'No.', accessor: (row: JobOrder) => filteredOrders.indexOf(row) + 1, width: '50px' },
    { header: 'No. Job Order', accessor: 'job_number' as const, width: '130px' },
    { header: 'Tanggal', accessor: (row: JobOrder) => formatDate(row.date), width: '100px' },
    { header: 'Customer', accessor: 'customer_name' as const },
    {
      header: 'Tipe Pajak',
      accessor: (row: JobOrder) => (
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${taxTypeStyles[row.tax_type]}`}>
          {taxTypeLabels[row.tax_type]}
        </span>
      ),
      width: '120px',
    },
    { header: 'Nama Kapal', accessor: (row: JobOrder) => row.vessel_name || '-' },
    { header: 'Tujuan', accessor: (row: JobOrder) => row.port_of_discharge || '-' },
    {
      header: 'Jml Container',
      accessor: (row: JobOrder) => (
        <div className="text-center font-semibold">{row.containers.length}</div>
      ),
      width: '100px',
    },
    {
      header: 'Aksi',
      accessor: (row: JobOrder) => (
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedJob(row);
              setIsViewDialogOpen(true);
            }}
            title="Lihat Detail"
          >
            <Eye className="w-4 h-4 text-muted-foreground" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row);
            }}
            title="Edit"
          >
            <Pencil className="w-4 h-4 text-secondary" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedJob(row);
              setIsDeleteDialogOpen(true);
            }}
            title="Hapus"
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      ),
      width: '100px',
    },
  ];

  const handleExport = () => {
    const exportColumns = [
      { header: 'No', key: 'index', format: (_: any, row: JobOrder) => String(filteredOrders.indexOf(row) + 1) },
      { header: 'No. Job Order', key: 'job_number' },
      { header: 'Tanggal', key: 'date', format: (v: string) => formatDateForExport(v) },
      { header: 'Customer', key: 'customer_name' },
      { header: 'Tipe Pajak', key: 'tax_type', format: (v: JobTaxType) => taxTypeLabels[v] },
      { header: 'Shipper', key: 'shipper' },
      { header: 'Consignee', key: 'consignee' },
      { header: 'Nama Kapal', key: 'vessel_name' },
      { header: 'No. Voyage', key: 'voyage_number' },
      { header: 'POL', key: 'port_of_loading' },
      { header: 'POD', key: 'port_of_discharge' },
      { header: 'Jumlah Container', key: 'containers', format: (v: any[]) => String(v.length) },
      { header: 'Komoditas', key: 'commodity' },
      { header: 'Status', key: 'status' },
      { header: 'Catatan', key: 'notes' },
    ];
    
    exportToCSV(filteredOrders, exportColumns, `job-orders-${new Date().toISOString().split('T')[0]}`);
  };

  const handleEdit = (job: JobOrder) => {
    setEditingJob(job);
    const customer = customers.find(c => c.name === job.customer_name);
    setSelectedCustomerId(customer?.id || '');
    setFormData({
      tax_type: job.tax_type,
      customer_name: job.customer_name,
      shipper: job.shipper || '',
      consignee: job.consignee || '',
      vessel_name: job.vessel_name || '',
      voyage_number: job.voyage_number || '',
      port_of_loading: job.port_of_loading || '',
      port_of_discharge: job.port_of_discharge || '',
      commodity: job.commodity || '',
      status: job.status,
      notes: job.notes || '',
    });
    setContainers(job.containers.length > 0 
      ? job.containers.map(c => ({
          id: c.id,
          container_number: c.container_number,
          container_size: c.container_size,
          seal_number: c.seal_number || '',
          weight: Number(c.weight) || 0,
          driver_name: c.driver_name || '',
          driver_phone: c.driver_phone || '',
          truck_number: c.truck_number || '',
          license_number: c.license_number || '',
        }))
      : [{ ...emptyContainer, id: Date.now().toString() }]
    );
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (selectedJob) {
      await deleteJobOrder(selectedJob.id);
      setIsDeleteDialogOpen(false);
      setSelectedJob(null);
    }
  };

  const addContainer = () => {
    setContainers([...containers, { ...emptyContainer, id: Date.now().toString() }]);
  };

  const removeContainer = (id: string) => {
    if (containers.length > 1) {
      setContainers(containers.filter((c) => c.id !== id));
    }
  };

  const updateContainer = (id: string, field: string, value: any) => {
    setContainers(
      containers.map((c) => {
        if (c.id === id) {
          return { ...c, [field]: value };
        }
        return c;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const jobData = {
        tax_type: formData.tax_type,
        customer_id: selectedCustomerId || undefined,
        customer_name: formData.customer_name,
        shipper: formData.shipper,
        consignee: formData.consignee,
        vessel_name: formData.vessel_name,
        voyage_number: formData.voyage_number,
        port_of_loading: formData.port_of_loading,
        port_of_discharge: formData.port_of_discharge,
        commodity: formData.commodity,
        status: formData.status,
        notes: formData.notes,
        containers: containers.filter(c => c.container_number),
      };

      if (editingJob) {
        await updateJobOrder(editingJob.id, jobData);
      } else {
        await addJobOrder(jobData);
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      // Error handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      tax_type: 'ppn',
      customer_name: '',
      shipper: '',
      consignee: '',
      vessel_name: '',
      voyage_number: '',
      port_of_loading: '',
      port_of_discharge: '',
      commodity: '',
      status: 'pending',
      notes: '',
    });
    setContainers([{ ...emptyContainer, id: Date.now().toString() }]);
    setEditingJob(null);
    setSelectedCustomerId('');
  };

  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomerId(customerId);
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      setFormData({ ...formData, customer_name: customer.name });
    }
  };

  if (loading || customersLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Job Order"
        description="Kelola semua job order pengiriman"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Dialog
              open={isDialogOpen}
              onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) resetForm();
              }}
            >
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Buat Job Order
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">
                  {editingJob ? 'Edit Job Order' : 'Buat Job Order Baru'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6 mt-4">
                {/* Status (only for edit) */}
                {editingJob && (
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => setFormData({ ...formData, status: value as JobStatus })}
                    >
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Tax Type Selection */}
                <div className="space-y-2">
                  <Label>Tipe Pajak *</Label>
                  <Select 
                    value={formData.tax_type} 
                    onValueChange={(value) => setFormData({ ...formData, tax_type: value as JobTaxType })}
                    disabled={!!editingJob}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ppn">PPN</SelectItem>
                      <SelectItem value="non-ppn">Non-PPN</SelectItem>
                      <SelectItem value="ppn-dibebaskan">PPN Dibebaskan</SelectItem>
                    </SelectContent>
                  </Select>
                  {!editingJob && (
                    <p className="text-xs text-muted-foreground">
                      PPN: JO-2024-XXX | Non-PPN: JO-NP-2024-XXX | PPN Dibebaskan: JO-PD-2024-XXX
                    </p>
                  )}
                </div>

                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Customer *</Label>
                    <Select value={selectedCustomerId} onValueChange={handleCustomerChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih customer..." />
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
                    <Label htmlFor="shipper">Shipper</Label>
                    <Input
                      id="shipper"
                      value={formData.shipper}
                      onChange={(e) => setFormData({ ...formData, shipper: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="consignee">Consignee</Label>
                    <Input
                      id="consignee"
                      value={formData.consignee}
                      onChange={(e) => setFormData({ ...formData, consignee: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vessel_name">Nama Kapal</Label>
                    <Input
                      id="vessel_name"
                      value={formData.vessel_name}
                      onChange={(e) => setFormData({ ...formData, vessel_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="voyage_number">No. Voyage</Label>
                    <Input
                      id="voyage_number"
                      value={formData.voyage_number}
                      onChange={(e) => setFormData({ ...formData, voyage_number: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="commodity">Komoditas</Label>
                    <Input
                      id="commodity"
                      value={formData.commodity}
                      onChange={(e) => setFormData({ ...formData, commodity: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="port_of_loading">Port of Loading</Label>
                    <Input
                      id="port_of_loading"
                      value={formData.port_of_loading}
                      onChange={(e) => setFormData({ ...formData, port_of_loading: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="port_of_discharge">Port of Discharge</Label>
                    <Input
                      id="port_of_discharge"
                      value={formData.port_of_discharge}
                      onChange={(e) => setFormData({ ...formData, port_of_discharge: e.target.value })}
                    />
                  </div>
                </div>

                {/* Containers Section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-base font-semibold flex items-center gap-2">
                      <Container className="w-5 h-5 text-secondary" />
                      Data Container & Sopir
                    </Label>
                    <Button type="button" variant="outline" size="sm" onClick={addContainer}>
                      <Plus className="w-4 h-4 mr-1" />
                      Tambah Container
                    </Button>
                  </div>

                  <Accordion type="multiple" className="space-y-2" defaultValue={['0']}>
                    {containers.map((container, index) => (
                      <AccordionItem
                        key={container.id}
                        value={index.toString()}
                        className="border rounded-lg px-4"
                      >
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                              {index + 1}
                            </span>
                            <span className="font-medium">
                              {container.container_number || `Container ${index + 1}`}
                            </span>
                            {container.container_size && (
                              <span className="text-xs bg-secondary/20 text-secondary px-2 py-0.5 rounded">
                                {container.container_size}
                              </span>
                            )}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-4 pb-2">
                          <div className="space-y-4">
                            {/* Container Info */}
                            <div className="grid grid-cols-4 gap-3">
                              <div className="space-y-1">
                                <Label className="text-xs">No. Container *</Label>
                                <Input
                                  value={container.container_number}
                                  onChange={(e) =>
                                    updateContainer(container.id!, 'container_number', e.target.value)
                                  }
                                  placeholder="MSKU1234567"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Ukuran</Label>
                                <Select
                                  value={container.container_size}
                                  onValueChange={(value) =>
                                    updateContainer(container.id!, 'container_size', value)
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="20ft">20ft</SelectItem>
                                    <SelectItem value="40ft">40ft</SelectItem>
                                    <SelectItem value="40HC">40HC</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">No. Seal</Label>
                                <Input
                                  value={container.seal_number}
                                  onChange={(e) =>
                                    updateContainer(container.id!, 'seal_number', e.target.value)
                                  }
                                  placeholder="SL001234"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Berat (kg)</Label>
                                <Input
                                  type="number"
                                  value={container.weight}
                                  onChange={(e) =>
                                    updateContainer(container.id!, 'weight', Number(e.target.value))
                                  }
                                  placeholder="0"
                                />
                              </div>
                            </div>

                            {/* Driver Info */}
                            <div className="border-t pt-3">
                              <Label className="text-xs font-semibold flex items-center gap-1 mb-3">
                                <User className="w-3 h-3" />
                                Data Sopir
                              </Label>
                              <div className="grid grid-cols-4 gap-3">
                                <div className="space-y-1">
                                  <Label className="text-xs">Nama Sopir</Label>
                                  <Input
                                    value={container.driver_name}
                                    onChange={(e) =>
                                      updateContainer(container.id!, 'driver_name', e.target.value)
                                    }
                                    placeholder="Nama sopir"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">No. HP</Label>
                                  <Input
                                    value={container.driver_phone}
                                    onChange={(e) =>
                                      updateContainer(container.id!, 'driver_phone', e.target.value)
                                    }
                                    placeholder="08xx"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">No. Polisi</Label>
                                  <Input
                                    value={container.truck_number}
                                    onChange={(e) =>
                                      updateContainer(container.id!, 'truck_number', e.target.value)
                                    }
                                    placeholder="B 1234 ABC"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">No. SIM</Label>
                                  <Input
                                    value={container.license_number}
                                    onChange={(e) =>
                                      updateContainer(container.id!, 'license_number', e.target.value)
                                    }
                                    placeholder="SIM-A-xxx"
                                  />
                                </div>
                              </div>
                            </div>

                            {containers.length > 1 && (
                              <div className="flex justify-end pt-2">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => removeContainer(container.id!)}
                                >
                                  <Trash2 className="w-4 h-4 mr-1" />
                                  Hapus Container
                                </Button>
                              </div>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label htmlFor="notes">Catatan</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Catatan tambahan..."
                    rows={2}
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={!selectedCustomerId || isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {editingJob ? 'Simpan Perubahan' : 'Simpan Job Order'}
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
            placeholder="Cari job order..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <DataTable columns={columns} data={filteredOrders} />

      {/* View Detail Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Detail Job Order</DialogTitle>
          </DialogHeader>
          {selectedJob && (
            <div className="space-y-6 mt-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">No. Job Order</p>
                  <p className="font-semibold text-lg">{selectedJob.job_number}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Tanggal</p>
                  <p className="font-medium">{formatDate(selectedJob.date)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p className="font-medium">{selectedJob.customer_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Shipper</p>
                  <p className="font-medium">{selectedJob.shipper || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Consignee</p>
                  <p className="font-medium">{selectedJob.consignee || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Nama Kapal</p>
                  <p className="font-medium">{selectedJob.vessel_name || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">No. Voyage</p>
                  <p className="font-medium">{selectedJob.voyage_number || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Komoditas</p>
                  <p className="font-medium">{selectedJob.commodity || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Port of Loading</p>
                  <p className="font-medium">{selectedJob.port_of_loading || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Port of Discharge</p>
                  <p className="font-medium">{selectedJob.port_of_discharge || '-'}</p>
                </div>
              </div>

              {selectedJob.containers.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Container className="w-4 h-4" />
                    Data Container ({selectedJob.containers.length})
                  </h4>
                  <div className="space-y-3">
                    {selectedJob.containers.map((container, index) => (
                      <div
                        key={container.id}
                        className="p-3 bg-muted/50 rounded-lg grid grid-cols-4 gap-3 text-sm"
                      >
                        <div>
                          <p className="text-muted-foreground text-xs">No. Container</p>
                          <p className="font-mono font-medium">{container.container_number}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Ukuran</p>
                          <p className="font-medium">{container.container_size}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">No. Seal</p>
                          <p className="font-medium">{container.seal_number || '-'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Berat</p>
                          <p className="font-medium">{formatNumber(Number(container.weight) || 0)} kg</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Sopir</p>
                          <p className="font-medium">{container.driver_name || '-'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">No. HP Sopir</p>
                          <p className="font-medium">{container.driver_phone || '-'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">No. Polisi</p>
                          <p className="font-medium">{container.truck_number || '-'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">No. SIM</p>
                          <p className="font-medium">{container.license_number || '-'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedJob.notes && (
                <div className="border-t pt-4">
                  <p className="text-muted-foreground text-sm">Catatan</p>
                  <p className="mt-1">{selectedJob.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Job Order</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus job order{' '}
              <strong>{selectedJob?.job_number}</strong>? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
