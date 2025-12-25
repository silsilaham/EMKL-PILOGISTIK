-- Create payments table for tracking invoice payments
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'transfer',
  reference_number TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for public access
CREATE POLICY "Allow public read access on payments" 
ON public.payments 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert access on payments" 
ON public.payments 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public update access on payments" 
ON public.payments 
FOR UPDATE 
USING (true);

CREATE POLICY "Allow public delete access on payments" 
ON public.payments 
FOR DELETE 
USING (true);

-- Add index for faster queries
CREATE INDEX idx_payments_invoice_id ON public.payments(invoice_id);
CREATE INDEX idx_payments_payment_date ON public.payments(payment_date);