import { JobOrder, Invoice, OperationalCost, ActivityReport, Customer } from '@/types/emkl';

export const mockCustomers: Customer[] = [];

export const mockJobOrders: JobOrder[] = [];

export const mockInvoices: Invoice[] = [];

export const mockOperationalCosts: OperationalCost[] = [];

export const mockActivityReports: ActivityReport[] = [];

export const costCategories = [
  'Trucking',
  'Port Charges',
  'Shipping Line',
  'Customs',
  'Documentation',
  'Insurance',
  'Handling',
  'Storage',
  'Other',
];
