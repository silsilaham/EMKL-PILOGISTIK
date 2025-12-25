import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Database } from '@/integrations/supabase/types';

type JobTaxType = Database['public']['Enums']['job_tax_type'];
type JobStatus = Database['public']['Enums']['job_status'];

export interface Container {
  id: string;
  job_order_id: string;
  container_number: string;
  container_size: string;
  seal_number: string | null;
  weight: number | null;
  driver_name: string | null;
  driver_phone: string | null;
  truck_number: string | null;
  license_number: string | null;
  created_at: string;
}

export interface JobOrder {
  id: string;
  job_number: string;
  tax_type: JobTaxType;
  date: string;
  customer_id: string | null;
  customer_name: string;
  shipper: string | null;
  consignee: string | null;
  vessel_name: string | null;
  voyage_number: string | null;
  port_of_loading: string | null;
  port_of_discharge: string | null;
  commodity: string | null;
  status: JobStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  containers: Container[];
}

export interface ContainerFormData {
  id?: string;
  container_number: string;
  container_size: string;
  seal_number?: string;
  weight?: number;
  driver_name?: string;
  driver_phone?: string;
  truck_number?: string;
  license_number?: string;
}

export interface JobOrderFormData {
  tax_type: JobTaxType;
  customer_id?: string;
  customer_name: string;
  shipper?: string;
  consignee?: string;
  vessel_name?: string;
  voyage_number?: string;
  port_of_loading?: string;
  port_of_discharge?: string;
  commodity?: string;
  status?: JobStatus;
  notes?: string;
  containers: ContainerFormData[];
}

export function useJobOrders() {
  const [jobOrders, setJobOrders] = useState<JobOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchJobOrders = async () => {
    try {
      setLoading(true);
      
      const { data: jobs, error: jobsError } = await supabase
        .from('job_orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (jobsError) throw jobsError;

      const { data: containers, error: containersError } = await supabase
        .from('containers')
        .select('*');

      if (containersError) throw containersError;

      const jobsWithContainers = (jobs || []).map(job => ({
        ...job,
        containers: (containers || []).filter(c => c.job_order_id === job.id),
      }));

      setJobOrders(jobsWithContainers);
    } catch (error: any) {
      console.error('Error fetching job orders:', error);
      toast.error('Gagal memuat data job order');
    } finally {
      setLoading(false);
    }
  };

  const generateJobNumber = async (taxType: JobTaxType): Promise<string> => {
    const prefix = taxType === 'ppn' ? 'JO' : taxType === 'non-ppn' ? 'JO-NP' : 'JO-PD';
    const year = new Date().getFullYear();
    
    const { count } = await supabase
      .from('job_orders')
      .select('*', { count: 'exact', head: true })
      .eq('tax_type', taxType);
    
    return `${prefix}-${year}-${String((count || 0) + 1).padStart(3, '0')}`;
  };

  const addJobOrder = async (formData: JobOrderFormData) => {
    try {
      const jobNumber = await generateJobNumber(formData.tax_type);
      
      const { data: job, error: jobError } = await supabase
        .from('job_orders')
        .insert({
          job_number: jobNumber,
          tax_type: formData.tax_type,
          customer_id: formData.customer_id || null,
          customer_name: formData.customer_name,
          shipper: formData.shipper || null,
          consignee: formData.consignee || null,
          vessel_name: formData.vessel_name || null,
          voyage_number: formData.voyage_number || null,
          port_of_loading: formData.port_of_loading || null,
          port_of_discharge: formData.port_of_discharge || null,
          commodity: formData.commodity || null,
          notes: formData.notes || null,
        })
        .select()
        .single();

      if (jobError) throw jobError;

      // Insert containers
      const containersToInsert = formData.containers
        .filter(c => c.container_number)
        .map(c => ({
          job_order_id: job.id,
          container_number: c.container_number,
          container_size: c.container_size || '20ft',
          seal_number: c.seal_number || null,
          weight: c.weight || 0,
          driver_name: c.driver_name || null,
          driver_phone: c.driver_phone || null,
          truck_number: c.truck_number || null,
          license_number: c.license_number || null,
        }));

      let containers: Container[] = [];
      if (containersToInsert.length > 0) {
        const { data: insertedContainers, error: containerError } = await supabase
          .from('containers')
          .insert(containersToInsert)
          .select();

        if (containerError) throw containerError;
        containers = insertedContainers || [];
      }

      const newJobOrder = { ...job, containers };
      setJobOrders(prev => [newJobOrder, ...prev]);
      toast.success('Job Order berhasil dibuat!');
      return newJobOrder;
    } catch (error: any) {
      console.error('Error adding job order:', error);
      toast.error('Gagal membuat job order');
      throw error;
    }
  };

  const updateJobOrder = async (id: string, formData: JobOrderFormData) => {
    try {
      const { data: job, error: jobError } = await supabase
        .from('job_orders')
        .update({
          customer_id: formData.customer_id || null,
          customer_name: formData.customer_name,
          shipper: formData.shipper || null,
          consignee: formData.consignee || null,
          vessel_name: formData.vessel_name || null,
          voyage_number: formData.voyage_number || null,
          port_of_loading: formData.port_of_loading || null,
          port_of_discharge: formData.port_of_discharge || null,
          commodity: formData.commodity || null,
          status: formData.status || 'pending',
          notes: formData.notes || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (jobError) throw jobError;

      // Delete existing containers and insert new ones
      await supabase.from('containers').delete().eq('job_order_id', id);

      const containersToInsert = formData.containers
        .filter(c => c.container_number)
        .map(c => ({
          job_order_id: id,
          container_number: c.container_number,
          container_size: c.container_size || '20ft',
          seal_number: c.seal_number || null,
          weight: c.weight || 0,
          driver_name: c.driver_name || null,
          driver_phone: c.driver_phone || null,
          truck_number: c.truck_number || null,
          license_number: c.license_number || null,
        }));

      let containers: Container[] = [];
      if (containersToInsert.length > 0) {
        const { data: insertedContainers, error: containerError } = await supabase
          .from('containers')
          .insert(containersToInsert)
          .select();

        if (containerError) throw containerError;
        containers = insertedContainers || [];
      }

      const updatedJobOrder = { ...job, containers };
      setJobOrders(prev => prev.map(j => j.id === id ? updatedJobOrder : j));
      toast.success('Job Order berhasil diperbarui!');
      return updatedJobOrder;
    } catch (error: any) {
      console.error('Error updating job order:', error);
      toast.error('Gagal memperbarui job order');
      throw error;
    }
  };

  const deleteJobOrder = async (id: string) => {
    try {
      const { error } = await supabase
        .from('job_orders')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setJobOrders(prev => prev.filter(j => j.id !== id));
      toast.success('Job Order berhasil dihapus!');
    } catch (error: any) {
      console.error('Error deleting job order:', error);
      toast.error('Gagal menghapus job order');
      throw error;
    }
  };

  useEffect(() => {
    fetchJobOrders();
  }, []);

  return {
    jobOrders,
    loading,
    fetchJobOrders,
    addJobOrder,
    updateJobOrder,
    deleteJobOrder,
  };
}
