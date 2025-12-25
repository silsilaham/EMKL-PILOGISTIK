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
import { exportToCSV } from '@/lib/export';
import { useCustomers, Customer, CustomerFormData } from '@/hooks/useCustomers';
import { Plus, Search, Trash2, Download, Pencil, Eye, Loader2 } from 'lucide-react';

export default function Customers() {
  const { customers, loading, addCustomer, updateCustomer, deleteCustomer } = useCustomers();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deleteCustomerData, setDeleteCustomerData] = useState<Customer | null>(null);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState<CustomerFormData>({
    name: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    npwp: '',
    contact_person: '',
    contact_phone: '',
    notes: '',
  });

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.city || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    { header: 'No.', accessor: (row: Customer) => filteredCustomers.indexOf(row) + 1, width: '50px' },
    { header: 'Kode', accessor: 'code' as const, width: '100px' },
    { header: 'Nama Customer', accessor: 'name' as const },
    { header: 'Kota', accessor: (row: Customer) => row.city || '-', width: '120px' },
    { header: 'Telepon', accessor: (row: Customer) => row.phone || '-', width: '130px' },
    { header: 'Contact Person', accessor: (row: Customer) => row.contact_person || '-', width: '150px' },
    {
      header: 'Aksi',
      accessor: (row: Customer) => (
        <div className="flex justify-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => {
            e.stopPropagation();
            setViewCustomer(row);
          }} title="Lihat Detail">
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
            setDeleteCustomerData(row);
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
      { header: 'No', key: 'index', format: (_: any, row: Customer) => String(filteredCustomers.indexOf(row) + 1) },
      { header: 'Kode', key: 'code' },
      { header: 'Nama Customer', key: 'name' },
      { header: 'Alamat', key: 'address' },
      { header: 'Kota', key: 'city' },
      { header: 'Telepon', key: 'phone' },
      { header: 'Email', key: 'email' },
      { header: 'NPWP', key: 'npwp' },
      { header: 'Contact Person', key: 'contact_person' },
      { header: 'Telepon Contact', key: 'contact_phone' },
      { header: 'Catatan', key: 'notes' },
    ];
    
    exportToCSV(filteredCustomers, exportColumns, `customers-${new Date().toISOString().split('T')[0]}`);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      city: '',
      phone: '',
      email: '',
      npwp: '',
      contact_person: '',
      contact_phone: '',
      notes: '',
    });
    setIsEditMode(false);
    setEditingCustomer(null);
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsEditMode(true);
    setFormData({
      name: customer.name,
      address: customer.address || '',
      city: customer.city || '',
      phone: customer.phone || '',
      email: customer.email || '',
      npwp: customer.npwp || '',
      contact_person: customer.contact_person || '',
      contact_phone: customer.contact_phone || '',
      notes: customer.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (deleteCustomerData) {
      await deleteCustomer(deleteCustomerData.id);
      setDeleteCustomerData(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isEditMode && editingCustomer) {
        await updateCustomer(editingCustomer.id, formData);
      } else {
        await addCustomer(formData);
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

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Data Customer"
        description="Kelola data pelanggan perusahaan"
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
                  Tambah Customer
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-display text-xl">
                    {isEditMode ? 'Edit Customer' : 'Tambah Customer Baru'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-2">
                      <Label>Nama Customer *</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Nama perusahaan/customer"
                        required
                      />
                    </div>
                    <div className="col-span-2 space-y-2">
                      <Label>Alamat</Label>
                      <Textarea
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="Alamat lengkap"
                        rows={2}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Kota</Label>
                      <Input
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        placeholder="Kota"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Telepon</Label>
                      <Input
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="No. telepon"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>NPWP</Label>
                      <Input
                        value={formData.npwp}
                        onChange={(e) => setFormData({ ...formData, npwp: e.target.value })}
                        placeholder="No. NPWP"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Contact Person</Label>
                      <Input
                        value={formData.contact_person}
                        onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                        placeholder="Nama contact person"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Telepon Contact</Label>
                      <Input
                        value={formData.contact_phone}
                        onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                        placeholder="No. HP contact person"
                      />
                    </div>
                    <div className="col-span-2 space-y-2">
                      <Label>Catatan</Label>
                      <Textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Catatan tambahan"
                        rows={2}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={() => handleDialogChange(false)}>
                      Batal
                    </Button>
                    <Button type="submit" disabled={!formData.name || isSubmitting}>
                      {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {isEditMode ? 'Simpan Perubahan' : 'Simpan Customer'}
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
            placeholder="Cari customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <DataTable columns={columns} data={filteredCustomers} />

      {/* View Detail Dialog */}
      <Dialog open={!!viewCustomer} onOpenChange={(open) => !open && setViewCustomer(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Detail Customer</DialogTitle>
          </DialogHeader>
          {viewCustomer && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Kode</p>
                  <p className="font-medium">{viewCustomer.code}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Nama</p>
                  <p className="font-medium">{viewCustomer.name}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground">Alamat</p>
                  <p className="font-medium">{viewCustomer.address || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Kota</p>
                  <p className="font-medium">{viewCustomer.city || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Telepon</p>
                  <p className="font-medium">{viewCustomer.phone || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium">{viewCustomer.email || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">NPWP</p>
                  <p className="font-medium">{viewCustomer.npwp || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contact Person</p>
                  <p className="font-medium">{viewCustomer.contact_person || '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Telepon Contact</p>
                  <p className="font-medium">{viewCustomer.contact_phone || '-'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground">Catatan</p>
                  <p className="font-medium">{viewCustomer.notes || '-'}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteCustomerData} onOpenChange={(open) => !open && setDeleteCustomerData(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Customer</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus customer <strong>{deleteCustomerData?.name}</strong>? 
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
