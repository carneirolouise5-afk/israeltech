import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Tabela =
  | "perfil_loja"
  | "clientes"
  | "tecnicos"
  | "fornecedores"
  | "categorias_produto"
  | "produtos"
  | "pecas"
  | "ordens"
  | "orcamentos"
  | "transacoes"
  | "garantias"
  | "vendas"
  | "pecas"
  | "documentos";

export type StatusOS =
  | "Recebido"
  | "Em Reparo"
  | "Aguardando Peça"
  | "Pronto"
  | "Entregue"
  | "Interrompido";
export type Prioridade = "Baixa" | "Média" | "Alta";
export type StatusOrcamento = "Pendente" | "Enviado" | "Aprovado" | "Recusado";

export interface PerfilLoja {
  id: string;
  user_id: string;
  nome: string;
  razao: string;
  cnpj: string;
  telefone: string;
  whatsapp: string;
  email: string;
  endereco: string;
  horario: string;
  instagram: string;
  site: string;
  logo_path: string | null;
  mensagem_pronta: string;
  onboarding_ok: boolean;
}

export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  observacoes: string;
  created_at: string;
}

export interface Tecnico {
  id: string;
  nome: string;
  especialidade: string;
  comissao: number;
}

export interface Fornecedor {
  id: string;
  nome: string;
  contato: string;
  categoria: string;
  prazo: string;
}

export interface CategoriaProduto {
  id: string;
  parent_id: string | null;
  nivel: "categoria" | "marca" | "linha";
  nome: string;
}

/** Tipos específicos de acessório para deixar o estoque organizado por categoria real. */
export const SUBTIPOS_ACESSORIO = [
  "Capa",
  "Película",
  "Carregador",
  "Cabo",
  "Fone de ouvido",
  "Caixa de som",
  "Power bank",
  "Suporte / Tripé",
  "Smartwatch",
  "Cartão de memória",
  "Peça de reposição",
  "Outros",
] as const;

export interface Produto {
  id: string;
  nome: string;
  tipo: "Aparelhos" | "Acessórios";
  subtipo: string;
  categoria_id: string | null;
  condicao: "Novo" | "Usado";
  custo: number;
  venda: number;
  estoque: number;
  estoque_minimo: number;
  bateria: number | null;
  imei: string;
  cor: string;
  beneficios: string;
}

/** Peça usada em reparo (tela, bateria, conector...) — separada dos produtos de venda. */
export interface Peca {
  id: string;
  nome: string;
  codigo: string;
  estoque: number;
  estoque_minimo: number;
  custo: number;
  compatibilidade: string;
}

export interface Ordem {
  id: string;
  numero: string;
  cliente_id: string | null;
  cliente_nome: string;
  cliente_telefone: string;
  aparelho: string;
  problema: string;
  senha: string;
  acessorios: string;
  tecnico_nome: string;
  status: StatusOS;
  prioridade: Prioridade;
  entrada: string;
  previsao: string | null;
  valor: number;
  custo: number;
  valor_pago: number;
  pago: boolean;
  etapa: number;
}

export interface ServicoOrcamento {
  descricao: string;
  valor: number;
  custo: number;
}

export interface Orcamento {
  id: string;
  numero: string;
  cliente_id: string | null;
  cliente_nome: string;
  cliente_telefone: string;
  aparelho: string;
  problema: string;
  senha: string;
  acessorios: string;
  servicos: ServicoOrcamento[];
  status: StatusOrcamento;
  created_at: string;
}

export interface Transacao {
  id: string;
  descricao: string;
  categoria: "Reparos" | "Vendas de loja" | "A receber" | "Despesas fixas";
  pagamento: "Pix" | "Dinheiro" | "Crédito" | "Débito" | "Boleto";
  status: "Concluído" | "Pendente";
  valor: number;
  data: string;
}

export interface Garantia {
  id: string;
  cliente_nome: string;
  cliente_telefone: string;
  item: string;
  tipo: "Reparo" | "Venda";
  servico_em: string;
  vence_em: string;
}

export interface Venda {
  id: string;
  produto_id: string | null;
  produto_nome: string;
  cliente_nome: string;
  cliente_telefone: string;
  quantidade: number;
  valor_unitario: number;
  total: number;
  pagamento: string;
  data: string;
}

export interface Documento {
  id: string;
  nome: string;
  tipo: string;
  file_path: string;
  created_at: string;
}

async function userId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sessão expirada. Entre novamente.");
  return data.user.id;
}

/** Lista todos os registros reais do usuário em uma tabela. */
export function useLista<T>(tabela: Tabela, ordem = "created_at", asc = false) {
  return useQuery({
    queryKey: [tabela],
    queryFn: async (): Promise<T[]> => {
      const { data, error } = await supabase
        .from(tabela)
        .select("*")
        .order(ordem, { ascending: asc });
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

export function usePerfil() {
  return useQuery({
    queryKey: ["perfil_loja"],
    queryFn: async (): Promise<PerfilLoja | null> => {
      const { data, error } = await supabase.from("perfil_loja").select("*").maybeSingle();
      if (error) throw error;
      return (data as PerfilLoja | null) ?? null;
    },
  });
}

export function useSalvarPerfil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (valores: Partial<PerfilLoja>) => {
      const uid = await userId();
      const { data, error } = await supabase
        .from("perfil_loja")
        .upsert({ ...valores, user_id: uid }, { onConflict: "user_id" })
        .select()
        .single();
      if (error) throw error;
      return data as PerfilLoja;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["perfil_loja"] }),
  });
}

/** Cria ou atualiza um registro real (passe `id` para atualizar). */
export function useSalvar<T extends { id?: string }>(tabela: Tabela) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (valores: T) => {
      const uid = await userId();
      const { id, ...resto } = valores as { id?: string } & Record<string, unknown>;
      const payload = resto as never;
      if (id) {
        const { data, error } = await supabase
          .from(tabela)
          .update(payload)
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from(tabela)
        .insert({ ...(resto as object), user_id: uid } as never)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [tabela] });
      qc.invalidateQueries({ queryKey: ["resumo"] });
    },
  });
}

export function useRemover(tabela: Tabela) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(tabela).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [tabela] });
      qc.invalidateQueries({ queryKey: ["resumo"] });
    },
  });
}

/** Quanto ainda falta receber de uma ordem de serviço (nunca negativo). */
export const saldoOrdem = (o: Pick<Ordem, "valor" | "valor_pago" | "status">) => {
  if (o.status === "Interrompido") return 0;
  return Math.max(0, Number(o.valor || 0) - Number(o.valor_pago || 0));
};

/**
 * Chave normalizada de um serviço: ignora maiúsculas/minúsculas, acentos e
 * espaços repetidos para que "Tela" e "TELA " contem como o mesmo item.
 */
export const chaveServico = (nome: string) =>
  (nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export const totalOrcamento = (o: Orcamento) => {
  const servicos = Array.isArray(o.servicos) ? o.servicos : [];
  const valor = servicos.reduce((s, x) => s + Number(x.valor || 0), 0);
  const custo = servicos.reduce((s, x) => s + Number(x.custo || 0), 0);
  return { valor, custo, lucro: valor - custo };
};

export const proximoNumero = (prefixo: string, existentes: { numero: string }[]) => {
  const nums = existentes
    .map((e) => Number((e.numero || "").replace(/\D/g, "")))
    .filter((n) => !Number.isNaN(n));
  const proximo = (nums.length ? Math.max(...nums) : 1000) + 1;
  return `${prefixo}-${proximo}`;
};

/** URL temporária assinada de um arquivo no armazenamento privado da loja. */
export async function urlArquivo(path: string, segundos = 3600) {
  const { data } = await supabase.storage.from("loja-arquivos").createSignedUrl(path, segundos);
  return data?.signedUrl ?? null;
}

export async function enviarArquivo(file: File, pasta: string) {
  const uid = await userId();
  const nome = `${uid}/${pasta}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  const { error } = await supabase.storage.from("loja-arquivos").upload(nome, file, {
    upsert: true,
    contentType: file.type || "application/octet-stream",
  });
  if (error) throw error;
  return nome;
}
