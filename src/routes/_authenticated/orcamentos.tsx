import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileDown, MessageCircle, Pencil, Plus, Trash2, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import {
  Area,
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
  proximoNumero,
  totalOrcamento,
  useLista,
  usePerfil,
  useRemover,
  useSalvar,
  type Cliente,
  type Orcamento,
  type Ordem,
  type ServicoOrcamento,
  type StatusOrcamento,
} from "@/lib/db";
import { abrirWhatsApp, aplicarTags, brl, dataBr, hojeIso } from "@/lib/format";
import { pdfOrcamento } from "@/lib/pdf";

export const Route = createFileRoute("/_authenticated/orcamentos")({
  head: () => ({
    meta: [
      { title: "Orçamentos · Aprovação e conversão em OS" },
      {
        name: "description",
        content:
          "Monte orçamentos com serviços, custos e lucro, envie ao cliente pelo WhatsApp em PDF e converta os aprovados em ordem de serviço.",
      },
      { property: "og:title", content: "Orçamentos — aprovação e conversão em OS" },
      {
        property: "og:description",
        content: "Cada orçamento com valor, custo, lucro e um clique para virar ordem de serviço.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrcamentosPage,
});

const COLUNAS: StatusOrcamento[] = ["Pendente", "Enviado", "Aprovado", "Recusado"];

const VAZIO = {
  numero: "",
  cliente_id: null as string | null,
  cliente_nome: "",
  cliente_telefone: "",
  aparelho: "",
  problema: "",
  senha: "",
  acessorios: "",
  servicos: [{ descricao: "", valor: 0, custo: 0 }] as ServicoOrcamento[],
  status: "Pendente" as StatusOrcamento,
};

function OrcamentosPage() {
  const { data: orcamentos, isLoading } = useLista<Orcamento>("orcamentos");
  const { data: clientes } = useLista<Cliente>("clientes", "nome", true);
  const { data: ordens } = useLista<Ordem>("ordens", "entrada");
  const { data: perfil } = usePerfil();
  const salvar = useSalvar<Partial<Orcamento> & { id?: string }>("orcamentos");
  const salvarOrdem = useSalvar<Partial<Ordem>>("ordens");
  const remover = useRemover("orcamentos");

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<typeof VAZIO & { id?: string }>(VAZIO);

  const resumo = useMemo(() => {
    const lista = orcamentos ?? [];
    const soma = (f: (o: Orcamento) => number) => lista.reduce((s, o) => s + f(o), 0);
    const aprovados = lista.filter((o) => o.status === "Aprovado");
    return {
      total: lista.length,
      abertos: lista.filter((o) => o.status === "Pendente" || o.status === "Enviado").length,
      emAberto: soma((o) =>
        o.status === "Pendente" || o.status === "Enviado" ? totalOrcamento(o).valor : 0,
      ),
      aprovado: aprovados.reduce((s, o) => s + totalOrcamento(o).valor, 0),
      lucro: aprovados.reduce((s, o) => s + totalOrcamento(o).lucro, 0),
      conversao: lista.length ? Math.round((aprovados.length / lista.length) * 100) : 0,
    };
  }, [orcamentos]);

  function novo() {
    setForm({ ...VAZIO, numero: proximoNumero("ORC", orcamentos ?? []) });
    setAberto(true);
  }

  function editar(o: Orcamento) {
    setForm({
      ...VAZIO,
      ...o,
      servicos: Array.isArray(o.servicos) && o.servicos.length ? o.servicos : VAZIO.servicos,
    });
    setAberto(true);
  }

  function setServico(i: number, campo: keyof ServicoOrcamento, valor: string) {
    setForm((f) => ({
      ...f,
      servicos: f.servicos.map((s, idx) =>
        idx === i
          ? { ...s, [campo]: campo === "descricao" ? valor : Number(valor) || 0 }
          : s,
      ),
    }));
  }

  async function gravar() {
    if (!form.cliente_nome.trim() || !form.aparelho.trim()) {
      toast.error("Informe o cliente e o aparelho.");
      return;
    }
    const servicos = form.servicos.filter((s) => s.descricao.trim() || s.valor > 0);
    if (!servicos.length) {
      toast.error("Adicione pelo menos um serviço ao orçamento.");
      return;
    }
    try {
      await salvar.mutateAsync({ ...form, servicos });
      toast.success(form.id ? "Orçamento atualizado." : "Orçamento criado.");
      setAberto(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  async function mudarStatus(o: Orcamento, status: StatusOrcamento) {
    await salvar.mutateAsync({ id: o.id, status });
    toast.success(`${o.numero} marcado como "${status}".`);
  }

  async function converter(o: Orcamento) {
    const { valor, custo } = totalOrcamento(o);
    try {
      await salvarOrdem.mutateAsync({
        numero: proximoNumero("OS", ordens ?? []),
        cliente_id: o.cliente_id,
        cliente_nome: o.cliente_nome,
        cliente_telefone: o.cliente_telefone,
        aparelho: o.aparelho,
        problema: o.problema,
        senha: o.senha,
        acessorios: o.acessorios,
        status: "Recebido",
        prioridade: "Média",
        entrada: hojeIso(),
        valor,
        custo,
        etapa: 0,
      });
      await salvar.mutateAsync({ id: o.id, status: "Aprovado" });
      toast.success("Ordem de serviço criada a partir do orçamento.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível converter.");
    }
  }

  function enviar(o: Orcamento) {
    const { valor } = totalOrcamento(o);
    const modelo =
      "Olá {cliente}! Segue o orçamento {os} para o seu {aparelho}: {valor}. Posso seguir com o serviço?";
    abrirWhatsApp(
      o.cliente_telefone,
      aplicarTags(modelo, {
        cliente: o.cliente_nome,
        aparelho: o.aparelho,
        valor: brl(valor),
        os: o.numero,
        loja: perfil?.nome ?? "",
      }),
    );
    if (o.status === "Pendente") salvar.mutate({ id: o.id, status: "Enviado" });
  }

  if (isLoading) return <Carregando />;

  const totalForm = form.servicos.reduce(
    (acc, s) => ({
      valor: acc.valor + Number(s.valor || 0),
      custo: acc.custo + Number(s.custo || 0),
    }),
    { valor: 0, custo: 0 },
  );

  return (
    <>
      <PageHeader
        titulo="Orçamentos"
        descricao="Monte a proposta, envie pelo WhatsApp em PDF e converta o aprovado em ordem de serviço com um clique."
        acoes={
          <Botao onClick={novo}>
            <Plus className="size-4" /> Novo orçamento
          </Botao>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Em aberto", brl(resumo.emAberto), `${resumo.abertos} aguardando resposta`],
          ["Aprovado", brl(resumo.aprovado), `${resumo.total} orçamentos no total`],
          ["Lucro previsto", brl(resumo.lucro), "valor menos custo das peças"],
          ["Taxa de aprovação", `${resumo.conversao}%`, "aprovados sobre o total"],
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

      {(orcamentos ?? []).length === 0 ? (
        <Vazio
          titulo="Nenhum orçamento criado"
          descricao="Crie o primeiro orçamento com os serviços, valores e custos. O sistema calcula o lucro, gera o PDF e envia ao cliente pelo WhatsApp."
          acao={<Botao onClick={novo}>Criar primeiro orçamento</Botao>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
          {COLUNAS.map((coluna) => {
            const itens = (orcamentos ?? []).filter((o) => o.status === coluna);
            return (
              <div key={coluna} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <p className="font-display text-sm font-bold">{coluna}</p>
                  <Chip tom={coluna === "Aprovado" ? "ok" : coluna === "Recusado" ? "erro" : "marca"}>
                    {itens.length}
                  </Chip>
                </div>
                {itens.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                    Nada em {coluna.toLowerCase()}.
                  </p>
                )}
                {itens.map((o) => {
                  const t = totalOrcamento(o);
                  return (
                    <Painel key={o.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold">{o.numero}</p>
                          <p className="truncate text-xs text-muted-foreground">{o.cliente_nome}</p>
                        </div>
                        <StatusBadge status={o.status} />
                      </div>
                      <p className="mt-2 text-sm font-medium">{o.aparelho}</p>
                      <p className="line-clamp-2 text-xs text-muted-foreground">{o.problema}</p>
                      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Valor</dt>
                          <dd className="font-semibold tabular-nums">{brl(t.valor)}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Custo</dt>
                          <dd className="font-semibold tabular-nums">{brl(t.custo)}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Lucro</dt>
                          <dd className="font-semibold tabular-nums text-success">{brl(t.lucro)}</dd>
                        </div>
                      </dl>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Criado em {dataBr(o.created_at?.slice(0, 10))}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <Selecao
                          value={o.status}
                          onChange={(e) => mudarStatus(o, e.target.value as StatusOrcamento)}
                          className="h-8 w-full text-xs"
                        >
                          {COLUNAS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </Selecao>
                        <Botao variante="contorno" onClick={() => enviar(o)} className="h-8 px-2 text-xs">
                          <MessageCircle className="size-3.5" /> Enviar
                        </Botao>
                        <Botao
                          variante="contorno"
                          onClick={() => pdfOrcamento(o, perfil ?? null)}
                          className="h-8 px-2 text-xs"
                        >
                          <FileDown className="size-3.5" /> PDF
                        </Botao>
                        {o.status !== "Recusado" && (
                          <Botao onClick={() => converter(o)} className="h-8 px-2 text-xs">
                            <Wrench className="size-3.5" /> Virar OS
                          </Botao>
                        )}
                        <Botao variante="sutil" onClick={() => editar(o)} className="h-8 px-2 text-xs">
                          <Pencil className="size-3.5" />
                        </Botao>
                        <Botao
                          variante="sutil"
                          onClick={() => {
                            if (confirm(`Excluir o orçamento ${o.numero}?`)) remover.mutate(o.id);
                          }}
                          className="h-8 px-2 text-xs text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Botao>
                      </div>
                    </Painel>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={form.id ? `Editar ${form.numero}` : "Novo orçamento"}
        descricao="Os serviços listados aparecem no PDF enviado ao cliente."
        largura="max-w-2xl"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Número">
            <Entrada value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} />
          </Campo>
          <Campo rotulo="Cliente cadastrado">
            <Selecao
              value={form.cliente_id ?? ""}
              onChange={(e) => {
                const c = (clientes ?? []).find((x) => x.id === e.target.value);
                setForm({
                  ...form,
                  cliente_id: c?.id ?? null,
                  cliente_nome: c?.nome ?? form.cliente_nome,
                  cliente_telefone: c?.telefone ?? form.cliente_telefone,
                });
              }}
            >
              <option value="">Digitar manualmente</option>
              {(clientes ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Nome do cliente *">
            <Entrada
              value={form.cliente_nome}
              onChange={(e) => setForm({ ...form, cliente_nome: e.target.value })}
            />
          </Campo>
          <Campo rotulo="WhatsApp do cliente">
            <Entrada
              value={form.cliente_telefone}
              onChange={(e) => setForm({ ...form, cliente_telefone: e.target.value })}
              placeholder="(11) 98888-0000"
            />
          </Campo>
          <Campo rotulo="Aparelho *">
            <Entrada
              value={form.aparelho}
              onChange={(e) => setForm({ ...form, aparelho: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Senha / desbloqueio">
            <Entrada value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
          </Campo>
          <Campo rotulo="Problema relatado" className="sm:col-span-2">
            <Area value={form.problema} onChange={(e) => setForm({ ...form, problema: e.target.value })} />
          </Campo>
          <Campo rotulo="Acessórios entregues" className="sm:col-span-2">
            <Entrada
              value={form.acessorios}
              onChange={(e) => setForm({ ...form, acessorios: e.target.value })}
            />
          </Campo>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-bold">Serviços</p>
            <Botao
              variante="contorno"
              className="h-8 px-3 text-xs"
              onClick={() =>
                setForm((f) => ({ ...f, servicos: [...f.servicos, { descricao: "", valor: 0, custo: 0 }] }))
              }
            >
              <Plus className="size-3.5" /> Adicionar
            </Botao>
          </div>
          <div className="mt-2 space-y-2">
            {form.servicos.map((s, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_110px_110px_36px]">
                <Entrada
                  value={s.descricao}
                  onChange={(e) => setServico(i, "descricao", e.target.value)}
                  placeholder="Ex: Troca de tela original"
                />
                <Entrada
                  type="number"
                  min={0}
                  value={s.valor}
                  onChange={(e) => setServico(i, "valor", e.target.value)}
                  placeholder="Valor"
                />
                <Entrada
                  type="number"
                  min={0}
                  value={s.custo}
                  onChange={(e) => setServico(i, "custo", e.target.value)}
                  placeholder="Custo"
                />
                <Botao
                  variante="sutil"
                  className="h-10 px-0 text-destructive"
                  onClick={() =>
                    setForm((f) => ({ ...f, servicos: f.servicos.filter((_, idx) => idx !== i) }))
                  }
                >
                  <X className="size-4" />
                </Botao>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 rounded-xl bg-muted/60 px-4 py-3 text-sm">
            <span>
              Valor: <strong className="tabular-nums">{brl(totalForm.valor)}</strong>
            </span>
            <span>
              Custo: <strong className="tabular-nums">{brl(totalForm.custo)}</strong>
            </span>
            <span className="text-success">
              Lucro: <strong className="tabular-nums">{brl(totalForm.valor - totalForm.custo)}</strong>
            </span>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAberto(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravar} disabled={salvar.isPending}>
            {form.id ? "Salvar alterações" : "Criar orçamento"}
          </Botao>
        </div>
      </Modal>
    </>
  );
}
