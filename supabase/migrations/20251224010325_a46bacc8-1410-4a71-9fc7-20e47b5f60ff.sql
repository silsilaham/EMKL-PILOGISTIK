-- Create activity_reports table
CREATE TABLE public.activity_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_order_id UUID NOT NULL REFERENCES public.job_orders(id) ON DELETE CASCADE,
  job_number TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  activity TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Completed',
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.activity_reports ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow public read access on activity_reports" ON public.activity_reports FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on activity_reports" ON public.activity_reports FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on activity_reports" ON public.activity_reports FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on activity_reports" ON public.activity_reports FOR DELETE USING (true);

-- Create operational_costs table
CREATE TABLE public.operational_costs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_order_id UUID NOT NULL REFERENCES public.job_orders(id) ON DELETE CASCADE,
  job_number TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  vendor TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.operational_costs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow public read access on operational_costs" ON public.operational_costs FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on operational_costs" ON public.operational_costs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on operational_costs" ON public.operational_costs FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on operational_costs" ON public.operational_costs FOR DELETE USING (true);