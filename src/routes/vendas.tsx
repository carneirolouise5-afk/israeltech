import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  BatteryMedium,
  Package,
  Plus,
  Smartphone,
  TrendingUp,
  Cable,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { brl, brlExato, produtos } from "@/lib/data";

export const Route = createFileRoute("/vendas")({
  component: Vendas,
  head: () => ({
    meta: [
      { title: "Vendas de Produtos · Aparelhos e acessórios" },
      {
        name: "description",
        content:
          "Venda de aparelhos e acessórios integrada ao estoque e ao financeiro: preço de custo, preço de venda, estoque mínimo e condição do produto.",
      },
      { property: "og:title", content: "Vendas de Produtos · Aparelhos e acessórios" },
      {
        property: "og:description",
        content: "Cadastro rápido de produtos com margem, saúde da bateria e diferenciais de venda.",
      },
    ],
  }),
});

function Vendas() {
  const [filtro, setFiltro] = useState("Todos");
  const [etapa, setEtapa] = useState<0 | 1 | 2>(0);
  const [categoria, setCategoria] = useState<"Aparelhos" | "Acessórios" | null>(null);
  const [aberto, setAberto] = useState(false);

  const visiveis = produtos.filter((p) => filtro === "Todos" || p.categoria === filtro);
  const valorEstoque = produtos.reduce((s, p) => s + p.custo * p.estoque, 0);
  const margemPotencial = produtos.reduce((s, p) => s + (p.venda - p.custo) * p.estoque, 0);

  const fechar = () => {
    setAberto(false);
    setEtapa(0);
    setCategoria(null);
  };

  return (
    <>
      <PageHeader
        titulo="Vendas de Produtos"
        descricao="Aparelhos e acessórios da loja — separado do reparo, integrado ao mesmo estoque e financeiro."
        acoes={
          <Button onClick={() => setAberto(true)}>
            <Plus className="size-4" /> Nova ordem
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Itens em estoque" value={produtos.reduce((s, p) => s + p.estoque, 0)} icon={<Package className="size-5" />} />
        <StatCard label="Capital investido" value={valorEstoque} format={brl} icon={<Package className="size-5" />} tone="info" delay={60} />
        <StatCard label="Margem potencial" value={margemPotencial} format={brl} icon={<TrendingUp className="size-5" />} tone="success" delay={120} />
        <StatCard
          label="Abaixo do mínimo"
          value={produtos.filter((p) => p.estoque <= p.estoqueMinimo).length}
          icon={<Package className="size-5" />}
          tone="destructive"
          delay={180}
          alerta
        />
      </section>

      <div className="mt-6">
        <Tabs value={filtro} onValueChange={setFiltro}>
          <TabsList>
            {["Todos", "Aparelhos", "Acessórios"].map((f) => (
              <TabsTrigger key={f} value={f}>
                {f}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visiveis.map((p, i) => (
          <article
            key={p.id}
            style={{ animationDelay: `${i * 50}ms` }}
            className="animate-rise surface-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                {p.categoria === "Aparelhos" ? <Smartphone className="size-5" /> : <Cable className="size-5" />}
              </span>
              <StatusBadge status={p.estoque <= p.estoqueMinimo ? "Expirando em breve" : "Concluído"} />
            </div>
            <h3 className="mt-3 font-display text-base font-bold">{p.nome}</h3>
            <p className="text-xs text-muted-foreground">
              {p.categoria} · {p.condicao}
              {p.bateria ? ` · bateria ${p.bateria}%` : ""}
            </p>
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.beneficios}</p>

            {p.bateria && (
              <div className="mt-3 flex items-center gap-2 text-xs">
                <BatteryMedium className="size-4 text-success" />
                <span className="text-muted-foreground">Saúde da bateria: {p.bateria}%</span>
              </div>
            )}

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-sm">
              <div>
                <dt className="text-[11px] uppercase text-muted-foreground">Custo</dt>
                <dd className="font-semibold tabular-nums">{brl(p.custo)}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase text-muted-foreground">Venda</dt>
                <dd className="font-semibold tabular-nums">{brl(p.venda)}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase text-muted-foreground">Estoque</dt>
                <dd className="font-semibold tabular-nums">
                  {p.estoque}
                  <span className="text-muted-foreground">/{p.estoqueMinimo}</span>
                </dd>
              </div>
            </dl>

            <Button
              className="mt-4 w-full"
              variant="secondary"
              onClick={() => toast.success(`Venda de ${p.nome} registrada por ${brlExato(p.venda)}`)}
            >
              Registrar venda
            </Button>
          </article>
        ))}
      </section>

      <Dialog open={aberto} onOpenChange={(v) => (v ? setAberto(true) : fechar())}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Nova ordem de venda</DialogTitle>
            <DialogDescription>
              {etapa === 0
                ? "Escolha a categoria do produto para começar o cadastro."
                : etapa === 1
                  ? `Dados do produto — categoria ${categoria}.`
                  : "Confira e finalize o cadastro."}
            </DialogDescription>
          </DialogHeader>

          {etapa === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  { c: "Aparelhos", d: "Celulares novos ou seminovos disponíveis para venda", icon: Smartphone },
                  { c: "Acessórios", d: "Capas, películas, cabos, carregadores e similares", icon: Cable },
                ] as const
              ).map(({ c, d, icon: Icon }) => (
                <button
                  key={c}
                  onClick={() => {
                    setCategoria(c);
                    setEtapa(1);
                  }}
                  className="surface-card p-6 text-left transition-transform hover:-translate-y-1 hover:shadow-pop"
                >
                  <span className="brand-gradient grid size-12 place-items-center rounded-xl text-primary-foreground">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold">{c}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </button>
              ))}
            </div>
          )}

          {etapa === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="nome">Nome do produto</Label>
                <Input id="nome" placeholder="Ex.: iPhone 13 128GB" className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="custo">Preço de custo</Label>
                <Input id="custo" type="number" placeholder="0,00" className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="venda">Preço de venda</Label>
                <Input id="venda" type="number" placeholder="0,00" className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="qtd">Quantidade em estoque</Label>
                <Input id="qtd" type="number" placeholder="0" className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="min">Estoque mínimo</Label>
                <Input id="min" type="number" placeholder="0" className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="cond">Condição</Label>
                <select
                  id="cond"
                  className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option>Novo</option>
                  <option>Usado</option>
                </select>
              </div>
              {categoria === "Aparelhos" && (
                <div>
                  <Label htmlFor="bat">Saúde da bateria (%)</Label>
                  <Input id="bat" type="number" placeholder="100" className="mt-1.5" />
                </div>
              )}
              <div className="sm:col-span-2">
                <Label htmlFor="ben">Benefícios / diferenciais</Label>
                <Textarea
                  id="ben"
                  placeholder="Ex.: garantia de 90 dias, acompanha cabo e capa"
                  className="mt-1.5"
                />
              </div>
              <div className="flex justify-between gap-2 sm:col-span-2">
                <Button variant="ghost" onClick={() => setEtapa(0)}>
                  Voltar
                </Button>
                <Button onClick={() => setEtapa(2)}>
                  Avançar <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          )}

          {etapa === 2 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
                Produto da categoria <span className="font-semibold text-foreground">{categoria}</span> pronto
                para ser cadastrado. Ao finalizar, ele entra no estoque e passa a compor o financeiro da loja.
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="ghost" onClick={() => setEtapa(1)}>
                  Voltar
                </Button>
                <Button
                  onClick={() => {
                    toast.success("Cadastro finalizado e adicionado ao estoque");
                    fechar();
                  }}
                >
                  Finalizar cadastro
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
