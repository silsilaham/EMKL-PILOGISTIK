import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Database } from '@/integrations/supabase/types';

type InvoiceTaxType = Database['public']['Enums']['invoice_tax_type'];
type InvoiceStatus = Database['public']['Enums']['invoice_status'];

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
  created_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  job_order_id: string | null;
  job_number: string;
  date: string;
  due_date: string;
  customer_id: string | null;
  customer_name: string;
  subtotal: number;
  tax_type: InvoiceTaxType;
  tax: number;
  total: number;
  status: InvoiceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: InvoiceItem[];
}

export interface InvoiceItemFormData {
  id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface InvoiceFormData {
  job_order_id: string;
  job_number: string;
  customer_id?: string;
  customer_name: string;
  tax_type: InvoiceTaxType;
  status?: InvoiceStatus;
  notes?: string;
  items: InvoiceItemFormData[];
}

export function useInvoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      
      const { data: invoicesData, error: invoicesError } = await supabase
        .from('invoices')
        .select('*')
        .order('created_at', { ascending: false });

      if (invoicesError) throw invoicesError;

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*');

      if (itemsError) throw itemsError;

      const invoicesWithItems = (invoicesData || []).map(invoice => ({
        ...invoice,
        subtotal: Number(invoice.subtotal),
        tax: Number(invoice.tax),
        total: Number(invoice.total),
        items: (itemsData || [])
          .filter(item => item.invoice_id === invoice.id)
          .map(item => ({
            ...item,
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
            amount: Number(item.amount),
          })),
      }));

      setInvoices(invoicesWithItems);
    } catch (error: any) {
      console.error('Error fetching invoices:', error);
      toast.error('Gagal memuat data invoice');
    } finally {
      setLoading(false);
    }
  };

  const addInvoice = async (formData: InvoiceFormData) => {
    try {
      // Calculate totals
      const subtotal = formData.items.reduce((sum, item) => sum + item.amount, 0);
      let tax = 0;
      if (formData.tax_type === 'ppn') {
        tax = subtotal * 0.11;
      }
      const total = subtotal + tax;

      // Use job number as invoice number
      const invoiceNumber = formData.job_number;

      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          invoice_number: invoiceNumber,
          job_order_id: formData.job_order_id,
          job_number: formData.job_number,
          due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          customer_id: formData.customer_id || null,
          customer_name: formData.customer_name,
          subtotal,
          tax_type: formData.tax_type,
          tax,
          total,
          notes: formData.notes || null,
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Insert items
      const itemsToInsert = formData.items
        .filter(item => item.description && item.amount > 0)
        .map(item => ({
          invoice_id: invoice.id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          amount: item.amount,
        }));

      let items: InvoiceItem[] = [];
      if (itemsToInsert.length > 0) {
        const { data: insertedItems, error: itemsError } = await supabase
          .from('invoice_items')
          .insert(itemsToInsert)
          .select();

        if (itemsError) throw itemsError;
        items = (insertedItems || []).map(item => ({
          ...item,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          amount: Number(item.amount),
        }));
      }

      const newInvoice: Invoice = {
        ...invoice,
        subtotal: Number(invoice.subtotal),
        tax: Number(invoice.tax),
        total: Number(invoice.total),
        items,
      };

      setInvoices(prev => [newInvoice, ...prev]);
      toast.success('Invoice berhasil dibuat!');
      return newInvoice;
    } catch (error: any) {
      console.error('Error adding invoice:', error);
      toast.error('Gagal membuat invoice');
      throw error;
    }
  };

  const updateInvoice = async (id: string, formData: InvoiceFormData) => {
    try {
      // Calculate totals
      const subtotal = formData.items.reduce((sum, item) => sum + item.amount, 0);
      let tax = 0;
      if (formData.tax_type === 'ppn') {
        tax = subtotal * 0.11;
      }
      const total = subtotal + tax;

      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .update({
          job_order_id: formData.job_order_id,
          job_number: formData.job_number,
          customer_id: formData.customer_id || null,
          customer_name: formData.customer_name,
          subtotal,
          tax_type: formData.tax_type,
          tax,
          total,
          status: formData.status || 'draft',
          notes: formData.notes || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Delete existing items and insert new ones
      await supabase.from('invoice_items').delete().eq('invoice_id', id);

      const itemsToInsert = formData.items
        .filter(item => item.description && item.amount > 0)
        .map(item => ({
          invoice_id: id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          amount: item.amount,
        }));

      let items: InvoiceItem[] = [];
      if (itemsToInsert.length > 0) {
        const { data: insertedItems, error: itemsError } = await supabase
          .from('invoice_items')
          .insert(itemsToInsert)
          .select();

        if (itemsError) throw itemsError;
        items = (insertedItems || []).map(item => ({
          ...item,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          amount: Number(item.amount),
        }));
      }

      const updatedInvoice: Invoice = {
        ...invoice,
        subtotal: Number(invoice.subtotal),
        tax: Number(invoice.tax),
        total: Number(invoice.total),
        items,
      };

      setInvoices(prev => prev.map(inv => inv.id === id ? updatedInvoice : inv));
      toast.success('Invoice berhasil diperbarui!');
      return updatedInvoice;
    } catch (error: any) {
      console.error('Error updating invoice:', error);
      toast.error('Gagal memperbarui invoice');
      throw error;
    }
  };

  const deleteInvoice = async (id: string) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setInvoices(prev => prev.filter(inv => inv.id !== id));
      toast.success('Invoice berhasil dihapus!');
    } catch (error: any) {
      console.error('Error deleting invoice:', error);
      toast.error('Gagal menghapus invoice');
      throw error;
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  return {
    invoices,
    loading,
    fetchInvoices,
    addInvoice,
    updateInvoice,
    deleteInvoice,
  };
}
