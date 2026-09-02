import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileDown, MessageCircle, Pencil, Plus, Search, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import {
  Area,
  Botao,
  Campo,
  Carregando,
  Entrada,
  Modal,
  Painel,
  Selecao,
  Vazio,
} from "@/components/app/ui-kit";
import {
  proximoNumero,
  saldoOrdem,
  useLista,
  usePerfil,
  useRemover,
  useSalvar,
  type Cliente,
  type Ordem,
  type Prioridade,
  type StatusOS,
  type Tecnico,
  type Transacao,
} from "@/lib/db";
import { abrirWhatsApp, aplicarTags, brl, brlExato, dataBr, diasRestantes, hojeIso } from "@/lib/format";
import { pdfOrdem } from "@/lib/pdf";

export const Route = createFileRoute("/_authenticated/ordens")({
  head: () => ({
    meta: [
      { title: "Mesa de Reparo · Ordens de Serviço" },
      {
        name: "description",
        content:
          "Controle das ordens de serviço: etapas do reparo, prazos, técnicos, valores e aviso ao cliente por WhatsApp.",
      },
      { property: "og:title", content: "Mesa de Reparo — Ordens de Serviço" },
      {
        property: "og:description",
        content: "Acompanhe cada aparelho do recebimento até a entrega, com OS em PDF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrdensPage,
});

const STATUS: StatusOS[] = [
  "Recebido",
  "Em Reparo",
  "Aguardando Peça",
  "Pronto",
  "Entregue",
  "Interrompido",
];
const ETAPAS = ["Recebimento", "Bancada", "Execução", "Pronto"];

const VAZIO = {
  numero: "",
  cliente_id: null as string | null,
  cliente_nome: "",
  cliente_telefone: "",
  aparelho: "",
  problema: "",
  senha: "",
  acessorios: "",
  tecnico_nome: "",
  status: "Recebido" as StatusOS,
  prioridade: "Média" as Prioridade,
  entrada: hojeIso(),
  previsao: "",
  valor: 0,
  custo: 0,
  valor_pago: 0,
  pago: false,
  etapa: 0,
};

const PAGAMENTOS: Transacao["pagamento"][] = ["Pix", "Dinheiro", "Crédito", "Débito", "Boleto"];

function OrdensPage() {
  const { data: ordens, isLoading } = useLista<Ordem>("ordens", "entrada");
  const { data: clientes } = useLista<Cliente>("clientes", "nome", true);
  const { data: tecnicos } = useLista<Tecnico>("tecnicos", "nome", true);
  const { data: perfil } = usePerfil();
  const salvar = useSalvar<Partial<Ordem> & { id?: string }>("ordens");
  const salvarTransacao = useSalvar<Partial<Transacao>>("transacoes");
  const remover = useRemover("ordens");

  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"Todas" | StatusOS>("Todas");
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<typeof VAZIO & { id?: string }>(VAZIO);
  const [ordemPagamento, setOrdemPagamento] = useState<Ordem | null>(null);
  const [formPag, setFormPag] = useState({
    valor: 0,
    pagamento: "Pix" as Transacao["pagamento"],
    data: hojeIso(),
  });

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (ordens ?? []).filter(
      (o) =>
        (filtro === "Todas" || o.status === filtro) &&
        (!termo ||
          [o.numero, o.cliente_nome, o.aparelho, o.problema, o.tecnico_nome]
            .join(" ")
            .toLowerCase()
            .includes(termo)),
    );
  }, [ordens, busca, filtro]);

  function novo() {
    setForm({ ...VAZIO, numero: proximoNumero("OS", ordens ?? []) });
    setAberto(true);
  }

  function editar(o: Ordem) {
    setForm({ ...VAZIO, ...o, previsao: o.previsao ?? "" });
    setAberto(true);
  }

  async function gravar() {
    if (!form.cliente_nome.trim() || !form.aparelho.trim()) {
      toast.error("Informe o cliente e o aparelho.");
      return;
    }
    const valor = Number(form.valor) || 0;
    const valorPago = Math.max(0, Number(form.valor_pago) || 0);
    try {
      await salvar.mutateAsync({
        ...form,
        previsao: form.previsao || null,
        valor,
        custo: Number(form.custo) || 0,
        valor_pago: valorPago,
        pago: valor > 0 ? valorPago >= valor : form.pago,
      });
      toast.success(form.id ? "Ordem atualizada." : "Ordem de serviço criada.");
      setAberto(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  function abrirPagamento(o: Ordem) {
    setOrdemPagamento(o);
    setFormPag({ valor: saldoOrdem(o), pagamento: "Pix", data: hojeIso() });
  }

  /** Lança um pagamento (total ou parcial) e mantém o restante em aberto na OS. */
  async function gravarPagamento() {
    const o = ordemPagamento;
    if (!o) return;
    const valor = Number(formPag.valor) || 0;
    if (valor <= 0) {
      toast.error("Informe o valor recebido do cliente.");
      return;
    }
    const saldoAtual = saldoOrdem(o);
    if (valor > saldoAtual + 0.001) {
      toast.error(`O saldo devedor desta OS é ${brlExato(saldoAtual)}.`);
      return;
    }
    const pagoTotal = Number(o.valor_pago || 0) + valor;
    try {
      await salvar.mutateAsync({
        id: o.id,
        valor_pago: pagoTotal,
        pago: pagoTotal >= Number(o.valor || 0),
      });
      await salvarTransacao.mutateAsync({
        descricao: `Pagamento ${o.numero} · ${o.cliente_nome}`,
        categoria: "Reparos",
        pagamento: formPag.pagamento,
        status: "Concluído",
        valor,
        data: formPag.data,
      });
      const restante = Math.max(0, Number(o.valor || 0) - pagoTotal);
      toast.success(
        restante > 0
          ? `Pagamento registrado. Saldo devedor: ${brlExato(restante)}.`
          : "Serviço quitado — nada mais a receber.",
      );
      setOrdemPagamento(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registrar o pagamento.");
    }
  }

  async function mudarStatus(o: Ordem, status: StatusOS) {
    const etapa = status === "Pronto" || status === "Entregue" ? 3 : status === "Em Reparo" ? 2 : o.etapa;
    await salvar.mutateAsync({ id: o.id, status, etapa });
    toast.success(`${o.numero} agora está em "${status}".`);
  }

  function avisar(o: Ordem) {
    const modelo =
      perfil?.mensagem_pronta ||
      "Olá {cliente}! Seu {aparelho} está pronto para retirada. Valor: {valor}";
    abrirWhatsApp(
      o.cliente_telefone,
      aplicarTags(modelo, {
        cliente: o.cliente_nome,
        aparelho: o.aparelho,
        valor: brl(Number(o.valor)),
        os: o.numero,
        status: o.status,
        loja: perfil?.nome ?? "",
        link: perfil?.site ?? "",
      }),
    );
  }

  if (isLoading) return <Carregando />;

  return (
    <>
      <PageHeader
        titulo="Mesa de Reparo"
        descricao="Cada aparelho da sua bancada com etapa, prazo, técnico e valor — tudo salvo na sua conta."
        acoes={
          <Botao onClick={novo}>
            <Plus className="size-4" /> Nova ordem
          </Botao>
        }
      />

      <Painel className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Entrada
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por OS, cliente, aparelho ou técnico"
              className="pl-9"
            />
          </div>
          <Selecao
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as "Todas" | StatusOS)}
            className="w-48"
          >
            <option value="Todas">Todos os status</option>
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Selecao>
        </div>
      </Painel>

      {lista.length === 0 ? (
        <Vazio
          titulo="Nenhuma ordem por aqui"
          descricao="Abra a primeira ordem de serviço informando o cliente, o aparelho e o problema relatado. Você poderá gerar a OS em PDF e avisar o cliente pelo WhatsApp."
          acao={<Botao onClick={novo}>Abrir primeira ordem</Botao>}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {lista.map((o) => {
            const dias = o.previsao ? diasRestantes(o.previsao) : null;
            return (
              <Painel key={o.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold">
                      {o.numero} · {o.cliente_nome}
                    </p>
                    <p className="text-sm text-muted-foreground">{o.aparelho}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={o.prioridade} />
                    <StatusBadge status={o.status} />
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{o.problema}</p>

                <div className="mt-4 flex gap-1.5">
                  {ETAPAS.map((etapa, i) => (
                    <div key={etapa} className="flex-1">
                      <div
                        className={
                          i <= o.etapa ? "h-1.5 rounded-full bg-primary" : "h-1.5 rounded-full bg-muted"
                        }
                      />
                      <p className="mt-1 text-[10px] text-muted-foreground">{etapa}</p>
                    </div>
                  ))}
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-muted-foreground">Técnico</dt>
                    <dd className="font-semibold">{o.tecnico_nome || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Entrada</dt>
                    <dd className="font-semibold">{dataBr(o.entrada)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Previsão</dt>
                    <dd
                      className={
                        dias !== null && dias < 0 && o.status !== "Entregue"
                          ? "font-semibold text-destructive"
                          : "font-semibold"
                      }
                    >
                      {dataBr(o.previsao)}
                      {dias !== null && o.status !== "Entregue" && (
                        <span className="ml-1 opacity-70">
                          ({dias < 0 ? `${Math.abs(dias)}d atraso` : `${dias}d`})
                        </span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Valor</dt>
                    <dd className="font-semibold">
                      {brl(Number(o.valor))}
                      {saldoOrdem(o) > 0 ? (
                        <span className="ml-1 text-warning">
                          · falta {brl(saldoOrdem(o))}
                        </span>
                      ) : (
                        <span className="ml-1 text-success">· quitado</span>
                      )}
                    </dd>
                    {Number(o.valor_pago || 0) > 0 && saldoOrdem(o) > 0 && (
                      <dd className="text-[11px] text-muted-foreground">
                        pago {brl(Number(o.valor_pago))} de {brl(Number(o.valor))}
                      </dd>
                    )}
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Selecao
                    value={o.status}
                    onChange={(e) => mudarStatus(o, e.target.value as StatusOS)}
                    className="h-9 w-44 text-xs"
                  >
                    {STATUS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Selecao>
                  <Botao
                    variante="contorno"
                    onClick={() => abrirPagamento(o)}
                    disabled={saldoOrdem(o) <= 0}
                    className="h-9 px-3 text-xs"
                  >
                    <Wallet className="size-3.5" /> Pagamento
                  </Botao>
                  <Botao variante="contorno" onClick={() => avisar(o)} className="h-9 px-3 text-xs">
                    <MessageCircle className="size-3.5" /> Avisar no WhatsApp
                  </Botao>
                  <Botao
                    variante="contorno"
                    onClick={() => pdfOrdem(o, perfil ?? null)}
                    className="h-9 px-3 text-xs"
                  >
                    <FileDown className="size-3.5" /> OS em PDF
                  </Botao>
                  <Botao variante="sutil" onClick={() => editar(o)} className="h-9 px-3 text-xs">
                    <Pencil className="size-3.5" /> Editar
                  </Botao>
                  <Botao
                    variante="sutil"
                    onClick={() => {
                      if (confirm(`Excluir a ordem ${o.numero}?`)) remover.mutate(o.id);
                    }}
                    className="h-9 px-3 text-xs text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Botao>
                </div>
              </Painel>
            );
          })}
        </div>
      )}

      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={form.id ? `Editar ${form.numero}` : "Nova ordem de serviço"}
        descricao="Os campos aparecem na OS em PDF entregue ao cliente."
        largura="max-w-2xl"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Número da OS">
            <Entrada
              value={form.numero}
              onChange={(e) => setForm({ ...form, numero: e.target.value })}
            />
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
              placeholder="Ex: iPhone 12 Pro 128GB"
            />
          </Campo>
          <Campo rotulo="Senha / desbloqueio">
            <Entrada
              value={form.senha}
              onChange={(e) => setForm({ ...form, senha: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Problema relatado" className="sm:col-span-2">
            <Area
              value={form.problema}
              onChange={(e) => setForm({ ...form, problema: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Acessórios entregues" className="sm:col-span-2">
            <Entrada
              value={form.acessorios}
              onChange={(e) => setForm({ ...form, acessorios: e.target.value })}
              placeholder="Capa, película, carregador..."
            />
          </Campo>
          <Campo rotulo="Técnico responsável">
            <Selecao
              value={form.tecnico_nome}
              onChange={(e) => setForm({ ...form, tecnico_nome: e.target.value })}
            >
              <option value="">Sem definição</option>
              {(tecnicos ?? []).map((t) => (
                <option key={t.id} value={t.nome}>
                  {t.nome}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Prioridade">
            <Selecao
              value={form.prioridade}
              onChange={(e) => setForm({ ...form, prioridade: e.target.value as Prioridade })}
            >
              {["Baixa", "Média", "Alta"].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Data de entrada">
            <Entrada
              type="date"
              value={form.entrada}
              onChange={(e) => setForm({ ...form, entrada: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Previsão de entrega">
            <Entrada
              type="date"
              value={form.previsao}
              onChange={(e) => setForm({ ...form, previsao: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Valor do serviço (R$)">
            <Entrada
              type="number"
              min={0}
              value={form.valor}
              onChange={(e) => setForm({ ...form, valor: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Custo de peças (R$)">
            <Entrada
              type="number"
              min={0}
              value={form.custo}
              onChange={(e) => setForm({ ...form, custo: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Status">
            <Selecao
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as StatusOS })}
            >
              {STATUS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Valor já pago (R$)">
            <Entrada
              type="number"
              min={0}
              value={form.valor_pago}
              onChange={(e) => setForm({ ...form, valor_pago: Number(e.target.value) })}
            />
          </Campo>
          <p className="sm:col-span-2 text-xs text-muted-foreground">
            Saldo devedor desta ordem:{" "}
            <strong className="text-warning">
              {brlExato(Math.max(0, Number(form.valor || 0) - Number(form.valor_pago || 0)))}
            </strong>
            . Pagamentos parciais podem ser lançados depois pelo botão “Pagamento” no cartão da OS.
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAberto(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravar} disabled={salvar.isPending}>
            {form.id ? "Salvar alterações" : "Criar ordem"}
          </Botao>
        </div>
      </Modal>

      <Modal
        aberto={!!ordemPagamento}
        onFechar={() => setOrdemPagamento(null)}
        titulo={`Registrar pagamento · ${ordemPagamento?.numero ?? ""}`}
        descricao={
          ordemPagamento
            ? `${ordemPagamento.cliente_nome} · serviço de ${brlExato(Number(ordemPagamento.valor))} · já pago ${brlExato(Number(ordemPagamento.valor_pago || 0))} · saldo devedor ${brlExato(saldoOrdem(ordemPagamento))}`
            : ""
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Valor recebido agora (R$)">
            <Entrada
              type="number"
              min={0}
              value={formPag.valor}
              onChange={(e) => setFormPag({ ...formPag, valor: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Forma de pagamento">
            <Selecao
              value={formPag.pagamento}
              onChange={(e) =>
                setFormPag({ ...formPag, pagamento: e.target.value as Transacao["pagamento"] })
              }
            >
              {PAGAMENTOS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Data do pagamento">
            <Entrada
              type="date"
              value={formPag.data}
              onChange={(e) => setFormPag({ ...formPag, data: e.target.value })}
            />
          </Campo>
          <div className="flex items-end">
            <Botao
              variante="contorno"
              onClick={() =>
                ordemPagamento && setFormPag({ ...formPag, valor: saldoOrdem(ordemPagamento) })
              }
            >
              Quitar valor total
            </Botao>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setOrdemPagamento(null)}>
            Cancelar
          </Botao>
          <Botao onClick={gravarPagamento} disabled={salvar.isPending || salvarTransacao.isPending}>
            Registrar pagamento
          </Botao>
        </div>
      </Modal>
    </>
  );
}
