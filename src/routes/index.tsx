import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Copy,
  Eye,
  FileDown,
  MessageCircle,
  PackageCheck,
  Printer,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  brl,
  brlExato,
  clientes,
  dataBr,
  faturamentoMensal,
  ordens,
  produtos,
  servicosMaisVendidos,
} from "@/lib/data";

export const Route = createFileRoute("/")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "Painel Principal · TechCare Assistência Técnica" },
      {
        name: "description",
        content:
          "Dashboard de gestão para assistência técnica: ordens de serviço, orçamentos, vendas, financeiro e garantias em um só painel.",
      },
      { property: "og:title", content: "Painel Principal · TechCare Assistência Técnica" },
      {
        property: "og:description",
        content:
          "Indicadores em tempo real da assistência técnica: reparos na bancada, entregas do dia, lucro e aparelhos aguardando retirada.",
      },
    ],
  }),
});

const emReparo = ordens.filter((o) => o.status === "Em Reparo");
const prontos = ordens.filter((o) => o.status === "Pronto");
const entregasHoje = ordens.filter((o) => o.previsao === "2026-07-31" && o.status !== "Entregue");
const lucroTotal = ordens.reduce((s, o) => s + (o.valor - o.custo), 0);
const concluidas = ordens.filter((o) => ["Pronto", "Entregue"].includes(o.status));
const pagas = ordens.filter((o) => o.pago);

type Monitor = null | "clientes" | "servicos" | "lucro" | "entregas" | "reparo" | "retirada";

function Dashboard() {
  const [monitor, setMonitor] = useState<Monitor>(null);
  const [aviso, setAviso] = useState<null | (typeof ordens)[number]>(null);
  const [previa, setPrevia] = useState(false);

  return (
    <>
      <PageHeader
        titulo="Painel Principal"
        descricao="Tudo o que acontece na sua assistência em poucos segundos — indicadores clicáveis com monitoramento completo."
        acoes={
          <>
            <Button variant="outline" asChild>
              <Link to="/orcamentos">Novo orçamento</Link>
            </Button>
            <Button asChild>
              <Link to="/ordens">
                Nova ordem de serviço <ArrowRight className="size-4" />
              </Link>
            </Button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Clientes"
          value={252}
          hint="Clientes ativos na base"
          variacao={12}
          icon={<Users className="size-5" />}
          tone="brand"
          onClick={() => setMonitor("clientes")}
        />
        <StatCard
          label="Serviço Total"
          value={ordens.length + 34}
          hint="Ordens abertas no período"
          variacao={8}
          icon={<Wrench className="size-5" />}
          tone="info"
          delay={60}
          onClick={() => setMonitor("servicos")}
        />
        <StatCard
          label="Lucro Total"
          value={lucroTotal + 12480}
          format={brl}
          hint="Lucro líquido consolidado"
          variacao={17}
          icon={<Wallet className="size-5" />}
          tone="success"
          delay={120}
          onClick={() => setMonitor("lucro")}
        />
        <StatCard
          label="Entregas do Dia"
          value={entregasHoje.length}
          hint="Agendadas para hoje"
          icon={<CalendarClock className="size-5" />}
          tone="warning"
          delay={180}
          alerta
          onClick={() => setMonitor("entregas")}
        />
        <StatCard
          label="Em Reparo"
          value={emReparo.length}
          hint="Na bancada agora"
          icon={<Wrench className="size-5" />}
          tone="brand"
          delay={240}
          onClick={() => setMonitor("reparo")}
        />
        <StatCard
          label="Aguardando Retirada"
          value={prontos.length}
          hint="Prontos, cliente ainda não buscou"
          icon={<PackageCheck className="size-5" />}
          tone="success"
          delay={300}
          onClick={() => setMonitor("retirada")}
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="surface-card animate-rise p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Faturamento dos últimos 6 meses</h2>
              <p className="text-sm text-muted-foreground">Reparos, vendas de loja e despesas</p>
            </div>
            <StatusBadge status="Concluído" className="hidden sm:inline-flex" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={faturamentoMensal}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `${v / 1000}k`}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--popover-foreground)",
                  }}
                  formatter={(v: number) => brlExato(v)}
                />
                <Area
                  type="monotone"
                  dataKey="reparos"
                  name="Reparos"
                  stroke="var(--primary)"
                  fill="url(#g1)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="vendas"
                  name="Vendas"
                  stroke="var(--chart-2)"
                  fill="url(#g2)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <div className="surface-card animate-rise p-5">
            <h2 className="font-display text-lg font-bold">Serviços mais realizados</h2>
            <div className="mt-4 space-y-3">
              {servicosMaisVendidos.map((s) => (
                <div key={s.nome}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{s.nome}</span>
                    <span className="tabular-nums text-muted-foreground">{s.qtd}</span>
                  </div>
                  <Progress value={(s.qtd / 48) * 100} className="h-2" />
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card animate-alert border-warning/40 p-5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-warning-foreground" />
              <h2 className="font-display text-base font-bold">Alertas importantes</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {entregasHoje.slice(0, 2).map((o) => (
                <li key={o.id}>
                  <span className="font-semibold text-foreground">{o.id}</span> — entrega agendada
                  para hoje ({o.cliente})
                </li>
              ))}
              {produtos
                .filter((p) => p.estoque <= p.estoqueMinimo)
                .map((p) => (
                  <li key={p.id}>
                    <span className="font-semibold text-foreground">{p.nome}</span> — estoque abaixo
                    do mínimo ({p.estoque}/{p.estoqueMinimo})
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Mesa de reparo resumida */}
      <section className="surface-card animate-rise mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-5">
          <div>
            <h2 className="font-display text-lg font-bold">Mesa de Reparo</h2>
            <p className="text-sm text-muted-foreground">
              Ordens em andamento — altere o status e o sistema avisa o cliente automaticamente
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/ordens">Ver todas</Link>
          </Button>
        </div>
        <ul className="divide-y divide-border">
          {ordens.slice(0, 5).map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-3 p-4 transition-colors hover:bg-muted/50">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {o.cliente} <span className="text-muted-foreground">· {o.id}</span>
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {o.aparelho} — {o.problema}
                </p>
              </div>
              <StatusBadge status={o.prioridade} />
              <StatusBadge status={o.status} />
              <p className="w-24 text-right font-semibold tabular-nums">{brl(o.valor)}</p>
              <Button size="sm" variant="secondary" onClick={() => setAviso(o)}>
                Avisar cliente
              </Button>
            </li>
          ))}
        </ul>
      </section>

      {/* Monitoramento completo */}
      <Dialog open={monitor !== null} onOpenChange={(v) => !v && setMonitor(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Monitoramento Completo</DialogTitle>
            <DialogDescription>
              Detalhamento do indicador selecionado, com o que já foi concluído e o que já foi pago.
            </DialogDescription>
          </DialogHeader>

          {monitor === "clientes" && (
            <ul className="divide-y divide-border">
              {clientes.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="font-semibold">{c.nome}</span>
                    <span className="block text-muted-foreground">
                      {c.telefone} · {c.ordens} ordens · cliente desde {dataBr(c.desde)}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{brl(c.totalGasto)}</span>
                </li>
              ))}
            </ul>
          )}

          {monitor === "servicos" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border p-3">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Concluído</p>
                  <p className="font-display text-2xl font-bold">{concluidas.length}</p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Pago</p>
                  <p className="font-display text-2xl font-bold">{pagas.length}</p>
                </div>
              </div>
              <ul className="divide-y divide-border">
                {ordens.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="font-semibold">{o.id}</span> — {o.cliente}
                      <span className="block truncate text-muted-foreground">{o.aparelho}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusBadge status={o.status} />
                      {o.pago && <StatusBadge status="Pago" />}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {monitor === "lucro" && (
            <ul className="divide-y divide-border">
              {ordens.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="font-semibold">{o.id}</span> — {o.cliente}
                    <span className="block text-muted-foreground">
                      Cobrado {brl(o.valor)} · custo {brl(o.custo)}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums text-success">
                    {brl(o.valor - o.custo)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {(monitor === "entregas" || monitor === "reparo" || monitor === "retirada") && (
            <ul className="divide-y divide-border">
              {(monitor === "entregas" ? entregasHoje : monitor === "reparo" ? emReparo : prontos).map(
                (o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="font-semibold">{o.cliente}</span>
                      <span className="block text-muted-foreground">
                        {o.aparelho} · previsão {dataBr(o.previsao)} · técnico {o.tecnico}
                      </span>
                    </span>
                    <StatusBadge status={o.status} />
                  </li>
                ),
              )}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      {/* Aviso automático ao cliente */}
      <Dialog
        open={aviso !== null}
        onOpenChange={(v) => {
          if (!v) {
            setAviso(null);
            setPrevia(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Mensagem gerada automaticamente</DialogTitle>
            <DialogDescription>
              Status alterado para “Pronto” — o sistema montou a mensagem com nome, valor e link de
              acompanhamento.
            </DialogDescription>
          </DialogHeader>

          {aviso && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/60 p-4 text-sm leading-relaxed whitespace-pre-line">
                {`Olá ${aviso.cliente}! Seu ${aviso.aparelho} está pronto para retirada 🎉
Valor a pagar: ${brlExato(aviso.valor)}
Acompanhe todos os detalhes: techcare.com.br/os/${aviso.id.toLowerCase()}`}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm">
                  <Copy className="size-4" /> Copiar link
                </Button>
                <Button variant="outline" size="sm">
                  <FileDown className="size-4" /> Gerar PDF
                </Button>
                <Button variant="outline" size="sm">
                  <Printer className="size-4" /> Imprimir
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPrevia((v) => !v)}>
                  <Eye className="size-4" /> Gerar prévia
                </Button>
              </div>

              {previa && (
                <div className="animate-rise rounded-xl border border-border p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Prévia da página de acompanhamento
                  </p>
                  <div className="mt-3 space-y-2 text-sm">
                    <p className="font-display text-base font-bold">{aviso.aparelho}</p>
                    <p className="text-muted-foreground">Problema: {aviso.problema}</p>
                    <p className="text-muted-foreground">Técnico responsável: {aviso.tecnico}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <BadgeCheck className="size-4 text-success" />
                      <span className="font-semibold">Serviço concluído e testado</span>
                    </div>
                    <Progress value={100} className="h-2" />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button variant="ghost" onClick={() => setAviso(null)}>
                  Cancelar
                </Button>
                <Button variant="outline">
                  <MessageCircle className="size-4" /> Apenas contatar
                </Button>
                <Button>Apenas avisar cliente</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
