export interface Customer {
  id: string;
  code: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  npwp: string;
  contactPerson: string;
  contactPhone: string;
  notes: string;
  createdAt: string;
}

export interface ContainerData {
  id: string;
  containerNumber: string;
  containerSize: '20ft' | '40ft' | '40HC';
  sealNumber: string;
  weight: number;
  driver: DriverData;
}

export interface DriverData {
  name: string;
  phone: string;
  truckNumber: string;
  licenseNumber: string;
}

export type JobTaxType = 'ppn' | 'non-ppn' | 'ppn-dibebaskan';

export interface JobOrder {
  id: string;
  jobNumber: string;
  taxType: JobTaxType;
  date: string;
  customer: string;
  shipper: string;
  consignee: string;
  vesselName: string;
  voyageNumber: string;
  portOfLoading: string;
  portOfDischarge: string;
  containers: ContainerData[];
  commodity: string;
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  notes: string;
  createdAt: string;
}

export type TaxType = 'ppn' | 'non-ppn' | 'ppn-dibebaskan';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  jobOrderId: string;
  jobNumber: string;
  date: string;
  dueDate: string;
  customer: string;
  items: InvoiceItem[];
  subtotal: number;
  taxType: TaxType;
  tax: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  notes: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface OperationalCost {
  id: string;
  jobOrderId: string;
  jobNumber: string;
  date: string;
  category: string;
  description: string;
  vendor: string;
  amount: number;
  paymentStatus: 'unpaid' | 'paid';
  notes: string;
  createdAt: string;
}

export interface ActivityReport {
  id: string;
  jobOrderId: string;
  jobNumber: string;
  date: string;
  activity: string;
  description: string;
  status: string;
  remarks: string;
  createdAt: string;
}

export interface ProfitLossData {
  id: string;
  jobOrderId: string;
  jobNumber: string;
  customer: string;
  totalRevenue: number;
  totalCost: number;
  profit: number;
  profitMargin: number;
}

export interface DashboardStats {
  totalJobOrders: number;
  activeJobOrders: number;
  totalRevenue: number;
  totalCosts: number;
  totalProfit: number;
  pendingInvoices: number;
  overdueInvoices: number;
}
