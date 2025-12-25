import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Customer {
  id: string;
  code: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  npwp: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerFormData {
  code?: string;
  name: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  npwp?: string;
  contact_person?: string;
  contact_phone?: string;
  notes?: string;
}

export function useCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCustomers(data || []);
    } catch (error: any) {
      console.error('Error fetching customers:', error);
      toast.error('Gagal memuat data customer');
    } finally {
      setLoading(false);
    }
  };

  const generateCode = async (): Promise<string> => {
    const { count } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true });
    
    return `CUST-${String((count || 0) + 1).padStart(3, '0')}`;
  };

  const addCustomer = async (formData: CustomerFormData) => {
    try {
      const code = formData.code || await generateCode();
      
      const { data, error } = await supabase
        .from('customers')
        .insert({
          code,
          name: formData.name,
          address: formData.address || null,
          city: formData.city || null,
          phone: formData.phone || null,
          email: formData.email || null,
          npwp: formData.npwp || null,
          contact_person: formData.contact_person || null,
          contact_phone: formData.contact_phone || null,
          notes: formData.notes || null,
        })
        .select()
        .single();

      if (error) throw error;
      
      setCustomers(prev => [data, ...prev]);
      toast.success('Customer berhasil ditambahkan!');
      return data;
    } catch (error: any) {
      console.error('Error adding customer:', error);
      toast.error('Gagal menambahkan customer');
      throw error;
    }
  };

  const updateCustomer = async (id: string, formData: CustomerFormData) => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .update({
          name: formData.name,
          address: formData.address || null,
          city: formData.city || null,
          phone: formData.phone || null,
          email: formData.email || null,
          npwp: formData.npwp || null,
          contact_person: formData.contact_person || null,
          contact_phone: formData.contact_phone || null,
          notes: formData.notes || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      
      setCustomers(prev => prev.map(c => c.id === id ? data : c));
      toast.success('Customer berhasil diperbarui!');
      return data;
    } catch (error: any) {
      console.error('Error updating customer:', error);
      toast.error('Gagal memperbarui customer');
      throw error;
    }
  };

  const deleteCustomer = async (id: string) => {
    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setCustomers(prev => prev.filter(c => c.id !== id));
      toast.success('Customer berhasil dihapus!');
    } catch (error: any) {
      console.error('Error deleting customer:', error);
      toast.error('Gagal menghapus customer');
      throw error;
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  return {
    customers,
    loading,
    fetchCustomers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  };
}
