import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ActivityReport {
  id: string;
  job_order_id: string;
  job_number: string;
  date: string;
  activity: string;
  description: string;
  status: string;
  remarks: string | null;
  created_at: string;
}

export interface ActivityReportFormData {
  jobOrderId: string;
  jobNumber: string;
  date: string;
  activity: string;
  description: string;
  status: string;
  remarks?: string;
}

export function useActivityReports() {
  const [activityReports, setActivityReports] = useState<ActivityReport[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivityReports = async () => {
    try {
      const { data, error } = await supabase
        .from('activity_reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivityReports(data || []);
    } catch (error) {
      console.error('Error fetching activity reports:', error);
      toast.error('Gagal mengambil data laporan kegiatan');
    } finally {
      setLoading(false);
    }
  };

  const addActivityReport = async (formData: ActivityReportFormData) => {
    try {
      const { data, error } = await supabase
        .from('activity_reports')
        .insert({
          job_order_id: formData.jobOrderId,
          job_number: formData.jobNumber,
          date: formData.date,
          activity: formData.activity,
          description: formData.description,
          status: formData.status,
          remarks: formData.remarks || null,
        })
        .select()
        .single();

      if (error) throw error;

      setActivityReports([data, ...activityReports]);
      toast.success('Laporan kegiatan berhasil ditambahkan!');
      return data;
    } catch (error) {
      console.error('Error adding activity report:', error);
      toast.error('Gagal menambahkan laporan kegiatan');
      throw error;
    }
  };

  const updateActivityReport = async (id: string, formData: Partial<ActivityReportFormData>) => {
    try {
      const { data, error } = await supabase
        .from('activity_reports')
        .update({
          date: formData.date,
          activity: formData.activity,
          description: formData.description,
          status: formData.status,
          remarks: formData.remarks || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setActivityReports(activityReports.map((r) => (r.id === id ? data : r)));
      toast.success('Laporan kegiatan berhasil diperbarui!');
      return data;
    } catch (error) {
      console.error('Error updating activity report:', error);
      toast.error('Gagal memperbarui laporan kegiatan');
      throw error;
    }
  };

  const deleteActivityReport = async (id: string) => {
    try {
      const { error } = await supabase
        .from('activity_reports')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setActivityReports(activityReports.filter((r) => r.id !== id));
      toast.success('Laporan kegiatan berhasil dihapus!');
    } catch (error) {
      console.error('Error deleting activity report:', error);
      toast.error('Gagal menghapus laporan kegiatan');
      throw error;
    }
  };

  useEffect(() => {
    fetchActivityReports();
  }, []);

  return {
    activityReports,
    loading,
    addActivityReport,
    updateActivityReport,
    deleteActivityReport,
    refetch: fetchActivityReports,
  };
}
