import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileText, Printer, ShieldAlert, ShieldCheck, Timer } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { dataBr, diasRestantes, garantias } from "@/lib/data";

export const Route = createFileRoute("/garantias")({
  component: Garantias,
  head: () => ({
    meta: [
      { title: "Termos e Garantias · Controle de prazos" },
      {
        name: "description",
        content:
          "Controle de garantias de reparos e vendas: dias restantes, garantias expirando em breve e histórico de garantias vencidas.",
      },
      { property: "og:title", content: "Termos e Garantias · Controle de prazos" },
      {
        property: "og:description",
        content: "Evite cobranças indevidas com o controle claro de tudo que está em garantia.",
      },
    ],
  }),
});

const situacao = (iso: string) => {
  const d = diasRestantes(iso);
  if (d < 0) return "Expirada";
  if (d <= 15) return "Expirando em breve";
  return "Dentro do prazo";
};

function Garantias() {
  const [aba, setAba] = useState("vigentes");

  const vigentes = garantias.filter((g) => diasRestantes(g.venceEm) >= 0);
  const expiradas = garantias.filter((g) => diasRestantes(g.venceEm) < 0);
  const lista = aba === "vigentes" ? vigentes : expiradas;

  return (
    <>
      <PageHeader
        titulo="Termos e Garantias"
        descricao="Tudo o que está em garantia — reparos e vendas — com prazo, dias restantes e termo de responsabilidade digital."
        acoes={
          <Button variant="outline" onClick={() => toast.success("Relatório de garantias gerado")}>
            <Printer className="size-4" /> Imprimir relatório
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Dentro do prazo" value={vigentes.filter((g) => situacao(g.venceEm) === "Dentro do prazo").length} icon={<ShieldCheck className="size-5" />} tone="success" />
        <StatCard
          label="Expirando em breve"
          value={vigentes.filter((g) => situacao(g.venceEm) === "Expirando em breve").length}
          icon={<Timer className="size-5" />}
          tone="warning"
          delay={60}
          alerta
        />
        <StatCard label="Expiradas" value={expiradas.length} icon={<ShieldAlert className="size-5" />} tone="destructive" delay={120} />
      </section>

      <div className="mt-6">
        <Tabs value={aba} onValueChange={setAba}>
          <TabsList>
            <TabsTrigger value="vigentes">Vendas em Garantia</TabsTrigger>
            <TabsTrigger value="expiradas">Expiradas</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((g, i) => {
          const s = situacao(g.venceEm);
          const d = diasRestantes(g.venceEm);
          return (
            <article
              key={g.id}
              style={{ animationDelay: `${i * 50}ms` }}
              className="animate-rise surface-card relative overflow-hidden p-5"
            >
              <span
                className={`absolute inset-y-0 left-0 w-1.5 ${
                  s === "Dentro do prazo" ? "bg-success" : s === "Expirando em breve" ? "bg-warning" : "bg-destructive"
                }`}
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold">{g.cliente}</h3>
                  <p className="text-sm text-muted-foreground">{g.item}</p>
                </div>
                <StatusBadge status={s} />
              </div>
              <dl className="mt-4 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tipo</dt>
                  <dd>{g.tipo}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Serviço realizado em</dt>
                  <dd>{dataBr(g.servicoEm)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Garantia vence em</dt>
                  <dd>{dataBr(g.venceEm)}</dd>
                </div>
                <div className="flex justify-between font-semibold">
                  <dt>Dias restantes</dt>
                  <dd className="tabular-nums">{d >= 0 ? `${d} dias` : `vencida há ${Math.abs(d)} dias`}</dd>
                </div>
              </dl>
              <Button
                variant="secondary"
                className="mt-4 w-full"
                onClick={() => toast.success("Termo de garantia aberto em PDF")}
              >
                <FileText className="size-4" /> Ver termo assinado
              </Button>
            </article>
          );
        })}
      </section>
    </>
  );
}
