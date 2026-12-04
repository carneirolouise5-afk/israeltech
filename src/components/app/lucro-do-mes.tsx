import { useMemo, useState } from "react";
import { Painel, Selecao } from "@/components/app/ui-kit";
import type { Ordem, Produto, Transacao, Venda } from "@/lib/db";
import { brlExato, hojeIso } from "@/lib/format";
import { calcularLucro } from "@/lib/financas";

const NOMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function LucroDoMes(props: {
  transacoes: Transacao[];
  vendas: Venda[];
  produtos: Produto[];
  ordens: Ordem[];
}) {
  const atual = hojeIso().slice(0, 7);
  const [mes, setMes] = useState(atual);

  const opcoes = useMemo(() => {
    const set = new Set<string>([atual]);
    props.transacoes.forEach((t) => t.data && set.add(t.data.slice(0, 7)));
    props.vendas.forEach((v) => v.data && set.add(v.data.slice(0, 7)));
    return [...set].sort().reverse();
  }, [props.transacoes, props.vendas, atual]);

  const r = useMemo(() => calcularLucro((d) => (d || "").startsWith(mes), props), [mes, props]);
  const anterior = useMemo(() => {
    const a = Number(mes.slice(0, 4));
    const m = Number(mes.slice(5, 7));
    const p = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
    return calcularLucro((d) => (d || "").startsWith(p), props).lucro;
  }, [mes, props]);

  const rotulo = (k: string) => `${NOMES[Number(k.slice(5, 7)) - 1]} de ${k.slice(0, 4)}`;
  const diff = r.lucro - anterior;

  const linhas: [string, number, string][] = [
    ["Dinheiro que entrou (receitas confirmadas)", r.receitas, "text-success"],
    ["(−) Custo dos produtos vendidos", -r.custoVendas, "text-destructive"],
    ["= Lucro bruto", r.lucroBruto, ""],
    ["(−) Despesas da loja", -r.despesasLoja, "text-destructive"],
    ["(−) Despesas com peças usadas nos reparos", -r.custoOs, "text-destructive"],
    ["= Total de despesas", -r.despesas, "text-destructive"],
  ];

  return (
    <div className="space-y-4">
      <Painel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Lucro líquido de {rotulo(mes)}
            </p>
            <p className={`mt-1 font-display text-4xl font-bold tabular-nums ${r.lucro < 0 ? "text-destructive" : "text-success"}`}>
              {brlExato(r.lucro)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Margem de {r.margem}% · {diff >= 0 ? "▲" : "▼"} {brlExato(Math.abs(diff))} em relação ao mês anterior
            </p>
          </div>
          <Selecao value={mes} onChange={(e) => setMes(e.target.value)} className="h-10 w-52">
            {opcoes.map((o) => (
              <option key={o} value={o}>{rotulo(o)}</option>
            ))}
          </Selecao>
        </div>
      </Painel>

      <Painel titulo="Como chegamos nesse lucro">
        <ul className="divide-y divide-border text-sm">
          {linhas.map(([t, v, cor]) => (
            <li key={t} className={`flex justify-between py-2.5 ${t.startsWith("=") ? "font-semibold" : ""}`}>
              <span>{t}</span>
              <span className={`tabular-nums ${cor}`}>{brlExato(v)}</span>
            </li>
          ))}
          <li className="flex justify-between py-3 text-base font-bold">
            <span>= Lucro líquido do mês</span>
            <span className="tabular-nums">{brlExato(r.lucro)}</span>
          </li>
        </ul>
        <p className="mt-3 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
          Cada valor entra uma única vez. As receitas são o que realmente foi recebido no Financeiro
          (vendas registradas e pagamentos de OS já criam esse lançamento sozinhos). Valores ainda não
          pagos ({brlExato(r.aReceber)} em pendências) não contam como lucro até serem recebidos.
        </p>
      </Painel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Painel titulo="De onde veio o dinheiro">
          <Lista vazio="Nenhuma receita no mês." itens={r.receitasPorCategoria.map((c) => [`${c.categoria} (${c.qtd})`, c.valor])} />
        </Painel>
        <Painel titulo="Lucro por produto vendido">
          <Lista
            vazio="Nenhuma venda no mês."
            itens={r.itensVenda.map((i) => [`${i.nome} ×${i.qtd}`, i.receita - i.custo])}
          />
        </Painel>
        <Painel titulo="Para onde foi o dinheiro">
          <Lista
            vazio="Nenhuma despesa no mês."
            itens={[
              ...r.despesasLista.map((d) => [`${d.descricao}${d.status === "Pendente" ? " (a pagar)" : ""}`, d.valor] as [string, number]),
              ...r.ordensComCusto.map((o) => [`Peças ${o.numero} · ${o.aparelho}`, o.custo] as [string, number]),
            ]}
          />
        </Painel>
      </div>
    </div>
  );
}

function Lista({ itens, vazio }: { itens: [string, number][]; vazio: string }) {
  if (!itens.length) return <p className="py-6 text-center text-sm text-muted-foreground">{vazio}</p>;
  return (
    <ul className="space-y-2 text-sm">
      {itens.slice(0, 10).map(([n, v], i) => (
        <li key={i} className="flex justify-between gap-2">
          <span className="truncate text-muted-foreground">{n}</span>
          <span className="shrink-0 font-semibold tabular-nums">{brlExato(v)}</span>
        </li>
      ))}
    </ul>
  );
}
