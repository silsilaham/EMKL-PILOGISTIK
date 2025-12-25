-- Create enum for invoice tax type
CREATE TYPE public.invoice_tax_type AS ENUM ('ppn', 'non-ppn', 'ppn-dibebaskan');

-- Create enum for invoice status
CREATE TYPE public.invoice_status AS ENUM ('draft', 'sent', 'paid', 'overdue');

-- Create invoices table
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  job_order_id UUID REFERENCES public.job_orders(id) ON DELETE SET NULL,
  job_number TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  subtotal NUMERIC NOT NULL DEFAULT 0,
  tax_type public.invoice_tax_type NOT NULL DEFAULT 'ppn',
  tax NUMERIC NOT NULL DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  status public.invoice_status NOT NULL DEFAULT 'draft',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create invoice items table
CREATE TABLE public.invoice_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC NOT NULL DEFAULT 0,
  amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Allow public read access on invoices" ON public.invoices FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on invoices" ON public.invoices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on invoices" ON public.invoices FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on invoices" ON public.invoices FOR DELETE USING (true);

CREATE POLICY "Allow public read access on invoice_items" ON public.invoice_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on invoice_items" ON public.invoice_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on invoice_items" ON public.invoice_items FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on invoice_items" ON public.invoice_items FOR DELETE USING (true);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();