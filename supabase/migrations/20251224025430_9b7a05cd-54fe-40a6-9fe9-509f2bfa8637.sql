-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Allow public delete access on activity_reports" ON public.activity_reports;
DROP POLICY IF EXISTS "Allow public insert access on activity_reports" ON public.activity_reports;
DROP POLICY IF EXISTS "Allow public read access on activity_reports" ON public.activity_reports;
DROP POLICY IF EXISTS "Allow public update access on activity_reports" ON public.activity_reports;

-- Create new permissive policies
CREATE POLICY "Allow public read access on activity_reports" 
ON public.activity_reports 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert access on activity_reports" 
ON public.activity_reports 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public update access on activity_reports" 
ON public.activity_reports 
FOR UPDATE 
USING (true);

CREATE POLICY "Allow public delete access on activity_reports" 
ON public.activity_reports 
FOR DELETE 
USING (true);