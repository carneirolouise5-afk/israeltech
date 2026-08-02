import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileUp, Palette, Save, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { usePrefs } from "@/components/app/prefs";
import {
  Area,
  Botao,
  Campo,
  Carregando,
  Entrada,
  Painel,
} from "@/components/app/ui-kit";
import {
  enviarArquivo,
  urlArquivo,
  useLista,
  usePerfil,
  useRemover,
  useSalvar,
  useSalvarPerfil,
  type Documento,
} from "@/lib/db";
import { dataBr } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Perfil da Loja · Dados, logo e documentos" },
      {
        name: "description",
        content:
          "Dados da loja usados nos PDFs, logo, modelo de mensagem do WhatsApp, cores do painel e biblioteca de documentos e termos em PDF.",
      },
      { property: "og:title", content: "Perfil da Loja — dados, logo e documentos" },
      {
        property: "og:description",
        content: "Configure identidade, mensagens prontas e arquivos da sua assistência técnica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConfiguracoesPage,
});

const CAMPOS: [string, string, string][] = [
  ["nome", "Nome da loja *", "TechCare Assistência"],
  ["razao", "Razão social", ""],
  ["cnpj", "CNPJ", "00.000.000/0000-00"],
  ["telefone", "Telefone fixo", ""],
  ["whatsapp", "WhatsApp", "(11) 98888-0000"],
  ["email", "E-mail", ""],
  ["endereco", "Endereço", ""],
  ["horario", "Horário de atendimento", ""],
  ["instagram", "Instagram", "@sualoja"],
  ["site", "Site / link de acompanhamento", ""],
];

function ConfiguracoesPage() {
  const { data: perfil, isLoading } = usePerfil();
  const salvarPerfil = useSalvarPerfil();
  const { prefs, setPrefs } = usePrefs();
  const { data: documentos } = useLista<Documento>("documentos");
  const salvarDoc = useSalvar<Record<string, unknown>>("documentos");
  const removerDoc = useRemover("documentos");

  const [form, setForm] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!perfil) return;
    const inicial: Record<string, string> = {};
    CAMPOS.forEach(([chave]) => {
      inicial[chave] = String((perfil as unknown as Record<string, unknown>)[chave] ?? "");
    });
    setForm(inicial);
    setMensagem(perfil.mensagem_pronta ?? "");
    if (perfil.logo_path) urlArquivo(perfil.logo_path).then(setLogoUrl);
  }, [perfil]);

  async function gravar() {
    if (!String(form["nome"] ?? "").trim()) {
      toast.error("Informe o nome da loja.");
      return;
    }
    try {
      await salvarPerfil.mutateAsync({ ...form, mensagem_pronta: mensagem, onboarding_ok: true });
      toast.success("Perfil da loja atualizado. Os PDFs já usam esses dados.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  async function trocarLogo(file: File) {
    setEnviando(true);
    try {
      const path = await enviarArquivo(file, "logo");
      await salvarPerfil.mutateAsync({ logo_path: path });
      setLogoUrl(await urlArquivo(path));
      toast.success("Logo atualizada.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no envio da imagem.");
    } finally {
      setEnviando(false);
    }
  }

  async function subirDocumento(file: File) {
    setEnviando(true);
    try {
      const path = await enviarArquivo(file, "documentos");
      await salvarDoc.mutateAsync({ nome: file.name, tipo: "Termo", file_path: path });
      toast.success("Documento salvo na sua biblioteca.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no envio do arquivo.");
    } finally {
      setEnviando(false);
    }
  }

  async function abrirDocumento(d: Documento) {
    const url = await urlArquivo(d.file_path);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else toast.error("Não foi possível abrir o arquivo.");
  }

  if (isLoading) return <Carregando />;

  return (
    <>
      <PageHeader
        titulo="Perfil da Loja"
        descricao="Esses dados aparecem no cabeçalho de todos os PDFs, nas mensagens do WhatsApp e na identidade do painel."
        acoes={
          <Botao onClick={gravar} disabled={salvarPerfil.isPending}>
            <Save className="size-4" /> Salvar alterações
          </Botao>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Painel titulo="Dados da loja" className="xl:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {CAMPOS.map(([chave, rotulo, placeholder]) => (
              <Campo key={chave} rotulo={rotulo} className={chave === "endereco" ? "sm:col-span-2" : ""}>
                <Entrada
                  value={form[chave] ?? ""}
                  placeholder={placeholder}
                  onChange={(e) => setForm({ ...form, [chave]: e.target.value })}
                />
              </Campo>
            ))}
          </div>
        </Painel>

        <div className="space-y-4">
          <Painel titulo="Logo da loja">
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`Logo de ${form["nome"] ?? "sua loja"}`}
                  className="size-16 rounded-xl object-cover"
                />
              ) : (
                <span className="brand-gradient grid size-16 place-items-center rounded-xl text-primary-foreground">
                  <Store className="size-7" />
                </span>
              )}
              <label className="cursor-pointer text-sm">
                <span className="inline-flex items-center gap-2 rounded-xl border border-input bg-card px-4 py-2 font-semibold">
                  <FileUp className="size-4" /> Enviar imagem
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) trocarLogo(f);
                  }}
                />
              </label>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Arquivo guardado de forma privada na sua conta — apenas você tem acesso.
            </p>
          </Painel>

          <Painel titulo="Aparência do painel">
            <div className="space-y-3 text-sm">
              <Campo rotulo="Cor da marca">
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={prefs.brandH}
                  onChange={(e) => setPrefs({ brandH: Number(e.target.value) })}
                  className="w-full"
                />
              </Campo>
              <Campo rotulo="Intensidade da cor">
                <input
                  type="range"
                  min={4}
                  max={26}
                  value={Math.round(prefs.brandC * 100)}
                  onChange={(e) => setPrefs({ brandC: Number(e.target.value) / 100 })}
                  className="w-full"
                />
              </Campo>
              <Botao variante="contorno" onClick={() => setPrefs({ dark: !prefs.dark })}>
                <Palette className="size-4" /> {prefs.dark ? "Usar tema claro" : "Usar tema escuro"}
              </Botao>
            </div>
          </Painel>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Painel titulo="Mensagem pronta do WhatsApp">
          <Area value={mensagem} onChange={(e) => setMensagem(e.target.value)} className="min-h-32" />
          <p className="mt-2 text-xs text-muted-foreground">
            Tags disponíveis: {"{cliente}"}, {"{aparelho}"}, {"{valor}"}, {"{os}"}, {"{status}"},{" "}
            {"{loja}"} e {"{link}"} — substituídas automaticamente ao enviar.
          </p>
          <Botao className="mt-3" onClick={gravar} disabled={salvarPerfil.isPending}>
            <Save className="size-4" /> Salvar mensagem
          </Botao>
        </Painel>

        <Painel
          titulo="Documentos e termos (PDF)"
          acao={
            <label className="cursor-pointer text-xs">
              <span className="inline-flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-2 font-semibold">
                <FileUp className="size-3.5" /> Enviar arquivo
              </span>
              <input
                type="file"
                accept="application/pdf,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) subirDocumento(f);
                }}
              />
            </label>
          }
        >
          {(documentos ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Guarde aqui termos de responsabilidade, contratos e políticas em PDF para reenviar aos
              clientes quando precisar.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {(documentos ?? []).map((d) => (
                <li key={d.id} className="flex items-center gap-3 py-3 text-sm">
                  <button
                    onClick={() => abrirDocumento(d)}
                    className="min-w-0 flex-1 text-left font-medium hover:underline"
                  >
                    {d.nome}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {d.tipo} · {dataBr(d.created_at?.slice(0, 10))}
                    </span>
                  </button>
                  <Botao
                    variante="sutil"
                    className="h-8 px-2 text-xs text-destructive"
                    onClick={() => {
                      if (confirm(`Excluir ${d.nome}?`)) removerDoc.mutate(d.id);
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Botao>
                </li>
              ))}
            </ul>
          )}
          {enviando && <p className="mt-3 text-xs text-muted-foreground">Enviando arquivo...</p>}
        </Painel>
      </div>
    </>
  );
}
