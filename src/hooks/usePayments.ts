import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Payment {
  id: string;
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: string;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
}

export interface PaymentFormData {
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: string;
  reference_number?: string;
  notes?: string;
}

export function usePayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .order('payment_date', { ascending: false });

      if (error) throw error;

      setPayments((data || []).map(p => ({
        ...p,
        amount: Number(p.amount),
      })));
    } catch (error: any) {
      console.error('Error fetching payments:', error);
      toast.error('Gagal memuat data pembayaran');
    } finally {
      setLoading(false);
    }
  };

  const addPayment = async (formData: PaymentFormData) => {
    try {
      const { data, error } = await supabase
        .from('payments')
        .insert({
          invoice_id: formData.invoice_id,
          payment_date: formData.payment_date,
          amount: formData.amount,
          payment_method: formData.payment_method,
          reference_number: formData.reference_number || null,
          notes: formData.notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      const newPayment: Payment = {
        ...data,
        amount: Number(data.amount),
      };

      setPayments(prev => [newPayment, ...prev]);
      toast.success('Pembayaran berhasil ditambahkan!');
      return newPayment;
    } catch (error: any) {
      console.error('Error adding payment:', error);
      toast.error('Gagal menambahkan pembayaran');
      throw error;
    }
  };

  const deletePayment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setPayments(prev => prev.filter(p => p.id !== id));
      toast.success('Pembayaran berhasil dihapus!');
    } catch (error: any) {
      console.error('Error deleting payment:', error);
      toast.error('Gagal menghapus pembayaran');
      throw error;
    }
  };

  const getPaymentsByInvoice = (invoiceId: string) => {
    return payments.filter(p => p.invoice_id === invoiceId);
  };

  const getTotalPaidForInvoice = (invoiceId: string) => {
    return payments
      .filter(p => p.invoice_id === invoiceId)
      .reduce((sum, p) => sum + p.amount, 0);
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  return {
    payments,
    loading,
    fetchPayments,
    addPayment,
    deletePayment,
    getPaymentsByInvoice,
    getTotalPaidForInvoice,
  };
}
