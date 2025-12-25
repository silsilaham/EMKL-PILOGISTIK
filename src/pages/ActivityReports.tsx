import { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { formatDate } from '@/lib/format';
import { exportToCSV, formatDateForExport } from '@/lib/export';
import { useActivityReports, ActivityReport } from '@/hooks/useActivityReports';
import { useJobOrders, JobOrder, Container } from '@/hooks/useJobOrders';
import { Plus, Search, FileText, Download, Pencil, Trash2, ClipboardList, Truck, Package, Printer } from 'lucide-react';
import { printActivityReport, printContainerReport } from '@/lib/printReport';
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
import { toast } from 'sonner';

const activityTypes = [
  'Job Order Created',
  'Container Pickup',
  'Customs Clearance',
  'Vessel Loading',
  'Vessel Departure',
  'Vessel Arrival',
  'Container Unloading',
  'Container Delivery',
  'Documentation',
  'Other',
];

interface JobSummary extends JobOrder {
  totalActivities: number;
  lastActivity: string;
  lastActivityDate: string;
}

// Flattened data for Excel-like container report
interface ContainerReportRow {
  id: string;
  job_number: string;
  customer_name: string;
  job_date: string;
  job_status: string;
  container_number: string;
  container_size: string;
  seal_number: string;
  weight: number;
  driver_name: string;
  driver_phone: string;
  truck_number: string;
  license_number: string;
}

export default function ActivityReports() {
  const { activityReports, loading, addActivityReport, updateActivityReport, deleteActivityReport } = useActivityReports();
  const { jobOrders, loading: jobLoading } = useJobOrders();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<ActivityReport | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [formData, setFormData] = useState<{
    jobOrderId?: string;
    date?: string;
    activity?: string;
    description?: string;
    status?: string;
    remarks?: string;
  }>({});

  // Group by job order for summary
  const jobSummary: JobSummary[] = jobOrders.map((job) => {
    const jobReports = activityReports.filter((r) => r.job_order_id === job.id);
    return {
      ...job,
      totalActivities: jobReports.length,
      lastActivity: jobReports[0]?.activity || '-',
      lastActivityDate: jobReports[0]?.date || '-',
    };
  });

  const filteredJobSummary = jobSummary.filter(
    (job) =>
      job.job_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredReports = activityReports.filter(
    (report) =>
      report.job_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.activity.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Flatten container data for Excel-like report
  const containerReportData: ContainerReportRow[] = jobOrders.flatMap((job) =>
    job.containers.map((container, index) => ({
      id: container.id,
      job_number: job.job_number,
      customer_name: job.customer_name,
      job_date: job.date,
      job_status: job.status,
      container_number: container.container_number,
      container_size: container.container_size,
      seal_number: container.seal_number || '-',
      weight: container.weight || 0,
      driver_name: container.driver_name || '-',
      driver_phone: container.driver_phone || '-',
      truck_number: container.truck_number || '-',
      license_number: container.license_number || '-',
    }))
  );

  const filteredContainerReport = containerReportData.filter(
    (row) =>
      row.job_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.container_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.driver_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Container report columns (Excel-like)
  const containerColumns = [
    { header: 'No.', accessor: (row: ContainerReportRow) => filteredContainerReport.indexOf(row) + 1, width: '50px' },
    { header: 'No. Job Order', accessor: 'job_number' as const, width: '130px' },
    { header: 'Customer', accessor: 'customer_name' as const, width: '150px' },
    { header: 'Tanggal', accessor: (row: ContainerReportRow) => formatDate(row.job_date), width: '100px' },
    { header: 'No. Container', accessor: 'container_number' as const, width: '140px' },
    { header: 'Ukuran', accessor: 'container_size' as const, width: '80px' },
    { header: 'No. Seal', accessor: 'seal_number' as const, width: '100px' },
    { header: 'Berat (Kg)', accessor: (row: ContainerReportRow) => row.weight.toLocaleString('id-ID'), width: '90px' },
    { header: 'Nama Sopir', accessor: 'driver_name' as const, width: '120px' },
    { header: 'No. HP Sopir', accessor: 'driver_phone' as const, width: '120px' },
    { header: 'No. Truck', accessor: 'truck_number' as const, width: '100px' },
    { header: 'No. SIM', accessor: 'license_number' as const, width: '100px' },
  ];

  // Job Order columns with activity info
  const jobColumns = [
    { header: 'No.', accessor: (row: JobSummary) => filteredJobSummary.indexOf(row) + 1, width: '50px' },
    { header: 'No. Job Order', accessor: 'job_number' as const, width: '140px' },
    { header: 'Customer', accessor: 'customer_name' as const },
    { header: 'Tanggal', accessor: (row: JobSummary) => formatDate(row.date), width: '100px' },
    { header: 'Total Kegiatan', accessor: (row: JobSummary) => row.totalActivities, width: '120px' },
    { header: 'Aktivitas Terakhir', accessor: (row: JobSummary) => row.lastActivity, width: '150px' },
    {
      header: 'Aksi',
      width: '100px',
      accessor: (row: JobSummary) => (
        <Button
          variant="outline"
          size="sm"
          className="gap-1 h-7 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            handleAddActivityForJob(row);
          }}
        >
          <Plus className="w-3 h-3" />
          Kegiatan
        </Button>
      ),
    },
  ];

  // Activity report columns
  const activityColumns = [
    { header: 'No.', accessor: (row: ActivityReport) => filteredReports.indexOf(row) + 1, width: '50px' },
    { header: 'Tanggal', accessor: (row: ActivityReport) => formatDate(row.date), width: '100px' },
    { header: 'No. Job Order', accessor: 'job_number' as const, width: '130px' },
    { header: 'Aktivitas', accessor: 'activity' as const, width: '150px' },
    { header: 'Deskripsi', accessor: 'description' as const },
    { header: 'Status', accessor: 'status' as const, width: '100px' },
    { header: 'Keterangan', accessor: (row: ActivityReport) => row.remarks || '-' },
    {
      header: 'Aksi',
      width: '100px',
      accessor: (row: ActivityReport) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            <Pencil className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteId(row.id);
            }}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const handleAddActivityForJob = (job: JobSummary) => {
    setSelectedJobId(job.id);
    setFormData({
      jobOrderId: job.id,
      date: new Date().toISOString().split('T')[0],
      activity: '',
      description: '',
      status: 'Completed',
      remarks: '',
    });
    setEditingReport(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (report: ActivityReport) => {
    setEditingReport(report);
    setSelectedJobId(report.job_order_id);
    setFormData({
      jobOrderId: report.job_order_id,
      date: report.date,
      activity: report.activity,
      description: report.description,
      status: report.status,
      remarks: report.remarks || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteActivityReport(deleteId);
    } catch (error) {
      // Error handled in hook
    }
    setDeleteId(null);
  };

  const handleExport = () => {
    const exportColumns = [
      { header: 'No', key: 'index', format: (_: any, row: ActivityReport) => String(filteredReports.indexOf(row) + 1) },
      { header: 'Tanggal', key: 'date', format: (v: string) => formatDateForExport(v) },
      { header: 'No. Job Order', key: 'job_number' },
      { header: 'Aktivitas', key: 'activity' },
      { header: 'Deskripsi', key: 'description' },
      { header: 'Status', key: 'status' },
      { header: 'Keterangan', key: 'remarks' },
    ];
    
    exportToCSV(filteredReports, exportColumns, `laporan-kegiatan-${new Date().toISOString().split('T')[0]}`);
    toast.success('Data berhasil di-export ke CSV!');
  };

  const handleExportContainer = () => {
    const exportColumns = [
      { header: 'No', key: 'index', format: (_: any, row: ContainerReportRow) => String(filteredContainerReport.indexOf(row) + 1) },
      { header: 'No. Job Order', key: 'job_number' },
      { header: 'Customer', key: 'customer_name' },
      { header: 'Tanggal', key: 'job_date', format: (v: string) => formatDateForExport(v) },
      { header: 'No. Container', key: 'container_number' },
      { header: 'Ukuran', key: 'container_size' },
      { header: 'No. Seal', key: 'seal_number' },
      { header: 'Berat (Kg)', key: 'weight' },
      { header: 'Nama Sopir', key: 'driver_name' },
      { header: 'No. HP Sopir', key: 'driver_phone' },
      { header: 'No. Truck', key: 'truck_number' },
      { header: 'No. SIM', key: 'license_number' },
    ];
    
    exportToCSV(filteredContainerReport, exportColumns, `laporan-container-sopir-${new Date().toISOString().split('T')[0]}`);
    toast.success('Data container & sopir berhasil di-export ke CSV!');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingReport) {
        await updateActivityReport(editingReport.id, {
          date: formData.date || new Date().toISOString().split('T')[0],
          activity: formData.activity || '',
          description: formData.description || '',
          status: formData.status || 'Completed',
          remarks: formData.remarks,
        });
      } else {
        const jobOrder = jobOrders.find((j) => j.id === formData.jobOrderId);
        if (!jobOrder) {
          toast.error('Pilih Job Order terlebih dahulu');
          return;
        }

        await addActivityReport({
          jobOrderId: formData.jobOrderId || '',
          jobNumber: jobOrder.job_number,
          date: formData.date || new Date().toISOString().split('T')[0],
          activity: formData.activity || '',
          description: formData.description || '',
          status: formData.status || 'Completed',
          remarks: formData.remarks,
        });
      }
      setIsDialogOpen(false);
      setEditingReport(null);
      setSelectedJobId(null);
      setFormData({});
    } catch (error) {
      // Error already handled in hook
    }
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setEditingReport(null);
      setSelectedJobId(null);
      setFormData({});
    }
  };

  const selectedJob = jobOrders.find(j => j.id === (formData.jobOrderId || selectedJobId));

  if (loading || jobLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Laporan Kegiatan"
        description="Pantau dan catat semua aktivitas job order"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2" onClick={() => printActivityReport(filteredReports)}>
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
                  Tambah Kegiatan
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle className="font-display text-xl">
                    {editingReport ? 'Edit Laporan Kegiatan' : 'Tambah Laporan Kegiatan'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  {!editingReport && (
                    <div className="space-y-2">
                      <Label>Job Order</Label>
                      {selectedJob ? (
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="font-medium">{selectedJob.job_number}</p>
                          <p className="text-sm text-muted-foreground">{selectedJob.customer_name}</p>
                        </div>
                      ) : (
                        <Select
                          value={formData.jobOrderId || ''}
                          onValueChange={(value) => setFormData({ ...formData, jobOrderId: value })}
                        >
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
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">Tanggal</Label>
                      <Input
                        id="date"
                        type="date"
                        value={formData.date || ''}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Jenis Aktivitas</Label>
                      <Select
                        value={formData.activity || ''}
                        onValueChange={(value) => setFormData({ ...formData, activity: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih aktivitas..." />
                        </SelectTrigger>
                        <SelectContent>
                          {activityTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Deskripsi</Label>
                    <Input
                      id="description"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={formData.status || 'Completed'}
                      onValueChange={(value) => setFormData({ ...formData, status: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih status..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="In Progress">In Progress</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="remarks">Keterangan</Label>
                    <Textarea
                      id="remarks"
                      value={formData.remarks || ''}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                      rows={2}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={() => handleDialogClose(false)}>
                      Batal
                    </Button>
                    <Button type="submit">{editingReport ? 'Perbarui' : 'Simpan'}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Laporan Kegiatan?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Data laporan kegiatan akan dihapus secara permanen.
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

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{jobOrders.length}</p>
              <p className="text-sm text-muted-foreground">Total Job Order</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{containerReportData.length}</p>
              <p className="text-sm text-muted-foreground">Total Container</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-500">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {containerReportData.filter(c => c.driver_name !== '-').length}
              </p>
              <p className="text-sm text-muted-foreground">Data Sopir</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{activityReports.length}</p>
              <p className="text-sm text-muted-foreground">Total Kegiatan</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10 text-green-500">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {activityReports.filter(r => r.status === 'Completed').length}
              </p>
              <p className="text-sm text-muted-foreground">Kegiatan Selesai</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari job order, container, atau sopir..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Tabs for Job Orders, Container/Driver, and Activities */}
      <Tabs defaultValue="container-driver" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="container-driver" className="gap-2">
            <Truck className="w-4 h-4" />
            Data Container & Sopir ({filteredContainerReport.length})
          </TabsTrigger>
          <TabsTrigger value="job-orders" className="gap-2">
            <ClipboardList className="w-4 h-4" />
            Daftar Job Order ({filteredJobSummary.length})
          </TabsTrigger>
          <TabsTrigger value="activities" className="gap-2">
            <FileText className="w-4 h-4" />
            Semua Kegiatan ({filteredReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="container-driver">
          <div className="mb-4 flex justify-end gap-2">
            <Button variant="outline" className="gap-2" onClick={() => printContainerReport(filteredContainerReport)}>
              <Printer className="w-4 h-4" />
              Cetak
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleExportContainer}>
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
          <div className="overflow-x-auto">
            <DataTable 
              columns={containerColumns} 
              data={filteredContainerReport}
              emptyMessage="Belum ada data container. Tambah container pada Job Order terlebih dahulu."
            />
          </div>
        </TabsContent>

        <TabsContent value="job-orders">
          <DataTable 
            columns={jobColumns} 
            data={filteredJobSummary}
            emptyMessage="Belum ada job order. Buat job order terlebih dahulu."
          />
        </TabsContent>

        <TabsContent value="activities">
          <DataTable 
            columns={activityColumns} 
            data={filteredReports}
            emptyMessage="Belum ada kegiatan. Tambah kegiatan dari tab Daftar Job Order."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
