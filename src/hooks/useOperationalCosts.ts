import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface OperationalCost {
  id: string;
  job_order_id: string;
  job_number: string;
  date: string;
  category: string;
  description: string;
  vendor: string | null;
  amount: number;
  payment_status: string;
  notes: string | null;
  created_at: string;
}

export interface OperationalCostFormData {
  jobOrderId: string;
  jobNumber: string;
  date: string;
  description: string;
  amount: number;
  notes?: string;
}

export function useOperationalCosts() {
  const [operationalCosts, setOperationalCosts] = useState<OperationalCost[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOperationalCosts = async () => {
    try {
      const { data, error } = await supabase
        .from('operational_costs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOperationalCosts(data || []);
    } catch (error) {
      console.error('Error fetching operational costs:', error);
      toast.error('Gagal mengambil data biaya operasional');
    } finally {
      setLoading(false);
    }
  };

  const addOperationalCost = async (formData: OperationalCostFormData) => {
    try {
      const { data, error } = await supabase
        .from('operational_costs')
        .insert({
          job_order_id: formData.jobOrderId,
          job_number: formData.jobNumber,
          date: formData.date,
          category: 'Other',
          description: formData.description,
          amount: formData.amount,
          notes: formData.notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      setOperationalCosts([data, ...operationalCosts]);
      toast.success('Biaya operasional berhasil ditambahkan!');
      return data;
    } catch (error) {
      console.error('Error adding operational cost:', error);
      toast.error('Gagal menambahkan biaya operasional');
      throw error;
    }
  };

  const updateOperationalCost = async (id: string, formData: OperationalCostFormData) => {
    try {
      const { data, error } = await supabase
        .from('operational_costs')
        .update({
          job_order_id: formData.jobOrderId,
          job_number: formData.jobNumber,
          date: formData.date,
          category: 'Other',
          description: formData.description,
          amount: formData.amount,
          notes: formData.notes || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setOperationalCosts(operationalCosts.map((c) => (c.id === id ? data : c)));
      toast.success('Biaya operasional berhasil diupdate!');
      return data;
    } catch (error) {
      console.error('Error updating operational cost:', error);
      toast.error('Gagal mengupdate biaya operasional');
      throw error;
    }
  };

  const deleteOperationalCost = async (id: string) => {
    try {
      const { error } = await supabase
        .from('operational_costs')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setOperationalCosts(operationalCosts.filter((c) => c.id !== id));
      toast.success('Biaya operasional berhasil dihapus!');
    } catch (error) {
      console.error('Error deleting operational cost:', error);
      toast.error('Gagal menghapus biaya operasional');
      throw error;
    }
  };

  useEffect(() => {
    fetchOperationalCosts();
  }, []);

  return {
    operationalCosts,
    loading,
    addOperationalCost,
    updateOperationalCost,
    deleteOperationalCost,
    refetch: fetchOperationalCosts,
  };
}
