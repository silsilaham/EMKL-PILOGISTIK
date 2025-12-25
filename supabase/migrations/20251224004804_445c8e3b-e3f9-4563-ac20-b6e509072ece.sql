-- Create enum for job tax type
CREATE TYPE public.job_tax_type AS ENUM ('ppn', 'non-ppn', 'ppn-dibebaskan');

-- Create enum for job status
CREATE TYPE public.job_status AS ENUM ('pending', 'in-progress', 'completed', 'cancelled');

-- Create customers table
CREATE TABLE public.customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  phone TEXT,
  email TEXT,
  npwp TEXT,
  contact_person TEXT,
  contact_phone TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create job_orders table
CREATE TABLE public.job_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_number TEXT NOT NULL UNIQUE,
  tax_type public.job_tax_type NOT NULL DEFAULT 'ppn',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  shipper TEXT,
  consignee TEXT,
  vessel_name TEXT,
  voyage_number TEXT,
  port_of_loading TEXT,
  port_of_discharge TEXT,
  commodity TEXT,
  status public.job_status NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create containers table
CREATE TABLE public.containers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_order_id UUID NOT NULL REFERENCES public.job_orders(id) ON DELETE CASCADE,
  container_number TEXT NOT NULL,
  container_size TEXT NOT NULL DEFAULT '20ft',
  seal_number TEXT,
  weight NUMERIC DEFAULT 0,
  driver_name TEXT,
  driver_phone TEXT,
  truck_number TEXT,
  license_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.containers ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no auth required for this app)
CREATE POLICY "Allow public read access on customers" ON public.customers FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on customers" ON public.customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on customers" ON public.customers FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on customers" ON public.customers FOR DELETE USING (true);

CREATE POLICY "Allow public read access on job_orders" ON public.job_orders FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on job_orders" ON public.job_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on job_orders" ON public.job_orders FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on job_orders" ON public.job_orders FOR DELETE USING (true);

CREATE POLICY "Allow public read access on containers" ON public.containers FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on containers" ON public.containers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on containers" ON public.containers FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on containers" ON public.containers FOR DELETE USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_job_orders_updated_at
  BEFORE UPDATE ON public.job_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();