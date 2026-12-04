import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import {
  Botao,
  Campo,
  Carregando,
  Chip,
  Entrada,
  Modal,
  Painel,
  Selecao,
  Vazio,
} from "@/components/app/ui-kit";
import {
  saldoOrdem,
  useLista,
  useRemover,
  useSalvar,
  type Ordem,
  type Produto,
  type Transacao,
  type Venda,
} from "@/lib/db";
import { brl, brlExato, dataBr, hojeIso } from "@/lib/format";
import { ehAReceber, ehDespesa, ehReceitaConfirmada, valorAbs } from "@/lib/financas";
import { LucroDoMes } from "@/components/app/lucro-do-mes";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({
    meta: [
      { title: "Financeiro · Fluxo de caixa da assistência" },
      {
        name: "description",
        content:
          "Receitas de reparos e vendas, despesas fixas, valores a receber e lucro do período com histórico completo de lançamentos.",
      },
      { property: "og:title", content: "Financeiro — fluxo de caixa da assistência" },
      {
        property: "og:description",
        content: "Entradas, saídas, a receber e lucro real do seu mês em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FinanceiroPage,
});

const CATEGORIAS: Transacao["categoria"][] = [
  "Reparos",
  "Vendas de loja",
  "A receber",
  "Despesas fixas",
];
const PAGAMENTOS: Transacao["pagamento"][] = ["Pix", "Dinheiro", "Crédito", "Débito", "Boleto"];

const VAZIO = {
  descricao: "",
  categoria: "Reparos" as Transacao["categoria"],
  pagamento: "Pix" as Transacao["pagamento"],
  status: "Concluído" as Transacao["status"],
  valor: 0,
  data: hojeIso(),
};

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function FinanceiroPage() {
  const { data: transacoes, isLoading } = useLista<Transacao>("transacoes", "data");
  const { data: ordens } = useLista<Ordem>("ordens", "entrada");
  const { data: vendas } = useLista<Venda>("vendas", "data");
  const { data: produtos } = useLista<Produto>("produtos", "nome", true);
  const [visao, setVisao] = useState<"lucro" | "caixa">("lucro");
  const salvar = useSalvar<Partial<Transacao> & { id?: string }>("transacoes");
  const remover = useRemover("transacoes");

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<typeof VAZIO & { id?: string }>(VAZIO);
  const [periodo, setPeriodo] = useState<"mes" | "ano" | "tudo">("mes");
  const [filtro, setFiltro] = useState<"Todas" | Transacao["categoria"]>("Todas");

  const lista = useMemo(() => {
    const hoje = hojeIso();
    return (transacoes ?? []).filter((t) => {
      const dentro =
        periodo === "tudo" ||
        (periodo === "mes" ? t.data.startsWith(hoje.slice(0, 7)) : t.data.startsWith(hoje.slice(0, 4)));
      return dentro && (filtro === "Todas" || t.categoria === filtro);
    });
  }, [transacoes, periodo, filtro]);

  const resumo = useMemo(() => {
    const receitas = lista.filter(ehReceitaConfirmada).reduce((s, t) => s + valorAbs(t), 0);
    const hoje = hojeIso();
    const prefixo = periodo === "mes" ? hoje.slice(0, 7) : periodo === "ano" ? hoje.slice(0, 4) : "";
    // Custo de peças das OS sempre conta como despesa.
    const pecas =
      filtro === "Todas" || filtro === "Despesas fixas"
        ? (ordens ?? [])
            .filter((o) => o.status !== "Interrompido" && (o.entrada || "").startsWith(prefixo))
            .reduce((s, o) => s + (Number(o.custo) || 0), 0)
        : 0;
    const despesas = lista.filter(ehDespesa).reduce((s, t) => s + valorAbs(t), 0) + pecas;
    const aReceber =
      lista.filter(ehAReceber).reduce((s, t) => s + valorAbs(t), 0) +
      (ordens ?? []).reduce((s, o) => s + saldoOrdem(o), 0);
    return { receitas, despesas, saldo: receitas - despesas, aReceber };
  }, [lista, ordens, periodo, filtro]);

  const grafico = useMemo(() => {
    const ano = hojeIso().slice(0, 4);
    return MESES.map((mes, i) => {
      const prefixo = `${ano}-${String(i + 1).padStart(2, "0")}`;
      const doMes = (transacoes ?? []).filter((t) => t.data.startsWith(prefixo));
      const receita = doMes.filter(ehReceitaConfirmada).reduce((s, t) => s + valorAbs(t), 0);
      const despesa = doMes.filter(ehDespesa).reduce((s, t) => s + valorAbs(t), 0);
      return { mes, receita, despesa, lucro: receita - despesa };
    });
  }, [transacoes]);

  async function gravar() {
    if (!form.descricao.trim()) {
      toast.error("Descreva o lançamento.");
      return;
    }
    try {
      await salvar.mutateAsync({ ...form, valor: Math.abs(Number(form.valor) || 0) });
      toast.success(form.id ? "Lançamento atualizado." : "Lançamento registrado.");
      setAberto(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  if (isLoading) return <Carregando />;

  return (
    <>
      <PageHeader
        titulo="Financeiro"
        descricao="Tudo o que entra e sai da loja: reparos, vendas, despesas fixas e valores a receber dos clientes."
        acoes={
          <Botao
            onClick={() => {
              setForm(VAZIO);
              setAberto(true);
            }}
          >
            <Plus className="size-4" /> Novo lançamento
          </Botao>
        }
      />

      <div className="mb-4 inline-flex rounded-xl border border-border bg-card p-1">
        {(
          [
            ["lucro", "Lucro do mês"],
            ["caixa", "Fluxo de caixa"],
          ] as const
        ).map(([v, r]) => (
          <button
            key={v}
            onClick={() => setVisao(v)}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
              visao === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {visao === "lucro" ? (
        <LucroDoMes
          transacoes={transacoes ?? []}
          vendas={vendas ?? []}
          produtos={produtos ?? []}
          ordens={ordens ?? []}
        />
      ) : (
        <>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Receitas", brl(resumo.receitas), "entradas confirmadas", "text-success"],
          ["Despesas", brl(resumo.despesas), "saídas + peças dos reparos", "text-destructive"],
          ["Lucro", brl(resumo.saldo), "receitas menos despesas", ""],
          ["A receber", brl(resumo.aReceber), "pendências e saldo devedor de OS", "text-warning"],
        ].map(([rotulo, valor, nota, cor]) => (
          <Painel key={rotulo} className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {rotulo}
            </p>
            <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${cor}`}>{valor}</p>
            <p className="mt-1 text-xs text-muted-foreground">{nota}</p>
          </Painel>
        ))}
      </div>

      <Painel titulo="Receita x Despesa no ano" className="mb-4">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={grafico}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => brl(Number(v))} />
              <Tooltip
                formatter={(v) => brlExato(Number(v))}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--card))",
                }}
              />
              <Bar dataKey="receita" name="Receita" radius={[6, 6, 0, 0]} fill="hsl(var(--primary))" />
              <Bar dataKey="despesa" name="Despesa" radius={[6, 6, 0, 0]} fill="hsl(var(--destructive))" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Painel>

      <Painel
        titulo="Histórico de lançamentos"
        acao={
          <div className="flex flex-wrap gap-2">
            <Selecao
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value as "mes" | "ano" | "tudo")}
              className="h-9 w-36 text-xs"
            >
              <option value="mes">Este mês</option>
              <option value="ano">Este ano</option>
              <option value="tudo">Tudo</option>
            </Selecao>
            <Selecao
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as "Todas" | Transacao["categoria"])}
              className="h-9 w-44 text-xs"
            >
              <option value="Todas">Todas as categorias</option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Selecao>
          </div>
        }
      >
        {lista.length === 0 ? (
          <Vazio
            titulo="Sem lançamentos no período"
            descricao="Registre receitas de reparos, vendas e também as despesas fixas da loja para acompanhar o lucro real."
            acao={
              <Botao
                onClick={() => {
                  setForm(VAZIO);
                  setAberto(true);
                }}
              >
                Registrar lançamento
              </Botao>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {lista.map((t) => {
              const saida = ehDespesa(t);
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                      saida ? "bg-destructive/12 text-destructive" : "bg-success/12 text-success"
                    }`}
                  >
                    {saida ? (
                      <ArrowDownRight className="size-4" />
                    ) : (
                      <ArrowUpRight className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{t.descricao}</p>
                    <p className="text-xs text-muted-foreground">
                      {dataBr(t.data)} · {t.categoria} · {t.pagamento}
                    </p>
                  </div>
                  <Chip tom={t.status === "Concluído" ? "ok" : "alerta"}>{t.status}</Chip>
                  <span
                    className={`w-28 text-right font-semibold tabular-nums ${
                      saida ? "text-destructive" : "text-success"
                    }`}
                  >
                    {saida ? "-" : "+"}
                    {brlExato(valorAbs(t))}
                  </span>
                  <div className="flex gap-1.5">
                    <Botao
                      variante="sutil"
                      className="h-8 px-2 text-xs"
                      onClick={() => {
                        setForm({ ...VAZIO, ...t });
                        setAberto(true);
                      }}
                    >
                      <Pencil className="size-3.5" />
                    </Botao>
                    <Botao
                      variante="sutil"
                      className="h-8 px-2 text-xs text-destructive"
                      onClick={() => {
                        if (confirm("Excluir este lançamento?")) remover.mutate(t.id);
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Botao>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Painel>

        </>
      )}

      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={form.id ? "Editar lançamento" : "Novo lançamento"}
        descricao="Despesas fixas são tratadas como saída; as outras categorias como entrada."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Descrição *" className="sm:col-span-2">
            <Entrada
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              placeholder="Ex: Troca de tela iPhone 12 · Aluguel da loja"
            />
          </Campo>
          <Campo rotulo="Categoria">
            <Selecao
              value={form.categoria}
              onChange={(e) =>
                setForm({ ...form, categoria: e.target.value as Transacao["categoria"] })
              }
            >
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Forma de pagamento">
            <Selecao
              value={form.pagamento}
              onChange={(e) =>
                setForm({ ...form, pagamento: e.target.value as Transacao["pagamento"] })
              }
            >
              {PAGAMENTOS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Valor (R$)">
            <Entrada
              type="number"
              min={0}
              step="0.01"
              value={form.valor}
              onChange={(e) => setForm({ ...form, valor: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Data">
            <Entrada
              type="date"
              value={form.data}
              onChange={(e) => setForm({ ...form, data: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Situação">
            <Selecao
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as Transacao["status"] })}
            >
              <option value="Concluído">Concluído</option>
              <option value="Pendente">Pendente (a receber)</option>
            </Selecao>
          </Campo>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAberto(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravar} disabled={salvar.isPending}>
            {form.id ? "Salvar alterações" : "Registrar"}
          </Botao>
        </div>
      </Modal>
    </>
  );
}
