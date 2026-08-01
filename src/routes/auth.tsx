import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, LogIn, Mail, ShieldCheck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Painel de Assistência Técnica" },
      {
        name: "description",
        content:
          "Acesse o painel de gestão da sua assistência técnica: ordens de serviço, orçamentos, estoque e financeiro.",
      },
      { property: "og:title", content: "Entrar no painel da sua assistência técnica" },
      {
        property: "og:description",
        content: "Login seguro para gerenciar ordens, orçamentos, vendas e garantias.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setAviso("");
    try {
      if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setAviso("Confira seu e-mail e clique no link de confirmação para ativar a conta.");
          return;
        }
        navigate({ to: "/painel", replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        navigate({ to: "/painel", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível continuar.");
    } finally {
      setCarregando(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Não foi possível entrar com o Google.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/painel", replace: true });
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <span className="brand-gradient grid size-11 place-items-center rounded-xl font-display font-bold text-primary-foreground">
            <Wrench className="size-5" />
          </span>
          <p className="font-display text-lg font-bold">Painel da Assistência</p>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight">
            Toda a operação da sua loja em um só lugar.
          </h2>
          <ul className="mt-6 space-y-3 text-sm opacity-80">
            <li>Ordens de serviço com etapas, prazos e avisos no WhatsApp</li>
            <li>Orçamentos e termos em PDF com os dados da sua loja</li>
            <li>Estoque por categoria, marca e linha de aparelho</li>
            <li>Financeiro, relatórios e assistente que lê seus dados reais</li>
          </ul>
        </div>
        <p className="flex items-center gap-2 text-xs opacity-60">
          <ShieldCheck className="size-4" /> Seus dados ficam isolados por conta e protegidos.
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-2xl font-bold">
            {modo === "entrar" ? "Entrar no painel" : "Criar sua conta"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {modo === "entrar"
              ? "Use seu e-mail e senha ou continue com o Google."
              : "Em poucos segundos você configura a sua loja."}
          </p>

          <button
            onClick={google}
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-input bg-card text-sm font-semibold transition-colors hover:bg-accent"
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path
                fill="currentColor"
                d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z"
              />
              <path
                fill="currentColor"
                d="M12 22c2.7 0 4.9-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9a6 6 0 0 1-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"
              />
              <path fill="currentColor" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6Z" />
              <path
                fill="currentColor"
                d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.6A6 6 0 0 1 12 6Z"
              />
            </svg>
            Continuar com Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={enviar} className="space-y-3">
            <label className="block text-xs font-semibold text-muted-foreground">
              E-mail
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-normal text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="voce@sualoja.com.br"
              />
            </label>
            <label className="block text-xs font-semibold text-muted-foreground">
              Senha
              <input
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-normal text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="mínimo de 6 caracteres"
              />
            </label>
            <button
              disabled={carregando}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {carregando ? (
                <Loader2 className="size-4 animate-spin" />
              ) : modo === "entrar" ? (
                <LogIn className="size-4" />
              ) : (
                <Mail className="size-4" />
              )}
              {modo === "entrar" ? "Entrar" : "Criar conta"}
            </button>
          </form>

          {aviso && (
            <p className="mt-4 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
              {aviso}
            </p>
          )}

          <button
            onClick={() => setModo(modo === "entrar" ? "criar" : "entrar")}
            className="mt-5 w-full text-center text-xs font-semibold text-primary hover:underline"
          >
            {modo === "entrar" ? "Não tenho conta — criar agora" : "Já tenho conta — entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}
