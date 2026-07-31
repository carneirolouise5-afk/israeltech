import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownCircle, ArrowUpCircle, Clock3, Plus, Wallet } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { brl, brlExato, dataBr, faturamentoMensal, transacoes as base } from "@/lib/data";

export const Route = createFileRoute("/financeiro")({
  component: Financeiro,
  head: () => ({
    meta: [
      { title: "Financeiro · Receita, despesa e lucro líquido" },
      {
        name: "description",
        content:
          "Saúde financeira da assistência técnica em um só lugar: reparos, vendas de loja, valores a receber e despesas fixas.",
      },
      { property: "og:title", content: "Financeiro · Receita, despesa e lucro líquido" },
      {
        property: "og:description",
        content: "Histórico completo de transações com forma de pagamento, status e lançamento manual.",
      },
    ],
  }),
});

const FILTROS = ["Todas", "Reparos", "Vendas de loja", "A receber", "Despesas fixas"] as const;

function Financeiro() {
  const [lista, setLista] = useState(base);
  const [filtro, setFiltro] = useState<string>("Todas");
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState({ descricao: "", valor: "", categoria: "Reparos" });

  const receita = lista.filter((t) => t.valor > 0 && t.status === "Concluído").reduce((s, t) => s + t.valor, 0);
  const despesa = lista.filter((t) => t.valor < 0).reduce((s, t) => s + Math.abs(t.valor), 0);
  const aReceber = lista.filter((t) => t.valor > 0 && t.status === "Pendente").reduce((s, t) => s + t.valor, 0);

  const visiveis = useMemo(
    () => lista.filter((t) => filtro === "Todas" || t.categoria === filtro),
    [lista, filtro],
  );

  return (
    <>
      <PageHeader
        titulo="Financeiro"
        descricao="Reparos, vendas de produtos e despesas reunidos em uma visão só — com histórico completo de transações."
        acoes={
          <Button onClick={() => setAberto(true)}>
            <Plus className="size-4" /> Novo lançamento manual
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Receita" value={receita} format={brl} variacao={14} icon={<ArrowUpCircle className="size-5" />} tone="success" />
        <StatCard label="Despesa" value={despesa} format={brl} variacao={-6} icon={<ArrowDownCircle className="size-5" />} tone="destructive" delay={60} />
        <StatCard label="Lucro Líquido" value={receita - despesa} format={brl} variacao={19} icon={<Wallet className="size-5" />} tone="brand" delay={120} />
        <StatCard label="A Receber" value={aReceber} format={brl} icon={<Clock3 className="size-5" />} tone="warning" delay={180} />
      </section>

      <section className="surface-card animate-rise mt-6 p-5">
        <h2 className="font-display text-lg font-bold">Receitas x Despesas por mês</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={faturamentoMensal}>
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
              <Bar dataKey="reparos" name="Reparos" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="vendas" name="Vendas" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="despesas" name="Despesas" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="surface-card animate-rise mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h2 className="font-display text-lg font-bold">Histórico de Transações</h2>
            <p className="text-sm text-muted-foreground">
              {visiveis.filter((t) => t.status === "Concluído").length} concluídas ·{" "}
              {visiveis.filter((t) => t.status === "Pendente").length} pendentes
            </p>
          </div>
          <Tabs value={filtro} onValueChange={setFiltro}>
            <TabsList className="flex-wrap">
              {FILTROS.map((f) => (
                <TabsTrigger key={f} value={f}>
                  {f}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Descrição</th>
                <th className="px-5 py-3 font-semibold">Categoria</th>
                <th className="px-5 py-3 font-semibold">Pagamento</th>
                <th className="px-5 py-3 font-semibold">Data</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Valor</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((t) => (
                <tr key={t.id} className="border-b border-border transition-colors last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3 font-medium">{t.descricao}</td>
                  <td className="px-5 py-3 text-muted-foreground">{t.categoria}</td>
                  <td className="px-5 py-3 text-muted-foreground">{t.pagamento}</td>
                  <td className="px-5 py-3 text-muted-foreground">{dataBr(t.data)}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td
                    className={`px-5 py-3 text-right font-semibold tabular-nums ${
                      t.valor < 0 ? "text-destructive" : "text-success"
                    }`}
                  >
                    {brlExato(t.valor)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-muted/50 font-semibold">
                <td className="px-5 py-3" colSpan={5}>
                  Somatório do filtro
                </td>
                <td className="px-5 py-3 text-right tabular-nums">
                  {brlExato(visiveis.reduce((s, t) => s + t.valor, 0))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo lançamento manual</DialogTitle>
            <DialogDescription>Registre uma entrada ou saída fora dos fluxos automáticos.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="desc">Descrição</Label>
              <Input
                id="desc"
                className="mt-1.5"
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                placeholder="Ex.: Compra de peças"
              />
            </div>
            <div>
              <Label htmlFor="cat">Categoria</Label>
              <select
                id="cat"
                className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              >
                {FILTROS.filter((f) => f !== "Todas").map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="val">Valor (use sinal negativo para despesa)</Label>
              <Input
                id="val"
                className="mt-1.5"
                type="number"
                value={form.valor}
                onChange={(e) => setForm({ ...form, valor: e.target.value })}
                placeholder="0,00"
              />
            </div>
            <Button
              className="w-full"
              onClick={() => {
                const v = Number(form.valor);
                if (!form.descricao || !v) {
                  toast.error("Informe descrição e valor");
                  return;
                }
                setLista((l) => [
                  {
                    id: `T-${900 + l.length}`,
                    descricao: form.descricao,
                    categoria: form.categoria as (typeof base)[number]["categoria"],
                    pagamento: "Pix",
                    status: "Concluído",
                    valor: v,
                    data: "2026-07-31",
                  },
                  ...l,
                ]);
                setForm({ descricao: "", valor: "", categoria: "Reparos" });
                setAberto(false);
                toast.success("Lançamento registrado");
              }}
            >
              Salvar lançamento
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
