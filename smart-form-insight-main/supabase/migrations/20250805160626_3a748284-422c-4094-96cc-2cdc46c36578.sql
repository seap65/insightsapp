-- Create products table for storing product submissions
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  manufacturing_location TEXT,
  ingredients JSONB,
  sustainability_practices JSONB,
  certifications TEXT[],
  supply_chain_info JSONB,
  transparency_score INTEGER,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create questions table for dynamic question generation
CREATE TABLE public.questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('text', 'select', 'multiselect', 'boolean', 'number', 'textarea')),
  options JSONB, -- For select/multiselect questions
  required BOOLEAN DEFAULT false,
  conditional_logic JSONB, -- Rules for when this question should appear
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create form responses table to track individual question responses
CREATE TABLE public.form_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
  response_value JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security (public access for this transparency app)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_responses ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Anyone can view products" 
ON public.products 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert products" 
ON public.products 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can view questions" 
ON public.questions 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert form responses" 
ON public.form_responses 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can view form responses" 
ON public.form_responses 
FOR SELECT 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample questions for the form
INSERT INTO public.questions (category, question_text, question_type, required, order_index) VALUES
('basic', 'What is your product name?', 'text', true, 1),
('basic', 'What company manufactures this product?', 'text', true, 2),
('basic', 'What category does your product belong to?', 'select', true, 3),
('basic', 'Provide a brief description of your product', 'textarea', true, 4),
('manufacturing', 'Where is your product manufactured?', 'text', true, 5),
('ingredients', 'List the main ingredients or materials', 'textarea', true, 6),
('sustainability', 'What sustainability practices does your company follow?', 'textarea', false, 7),
('certifications', 'Do you have any certifications?', 'multiselect', false, 8),
('supply_chain', 'Can you provide information about your supply chain?', 'textarea', false, 9);

-- Update category question with options
UPDATE public.questions 
SET options = '["Food & Beverage", "Cosmetics & Personal Care", "Clothing & Textiles", "Electronics", "Home & Garden", "Other"]'
WHERE question_text = 'What category does your product belong to?';

-- Update certifications question with options
UPDATE public.questions 
SET options = '["Organic", "Fair Trade", "B-Corp", "Carbon Neutral", "Recyclable", "Cruelty-Free", "Non-GMO", "Other"]'
WHERE question_text = 'Do you have any certifications?';