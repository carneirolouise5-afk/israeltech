import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, Smartphone, Truck, UserCog, Users, Package } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { brl, clientes, dataBr, fornecedores, ordens, produtos, tecnicos } from "@/lib/data";

export const Route = createFileRoute("/cadastros")({
  component: Cadastros,
  head: () => ({
    meta: [
      { title: "Cadastros · Clientes, aparelhos, estoque e equipe" },
      {
        name: "description",
        content:
          "Base de clientes, aparelhos em atendimento, estoque de peças e produtos, fornecedores e técnicos da assistência técnica.",
      },
      { property: "og:title", content: "Cadastros · Clientes, aparelhos, estoque e equipe" },
      {
        property: "og:description",
        content: "Tudo o que sustenta a operação: clientes, aparelhos, estoque, fornecedores e técnicos.",
      },
    ],
  }),
});

const th = "px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
const td = "px-5 py-3";

function Tabela({ children }: { children: React.ReactNode }) {
  return (
    <div className="surface-card animate-rise mt-4 overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">{children}</table>
    </div>
  );
}

function Cadastros() {
  const [busca, setBusca] = useState("");
  const f = (s: string) => s.toLowerCase().includes(busca.toLowerCase());

  return (
    <>
      <PageHeader
        titulo="Cadastros"
        descricao="Clientes, aparelhos, estoque, fornecedores e técnicos — a base que alimenta todas as outras telas."
        acoes={
          <Button onClick={() => toast.success("Novo cadastro iniciado")}>
            <Plus className="size-4" /> Novo cadastro
          </Button>
        }
      />

      <Tabs defaultValue="clientes">
        <div className="flex flex-wrap items-center gap-3">
          <TabsList className="flex-wrap">
            <TabsTrigger value="clientes">
              <Users className="size-4" /> Clientes
            </TabsTrigger>
            <TabsTrigger value="aparelhos">
              <Smartphone className="size-4" /> Aparelhos
            </TabsTrigger>
            <TabsTrigger value="estoque">
              <Package className="size-4" /> Estoque
            </TabsTrigger>
            <TabsTrigger value="fornecedores">
              <Truck className="size-4" /> Fornecedores
            </TabsTrigger>
            <TabsTrigger value="tecnicos">
              <UserCog className="size-4" /> Técnicos
            </TabsTrigger>
          </TabsList>
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar..."
              className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <TabsContent value="clientes">
          <Tabela>
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className={th}>Cliente</th>
                <th className={th}>Contato</th>
                <th className={th}>Cidade</th>
                <th className={th}>Ordens</th>
                <th className={th}>Cliente desde</th>
                <th className={`${th} text-right`}>Total gasto</th>
              </tr>
            </thead>
            <tbody>
              {clientes.filter((c) => f(c.nome)).map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className={`${td} font-medium`}>{c.nome}</td>
                  <td className={`${td} text-muted-foreground`}>
                    {c.telefone}
                    <span className="block text-xs">{c.email}</span>
                  </td>
                  <td className={`${td} text-muted-foreground`}>{c.cidade}</td>
                  <td className={`${td} tabular-nums`}>{c.ordens}</td>
                  <td className={`${td} text-muted-foreground`}>{dataBr(c.desde)}</td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{brl(c.totalGasto)}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </TabsContent>

        <TabsContent value="aparelhos">
          <Tabela>
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className={th}>Aparelho</th>
                <th className={th}>Cliente</th>
                <th className={th}>Senha</th>
                <th className={th}>Acessórios</th>
                <th className={th}>Técnico</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {ordens.filter((o) => f(o.aparelho) || f(o.cliente)).map((o) => (
                <tr key={o.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className={`${td} font-medium`}>{o.aparelho}</td>
                  <td className={`${td} text-muted-foreground`}>{o.cliente}</td>
                  <td className={td}>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs" title="Informação sensível — visível apenas a perfis autorizados">
                      {o.senha}
                    </span>
                  </td>
                  <td className={`${td} text-muted-foreground`}>{o.acessorios}</td>
                  <td className={`${td} text-muted-foreground`}>{o.tecnico}</td>
                  <td className={td}>
                    <StatusBadge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </TabsContent>

        <TabsContent value="estoque">
          <Tabela>
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className={th}>Item</th>
                <th className={th}>Categoria</th>
                <th className={th}>Condição</th>
                <th className={th}>Estoque</th>
                <th className={th}>Situação</th>
                <th className={`${th} text-right`}>Margem</th>
              </tr>
            </thead>
            <tbody>
              {produtos.filter((p) => f(p.nome)).map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className={`${td} font-medium`}>{p.nome}</td>
                  <td className={`${td} text-muted-foreground`}>{p.categoria}</td>
                  <td className={`${td} text-muted-foreground`}>{p.condicao}</td>
                  <td className={`${td} tabular-nums`}>
                    {p.estoque} <span className="text-muted-foreground">/ mín. {p.estoqueMinimo}</span>
                  </td>
                  <td className={td}>
                    <StatusBadge status={p.estoque <= p.estoqueMinimo ? "Expirando em breve" : "Concluído"} />
                  </td>
                  <td className={`${td} text-right font-semibold tabular-nums text-success`}>
                    {brl(p.venda - p.custo)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </TabsContent>

        <TabsContent value="fornecedores">
          <Tabela>
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className={th}>Fornecedor</th>
                <th className={th}>Categoria</th>
                <th className={th}>Contato</th>
                <th className={th}>Prazo de entrega</th>
              </tr>
            </thead>
            <tbody>
              {fornecedores.filter((x) => f(x.nome)).map((x) => (
                <tr key={x.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className={`${td} font-medium`}>{x.nome}</td>
                  <td className={`${td} text-muted-foreground`}>{x.categoria}</td>
                  <td className={`${td} text-muted-foreground`}>{x.contato}</td>
                  <td className={`${td} text-muted-foreground`}>{x.prazo}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </TabsContent>

        <TabsContent value="tecnicos">
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tecnicos.filter((t) => f(t.nome)).map((t, i) => (
              <article
                key={t.id}
                style={{ animationDelay: `${i * 60}ms` }}
                className="animate-rise surface-card p-5"
              >
                <div className="flex items-center gap-3">
                  <span className="brand-gradient grid size-11 place-items-center rounded-xl font-display font-bold text-primary-foreground">
                    {t.nome
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold">{t.nome}</h3>
                    <p className="text-xs text-muted-foreground">{t.especialidade}</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-sm">
                  <div>
                    <dt className="text-[11px] uppercase text-muted-foreground">Ativas</dt>
                    <dd className="font-semibold tabular-nums">{t.ordensAtivas}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase text-muted-foreground">Concluídas</dt>
                    <dd className="font-semibold tabular-nums">{t.concluidas}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase text-muted-foreground">Comissão</dt>
                    <dd className="font-semibold tabular-nums">{t.comissao}%</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
