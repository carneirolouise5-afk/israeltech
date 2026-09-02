ALTER TABLE public.ordens ADD COLUMN IF NOT EXISTS valor_pago numeric NOT NULL DEFAULT 0;
ALTER TABLE public.produtos ADD COLUMN IF NOT EXISTS imei text NOT NULL DEFAULT '';
ALTER TABLE public.produtos ADD COLUMN IF NOT EXISTS cor text NOT NULL DEFAULT '';

CREATE TABLE public.pecas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  nome text NOT NULL,
  codigo text NOT NULL DEFAULT '',
  estoque integer NOT NULL DEFAULT 0,
  estoque_minimo integer NOT NULL DEFAULT 0,
  custo numeric NOT NULL DEFAULT 0,
  compatibilidade text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pecas TO authenticated;
GRANT ALL ON public.pecas TO service_role;

ALTER TABLE public.pecas ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_rows_pecas ON public.pecas FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER touch_pecas BEFORE UPDATE ON public.pecas
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();