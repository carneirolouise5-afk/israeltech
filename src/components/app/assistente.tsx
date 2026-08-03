import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Loader2, Send, Sparkle, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSalvar, type Cliente } from "@/lib/db";
import { perguntarAssistente } from "@/lib/assistente.functions";

interface Msg {
  de: "bot" | "eu";
  texto: string;
  atalhos?: { label: string; to: string }[];
}

const SUGESTOES = [
  "Cadastrar cliente",
  "Resumo do financeiro",
  "Estoque baixo",
  "Garantias vencendo",
];

/** Passos do cadastro guiado de cliente, um dado por vez. */
const PASSOS: { campo: string; pergunta: string; obrigatorio?: boolean }[] = [
  { campo: "nome", pergunta: "Qual o nome completo do cliente?", obrigatorio: true },
  { campo: "telefone", pergunta: "Qual o WhatsApp/telefone dele? (ex: 11 91234-5678)" },
  { campo: "cidade", pergunta: "Qual o endereço ou cidade do cliente?" },
  { campo: "email", pergunta: "Qual o e-mail? (se não tiver, responda “pular”)" },
  {
    campo: "observacoes",
    pergunta: "Quer registrar alguma observação sobre esse cliente? (ou “pular”)",
  },
];

const PULAR = /^(pular|n[ãa]o|nao tenho|não tenho|sem|-)$/i;

export function AssistenteVirtual() {
  const [aberto, setAberto] = useState(false);
  const [dica, setDica] = useState(true);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [passo, setPasso] = useState<number | null>(null);
  const [rascunho, setRascunho] = useState<Record<string, string>>({});
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      de: "bot",
      texto:
        "Oi! Sou a assistente do seu painel 👋 Eu leio os dados reais da sua loja e também consigo cadastrar clientes por aqui — basta pedir “cadastrar cliente”.",
      atalhos: [
        { label: "Financeiro", to: "/financeiro" },
        { label: "Mesa de Reparo", to: "/ordens" },
      ],
    },
  ]);
  const fim = useRef<HTMLDivElement>(null);
  const perguntar = useServerFn(perguntarAssistente);
  const salvarCliente = useSalvar<Partial<Cliente>>("clientes");

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, aberto, pensando]);

  const dizer = (m: Msg) => setMsgs((atual) => [...atual, m]);

  function iniciarCadastro() {
    setRascunho({});
    setPasso(0);
    dizer({
      de: "bot",
      texto: `Perfeito, vou cadastrar o cliente com você — uma pergunta por vez.\n\n${PASSOS[0]!.pergunta}`,
    });
  }

  async function avancarCadastro(resposta: string) {
    if (passo === null) return;
    const atualPasso = PASSOS[passo]!;
    const pulou = PULAR.test(resposta.trim());

    if (atualPasso.obrigatorio && (pulou || resposta.trim().length < 2)) {
      dizer({ de: "bot", texto: "Preciso do nome do cliente para continuar. Como ele se chama?" });
      return;
    }
    if (/^(cancelar|parar)$/i.test(resposta.trim())) {
      setPasso(null);
      dizer({ de: "bot", texto: "Cadastro cancelado. Nada foi salvo." });
      return;
    }

    const dados = { ...rascunho, [atualPasso.campo]: pulou ? "" : resposta.trim() };
    setRascunho(dados);

    const proximo = passo + 1;
    if (proximo < PASSOS.length) {
      setPasso(proximo);
      dizer({ de: "bot", texto: PASSOS[proximo]!.pergunta });
      return;
    }

    setPasso(null);
    try {
      await salvarCliente.mutateAsync({
        nome: dados["nome"] ?? "",
        telefone: dados["telefone"] ?? "",
        email: dados["email"] ?? "",
        cidade: dados["cidade"] ?? "",
        observacoes: dados["observacoes"] ?? "",
      });
      toast.success("Cliente cadastrado pelo assistente.");
      dizer({
        de: "bot",
        texto: `Pronto! Salvei ${dados["nome"]} no seu cadastro de clientes:\n• Telefone: ${
          dados["telefone"] || "não informado"
        }\n• Endereço/cidade: ${dados["cidade"] || "não informado"}\n• E-mail: ${
          dados["email"] || "não informado"
        }\n\nEle já aparece normalmente na tela de Cadastros e pode ser usado em ordens e orçamentos.`,
        atalhos: [{ label: "Ver em Cadastros", to: "/cadastros" }],
      });
    } catch (e) {
      dizer({
        de: "bot",
        texto: `Não consegui salvar o cliente: ${
          e instanceof Error ? e.message : "erro inesperado"
        }. Quer tentar de novo?`,
      });
    }
  }

  async function enviar(valor: string) {
    const p = valor.trim();
    if (!p || pensando) return;
    dizer({ de: "eu", texto: p });
    setTexto("");

    if (passo !== null) {
      await avancarCadastro(p);
      return;
    }
    if (/(cadastrar|criar|novo|adicionar).{0,12}(cliente)/i.test(p)) {
      iniciarCadastro();
      return;
    }

    setPensando(true);
    try {
      const historico = msgs.slice(-8).map((m) => ({
        papel: m.de === "eu" ? ("user" as const) : ("assistant" as const),
        texto: m.texto,
      }));
      const r = await perguntar({ data: { pergunta: p, historico } });
      dizer({ de: "bot", texto: r.texto });
    } catch (e) {
      dizer({
        de: "bot",
        texto:
          e instanceof Error
            ? `Não consegui responder agora: ${e.message}`
            : "Não consegui responder agora. Tente novamente em instantes.",
      });
    } finally {
      setPensando(false);
    }
  }

  return (
    <>
      {!aberto && (
        <div className="fixed bottom-5 right-5 z-50 flex items-end gap-2">
          {dica && (
            <div className="surface-card animate-rise hidden max-w-56 p-3 text-xs sm:block">
              <p className="font-semibold">Está com alguma dúvida?</p>
              <p className="mt-0.5 text-muted-foreground">
                Pergunte sobre seus dados ou peça para cadastrar um cliente por aqui.
              </p>
              <button
                onClick={() => setDica(false)}
                className="mt-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
              >
                Dispensar
              </button>
            </div>
          )}
          <button
            onClick={() => setAberto(true)}
            aria-label="Abrir assistente virtual"
            className="brand-gradient grid size-14 place-items-center rounded-2xl text-primary-foreground shadow-pop transition-transform hover:scale-105"
          >
            <Bot className="size-7" />
          </button>
        </div>
      )}

      {aberto && (
        <div className="animate-rise fixed bottom-5 right-5 z-50 flex h-[560px] w-[min(94vw,26rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
          <div className="brand-gradient flex items-center gap-3 p-4 text-primary-foreground">
            <span className="grid size-9 place-items-center rounded-xl bg-white/20">
              <Bot className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold">Assistente do Painel</p>
              <p className="text-xs opacity-80">
                {passo !== null
                  ? "Cadastrando cliente — responda uma pergunta por vez"
                  : "Respostas baseadas nos dados reais do seu sistema"}
              </p>
            </div>
            <button onClick={() => setAberto(false)} aria-label="Fechar assistente">
              <X className="size-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div key={i} className={cn("flex flex-col gap-2", m.de === "eu" && "items-end")}>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    m.de === "eu"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {m.texto}
                </div>
                {m.atalhos && (
                  <div className="flex flex-wrap gap-2">
                    {m.atalhos.map((a) => (
                      <Link
                        key={a.to + a.label}
                        to={a.to}
                        onClick={() => setAberto(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <Sparkle className="size-3" /> {a.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {(pensando || salvarCliente.isPending) && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                {salvarCliente.isPending ? "Salvando no banco de dados..." : "Consultando seus dados..."}
              </div>
            )}
            <div ref={fim} />
          </div>

          <div className="border-t border-border p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {passo === null && (
                <button
                  onClick={iniciarCadastro}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
                >
                  <UserPlus className="size-3" /> Cadastrar cliente
                </button>
              )}
              {SUGESTOES.filter((s) => s !== "Cadastrar cliente").map((s) => (
                <button
                  key={s}
                  onClick={() => enviar(s)}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void enviar(texto);
              }}
              className="flex items-center gap-2"
            >
              <input
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder={
                  passo !== null ? PASSOS[passo]!.pergunta : "Escreva sua dúvida ou pedido..."
                }
                className="h-10 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="submit" size="icon" className="size-10 rounded-xl" disabled={pensando}>
                <Send className="size-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
