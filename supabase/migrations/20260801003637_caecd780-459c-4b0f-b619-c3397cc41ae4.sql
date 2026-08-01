CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TABLE public.perfil_loja (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  nome text NOT NULL DEFAULT '',
  razao text NOT NULL DEFAULT '',
  cnpj text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  endereco text NOT NULL DEFAULT '',
  horario text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  site text NOT NULL DEFAULT '',
  logo_path text,
  mensagem_pronta text NOT NULL DEFAULT 'Olá {cliente}! O seu {aparelho} está pronto para retirada. Valor: {valor}. Acompanhe: {link}',
  onboarding_ok boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nome text NOT NULL,
  telefone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  cidade text NOT NULL DEFAULT '',
  observacoes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tecnicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nome text NOT NULL,
  especialidade text NOT NULL DEFAULT '',
  comissao numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.fornecedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nome text NOT NULL,
  contato text NOT NULL DEFAULT '',
  categoria text NOT NULL DEFAULT '',
  prazo text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.categorias_produto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  parent_id uuid REFERENCES public.categorias_produto(id) ON DELETE CASCADE,
  nivel text NOT NULL DEFAULT 'categoria',
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nome text NOT NULL,
  tipo text NOT NULL DEFAULT 'Acessórios',
  categoria_id uuid REFERENCES public.categorias_produto(id) ON DELETE SET NULL,
  condicao text NOT NULL DEFAULT 'Novo',
  custo numeric NOT NULL DEFAULT 0,
  venda numeric NOT NULL DEFAULT 0,
  estoque integer NOT NULL DEFAULT 0,
  estoque_minimo integer NOT NULL DEFAULT 0,
  bateria integer,
  beneficios text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ordens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  numero text NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome text NOT NULL DEFAULT '',
  cliente_telefone text NOT NULL DEFAULT '',
  aparelho text NOT NULL DEFAULT '',
  problema text NOT NULL DEFAULT '',
  senha text NOT NULL DEFAULT '',
  acessorios text NOT NULL DEFAULT '',
  tecnico_nome text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Recebido',
  prioridade text NOT NULL DEFAULT 'Média',
  entrada date NOT NULL DEFAULT current_date,
  previsao date,
  valor numeric NOT NULL DEFAULT 0,
  custo numeric NOT NULL DEFAULT 0,
  pago boolean NOT NULL DEFAULT false,
  etapa integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.orcamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  numero text NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome text NOT NULL DEFAULT '',
  cliente_telefone text NOT NULL DEFAULT '',
  aparelho text NOT NULL DEFAULT '',
  problema text NOT NULL DEFAULT '',
  senha text NOT NULL DEFAULT '',
  acessorios text NOT NULL DEFAULT '',
  servicos jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'Pendente',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.transacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  descricao text NOT NULL,
  categoria text NOT NULL DEFAULT 'Reparos',
  pagamento text NOT NULL DEFAULT 'Pix',
  status text NOT NULL DEFAULT 'Concluído',
  valor numeric NOT NULL DEFAULT 0,
  data date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.garantias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  cliente_nome text NOT NULL DEFAULT '',
  cliente_telefone text NOT NULL DEFAULT '',
  item text NOT NULL DEFAULT '',
  tipo text NOT NULL DEFAULT 'Reparo',
  servico_em date NOT NULL DEFAULT current_date,
  vence_em date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.vendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE SET NULL,
  produto_nome text NOT NULL DEFAULT '',
  cliente_nome text NOT NULL DEFAULT '',
  cliente_telefone text NOT NULL DEFAULT '',
  quantidade integer NOT NULL DEFAULT 1,
  valor_unitario numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  pagamento text NOT NULL DEFAULT 'Pix',
  data date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.documentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nome text NOT NULL,
  tipo text NOT NULL DEFAULT 'Termo',
  file_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['perfil_loja','clientes','tecnicos','fornecedores','categorias_produto','produtos','ordens','orcamentos','transacoes','garantias','vendas','documentos']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "own_rows_%1$s" ON public.%1$I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('CREATE TRIGGER touch_%1$s BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()', t);
    EXECUTE format('CREATE INDEX idx_%1$s_user ON public.%1$I(user_id)', t);
  END LOOP;
END $$;