import { createFileRoute } from "@tanstack/react-router";
import { calcularLucro } from "@/lib/financas";
import { useMemo, useState } from "react";
import { BarChart3, FileDown, Wrench } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Botao, Campo, Carregando, Modal, Painel, Selecao, Vazio } from "@/components/app/ui-kit";
import {
  chaveServico,
  saldoOrdem,
  totalOrcamento,
  useLista,
  usePerfil,
  type Cliente,
  type Garantia,
  type Orcamento,
  type Ordem,
  type Produto,
  type Tecnico,
  type Transacao,
  type Venda,
} from "@/lib/db";
import { brl } from "@/lib/format";
import { pdfRelatorioCompleto, ROTULO_PERIODO, type PeriodoRelatorio } from "@/lib/relatorio";

export const Route = createFileRoute("/_authenticated/relatorios")({
  head: () => ({
    meta: [
      { title: "Relatórios · Desempenho real da assistência" },
      {
        name: "description",
        content:
          "Ticket médio, margem de lucro, taxa de aprovação de orçamentos, serviços mais realizados e exportação completa do período em PDF.",
      },
      { property: "og:title", content: "Relatórios — desempenho real da assistência" },
      {
        property: "og:description",
        content: "Indicadores calculados a partir das suas ordens, orçamentos, vendas e finanças.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RelatoriosPage,
});

type Aba = "visao" | "servicos";

function RelatoriosPage() {
  const { data: ordens, isLoading } = useLista<Ordem>("ordens", "entrada");
  const { data: orcamentos } = useLista<Orcamento>("orcamentos");
  const { data: vendas } = useLista<Venda>("vendas", "data");
  const { data: transacoes } = useLista<Transacao>("transacoes", "data");
  const { data: produtos } = useLista<Produto>("produtos", "nome", true);
  const { data: tecnicos } = useLista<Tecnico>("tecnicos", "nome", true);
  const { data: garantias } = useLista<Garantia>("garantias");
  const { data: clientes } = useLista<Cliente>("clientes", "nome", true);
  const { data: perfil } = usePerfil();

  const [aba, setAba] = useState<Aba>("visao");
  const [abertoExport, setAbertoExport] = useState(false);
  const [periodo, setPeriodo] = useState<PeriodoRelatorio>("30");

  const kpis = useMemo(() => {
    const os = (ordens ?? []).filter((o) => o.status !== "Interrompido");
    const receitaOs = os.reduce((s, o) => s + Number(o.valor), 0);
    const receitaVendas = (vendas ?? []).reduce((s, v) => s + Number(v.total), 0);
    const calc = calcularLucro(() => true, {
      transacoes: transacoes ?? [],
      vendas: vendas ?? [],
      produtos: produtos ?? [],
      ordens: ordens ?? [],
    });
    const receita = calc.receitas;
    const lucro = calc.lucro;
    const aprovados = (orcamentos ?? []).filter((o) => o.status === "Aprovado");
    return {
      receita,
      lucro,
      margem: receita ? Math.round((lucro / receita) * 100) : 0,
      ticket: os.length ? receitaOs / os.length : 0,
      ticketVenda: (vendas ?? []).length ? receitaVendas / (vendas ?? []).length : 0,
      entregues: os.filter((o) => o.status === "Entregue").length,
      abertas: os.filter((o) => o.status !== "Entregue").length,
      aprovacao: (orcamentos ?? []).length
        ? Math.round((aprovados.length / (orcamentos ?? []).length) * 100)
        : 0,
      lucroOrcamentos: aprovados.reduce((s, o) => s + totalOrcamento(o).lucro, 0),
    };
  }, [ordens, orcamentos, vendas, transacoes, produtos]);

  const aparelhos = useMemo(() => {
    const mapa = new Map<string, { qtd: number; valor: number }>();
    (ordens ?? []).forEach((o) => {
      const chave = o.aparelho || "Não informado";
      const atual = mapa.get(chave) ?? { qtd: 0, valor: 0 };
      mapa.set(chave, { qtd: atual.qtd + 1, valor: atual.valor + Number(o.valor) });
    });
    return [...mapa.entries()].sort((a, b) => b[1].valor - a[1].valor).slice(0, 8);
  }, [ordens]);

  /**
   * Serviços mais realizados: junta ordens e orçamentos agrupando pelo nome
   * normalizado, então "Tela" e "TELA" contam como um único serviço.
   */
  const servicos = useMemo(() => {
    const mapa = new Map<
      string,
      { rotulo: string; qtd: number; valor: number; concluidos: number }
    >();
    const somar = (nome: string, valor: number, concluido: boolean) => {
      const rotulo = (nome || "").replace(/\s+/g, " ").trim() || "Serviço não descrito";
      const chave = chaveServico(rotulo) || "servico-nao-descrito";
      const atual = mapa.get(chave) ?? { rotulo, qtd: 0, valor: 0, concluidos: 0 };
      mapa.set(chave, {
        rotulo: atual.rotulo,
        qtd: atual.qtd + 1,
        valor: atual.valor + valor,
        concluidos: atual.concluidos + (concluido ? 1 : 0),
      });
    };
    (ordens ?? []).forEach((o) =>
      somar(o.problema, Number(o.valor), o.status === "Entregue" || o.status === "Pronto"),
    );
    (orcamentos ?? []).forEach((o) =>
      (Array.isArray(o.servicos) ? o.servicos : []).forEach((s) =>
        somar(s.descricao, Number(s.valor || 0), o.status === "Aprovado"),
      ),
    );
    return [...mapa.values()].sort((a, b) => b.qtd - a.qtd).slice(0, 15);
  }, [ordens, orcamentos]);

  const equipe = useMemo(() => {
    return (tecnicos ?? []).map((t) => {
      const suas = (ordens ?? []).filter((o) => o.tecnico_nome === t.nome);
      const valor = suas.reduce((s, o) => s + Number(o.valor), 0);
      return {
        nome: t.nome,
        total: suas.length,
        concluidas: suas.filter((o) => o.status === "Entregue").length,
        valor,
        comissao: (valor * Number(t.comissao)) / 100,
      };
    });
  }, [tecnicos, ordens]);

  const produtosTop = useMemo(() => {
    const mapa = new Map<string, { qtd: number; valor: number }>();
    (vendas ?? []).forEach((v) => {
      const atual = mapa.get(v.produto_nome) ?? { qtd: 0, valor: 0 };
      mapa.set(v.produto_nome, {
        qtd: atual.qtd + Number(v.quantidade),
        valor: atual.valor + Number(v.total),
      });
    });
    return [...mapa.entries()].sort((a, b) => b[1].valor - a[1].valor).slice(0, 8);
  }, [vendas]);

  function exportar() {
    try {
      pdfRelatorioCompleto(
        periodo,
        {
          ordens: ordens ?? [],
          orcamentos: orcamentos ?? [],
          vendas: vendas ?? [],
          transacoes: transacoes ?? [],
          garantias: garantias ?? [],
          clientes: clientes ?? [],
          produtos: produtos ?? [],
        },
        perfil ?? null,
      );
      setAbertoExport(false);
      toast.success("Relatório completo gerado em PDF.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível gerar o relatório.");
    }
  }

  if (isLoading) return <Carregando />;

  const semDados =
    (ordens ?? []).length === 0 && (vendas ?? []).length === 0 && (orcamentos ?? []).length === 0;

  const maxAparelho = aparelhos[0]?.[1].valor || 1;
  const maxServico = servicos[0]?.qtd || 1;

  return (
    <>
      <PageHeader
        titulo="Relatórios"
        descricao="Indicadores calculados a partir dos seus próprios registros — sem estimativas."
        acoes={
          <Botao onClick={() => setAbertoExport(true)}>
            <FileDown className="size-4" /> Exportar relatório
          </Botao>
        }
      />

      {semDados ? (
        <Vazio
          titulo="Ainda não há dados para analisar"
          descricao="Assim que você registrar ordens de serviço, orçamentos e vendas, este painel mostra ticket médio, margem, produtividade da equipe e ranking de aparelhos."
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {(
              [
                ["visao", "Visão geral"],
                ["servicos", "Serviços mais realizados"],
              ] as [Aba, string][]
            ).map(([chave, rotulo]) => (
              <button
                key={chave}
                onClick={() => setAba(chave)}
                className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                  aba === chave
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>

          {aba === "servicos" ? (
            <Painel titulo="Serviços mais realizados">
              {servicos.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum serviço registrado ainda. Abra ordens de serviço ou orçamentos para
                  acompanhar o ranking.
                </p>
              ) : (
                <ul className="space-y-4">
                  {servicos.map((d) => (
                    <li key={d.rotulo}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-2 font-medium">
                          <Wrench className="size-4 shrink-0 text-primary" />
                          <span className="truncate">{d.rotulo}</span>
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {d.qtd}x · {d.concluidos} concluídos · {brl(d.valor)}
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{ width: `${Math.max(6, (d.qtd / maxServico) * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Painel>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ["Receita total", brl(kpis.receita), "reparos + vendas"],
                  ["Lucro estimado", brl(kpis.lucro), `margem de ${kpis.margem}%`],
                  ["Ticket médio de reparo", brl(kpis.ticket), `${kpis.entregues} OS entregues`],
                  [
                    "Aprovação de orçamentos",
                    `${kpis.aprovacao}%`,
                    `${brl(kpis.lucroOrcamentos)} de lucro aprovado`,
                  ],
                ].map(([rotulo, valor, nota]) => (
                  <Painel key={rotulo} className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {rotulo}
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums">{valor}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{nota}</p>
                  </Painel>
                ))}
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                <Painel titulo="Aparelhos que mais geram receita">
                  <ul className="space-y-3">
                    {aparelhos.map(([nome, d]) => (
                      <li key={nome}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="truncate pr-2 font-medium">{nome}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {d.qtd}x · {brl(d.valor)}
                          </span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-primary"
                            style={{ width: `${Math.max(6, (d.valor / maxAparelho) * 100)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </Painel>

                <Painel titulo="Produtividade da equipe">
                  {equipe.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Cadastre técnicos em Cadastros para acompanhar ordens e comissões por
                      profissional.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {equipe.map((t) => (
                        <li key={t.nome} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                          <span className="min-w-0 flex-1 font-medium">{t.nome}</span>
                          <span className="text-xs text-muted-foreground">
                            {t.concluidas}/{t.total} entregues
                          </span>
                          <span className="tabular-nums">{brl(t.valor)}</span>
                          <span className="w-24 text-right font-semibold tabular-nums text-success">
                            {brl(t.comissao)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Painel>

                <Painel titulo="Produtos mais vendidos">
                  {produtosTop.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma venda registrada ainda.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {produtosTop.map(([nome, d]) => (
                        <li key={nome} className="flex items-center gap-3 py-3 text-sm">
                          <BarChart3 className="size-4 shrink-0 text-primary" />
                          <span className="min-w-0 flex-1 truncate font-medium">{nome}</span>
                          <span className="text-xs text-muted-foreground">{d.qtd} un.</span>
                          <span className="font-semibold tabular-nums">{brl(d.valor)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Painel>

                <Painel titulo="Resumo operacional">
                  <dl className="grid grid-cols-2 gap-4 text-sm">
                    {[
                      ["Ordens em andamento", String(kpis.abertas)],
                      ["Ordens entregues", String(kpis.entregues)],
                      ["Ticket médio de venda", brl(kpis.ticketVenda)],
                      [
                        "Itens em estoque",
                        String((produtos ?? []).reduce((s, p) => s + Number(p.estoque), 0)),
                      ],
                      [
                        "Itens abaixo do mínimo",
                        String(
                          (produtos ?? []).filter(
                            (p) => Number(p.estoque) <= Number(p.estoque_minimo),
                          ).length,
                        ),
                      ],
                      ["Orçamentos criados", String((orcamentos ?? []).length)],
                      [
                        "Saldo devedor de serviços",
                        brl((ordens ?? []).reduce((s, o) => s + saldoOrdem(o), 0)),
                      ],
                    ].map(([rotulo, valor]) => (
                      <div key={rotulo}>
                        <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                        <dd className="font-display text-lg font-bold tabular-nums">{valor}</dd>
                      </div>
                    ))}
                  </dl>
                </Painel>
              </div>
            </>
          )}
        </>
      )}

      <Modal
        aberto={abertoExport}
        onFechar={() => setAbertoExport(false)}
        titulo="Exportar relatório completo"
        descricao="Um único PDF explicado com tudo que aconteceu na loja no período escolhido."
      >
        <Campo rotulo="Período">
          <Selecao
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value as PeriodoRelatorio)}
          >
            {(Object.keys(ROTULO_PERIODO) as PeriodoRelatorio[]).map((p) => (
              <option key={p} value={p}>
                {ROTULO_PERIODO[p]}
              </option>
            ))}
          </Selecao>
        </Campo>
        <ul className="mt-4 space-y-1.5 rounded-xl bg-muted/60 p-4 text-xs text-muted-foreground">
          <li>• Resumo financeiro: receita, custos, despesas, a receber, lucro e margem</li>
          <li>• Ordens de serviço abertas no período, com status, técnico e valor</li>
          <li>• Orçamentos emitidos e a resposta de cada cliente</li>
          <li>• Vendas de produtos com forma de pagamento</li>
          <li>• Lançamentos do financeiro, garantias e serviços mais realizados</li>
          <li>• Novos clientes e itens de estoque para repor</li>
        </ul>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAbertoExport(false)}>
            Cancelar
          </Botao>
          <Botao onClick={exportar}>
            <FileDown className="size-4" /> Gerar PDF
          </Botao>
        </div>
      </Modal>
    </>
  );
}
