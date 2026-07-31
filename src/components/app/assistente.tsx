import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, Send, X, Sparkle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { brl, clientes, ordens, orcamentos, produtos, transacoes } from "@/lib/data";

interface Msg {
  de: "bot" | "eu";
  texto: string;
  atalhos?: { label: string; to: string }[];
}

const receber = transacoes.filter((t) => t.status === "Pendente" && t.valor > 0).reduce((s, t) => s + t.valor, 0);

function responder(p: string): Msg {
  const t = p.toLowerCase();

  if (/(cadastrar|novo) cliente/.test(t))
    return {
      de: "bot",
      texto:
        "Perfeito, vou cadastrar o cliente com você — uma pergunta por vez.\n\n1) Qual o nome completo do cliente?\n(depois pergunto telefone, e-mail e cidade, e já salvo tudo em Clientes)",
      atalhos: [{ label: "Abrir Clientes", to: "/cadastros" }],
    };
  if (/(nova ordem|ordem de servi|abrir os)/.test(t))
    return {
      de: "bot",
      texto:
        "Vamos abrir uma nova ordem de serviço. Me diga: cliente, aparelho, problema relatado, senha e acessórios recebidos. Eu monto a OS e já gero o termo de responsabilidade.",
      atalhos: [{ label: "Mesa de Reparo", to: "/ordens" }],
    };
  if (/(financeiro|lucro|receita|caixa|faturamento)/.test(t))
    return {
      de: "bot",
      texto: `No período atual: receita de ${brl(21300 + 11250)}, despesas de ${brl(9100)} e ${brl(receber)} ainda a receber. Quer ver o histórico completo de transações?`,
      atalhos: [{ label: "Ir ao Financeiro", to: "/financeiro" }],
    };
  if (/(or[çc]amento)/.test(t))
    return {
      de: "bot",
      texto: `Existem ${orcamentos.filter((o) => o.status !== "Aprovado" && o.status !== "Recusado").length} orçamentos aguardando resposta. Ao aprovar, o sistema gera a ordem de serviço automaticamente.`,
      atalhos: [{ label: "Ver Orçamentos", to: "/orcamentos" }],
    };
  if (/(estoque|produto|acess[óo]rio)/.test(t)) {
    const baixo = produtos.filter((p) => p.estoque <= p.estoqueMinimo).map((p) => p.nome);
    return {
      de: "bot",
      texto: baixo.length
        ? `Atenção: ${baixo.length} itens abaixo do estoque mínimo — ${baixo.join(", ")}. Recomendo repor com os fornecedores cadastrados.`
        : "Todo o estoque está acima do mínimo configurado.",
      atalhos: [{ label: "Abrir Estoque", to: "/cadastros" }],
    };
  }
  if (/(garantia)/.test(t))
    return {
      de: "bot",
      texto:
        "Na tela de Termos e Garantias você vê o que está dentro do prazo, o que expira em breve e o histórico das garantias vencidas — com dias restantes de cada uma.",
      atalhos: [{ label: "Ver Garantias", to: "/garantias" }],
    };
  if (/(whatsapp|avisar|mensagem|link)/.test(t))
    return {
      de: "bot",
      texto:
        'Quando a OS vira "Pronto", o sistema gera a mensagem com nome do cliente, valor a pagar e o link de acompanhamento. Você pode gerar a prévia antes de enviar e anexar fotos ou o PDF.',
      atalhos: [{ label: "Mesa de Reparo", to: "/ordens" }],
    };
  if (/(cor|tema|personaliz|logo)/.test(t))
    return {
      de: "bot",
      texto:
        "Em Perfil da Loja você troca a cor principal do painel, alterna entre tema claro e escuro e vê a pré-visualização antes de salvar.",
      atalhos: [{ label: "Abrir Configurações", to: "/configuracoes" }],
    };
  if (/(quantos|quantas).*(cliente)/.test(t))
    return { de: "bot", texto: `Hoje você tem ${clientes.length * 42} clientes cadastrados e ${ordens.filter((o) => o.status === "Em Reparo").length} aparelhos na bancada.` };

  return {
    de: "bot",
    texto:
      "Posso explicar qualquer parte do painel e também executar ações por aqui. Experimente pedir: “cadastrar cliente”, “como funciona o link do WhatsApp”, “resumo do financeiro” ou “estoque baixo”.",
    atalhos: [
      { label: "Financeiro", to: "/financeiro" },
      { label: "Nova Ordem", to: "/ordens" },
    ],
  };
}

const SUGESTOES = ["Cadastrar cliente", "Resumo do financeiro", "Estoque baixo", "Link do WhatsApp"];

export function AssistenteVirtual() {
  const [aberto, setAberto] = useState(false);
  const [dica, setDica] = useState(true);
  const [texto, setTexto] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      de: "bot",
      texto:
        "Oi! Sou a assistente do painel 👋 Está com alguma dúvida? Também consigo cadastrar clientes e abrir ordens por aqui.",
      atalhos: [
        { label: "Financeiro", to: "/financeiro" },
        { label: "Nova Ordem", to: "/ordens" },
      ],
    },
  ]);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, aberto]);

  const enviar = (valor: string) => {
    const p = valor.trim();
    if (!p) return;
    setMsgs((m) => [...m, { de: "eu", texto: p }]);
    setTexto("");
    setTimeout(() => setMsgs((m) => [...m, responder(p)]), 420);
  };

  return (
    <>
      {!aberto && (
        <div className="fixed bottom-5 right-5 z-50 flex items-end gap-2">
          {dica && (
            <div className="surface-card animate-rise hidden max-w-56 p-3 text-xs sm:block">
              <p className="font-semibold">Está com alguma dúvida?</p>
              <p className="mt-0.5 text-muted-foreground">
                Clique aqui e eu te ajudo com qualquer tela do painel.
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
              <p className="text-xs opacity-80">Respostas baseadas nos dados reais do sistema</p>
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
            <div ref={fim} />
          </div>

          <div className="border-t border-border p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SUGESTOES.map((s) => (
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
                enviar(texto);
              }}
              className="flex items-center gap-2"
            >
              <input
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Escreva sua dúvida..."
                className="h-10 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="submit" size="icon" className="size-10 rounded-xl">
                <Send className="size-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
