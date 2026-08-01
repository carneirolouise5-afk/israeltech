import { useState } from "react";
import { Loader2, Rocket, Store } from "lucide-react";
import { toast } from "sonner";
import { usePerfil, useSalvarPerfil, enviarArquivo } from "@/lib/db";

const MENSAGEM_PADRAO =
  "Olá {cliente}! Seu {aparelho} está pronto para retirada 🎉\nValor a pagar: {valor}\nQualquer dúvida, é só responder por aqui.";

/** Guia de primeiro acesso: cadastra os dados reais da loja antes de usar o painel. */
export function OnboardingWizard() {
  const { data: perfil, isLoading } = usePerfil();
  const salvar = useSalvarPerfil();
  const [passo, setPasso] = useState(0);
  const [logo, setLogo] = useState<File | null>(null);
  const [form, setForm] = useState({
    nome: "",
    razao: "",
    cnpj: "",
    telefone: "",
    whatsapp: "",
    email: "",
    endereco: "",
    horario: "Seg a Sex 09h–19h · Sáb 09h–14h",
    instagram: "",
    site: "",
  });

  if (isLoading || perfil?.onboarding_ok) return null;

  const set = (campo: string, valor: string) => setForm((f) => ({ ...f, [campo]: valor }));

  async function concluir() {
    if (!form.nome.trim()) {
      toast.error("Informe o nome da loja.");
      setPasso(0);
      return;
    }
    try {
      let logo_path: string | null = perfil?.logo_path ?? null;
      if (logo) logo_path = await enviarArquivo(logo, "logo");
      await salvar.mutateAsync({
        ...form,
        logo_path,
        mensagem_pronta: MENSAGEM_PADRAO,
        onboarding_ok: true,
      });
      toast.success("Loja configurada! Agora comece cadastrando seus clientes e ordens.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  const campo = (rotulo: string, chave: keyof typeof form, placeholder = "", tipo = "text") => (
    <label className="block text-xs font-semibold text-muted-foreground">
      {rotulo}
      <input
        type={tipo}
        value={form[chave]}
        onChange={(e) => set(chave, e.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm font-normal text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/50 p-4 backdrop-blur-sm">
      <div className="animate-rise w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
        <div className="flex items-center gap-3 border-b border-border px-6 py-5">
          <span className="brand-gradient grid size-10 place-items-center rounded-xl text-primary-foreground">
            <Store className="size-5" />
          </span>
          <div>
            <p className="font-display text-base font-bold">Vamos configurar sua loja</p>
            <p className="text-xs text-muted-foreground">
              Passo {passo + 1} de 3 · esses dados aparecem nos PDFs e mensagens
            </p>
          </div>
        </div>

        <div className="space-y-3 px-6 py-5">
          {passo === 0 && (
            <>
              {campo("Nome da loja *", "nome", "Ex: TechCare Assistência")}
              {campo("Razão social", "razao")}
              {campo("CNPJ", "cnpj", "00.000.000/0000-00")}
            </>
          )}
          {passo === 1 && (
            <>
              {campo("Telefone fixo", "telefone", "(11) 3344-1200")}
              {campo("WhatsApp", "whatsapp", "(11) 98812-0099")}
              {campo("E-mail", "email", "contato@sualoja.com.br", "email")}
              {campo("Endereço", "endereco", "Rua, número, bairro, cidade")}
            </>
          )}
          {passo === 2 && (
            <>
              {campo("Horário de atendimento", "horario")}
              {campo("Instagram", "instagram", "@sualoja")}
              {campo("Site", "site", "sualoja.com.br")}
              <label className="block text-xs font-semibold text-muted-foreground">
                Logotipo (aparece no painel)
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogo(e.target.files?.[0] ?? null)}
                  className="mt-1 w-full rounded-xl border border-input bg-card p-2 text-xs font-normal"
                />
              </label>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-4">
          <button
            onClick={() => setPasso((p) => Math.max(0, p - 1))}
            disabled={passo === 0}
            className="rounded-xl border border-input px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent disabled:opacity-40"
          >
            Voltar
          </button>
          {passo < 2 ? (
            <button
              onClick={() => setPasso((p) => p + 1)}
              className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Continuar
            </button>
          ) : (
            <button
              onClick={concluir}
              disabled={salvar.isPending}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {salvar.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Rocket className="size-4" />
              )}
              Começar a usar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
