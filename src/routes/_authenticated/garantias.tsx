import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileDown, MessageCircle, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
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
  useLista,
  usePerfil,
  useRemover,
  useSalvar,
  type Cliente,
  type Garantia,
} from "@/lib/db";
import { abrirWhatsApp, dataBr, diasRestantes, hojeIso } from "@/lib/format";
import { pdfGarantia } from "@/lib/pdf";

export const Route = createFileRoute("/_authenticated/garantias")({
  head: () => ({
    meta: [
      { title: "Termos e Garantias · Prazos por cliente" },
      {
        name: "description",
        content:
          "Controle das garantias de reparos e vendas com dias restantes, alerta de vencimento, termo em PDF e aviso ao cliente por WhatsApp.",
      },
      { property: "og:title", content: "Termos e Garantias — prazos por cliente" },
      {
        property: "og:description",
        content: "Garantias vigentes, vencendo e expiradas com termo em PDF pronto para entregar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GarantiasPage,
});

function somaDias(iso: string, dias: number) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

const VAZIO = {
  cliente_nome: "",
  cliente_telefone: "",
  item: "",
  tipo: "Reparo" as Garantia["tipo"],
  servico_em: hojeIso(),
  vence_em: somaDias(hojeIso(), 90),
};

function GarantiasPage() {
  const { data: garantias, isLoading } = useLista<Garantia>("garantias", "vence_em", true);
  const { data: clientes } = useLista<Cliente>("clientes", "nome", true);
  const { data: perfil } = usePerfil();
  const salvar = useSalvar<Partial<Garantia> & { id?: string }>("garantias");
  const remover = useRemover("garantias");

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<typeof VAZIO & { id?: string }>(VAZIO);
  const [filtro, setFiltro] = useState<"Todas" | "Vigentes" | "Vencendo" | "Expiradas">("Todas");

  const grupos = useMemo(() => {
    const lista = garantias ?? [];
    const vigentes = lista.filter((g) => diasRestantes(g.vence_em) > 15);
    const vencendo = lista.filter((g) => {
      const d = diasRestantes(g.vence_em);
      return d >= 0 && d <= 15;
    });
    const expiradas = lista.filter((g) => diasRestantes(g.vence_em) < 0);
    return { vigentes, vencendo, expiradas };
  }, [garantias]);

  const lista = useMemo(() => {
    if (filtro === "Vigentes") return grupos.vigentes;
    if (filtro === "Vencendo") return grupos.vencendo;
    if (filtro === "Expiradas") return grupos.expiradas;
    return garantias ?? [];
  }, [filtro, grupos, garantias]);

  async function gravar() {
    if (!form.cliente_nome.trim() || !form.item.trim()) {
      toast.error("Informe o cliente e o item garantido.");
      return;
    }
    try {
      await salvar.mutateAsync(form);
      toast.success(form.id ? "Garantia atualizada." : "Garantia registrada.");
      setAberto(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  function avisar(g: Garantia) {
    const dias = diasRestantes(g.vence_em);
    abrirWhatsApp(
      g.cliente_telefone,
      dias >= 0
        ? `Olá ${g.cliente_nome}! Sua garantia de ${g.item} é válida até ${dataBr(g.vence_em)} (${dias} dias restantes). Qualquer problema, é só chamar aqui. — ${perfil?.nome ?? ""}`
        : `Olá ${g.cliente_nome}! A garantia de ${g.item} venceu em ${dataBr(g.vence_em)}. Se precisar de uma nova revisão, temos condições especiais. — ${perfil?.nome ?? ""}`,
    );
  }

  if (isLoading) return <Carregando />;

  return (
    <>
      <PageHeader
        titulo="Termos e Garantias"
        descricao="Cada reparo e venda com prazo de garantia controlado, termo em PDF e aviso automático ao cliente."
        acoes={
          <Botao
            onClick={() => {
              setForm(VAZIO);
              setAberto(true);
            }}
          >
            <Plus className="size-4" /> Nova garantia
          </Botao>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          ["Vigentes", grupos.vigentes.length, "ok"],
          ["Vencendo em 15 dias", grupos.vencendo.length, "alerta"],
          ["Expiradas", grupos.expiradas.length, "erro"],
        ].map(([rotulo, qtd, tom]) => (
          <Painel key={String(rotulo)} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {rotulo}
              </p>
              <Chip tom={String(tom)}>{String(qtd)}</Chip>
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{String(qtd)}</p>
          </Painel>
        ))}
      </div>

      <Painel className="mb-4">
        <Selecao
          value={filtro}
          onChange={(e) => setFiltro(e.target.value as typeof filtro)}
          className="w-56"
        >
          <option value="Todas">Todas as garantias</option>
          <option value="Vigentes">Somente vigentes</option>
          <option value="Vencendo">Vencendo em 15 dias</option>
          <option value="Expiradas">Expiradas</option>
        </Selecao>
      </Painel>

      {lista.length === 0 ? (
        <Vazio
          titulo="Nenhuma garantia registrada"
          descricao="Registre a garantia de cada reparo ou venda para acompanhar o prazo e entregar o termo assinado ao cliente."
          acao={
            <Botao
              onClick={() => {
                setForm(VAZIO);
                setAberto(true);
              }}
            >
              Registrar primeira garantia
            </Botao>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((g) => {
            const dias = diasRestantes(g.vence_em);
            const tom = dias < 0 ? "erro" : dias <= 15 ? "alerta" : "ok";
            return (
              <Painel key={g.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold">{g.cliente_nome}</p>
                    <p className="text-sm text-muted-foreground">{g.item}</p>
                  </div>
                  <Chip tom={tom}>
                    {dias < 0 ? `vencida há ${Math.abs(dias)}d` : `${dias}d restantes`}
                  </Chip>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Tipo</dt>
                    <dd className="font-semibold">{g.tipo}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Serviço em</dt>
                    <dd className="font-semibold">{dataBr(g.servico_em)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Vence em</dt>
                    <dd className="font-semibold">{dataBr(g.vence_em)}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Botao
                    variante="contorno"
                    className="h-8 px-2 text-xs"
                    onClick={() => pdfGarantia(g, perfil ?? null)}
                  >
                    <FileDown className="size-3.5" /> Termo em PDF
                  </Botao>
                  <Botao variante="contorno" className="h-8 px-2 text-xs" onClick={() => avisar(g)}>
                    <MessageCircle className="size-3.5" /> Avisar
                  </Botao>
                  <Botao
                    variante="sutil"
                    className="h-8 px-2 text-xs"
                    onClick={() => {
                      setForm({ ...VAZIO, ...g });
                      setAberto(true);
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Botao>
                  <Botao
                    variante="sutil"
                    className="h-8 px-2 text-xs text-destructive"
                    onClick={() => {
                      if (confirm(`Excluir a garantia de ${g.cliente_nome}?`)) remover.mutate(g.id);
                    }}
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
        titulo={form.id ? "Editar garantia" : "Nova garantia"}
        descricao="Escolha o prazo e o sistema calcula os dias restantes automaticamente."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Cliente cadastrado" className="sm:col-span-2">
            <Selecao
              value={form.cliente_nome}
              onChange={(e) => {
                const c = (clientes ?? []).find((x) => x.nome === e.target.value);
                setForm({
                  ...form,
                  cliente_nome: e.target.value,
                  cliente_telefone: c?.telefone ?? form.cliente_telefone,
                });
              }}
            >
              <option value="">Digitar manualmente</option>
              {(clientes ?? []).map((c) => (
                <option key={c.id} value={c.nome}>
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
          <Campo rotulo="WhatsApp">
            <Entrada
              value={form.cliente_telefone}
              onChange={(e) => setForm({ ...form, cliente_telefone: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Item / serviço garantido *" className="sm:col-span-2">
            <Entrada
              value={form.item}
              onChange={(e) => setForm({ ...form, item: e.target.value })}
              placeholder="Ex: Troca de tela iPhone 12 · Fone Bluetooth XY"
            />
          </Campo>
          <Campo rotulo="Tipo">
            <Selecao
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value as Garantia["tipo"] })}
            >
              <option value="Reparo">Reparo</option>
              <option value="Venda">Venda</option>
            </Selecao>
          </Campo>
          <Campo rotulo="Prazo">
            <Selecao
              value={String(diasRestantes(form.vence_em) - diasRestantes(form.servico_em))}
              onChange={(e) =>
                setForm({ ...form, vence_em: somaDias(form.servico_em, Number(e.target.value)) })
              }
            >
              {[30, 60, 90, 180, 365].map((d) => (
                <option key={d} value={d}>
                  {d} dias
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Data do serviço/venda">
            <Entrada
              type="date"
              value={form.servico_em}
              onChange={(e) => setForm({ ...form, servico_em: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Vencimento">
            <Entrada
              type="date"
              value={form.vence_em}
              onChange={(e) => setForm({ ...form, vence_em: e.target.value })}
            />
          </Campo>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAberto(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravar} disabled={salvar.isPending}>
            <ShieldCheck className="size-4" /> {form.id ? "Salvar" : "Registrar garantia"}
          </Botao>
        </div>
      </Modal>
    </>
  );
}
