import { jsPDF } from "jspdf";
import { calcularLucro, ehAReceber, valorAbs } from "./financas";
import { brlExato, dataBr } from "./format";
import { chaveServico, saldoOrdem, totalOrcamento } from "./db";
import type {
  Cliente,
  Garantia,
  Orcamento,
  Ordem,
  PerfilLoja,
  Produto,
  Transacao,
  Venda,
} from "./db";

export type PeriodoRelatorio = "diario" | "15" | "30";

export const ROTULO_PERIODO: Record<PeriodoRelatorio, string> = {
  diario: "Hoje (diário)",
  "15": "Últimos 15 dias",
  "30": "Últimos 30 dias",
};

/** Intervalo (ISO yyyy-mm-dd) correspondente ao período escolhido. */
export function intervalo(periodo: PeriodoRelatorio) {
  const fim = new Date();
  const inicio = new Date();
  if (periodo === "15") inicio.setDate(inicio.getDate() - 14);
  if (periodo === "30") inicio.setDate(inicio.getDate() - 29);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { inicio: iso(inicio), fim: iso(fim) };
}

const dentro = (data: string | null | undefined, i: string, f: string) => {
  const d = (data ?? "").slice(0, 10);
  return !!d && d >= i && d <= f;
};

export interface DadosRelatorio {
  ordens: Ordem[];
  orcamentos: Orcamento[];
  vendas: Venda[];
  transacoes: Transacao[];
  garantias: Garantia[];
  clientes: Cliente[];
  produtos: Produto[];
}

/**
 * Relatório completo do período: consolida ordens de serviço, orçamentos,
 * vendas, financeiro, garantias, clientes e estoque em um único documento.
 */
export function pdfRelatorioCompleto(
  periodo: PeriodoRelatorio,
  dados: DadosRelatorio,
  loja: PerfilLoja | null,
) {
  const { inicio, fim } = intervalo(periodo);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const M = 44;
  const L = 595 - M * 2;
  let y = 0;

  const cabecalho = () => {
    doc.setFillColor(24, 26, 43);
    doc.rect(0, 0, 595, 78, "F");
    doc.setTextColor(255, 255, 255).setFont("helvetica", "bold").setFontSize(15);
    doc.text(loja?.nome || "Assistência Técnica", M, 34);
    doc.setFont("helvetica", "normal").setFontSize(9);
    doc.text(
      [loja?.telefone, loja?.whatsapp, loja?.email].filter(Boolean).join("  ·  ") ||
        "Relatório gerencial",
      M,
      52,
    );
    doc.setTextColor(20, 20, 20);
    y = 104;
  };

  const espaco = (altura: number) => {
    if (y + altura > 800) {
      doc.addPage();
      cabecalho();
    }
  };

  const titulo = (texto: string) => {
    espaco(48);
    y += 8;
    doc.setFont("helvetica", "bold").setFontSize(12.5).setTextColor(24, 26, 43);
    doc.text(texto, M, y);
    y += 8;
    doc.setDrawColor(215, 215, 215);
    doc.line(M, y, M + L, y);
    y += 16;
    doc.setTextColor(20, 20, 20);
  };

  const paragrafo = (texto: string) => {
    doc.setFont("helvetica", "normal").setFontSize(9.5).setTextColor(80, 80, 80);
    const partes = doc.splitTextToSize(texto, L) as string[];
    espaco(partes.length * 12 + 8);
    doc.text(partes, M, y);
    y += partes.length * 12 + 6;
    doc.setTextColor(20, 20, 20);
  };

  const linha = (esquerda: string, direita: string, negrito = false) => {
    espaco(18);
    doc.setFont("helvetica", negrito ? "bold" : "normal").setFontSize(10);
    doc.text(doc.splitTextToSize(esquerda, L - 130)[0] ?? "", M, y);
    doc.text(direita, M + L, y, { align: "right" });
    y += 16;
  };

  const tabela = (colunas: string[], linhas: string[][]) => {
    if (!linhas.length) {
      paragrafo("Nenhum registro neste período.");
      return;
    }
    const largura = L / colunas.length;
    espaco(30);
    doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(120, 120, 120);
    colunas.forEach((c, i) => doc.text(c.toUpperCase(), M + i * largura, y));
    y += 12;
    doc.setTextColor(20, 20, 20).setFont("helvetica", "normal").setFontSize(9);
    linhas.forEach((l) => {
      espaco(16);
      l.forEach((celula, i) => {
        const texto = (doc.splitTextToSize(celula || "—", largura - 8) as string[])[0] ?? "";
        doc.text(texto, M + i * largura, y);
      });
      y += 14;
    });
    y += 6;
  };

  // ---------- filtros do período ----------
  const ordens = dados.ordens.filter((o) => dentro(o.entrada, inicio, fim));
  const orcamentos = dados.orcamentos.filter((o) => dentro(o.created_at, inicio, fim));
  const vendas = dados.vendas.filter((v) => dentro(v.data, inicio, fim));
  const transacoes = dados.transacoes.filter((t) => dentro(t.data, inicio, fim));
  const garantias = dados.garantias.filter(
    (g) => dentro(g.servico_em, inicio, fim) || dentro(g.vence_em, inicio, fim),
  );
  const clientes = dados.clientes.filter((c) => dentro(c.created_at, inicio, fim));

  const receitaOs = ordens
    .filter((o) => o.status !== "Interrompido")
    .reduce((s, o) => s + Number(o.valor), 0);
  const receitaVendas = vendas.reduce((s, v) => s + Number(v.total), 0);
  const calc = calcularLucro((d) => dentro(d, inicio, fim), dados);
  const custoOs = calc.custoVendas;
  const entradas = calc.receitas;
  const despesas = calc.despesas;
  const aReceber =
    transacoes.filter(ehAReceber).reduce((s, t) => s + valorAbs(t), 0) +
    ordens.reduce((s, o) => s + saldoOrdem(o), 0);
  const receita = calc.receitas;
  const lucro = calc.lucro;

  cabecalho();
  doc.setFont("helvetica", "bold").setFontSize(17);
  doc.text("Relatório Completo da Loja", M, y);
  y += 20;
  paragrafo(
    `Período analisado: ${ROTULO_PERIODO[periodo]} (${dataBr(inicio)} a ${dataBr(fim)}). ` +
      `Este documento consolida tudo o que aconteceu na loja no período: ordens de serviço, orçamentos, ` +
      `vendas de produtos, movimentações financeiras, garantias, novos clientes e situação do estoque.`,
  );

  titulo("1. Resumo executivo");
  paragrafo(
    `No período foram abertas ${ordens.length} ordens de serviço, criados ${orcamentos.length} orçamentos e ` +
      `registradas ${vendas.length} vendas de produtos. A receita total somou ${brlExato(receita)}, com ` +
      `${brlExato(custoOs)} de custo dos produtos vendidos e ${brlExato(despesas)} de despesas (incluindo ${brlExato(calc.custoOs)} em peças dos reparos), ` +
      `resultando em um lucro estimado de ${brlExato(lucro)}.`,
  );
  linha("Receita de reparos (ordens de serviço)", brlExato(receitaOs));
  linha("Receita de vendas de produtos", brlExato(receitaVendas));
  linha("Entradas confirmadas no financeiro", brlExato(entradas));
  linha("Custo dos produtos vendidos", `- ${brlExato(custoOs)}`);
  linha("Despesas da loja", `- ${brlExato(calc.despesasLoja)}`);
  linha("Despesas com peças dos reparos", `- ${brlExato(calc.custoOs)}`);
  linha("Valores ainda a receber", brlExato(aReceber));
  linha("Lucro estimado do período", brlExato(lucro), true);
  linha(
    "Margem de lucro",
    receita ? `${Math.round((lucro / receita) * 100)}%` : "0%",
    true,
  );

  titulo("2. Ordens de serviço do período");
  paragrafo(
    `Relação de todos os aparelhos que entraram na assistência entre ${dataBr(inicio)} e ${dataBr(fim)}, ` +
      `com cliente, situação atual, técnico responsável e valor cobrado.`,
  );
  tabela(
    ["Nº / Data", "Cliente", "Aparelho", "Status", "Valor"],
    ordens.map((o) => [
      `${o.numero} · ${dataBr(o.entrada)}`,
      o.cliente_nome,
      o.aparelho,
      `${o.status}${o.pago ? " (pago)" : ""}`,
      brlExato(Number(o.valor)),
    ]),
  );

  titulo("3. Orçamentos do período");
  paragrafo(
    "Orçamentos emitidos, com o valor proposto e a resposta do cliente. Orçamentos aprovados viram ordem de serviço.",
  );
  tabela(
    ["Nº", "Cliente", "Aparelho", "Status", "Valor"],
    orcamentos.map((o) => [
      o.numero,
      o.cliente_nome,
      o.aparelho,
      o.status,
      brlExato(totalOrcamento(o).valor),
    ]),
  );

  titulo("4. Vendas de produtos");
  paragrafo("Todas as vendas de aparelhos e acessórios registradas no período, com forma de pagamento.");
  tabela(
    ["Data", "Produto", "Cliente", "Qtd / Pgto", "Total"],
    vendas.map((v) => [
      dataBr(v.data),
      v.produto_nome,
      v.cliente_nome || "Consumidor",
      `${v.quantidade}x · ${v.pagamento}`,
      brlExato(Number(v.total)),
    ]),
  );

  titulo("5. Movimentações financeiras");
  paragrafo(
    "Lançamentos de caixa do período: entradas de reparos e vendas, despesas fixas e valores pendentes.",
  );
  tabela(
    ["Data", "Descrição", "Categoria", "Situação", "Valor"],
    transacoes.map((t) => [
      dataBr(t.data),
      t.descricao,
      t.categoria,
      `${t.status} · ${t.pagamento}`,
      brlExato(Number(t.valor)),
    ]),
  );

  titulo("6. Garantias");
  paragrafo(
    "Garantias emitidas ou com vencimento dentro do período, para acompanhamento de retornos e reclamações.",
  );
  tabela(
    ["Cliente", "Item", "Tipo", "Serviço em", "Vence em"],
    garantias.map((g) => [
      g.cliente_nome,
      g.item,
      g.tipo,
      dataBr(g.servico_em),
      dataBr(g.vence_em),
    ]),
  );

  titulo("7. Serviços mais realizados");
  const contagem = new Map<string, { rotulo: string; qtd: number; valor: number }>();
  const somarServico = (nome: string, valor: number) => {
    const rotulo = (nome || "").replace(/\s+/g, " ").trim() || "Serviço não descrito";
    const chave = chaveServico(rotulo) || "servico-nao-descrito";
    const atual = contagem.get(chave) ?? { rotulo, qtd: 0, valor: 0 };
    contagem.set(chave, { rotulo: atual.rotulo, qtd: atual.qtd + 1, valor: atual.valor + valor });
  };
  ordens.forEach((o) => somarServico(o.problema, Number(o.valor)));
  orcamentos.forEach((o) =>
    (Array.isArray(o.servicos) ? o.servicos : []).forEach((s) =>
      somarServico(s.descricao, Number(s.valor || 0)),
    ),
  );
  tabela(
    ["Serviço", "Quantidade", "Receita gerada"],
    [...contagem.values()]
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 15)
      .map((d) => [d.rotulo, `${d.qtd}x`, brlExato(d.valor)]),
  );

  titulo("8. Novos clientes e estoque");
  paragrafo(
    `${clientes.length} clientes novos foram cadastrados no período. Situação atual do estoque: ` +
      `${dados.produtos.reduce((s, p) => s + Number(p.estoque), 0)} unidades em ${dados.produtos.length} itens, ` +
      `sendo ${dados.produtos.filter((p) => Number(p.estoque) <= Number(p.estoque_minimo)).length} abaixo do estoque mínimo.`,
  );
  tabela(
    ["Cliente novo", "Telefone", "Cidade", "Cadastro"],
    clientes.map((c) => [c.nome, c.telefone, c.cidade, dataBr(c.created_at?.slice(0, 10))]),
  );

  const itensBaixos = dados.produtos.filter(
    (p) => Number(p.estoque) <= Number(p.estoque_minimo),
  );
  if (itensBaixos.length) {
    tabela(
      ["Item para repor", "Tipo", "Estoque", "Mínimo"],
      itensBaixos.map((p) => [
        p.nome,
        p.tipo === "Acessórios" ? `Acessório · ${p.subtipo || "Outros"}` : "Aparelho",
        String(p.estoque),
        String(p.estoque_minimo),
      ]),
    );
  }

  espaco(40);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(150, 150, 150);
  doc.text(
    `Relatório gerado automaticamente em ${new Date().toLocaleString("pt-BR")} pelo painel da loja.`,
    M,
    Math.min(y + 14, 812),
  );

  doc.save(`relatorio-completo-${periodo}-${fim}.pdf`);
}
