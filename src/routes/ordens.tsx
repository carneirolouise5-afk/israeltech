import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowRightCircle,
  Copy,
  Eye,
  FileDown,
  Flag,
  ImagePlus,
  MessageCircle,
  MoreVertical,
  Pause,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
} from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { StatCard } from "@/components/app/stat-card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { brl, brlExato, dataBr, ordens as base, type Ordem, type StatusOS } from "@/lib/data";

export const Route = createFileRoute("/ordens")({
  component: MesaDeReparo,
  head: () => ({
    meta: [
      { title: "Mesa de Reparo · Ordens de Serviço" },
      {
        name: "description",
        content:
          "Controle das ordens de serviço na bancada: prioridade, status, link de acompanhamento por WhatsApp e geração de PDF.",
      },
      { property: "og:title", content: "Mesa de Reparo · Ordens de Serviço" },
      {
        property: "og:description",
        content: "Acompanhe cada aparelho na bancada, avance o status e avise o cliente em um clique.",
      },
    ],
  }),
});

const FILTROS = ["Todas", "Recebido", "Em Reparo", "Aguardando Peça", "Pronto", "Entregue"] as const;
const ETAPAS = ["Recebimento", "Bancada", "Execução", "Pronto"];
const PROXIMO: Record<StatusOS, StatusOS> = {
  Recebido: "Em Reparo",
  "Em Reparo": "Aguardando Peça",
  "Aguardando Peça": "Pronto",
  Pronto: "Entregue",
  Entregue: "Entregue",
  Interrompido: "Em Reparo",
};

function MesaDeReparo() {
  const [lista, setLista] = useState<Ordem[]>(base);
  const [filtro, setFiltro] = useState<string>("Todas");
  const [busca, setBusca] = useState("");
  const [detalhe, setDetalhe] = useState<Ordem | null>(null);
  const [previa, setPrevia] = useState(false);

  const visiveis = useMemo(
    () =>
      lista.filter(
        (o) =>
          (filtro === "Todas" || o.status === filtro) &&
          (o.cliente + o.aparelho + o.id).toLowerCase().includes(busca.toLowerCase()),
      ),
    [lista, filtro, busca],
  );

  const atualizar = (id: string, patch: Partial<Ordem>) =>
    setLista((l) => l.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  return (
    <>
      <PageHeader
        titulo="Mesa de Reparo"
        descricao="Ordens de serviço em andamento com ações rápidas, prioridade e link de acompanhamento em tempo real."
        acoes={
          <Button onClick={() => toast.success("Fluxo de nova ordem iniciado")}>
            <Plus className="size-4" /> Nova ordem
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Na bancada"
          value={lista.filter((o) => o.status === "Em Reparo").length}
          icon={<ArrowRightCircle className="size-5" />}
        />
        <StatCard
          label="Aguardando peça"
          value={lista.filter((o) => o.status === "Aguardando Peça").length}
          icon={<Pause className="size-5" />}
          tone="warning"
          delay={60}
        />
        <StatCard
          label="Prontos"
          value={lista.filter((o) => o.status === "Pronto").length}
          icon={<Flag className="size-5" />}
          tone="success"
          delay={120}
        />
        <StatCard
          label="Em aberto (valor)"
          value={lista.filter((o) => !o.pago).reduce((s, o) => s + o.valor, 0)}
          format={brl}
          icon={<FileDown className="size-5" />}
          tone="info"
          delay={180}
        />
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Tabs value={filtro} onValueChange={setFiltro}>
          <TabsList className="flex-wrap">
            {FILTROS.map((f) => (
              <TabsTrigger key={f} value={f}>
                {f}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar ordem, cliente..."
            className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        {visiveis.map((o, i) => (
          <article
            key={o.id}
            style={{ animationDelay: `${i * 50}ms` }}
            className="animate-rise surface-card relative overflow-hidden p-5"
          >
            <span
              className={`absolute inset-y-0 left-0 w-1.5 ${
                o.prioridade === "Alta"
                  ? "bg-destructive"
                  : o.prioridade === "Média"
                    ? "bg-warning"
                    : "bg-primary"
              }`}
            />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold">{o.cliente}</h3>
                  <span className="text-xs font-semibold text-muted-foreground">{o.id}</span>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{o.aparelho}</p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Ações da ordem">
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Ações rápidas</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => toast.info(`Editando ${o.id}`)}>
                    <Pencil className="size-4" /> Editar ordem de serviço
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toast.success("PDF gerado para impressão")}>
                    <Printer className="size-4" /> Imprimir PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toast.success(`WhatsApp aberto para ${o.telefone}`)}>
                    <MessageCircle className="size-4" /> WhatsApp — apenas contatar
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Flag className="size-4" /> Definir prioridade
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {(["Baixa", "Média", "Alta"] as const).map((p) => (
                        <DropdownMenuItem
                          key={p}
                          onClick={() => {
                            atualizar(o.id, { prioridade: p });
                            toast.success(`Prioridade ${p} definida`);
                          }}
                        >
                          {p}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      const novo = PROXIMO[o.status];
                      atualizar(o.id, {
                        status: novo,
                        etapa: Math.min(3, o.etapa + 1),
                      });
                      if (novo === "Pronto")
                        toast.success("Status “Pronto”: mensagem automática gerada para o cliente");
                      else toast.success(`Status avançado para ${novo}`);
                    }}
                  >
                    <ArrowRightCircle className="size-4" /> Avançar status
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => {
                      atualizar(o.id, { status: "Interrompido" });
                      toast.warning("Reparo interrompido");
                    }}
                  >
                    <Pause className="size-4" /> Interromper reparo
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <p className="mt-3 line-clamp-2 text-sm">{o.problema}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={o.status} />
              <StatusBadge status={o.prioridade} />
              {o.pago && <StatusBadge status="Pago" />}
              <span className="text-xs text-muted-foreground">
                Entrada {dataBr(o.entrada)} · Previsão {dataBr(o.previsao)}
              </span>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>{ETAPAS[o.etapa]}</span>
                <span>{Math.round(((o.etapa + 1) / 4) * 100)}%</span>
              </div>
              <Progress value={((o.etapa + 1) / 4) * 100} className="h-2" />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="text-sm">
                <span className="font-display text-lg font-bold">{brl(o.valor)}</span>
                <span className="ml-2 text-muted-foreground">lucro {brl(o.valor - o.custo)}</span>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setDetalhe(o)}>
                <Share2 className="size-4" /> Link de acompanhamento
              </Button>
            </div>
          </article>
        ))}
        {visiveis.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma ordem encontrada com esse filtro.</p>
        )}
      </section>

      <Dialog
        open={detalhe !== null}
        onOpenChange={(v) => {
          if (!v) {
            setDetalhe(null);
            setPrevia(false);
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Link de acompanhamento em tempo real</DialogTitle>
            <DialogDescription>
              Envie ao cliente pelo WhatsApp — ele acompanha cada etapa do reparo pelo navegador.
            </DialogDescription>
          </DialogHeader>

          {detalhe && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/60 p-3 text-sm break-all">
                techcare.com.br/acompanhar/{detalhe.id.toLowerCase()}
              </div>

              <div className="grid gap-2 rounded-xl border border-border p-4 text-sm">
                <p>
                  <span className="text-muted-foreground">Aparelho: </span>
                  {detalhe.aparelho}
                </p>
                <p>
                  <span className="text-muted-foreground">Senha do aparelho: </span>
                  {detalhe.senha}
                </p>
                <p>
                  <span className="text-muted-foreground">Acessórios recebidos: </span>
                  {detalhe.acessorios}
                </p>
                <p>
                  <span className="text-muted-foreground">Valor: </span>
                  {brlExato(detalhe.valor)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.success("Link copiado para a área de transferência")}
                >
                  <Copy className="size-4" /> Copiar link
                </Button>
                <Button size="sm" onClick={() => toast.success("Compartilhado via WhatsApp")}>
                  <Share2 className="size-4" /> Enviar / compartilhar
                </Button>
                <Button variant="outline" size="sm" onClick={() => toast.info("Selecione as fotos do aparelho")}>
                  <ImagePlus className="size-4" /> Anexar fotos
                </Button>
                <Button variant="outline" size="sm" onClick={() => toast.success("PDF gerado")}>
                  <FileDown className="size-4" /> Gerar PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPrevia((v) => !v)}>
                  <Eye className="size-4" /> Gerar prévia
                </Button>
              </div>

              {previa && (
                <div className="animate-rise rounded-xl border border-border p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Como o cliente vai ver
                  </p>
                  <p className="mt-2 font-display text-base font-bold">
                    Olá {detalhe.cliente}, acompanhe seu reparo
                  </p>
                  <ol className="mt-3 space-y-2 text-sm">
                    {ETAPAS.map((e, i) => (
                      <li key={e} className="flex items-center gap-2">
                        <span
                          className={`grid size-5 place-items-center rounded-full text-[10px] font-bold ${
                            i <= detalhe.etapa
                              ? "bg-success text-success-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {i + 1}
                        </span>
                        {e}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
