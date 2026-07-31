// Dados de demonstração do sistema (camada única de apresentação).

export type Prioridade = "Baixa" | "Média" | "Alta";
export type StatusOS =
  | "Recebido"
  | "Em Reparo"
  | "Aguardando Peça"
  | "Pronto"
  | "Entregue"
  | "Interrompido";

export interface Ordem {
  id: string;
  cliente: string;
  telefone: string;
  aparelho: string;
  problema: string;
  senha: string;
  acessorios: string;
  tecnico: string;
  status: StatusOS;
  prioridade: Prioridade;
  entrada: string;
  previsao: string;
  valor: number;
  custo: number;
  pago: boolean;
  etapa: number; // 0 recebimento, 1 bancada, 2 execução, 3 pronto
}

export type StatusOrcamento = "Pendente" | "Enviado" | "Aprovado" | "Recusado";

export interface Orcamento {
  id: string;
  cliente: string;
  aparelho: string;
  problema: string;
  senha: string;
  acessorios: string;
  servicos: { descricao: string; valor: number; custo: number }[];
  status: StatusOrcamento;
  criadoEm: string;
}

export interface Produto {
  id: string;
  nome: string;
  categoria: "Aparelhos" | "Acessórios";
  custo: number;
  venda: number;
  estoque: number;
  estoqueMinimo: number;
  condicao: "Novo" | "Usado";
  bateria?: number;
  beneficios: string;
}

export interface Transacao {
  id: string;
  descricao: string;
  categoria: "Reparos" | "Vendas de loja" | "A receber" | "Despesas fixas";
  pagamento: "Pix" | "Dinheiro" | "Crédito" | "Débito" | "Boleto";
  status: "Concluído" | "Pendente";
  valor: number; // negativo = despesa
  data: string;
}

export interface Garantia {
  id: string;
  cliente: string;
  item: string;
  tipo: "Reparo" | "Venda";
  servicoEm: string;
  venceEm: string;
}

export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  ordens: number;
  totalGasto: number;
  desde: string;
}

export interface Tecnico {
  id: string;
  nome: string;
  especialidade: string;
  ordensAtivas: number;
  concluidas: number;
  comissao: number;
}

export interface Fornecedor {
  id: string;
  nome: string;
  contato: string;
  categoria: string;
  prazo: string;
}

export const ordens: Ordem[] = [
  {
    id: "OS-1042",
    cliente: "Marcelo Andrade",
    telefone: "(11) 98812-4410",
    aparelho: "iPhone 12 Pro 128GB",
    problema: "Tela trincada e touch falhando na lateral",
    senha: "4471",
    acessorios: "Capa transparente, película",
    tecnico: "Rafael Lima",
    status: "Em Reparo",
    prioridade: "Alta",
    entrada: "2026-07-28",
    previsao: "2026-07-31",
    valor: 890,
    custo: 430,
    pago: false,
    etapa: 2,
  },
  {
    id: "OS-1041",
    cliente: "Juliana Prado",
    telefone: "(11) 99640-2288",
    aparelho: "Samsung Galaxy S22",
    problema: "Não carrega — conector danificado",
    senha: "Padrão L",
    acessorios: "Carregador original",
    tecnico: "Bruna Costa",
    status: "Pronto",
    prioridade: "Média",
    entrada: "2026-07-26",
    previsao: "2026-07-31",
    valor: 320,
    custo: 95,
    pago: false,
    etapa: 3,
  },
  {
    id: "OS-1040",
    cliente: "Eduardo Nunes",
    telefone: "(11) 97701-8877",
    aparelho: "Xiaomi Redmi Note 12",
    problema: "Bateria viciada, desliga sozinho",
    senha: "1188",
    acessorios: "Nenhum",
    tecnico: "Rafael Lima",
    status: "Aguardando Peça",
    prioridade: "Baixa",
    entrada: "2026-07-24",
    previsao: "2026-08-04",
    valor: 240,
    custo: 88,
    pago: false,
    etapa: 1,
  },
  {
    id: "OS-1039",
    cliente: "Camila Rezende",
    telefone: "(11) 98220-3311",
    aparelho: "iPhone 13",
    problema: "Câmera traseira embaçada",
    senha: "9922",
    acessorios: "Capa silicone",
    tecnico: "Bruna Costa",
    status: "Pronto",
    prioridade: "Alta",
    entrada: "2026-07-27",
    previsao: "2026-07-31",
    valor: 640,
    custo: 300,
    pago: true,
    etapa: 3,
  },
  {
    id: "OS-1038",
    cliente: "Thiago Barreto",
    telefone: "(11) 96633-1122",
    aparelho: "Motorola Edge 30",
    problema: "Alto-falante sem áudio em chamadas",
    senha: "Sem senha",
    acessorios: "Fone com fio",
    tecnico: "Rafael Lima",
    status: "Em Reparo",
    prioridade: "Média",
    entrada: "2026-07-29",
    previsao: "2026-08-01",
    valor: 280,
    custo: 110,
    pago: false,
    etapa: 2,
  },
  {
    id: "OS-1037",
    cliente: "Fernanda Dias",
    telefone: "(11) 98455-9090",
    aparelho: "iPad Air 4",
    problema: "Não liga após queda",
    senha: "0011",
    acessorios: "Case teclado",
    tecnico: "Bruna Costa",
    status: "Recebido",
    prioridade: "Alta",
    entrada: "2026-07-30",
    previsao: "2026-08-05",
    valor: 1180,
    custo: 620,
    pago: false,
    etapa: 0,
  },
  {
    id: "OS-1036",
    cliente: "Rodrigo Alencar",
    telefone: "(11) 97388-4545",
    aparelho: "Galaxy A54",
    problema: "Troca de tela",
    senha: "7788",
    acessorios: "Nenhum",
    tecnico: "Rafael Lima",
    status: "Entregue",
    prioridade: "Baixa",
    entrada: "2026-07-18",
    previsao: "2026-07-22",
    valor: 520,
    custo: 240,
    pago: true,
    etapa: 3,
  },
  {
    id: "OS-1035",
    cliente: "Patrícia Gomes",
    telefone: "(11) 99011-7766",
    aparelho: "iPhone 11",
    problema: "Face ID inoperante",
    senha: "3344",
    acessorios: "Capa couro",
    tecnico: "Bruna Costa",
    status: "Interrompido",
    prioridade: "Média",
    entrada: "2026-07-20",
    previsao: "2026-08-02",
    valor: 460,
    custo: 210,
    pago: false,
    etapa: 1,
  },
];

export const orcamentos: Orcamento[] = [
  {
    id: "ORC-318",
    cliente: "Vinícius Salles",
    aparelho: "iPhone 14 Pro Max",
    problema: "Tela com manchas e sombra na parte inferior",
    senha: "5521",
    acessorios: "Capa MagSafe",
    servicos: [
      { descricao: "Troca de tela original", valor: 1890, custo: 1120 },
      { descricao: "Mão de obra especializada", valor: 180, custo: 60 },
    ],
    status: "Pendente",
    criadoEm: "2026-07-30",
  },
  {
    id: "ORC-317",
    cliente: "Aline Martins",
    aparelho: "Galaxy S21 FE",
    problema: "Bateria dura menos de 3 horas",
    senha: "Padrão Z",
    acessorios: "Nenhum",
    servicos: [{ descricao: "Troca de bateria premium", valor: 340, custo: 130 }],
    status: "Enviado",
    criadoEm: "2026-07-29",
  },
  {
    id: "ORC-316",
    cliente: "Otávio Ramos",
    aparelho: "Notebook Acer Aspire 5",
    problema: "Superaquecendo e travando",
    senha: "acer2024",
    acessorios: "Fonte original",
    servicos: [
      { descricao: "Limpeza interna + pasta térmica", valor: 220, custo: 45 },
      { descricao: "Upgrade SSD 480GB", valor: 380, custo: 210 },
    ],
    status: "Aprovado",
    criadoEm: "2026-07-27",
  },
  {
    id: "ORC-315",
    cliente: "Larissa Souto",
    aparelho: "iPhone XR",
    problema: "Placa com oxidação após contato com água",
    senha: "1010",
    acessorios: "Nenhum",
    servicos: [{ descricao: "Reparo em placa (microsolda)", valor: 780, custo: 300 }],
    status: "Recusado",
    criadoEm: "2026-07-25",
  },
  {
    id: "ORC-314",
    cliente: "Diego Farias",
    aparelho: "Redmi Note 11",
    problema: "Conector de carga solto",
    senha: "2233",
    acessorios: "Cabo USB-C",
    servicos: [{ descricao: "Troca do conector de carga", valor: 210, custo: 70 }],
    status: "Enviado",
    criadoEm: "2026-07-30",
  },
];

export const produtos: Produto[] = [
  {
    id: "PRD-01",
    nome: "iPhone 13 128GB",
    categoria: "Aparelhos",
    custo: 2450,
    venda: 3290,
    estoque: 4,
    estoqueMinimo: 2,
    condicao: "Usado",
    bateria: 89,
    beneficios: "Garantia de 90 dias, acompanha cabo e capa",
  },
  {
    id: "PRD-02",
    nome: "Galaxy A15 128GB",
    categoria: "Aparelhos",
    custo: 890,
    venda: 1290,
    estoque: 6,
    estoqueMinimo: 3,
    condicao: "Novo",
    beneficios: "Lacrado, nota fiscal e 1 ano de garantia",
  },
  {
    id: "PRD-03",
    nome: "Película 3D iPhone (kit 10)",
    categoria: "Acessórios",
    custo: 55,
    venda: 199,
    estoque: 2,
    estoqueMinimo: 5,
    condicao: "Novo",
    beneficios: "Aplicação grátis na loja",
  },
  {
    id: "PRD-04",
    nome: "Carregador Turbo 33W",
    categoria: "Acessórios",
    custo: 42,
    venda: 129,
    estoque: 18,
    estoqueMinimo: 6,
    condicao: "Novo",
    beneficios: "Compatível com carga rápida, 6 meses de garantia",
  },
  {
    id: "PRD-05",
    nome: "Capa Anti-impacto (sortidas)",
    categoria: "Acessórios",
    custo: 18,
    venda: 69,
    estoque: 34,
    estoqueMinimo: 10,
    condicao: "Novo",
    beneficios: "Proteção militar contra quedas",
  },
  {
    id: "PRD-06",
    nome: "Fone Bluetooth Pro",
    categoria: "Acessórios",
    custo: 95,
    venda: 249,
    estoque: 3,
    estoqueMinimo: 4,
    condicao: "Novo",
    beneficios: "Cancelamento de ruído e estojo de carga",
  },
];

export const transacoes: Transacao[] = [
  { id: "T-901", descricao: "OS-1039 — Troca de câmera iPhone 13", categoria: "Reparos", pagamento: "Pix", status: "Concluído", valor: 640, data: "2026-07-30" },
  { id: "T-900", descricao: "Venda Galaxy A15", categoria: "Vendas de loja", pagamento: "Crédito", status: "Concluído", valor: 1290, data: "2026-07-30" },
  { id: "T-899", descricao: "OS-1041 — Conector de carga", categoria: "A receber", pagamento: "Pix", status: "Pendente", valor: 320, data: "2026-07-29" },
  { id: "T-898", descricao: "Aluguel da loja", categoria: "Despesas fixas", pagamento: "Boleto", status: "Concluído", valor: -2400, data: "2026-07-28" },
  { id: "T-897", descricao: "Compra de peças — Fornecedor TelaMax", categoria: "Despesas fixas", pagamento: "Pix", status: "Concluído", valor: -1860, data: "2026-07-27" },
  { id: "T-896", descricao: "OS-1036 — Troca de tela Galaxy A54", categoria: "Reparos", pagamento: "Débito", status: "Concluído", valor: 520, data: "2026-07-26" },
  { id: "T-895", descricao: "Venda kit acessórios", categoria: "Vendas de loja", pagamento: "Dinheiro", status: "Concluído", valor: 348, data: "2026-07-25" },
  { id: "T-894", descricao: "Energia elétrica", categoria: "Despesas fixas", pagamento: "Boleto", status: "Pendente", valor: -410, data: "2026-07-24" },
  { id: "T-893", descricao: "OS-1042 — Troca de tela iPhone 12 Pro", categoria: "A receber", pagamento: "Crédito", status: "Pendente", valor: 890, data: "2026-07-28" },
];

export const garantias: Garantia[] = [
  { id: "G-201", cliente: "Rodrigo Alencar", item: "Troca de tela — Galaxy A54", tipo: "Reparo", servicoEm: "2026-07-22", venceEm: "2026-10-20" },
  { id: "G-202", cliente: "Camila Rezende", item: "Câmera traseira — iPhone 13", tipo: "Reparo", servicoEm: "2026-07-27", venceEm: "2026-08-06" },
  { id: "G-203", cliente: "Marina Coelho", item: "iPhone 13 128GB (seminovo)", tipo: "Venda", servicoEm: "2026-06-15", venceEm: "2026-09-13" },
  { id: "G-204", cliente: "Bruno Tavares", item: "Bateria — Redmi Note 10", tipo: "Reparo", servicoEm: "2026-03-02", venceEm: "2026-06-01" },
  { id: "G-205", cliente: "Sônia Almeida", item: "Carregador Turbo 33W", tipo: "Venda", servicoEm: "2026-02-10", venceEm: "2026-08-10" },
  { id: "G-206", cliente: "Igor Menezes", item: "Placa (microsolda) — iPhone XR", tipo: "Reparo", servicoEm: "2026-07-05", venceEm: "2026-10-03" },
];

export const clientes: Cliente[] = [
  { id: "C-01", nome: "Marcelo Andrade", telefone: "(11) 98812-4410", email: "marcelo@email.com", cidade: "São Paulo", ordens: 6, totalGasto: 3240, desde: "2024-03-11" },
  { id: "C-02", nome: "Juliana Prado", telefone: "(11) 99640-2288", email: "juliana@email.com", cidade: "Guarulhos", ordens: 3, totalGasto: 1180, desde: "2025-01-08" },
  { id: "C-03", nome: "Eduardo Nunes", telefone: "(11) 97701-8877", email: "eduardo@email.com", cidade: "São Paulo", ordens: 2, totalGasto: 640, desde: "2025-06-20" },
  { id: "C-04", nome: "Camila Rezende", telefone: "(11) 98220-3311", email: "camila@email.com", cidade: "Osasco", ordens: 5, totalGasto: 2860, desde: "2024-08-02" },
  { id: "C-05", nome: "Thiago Barreto", telefone: "(11) 96633-1122", email: "thiago@email.com", cidade: "São Paulo", ordens: 1, totalGasto: 280, desde: "2026-07-29" },
  { id: "C-06", nome: "Fernanda Dias", telefone: "(11) 98455-9090", email: "fernanda@email.com", cidade: "Santo André", ordens: 4, totalGasto: 2140, desde: "2025-02-14" },
];

export const tecnicos: Tecnico[] = [
  { id: "TEC-01", nome: "Rafael Lima", especialidade: "Microsolda e placa", ordensAtivas: 4, concluidas: 218, comissao: 15 },
  { id: "TEC-02", nome: "Bruna Costa", especialidade: "Telas, baterias e software", ordensAtivas: 3, concluidas: 174, comissao: 12 },
  { id: "TEC-03", nome: "Igor Sampaio", especialidade: "Notebooks e tablets", ordensAtivas: 1, concluidas: 96, comissao: 12 },
];

export const fornecedores: Fornecedor[] = [
  { id: "F-01", nome: "TelaMax Distribuidora", contato: "(11) 3344-8890", categoria: "Telas e displays", prazo: "2 a 3 dias úteis" },
  { id: "F-02", nome: "PowerCell Baterias", contato: "(11) 3277-1120", categoria: "Baterias", prazo: "1 dia útil" },
  { id: "F-03", nome: "AcessoShop Atacado", contato: "(11) 3900-5510", categoria: "Acessórios", prazo: "5 dias úteis" },
  { id: "F-04", nome: "ChipParts Componentes", contato: "(11) 3812-7744", categoria: "Componentes / CI", prazo: "7 dias úteis" },
];

export const faturamentoMensal = [
  { mes: "Fev", reparos: 12400, vendas: 5200, despesas: 7100 },
  { mes: "Mar", reparos: 14100, vendas: 6100, despesas: 7400 },
  { mes: "Abr", reparos: 13200, vendas: 7300, despesas: 6900 },
  { mes: "Mai", reparos: 16800, vendas: 8100, despesas: 8200 },
  { mes: "Jun", reparos: 18450, vendas: 9400, despesas: 8600 },
  { mes: "Jul", reparos: 21300, vendas: 11250, despesas: 9100 },
];

export const servicosMaisVendidos = [
  { nome: "Troca de tela", qtd: 48 },
  { nome: "Troca de bateria", qtd: 33 },
  { nome: "Conector de carga", qtd: 21 },
  { nome: "Microsolda / placa", qtd: 14 },
  { nome: "Câmera", qtd: 11 },
];

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export const brlExato = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const dataBr = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR");

export const HOJE = new Date("2026-07-31T12:00:00");

export const diasRestantes = (iso: string) =>
  Math.round((new Date(iso + "T12:00:00").getTime() - HOJE.getTime()) / 86400000);

export const totalOrcamento = (o: Orcamento) => {
  const valor = o.servicos.reduce((s, x) => s + x.valor, 0);
  const custo = o.servicos.reduce((s, x) => s + x.custo, 0);
  return { valor, custo, lucro: valor - custo };
};

export const loja = {
  nome: "TechCare Assistência Técnica",
  razao: "TechCare Serviços em Eletrônicos LTDA",
  cnpj: "38.442.109/0001-77",
  telefone: "(11) 3344-1200",
  whatsapp: "(11) 98812-0099",
  email: "contato@techcare.com.br",
  endereco: "Av. Paulista, 1420 — Loja 08, São Paulo/SP",
  horario: "Seg a Sex 09h–19h · Sáb 09h–14h",
  instagram: "@techcare.assistencia",
  site: "techcare.com.br",
};
