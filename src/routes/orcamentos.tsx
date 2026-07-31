import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Check,
  CircleDollarSign,
  Clock,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
  X,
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
import { toast } from "sonner";
import {
  brl,
  brlExato,
  dataBr,
  orcamentos as base,
  totalOrcamento,
  type Orcamento,
  type StatusOrcamento,
} from "@/lib/data";

export const Route = createFileRoute("/orcamentos")({
  component: Orcamentos,
  head: () => ({
    meta: [
      { title: "Orçamentos · Aprovação e conversão em OS" },
      {
        name: "description",
        content:
          "Orçamentos organizados por status: pendente, enviado, aprovado e recusado, com valor cobrado, custo operacional e lucro líquido.",
      },
      { property: "og:title", content: "Orçamentos · Aprovação e conversão em OS" },
      {
        property: "og:description",
        content: "Aprove um orçamento e gere a ordem de serviço automaticamente.",
      },
    ],
  }),
});

const COLUNAS: { status: StatusOrcamento; desc: string }[] = [
  { status: "Pendente", desc: "Criado, aguardando envio ou resposta" },
  { status: "Enviado", desc: "Encaminhado ao cliente, aguardando decisão" },
  { status: "Aprovado", desc: "Pronto para virar ordem de serviço" },
  { status: "Recusado", desc: "Cliente não aprovou o orçamento" },
];

function Orcamentos() {
  const [lista, setLista] = useState<Orcamento[]>(base);
  const [aberto, setAberto] = useState<Orcamento | null>(null);

  const emAberto = lista
    .filter((o) => o.status === "Pendente" || o.status === "Enviado")
    .reduce((s, o) => s + totalOrcamento(o).valor, 0);
  const aguardando = lista.filter((o) => o.status === "Enviado" || o.status === "Pendente").length;

  const mudar = (id: string, status: StatusOrcamento) =>
    setLista((l) => l.map((o) => (o.id === id ? { ...o, status } : o)));

  return (
    <>
      <PageHeader
        titulo="Orçamentos"
        descricao="Controle total do que foi aprovado, recusado ou está pendente — com margem calculada em cada orçamento."
        acoes={
          <Button onClick={() => toast.success("Novo orçamento iniciado")}>
            <Plus className="size-4" /> Novo orçamento
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Valor total em aberto" value={emAberto} format={brl} icon={<CircleDollarSign className="size-5" />} tone="info" />
        <StatCard label="Aguardando resposta" value={aguardando} icon={<Clock className="size-5" />} tone="warning" delay={60} />
        <StatCard
          label="Aprovados no período"
          value={lista.filter((o) => o.status === "Aprovado").length}
          icon={<Check className="size-5" />}
          tone="success"
          delay={120}
        />
        <StatCard
          label="Taxa de aprovação"
          value={Math.round((lista.filter((o) => o.status === "Aprovado").length / lista.length) * 100)}
          format={(n) => `${Math.round(n)}%`}
          icon={<CircleDollarSign className="size-5" />}
          delay={180}
        />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {COLUNAS.map((col, ci) => {
          const itens = lista.filter((o) => o.status === col.status);
          return (
            <div
              key={col.status}
              style={{ animationDelay: `${ci * 70}ms` }}
              className="animate-rise rounded-2xl border border-border bg-muted/40 p-3"
            >
              <div className="mb-3 px-1">
                <div className="flex items-center justify-between">
                  <StatusBadge status={col.status} />
                  <span className="text-xs font-bold tabular-nums text-muted-foreground">
                    {itens.length}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{col.desc}</p>
              </div>
              <div className="space-y-3">
                {itens.map((o) => {
                  const t = totalOrcamento(o);
                  return (
                    <button
                      key={o.id}
                      onClick={() => setAberto(o)}
                      className="surface-card w-full p-4 text-left transition-transform hover:-translate-y-0.5 hover:shadow-pop"
                    >
                      <p className="font-semibold">{o.cliente}</p>
                      <p className="text-xs text-muted-foreground">{o.aparelho}</p>
                      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{o.problema}</p>
                      <div className="mt-3 flex items-center justify-between text-sm">
                        <span className="font-display font-bold">{brl(t.valor)}</span>
                        <span className="text-xs text-success">lucro {brl(t.lucro)}</span>
                      </div>
                    </button>
                  );
                })}
                {itens.length === 0 && (
                  <p className="px-1 pb-2 text-xs text-muted-foreground">Nenhum orçamento aqui.</p>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <Dialog open={aberto !== null} onOpenChange={(v) => !v && setAberto(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Orçamento {aberto?.id}</DialogTitle>
            <DialogDescription>
              Criado em {aberto && dataBr(aberto.criadoEm)} · {aberto?.cliente}
            </DialogDescription>
          </DialogHeader>

          {aberto && (
            <div className="space-y-5">
              <div className="grid gap-2 rounded-xl border border-border p-4 text-sm">
                <p>
                  <span className="text-muted-foreground">Aparelho: </span>
                  {aberto.aparelho}
                </p>
                <p>
                  <span className="text-muted-foreground">Problema relatado: </span>
                  {aberto.problema}
                </p>
                <p>
                  <span className="text-muted-foreground">Senha do aparelho: </span>
                  {aberto.senha}
                </p>
                <p>
                  <span className="text-muted-foreground">Acessórios recebidos: </span>
                  {aberto.acessorios}
                </p>
                <p className="text-xs text-muted-foreground">
                  Termo de responsabilidade de recebimento assinado digitalmente pelo cliente.
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  Etapas
                </h3>
                <div className="flex flex-wrap gap-2">
                  {["Recebimento", "Bancada", "Execução"].map((e, i) => (
                    <span
                      key={e}
                      className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium"
                    >
                      <span className="grid size-4 place-items-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      {e}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  Serviços e peças previstos
                </h3>
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {aberto.servicos.map((s) => (
                    <li key={s.descricao} className="flex justify-between gap-3 p-3 text-sm">
                      <span>{s.descricao}</span>
                      <span className="font-semibold tabular-nums">{brlExato(s.valor)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {(() => {
                  const t = totalOrcamento(aberto);
                  const cards = [
                    { label: "Valor Cobrado", v: t.valor, cls: "text-foreground" },
                    { label: "Custo Operacional", v: t.custo, cls: "text-destructive" },
                    { label: "Lucro Líquido", v: t.lucro, cls: "text-success" },
                  ];
                  return cards.map((c) => (
                    <div key={c.label} className="rounded-xl border border-border p-4">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">{c.label}</p>
                      <p className={`mt-1 font-display text-xl font-bold tabular-nums ${c.cls}`}>
                        {brlExato(c.v)}
                      </p>
                    </div>
                  ));
                })()}
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => {
                    setLista((l) => l.filter((x) => x.id !== aberto.id));
                    setAberto(null);
                    toast.warning("Orçamento excluído");
                  }}
                >
                  <Trash2 className="size-4" /> Excluir
                </Button>
                <Button variant="outline" onClick={() => toast.success("WhatsApp aberto")}>
                  <MessageCircle className="size-4" /> WhatsApp
                </Button>
                <Button variant="outline" onClick={() => toast.success("Orçamento enviado à impressora")}>
                  <Printer className="size-4" /> Imprimir
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    mudar(aberto.id, "Recusado");
                    setAberto(null);
                    toast.info("Orçamento reprovado");
                  }}
                >
                  <X className="size-4" /> Reprovar
                </Button>
                <Button
                  onClick={() => {
                    mudar(aberto.id, "Aprovado");
                    setAberto(null);
                    toast.success("Aprovado — ordem de serviço gerada automaticamente");
                  }}
                >
                  <Check className="size-4" /> Aprovar e gerar OS
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
