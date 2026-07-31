import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Download } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { brl, brlExato, faturamentoMensal, ordens, servicosMaisVendidos, tecnicos } from "@/lib/data";

export const Route = createFileRoute("/relatorios")({
  component: Relatorios,
  head: () => ({
    meta: [
      { title: "Relatórios Gerenciais · Desempenho da assistência" },
      {
        name: "description",
        content:
          "Relatórios gerenciais da assistência técnica: ticket médio, margem por serviço, produtividade dos técnicos e evolução mensal.",
      },
      { property: "og:title", content: "Relatórios Gerenciais · Desempenho da assistência" },
      { property: "og:description", content: "Indicadores avançados para decidir com base em dados reais da operação." },
    ],
  }),
});

const CORES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function Relatorios() {
  const ticket = ordens.reduce((s, o) => s + o.valor, 0) / ordens.length;
  const margem =
    (ordens.reduce((s, o) => s + (o.valor - o.custo), 0) / ordens.reduce((s, o) => s + o.valor, 0)) * 100;

  return (
    <>
      <PageHeader
        titulo="Relatórios Gerenciais"
        descricao="Visão analítica do negócio: ticket médio, margem, produtividade da equipe e evolução mês a mês."
        acoes={
          <Button variant="outline" onClick={() => toast.success("Relatório exportado em PDF")}>
            <Download className="size-4" /> Exportar
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Ticket médio" value={ticket} format={brl} icon={<BarChart3 className="size-5" />} variacao={9} />
        <StatCard label="Margem média" value={margem} format={(n) => `${n.toFixed(1)}%`} icon={<BarChart3 className="size-5" />} tone="success" delay={60} />
        <StatCard label="Ordens no mês" value={ordens.length + 34} icon={<BarChart3 className="size-5" />} tone="info" delay={120} />
        <StatCard
          label="Concluídas pela equipe"
          value={tecnicos.reduce((s, t) => s + t.concluidas, 0)}
          icon={<BarChart3 className="size-5" />}
          delay={180}
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="surface-card animate-rise p-5 xl:col-span-2">
          <h2 className="font-display text-lg font-bold">Evolução do lucro mensal</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={faturamentoMensal.map((m) => ({
                  mes: m.mes,
                  lucro: m.reparos + m.vendas - m.despesas,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--popover-foreground)",
                  }}
                  formatter={(v: number) => brlExato(v)}
                />
                <Bar dataKey="lucro" name="Lucro líquido" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card animate-rise p-5">
          <h2 className="font-display text-lg font-bold">Mix de serviços</h2>
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={servicosMaisVendidos} dataKey="qtd" nameKey="nome" innerRadius={45} outerRadius={80}>
                  {servicosMaisVendidos.map((_, i) => (
                    <Cell key={i} fill={CORES[i % CORES.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--popover-foreground)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-1.5 text-sm">
            {servicosMaisVendidos.map((s, i) => (
              <li key={s.nome} className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: CORES[i % CORES.length] }} />
                <span className="flex-1">{s.nome}</span>
                <span className="tabular-nums text-muted-foreground">{s.qtd}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="surface-card animate-rise mt-6 p-5">
        <h2 className="font-display text-lg font-bold">Produtividade por técnico</h2>
        <ul className="mt-4 divide-y divide-border">
          {tecnicos.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{t.nome}</span>
                <span className="block text-muted-foreground">{t.especialidade}</span>
              </span>
              <span className="text-muted-foreground">{t.ordensAtivas} ativas</span>
              <span className="font-semibold tabular-nums">{t.concluidas} concluídas</span>
              <span className="w-24 text-right tabular-nums text-success">comissão {t.comissao}%</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
