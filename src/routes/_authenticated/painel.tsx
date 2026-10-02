import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  PackageX,
  ShieldAlert,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Botao, Carregando, Chip, Painel, Vazio } from "@/components/app/ui-kit";
import {
  saldoOrdem,
  useLista,
  type Garantia,
  type Ordem,
  type Orcamento,
  type Produto,
  type Transacao,
} from "@/lib/db";
import { brl, dataBr, diasRestantes } from "@/lib/format";
import { ehDespesa, ehReceitaConfirmada, valorAbs } from "@/lib/financas";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Painel Principal · Gestão da Assistência Técnica" },
      {
        name: "description",
        content:
          "Visão geral da sua assistência: ordens em andamento, faturamento, alertas de estoque e garantias a vencer.",
      },
      { property: "og:title", content: "Painel Principal da Assistência Técnica" },
      {
        property: "og:description",
        content: "Indicadores em tempo real de ordens, orçamentos, caixa e estoque.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PainelPage,
});

function PainelPage() {
  const ordens = useLista<Ordem>("ordens", "entrada");
  const orcamentos = useLista<Orcamento>("orcamentos");
  const produtos = useLista<Produto>("produtos", "nome", true);
  const transacoes = useLista<Transacao>("transacoes", "data");
  const garantias = useLista<Garantia>("garantias", "vence_em", true);

  if (ordens.isLoading || transacoes.isLoading) return <Carregando />;

  const listaOrdens = ordens.data ?? [];
  const listaTransacoes = transacoes.data ?? [];
  const abertas = listaOrdens.filter((o) => o.status !== "Entregue");
  const prontas = listaOrdens.filter((o) => o.status === "Pronto");
  const atrasadas = abertas.filter((o) => o.previsao && diasRestantes(o.previsao) < 0);
  const receber = listaOrdens.filter((o) => saldoOrdem(o) > 0);
  const entradas = listaTransacoes.filter(ehReceitaConfirmada);
  const saidas = listaTransacoes.filter(ehDespesa);
  const faturamento = entradas.reduce((s, t) => s + valorAbs(t), 0);
  const despesas = saidas.reduce((s, t) => s + valorAbs(t), 0);
  const estoqueBaixo = (produtos.data ?? []).filter((p) => p.estoque <= p.estoque_minimo);
  const garantiasVencendo = (garantias.data ?? []).filter((g) => {
    const d = diasRestantes(g.vence_em);
    return d >= 0 && d <= 15;
  });
  const pendentes = (orcamentos.data ?? []).filter(
    (o) => o.status === "Pendente" || o.status === "Enviado",
  );

  const porMes = new Map<string, { mes: string; entradas: number; saidas: number }>();
  listaTransacoes.forEach((t) => {
    const chave = (t.data || "").slice(0, 7);
    if (!chave) return;
    const atual = porMes.get(chave) ?? { mes: chave, entradas: 0, saidas: 0 };
    if (ehDespesa(t)) atual.saidas += valorAbs(t);
    else if (ehReceitaConfirmada(t)) atual.entradas += valorAbs(t);
    porMes.set(chave, atual);
  });
  const grafico = [...porMes.values()]
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .slice(-6)
    .map((g) => ({
      ...g,
      mes: new Date(g.mes + "-02T12:00:00").toLocaleDateString("pt-BR", { month: "short" }),
    }));

  const indicadores = [
    {
      titulo: "Ordens em andamento",
      valor: String(abertas.length),
      detalhe: `${prontas.length} prontas para retirada`,
      icone: Wrench,
      to: "/ordens" as const,
    },
    {
      titulo: "Faturamento recebido",
      valor: brl(faturamento),
      detalhe: `${brl(despesas)} em despesas`,
      icone: TrendingUp,
      to: "/financeiro" as const,
    },
    {
      titulo: "A receber",
      valor: brl(receber.reduce((s, o) => s + saldoOrdem(o), 0)),
      detalhe: `${receber.length} ordens com saldo devedor`,
      icone: Wallet,
      to: "/financeiro" as const,
    },
    {
      titulo: "Orçamentos aguardando",
      valor: String(pendentes.length),
      detalhe: "pendentes ou enviados ao cliente",
      icone: Clock,
      to: "/orcamentos" as const,
    },
  ];

  const alertas = [
    ...atrasadas.map((o) => ({
      icone: AlertTriangle,
      tom: "erro",
      texto: `${o.numero} — ${o.aparelho} está atrasada (previsão ${dataBr(o.previsao)})`,
      to: "/ordens" as const,
    })),
    ...estoqueBaixo.map((p) => ({
      icone: PackageX,
      tom: "alerta",
      texto: `${p.nome} com ${p.estoque} un. (mínimo ${p.estoque_minimo})`,
      to: "/vendas" as const,
    })),
    ...garantiasVencendo.map((g) => ({
      icone: ShieldAlert,
      tom: "alerta",
      texto: `Garantia de ${g.cliente_nome} vence em ${diasRestantes(g.vence_em)} dia(s)`,
      to: "/garantias" as const,
    })),
  ];

  const vazio = listaOrdens.length === 0 && listaTransacoes.length === 0;

  return (
    <>
      <PageHeader
        titulo="Painel Principal"
        descricao="Resumo em tempo real da operação da sua loja, sempre com os seus dados."
        acoes={
          <Link to="/ordens">
            <Botao>
              <Wrench className="size-4" /> Nova ordem de serviço
            </Botao>
          </Link>
        }
      />

      {vazio ? (
        <Vazio
          titulo="Seu painel está pronto para receber os primeiros dados"
          descricao="Cadastre um cliente, abra uma ordem de serviço ou registre uma venda. Os indicadores, gráficos e alertas aparecem automaticamente aqui."
          acao={
            <Link to="/cadastros">
              <Botao>Começar pelos cadastros</Botao>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {indicadores.map(({ titulo, valor, detalhe, icone: Icone, to }) => (
              <Link
                key={titulo}
                to={to}
                className="animate-rise rounded-2xl border border-border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-pop"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/12 text-primary">
                    <Icone className="size-5" />
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                </div>
                <p className="mt-4 font-display text-2xl font-bold">{valor}</p>
                <p className="text-sm font-semibold">{titulo}</p>
                <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p>
              </Link>
            ))}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Painel titulo="Entradas e saídas por mês" className="lg:col-span-2">
              {grafico.length ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={grafico}>
                      <defs>
                        <linearGradient id="gEnt" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="mes" stroke="var(--muted-foreground)" fontSize={12} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} width={70} />
                      <Tooltip
                        formatter={(v: number) => brl(Number(v))}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid var(--border)",
                          background: "var(--popover)",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="entradas"
                        name="Entradas"
                        stroke="var(--primary)"
                        fill="url(#gEnt)"
                        strokeWidth={2.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="saidas"
                        name="Saídas"
                        stroke="var(--destructive)"
                        fill="transparent"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Registre lançamentos no Financeiro para ver o gráfico.
                </p>
              )}
            </Painel>

            <Painel titulo={`Alertas (${alertas.length})`}>
              {alertas.length ? (
                <ul className="space-y-2">
                  {alertas.slice(0, 8).map((a, i) => (
                    <Link
                      key={i}
                      to={a.to}
                      className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm transition-colors hover:bg-accent"
                    >
                      <a.icone
                        className={
                          a.tom === "erro" ? "mt-0.5 size-4 text-destructive" : "mt-0.5 size-4 text-warning"
                        }
                      />
                      <span className="text-muted-foreground">{a.texto}</span>
                    </Link>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum alerta no momento. Tudo em ordem!
                </p>
              )}
            </Painel>
          </div>

          <Painel
            titulo="Ordens mais recentes"
            className="mt-4"
            acao={
              <Link to="/ordens" className="text-xs font-semibold text-primary hover:underline">
                Ver mesa de reparo
              </Link>
            }
          >
            {listaOrdens.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="pb-2 pr-3 font-semibold">OS</th>
                      <th className="pb-2 pr-3 font-semibold">Cliente</th>
                      <th className="pb-2 pr-3 font-semibold">Aparelho</th>
                      <th className="pb-2 pr-3 font-semibold">Status</th>
                      <th className="pb-2 pr-3 font-semibold">Previsão</th>
                      <th className="pb-2 text-right font-semibold">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listaOrdens.slice(0, 6).map((o) => (
                      <tr key={o.id} className="border-b border-border last:border-0">
                        <td className="py-3 pr-3 font-semibold">{o.numero}</td>
                        <td className="py-3 pr-3">{o.cliente_nome}</td>
                        <td className="py-3 pr-3 text-muted-foreground">{o.aparelho}</td>
                        <td className="py-3 pr-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="py-3 pr-3 text-muted-foreground">{dataBr(o.previsao)}</td>
                        <td className="py-3 text-right font-semibold">{brl(Number(o.valor))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nenhuma ordem cadastrada ainda.
              </p>
            )}
          </Painel>

          {estoqueBaixo.length > 0 && (
            <Painel titulo="Reposição de estoque sugerida" className="mt-4">
              <div className="flex flex-wrap gap-2">
                {estoqueBaixo.map((p) => (
                  <Chip key={p.id} tom="alerta">
                    {p.nome} · {p.estoque}/{p.estoque_minimo}
                  </Chip>
                ))}
              </div>
            </Painel>
          )}
        </>
      )}
    </>
  );
}
