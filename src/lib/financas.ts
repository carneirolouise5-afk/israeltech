import type { Ordem, Produto, Transacao, Venda } from "@/lib/db";

/** Despesa é identificada pela categoria OU por valor negativo (lançamentos antigos). */
export const ehDespesa = (t: Pick<Transacao, "categoria" | "valor">) =>
  t.categoria === "Despesas fixas" || Number(t.valor) < 0;

/** Valor sempre positivo — o sinal é decidido pela categoria, nunca pelo número digitado. */
export const valorAbs = (t: Pick<Transacao, "valor">) => Math.abs(Number(t.valor) || 0);

/** Receita = entrada confirmada (dinheiro que realmente entrou). */
export const ehReceitaConfirmada = (t: Transacao) => !ehDespesa(t) && t.status === "Concluído";

/** Pendência a receber (nunca inclui despesas). */
export const ehAReceber = (t: Transacao) => !ehDespesa(t) && t.status === "Pendente";

export interface ResumoLucro {
  receitas: number;
  receitasPorCategoria: { categoria: string; valor: number; qtd: number }[];
  custoVendas: number;
  itensVenda: { nome: string; qtd: number; receita: number; custo: number }[];
  custoOs: number;
  ordensComCusto: { numero: string; aparelho: string; valor: number; custo: number }[];
  despesas: number;
  despesasLoja: number;
  despesasLista: { descricao: string; valor: number; status: string }[];
  lucroBruto: number;
  lucro: number;
  margem: number;
  aReceber: number;
}

/**
 * Lucro de um período (regime de caixa):
 * receitas confirmadas − custo dos produtos vendidos − despesas (despesas da loja + peças das OS).
 * Cada real é contado uma única vez: receitas vêm só do Financeiro (vendas e pagamentos
 * de OS já geram lançamento lá), custos vêm do cadastro do produto/OS.
 */
export function calcularLucro(
  dentro: (data: string) => boolean,
  dados: { transacoes: Transacao[]; vendas: Venda[]; produtos: Produto[]; ordens: Ordem[] },
): ResumoLucro {
  const tx = dados.transacoes.filter((t) => dentro(t.data));
  const receitasTx = tx.filter(ehReceitaConfirmada);
  const receitas = receitasTx.reduce((s, t) => s + valorAbs(t), 0);
  const porCat = new Map<string, { categoria: string; valor: number; qtd: number }>();
  receitasTx.forEach((t) => {
    const c = porCat.get(t.categoria) ?? { categoria: t.categoria, valor: 0, qtd: 0 };
    c.valor += valorAbs(t);
    c.qtd += 1;
    porCat.set(t.categoria, c);
  });

  const custoProduto = new Map(dados.produtos.map((p) => [p.id, Number(p.custo) || 0]));
  const itens = new Map<string, { nome: string; qtd: number; receita: number; custo: number }>();
  dados.vendas
    .filter((v) => dentro(v.data))
    .forEach((v) => {
      const unit = v.produto_id ? (custoProduto.get(v.produto_id) ?? 0) : 0;
      const chave = v.produto_nome || "Produto";
      const it = itens.get(chave) ?? { nome: chave, qtd: 0, receita: 0, custo: 0 };
      it.qtd += Number(v.quantidade) || 0;
      it.receita += Number(v.total) || 0;
      it.custo += unit * (Number(v.quantidade) || 0);
      itens.set(chave, it);
    });
  const itensVenda = [...itens.values()].sort((a, b) => b.receita - a.receita);
  const custoVendas = itensVenda.reduce((s, i) => s + i.custo, 0);

  const ordensComCusto = dados.ordens
    .filter((o) => o.status !== "Interrompido" && dentro(o.entrada) && Number(o.custo) > 0)
    .map((o) => ({ numero: o.numero, aparelho: o.aparelho, valor: Number(o.valor), custo: Number(o.custo) }));
  const custoOs = ordensComCusto.reduce((s, o) => s + o.custo, 0);

  const despesasTx = tx.filter(ehDespesa);
  const despesasLoja = despesasTx.reduce((s, t) => s + valorAbs(t), 0);
  // Regra da loja: custo de peças das OS SEMPRE entra como despesa.
  const despesas = despesasLoja + custoOs;

  const lucroBruto = receitas - custoVendas;
  const lucro = lucroBruto - despesas;
  return {
    receitas,
    receitasPorCategoria: [...porCat.values()].sort((a, b) => b.valor - a.valor),
    custoVendas,
    itensVenda,
    custoOs,
    ordensComCusto,
    despesas,
    despesasLoja,
    despesasLista: despesasTx
      .map((t) => ({ descricao: t.descricao, valor: valorAbs(t), status: t.status }))
      .sort((a, b) => b.valor - a.valor),
    lucroBruto,
    lucro,
    margem: receitas ? Math.round((lucro / receitas) * 100) : 0,
    aReceber: tx.filter(ehAReceber).reduce((s, t) => s + valorAbs(t), 0),
  };
}
