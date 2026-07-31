import { createFileRoute } from "@tanstack/react-router";
import { Check, Image, Palette, Save, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { PALETAS, usePrefs } from "@/components/app/prefs";
import { loja } from "@/lib/data";

export const Route = createFileRoute("/configuracoes")({
  component: Configuracoes,
  head: () => ({
    meta: [
      { title: "Perfil da Loja · Personalização e permissões" },
      {
        name: "description",
        content:
          "Identidade da assistência técnica, personalização de cor e tema do painel, mensagens automáticas e permissões de usuários.",
      },
      { property: "og:title", content: "Perfil da Loja · Personalização e permissões" },
      { property: "og:description", content: "Escolha a cor da marca e o painel todo se adapta, sem conhecimento técnico." },
    ],
  }),
});

const PERFIS = [
  { nome: "Administrador", desc: "Acesso total, incluindo financeiro e configurações", pessoas: "Ana Lopes" },
  { nome: "Atendente", desc: "Ordens, orçamentos, vendas e clientes", pessoas: "Carlos Prado, Lívia Serra" },
  { nome: "Técnico", desc: "Apenas ordens da bancada e status de reparo", pessoas: "Rafael Lima, Bruna Costa" },
];

function Configuracoes() {
  const { prefs, setPrefs } = usePrefs();

  return (
    <>
      <PageHeader
        titulo="Perfil da Loja e Configurações"
        descricao="A identidade da sua assistência dentro do sistema — é isso que o cliente vê em mensagens, orçamentos e no painel."
        acoes={
          <Button onClick={() => toast.success("Configurações salvas")}>
            <Save className="size-4" /> Salvar alterações
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="surface-card animate-rise p-5 xl:col-span-2">
          <h2 className="font-display text-lg font-bold">Dados da empresa</h2>
          <div className="mt-4 flex items-center gap-4">
            <span className="brand-gradient grid size-16 place-items-center rounded-2xl font-display text-xl font-bold text-primary-foreground">
              TC
            </span>
            <Button variant="outline" size="sm" onClick={() => toast.info("Selecione o logotipo da loja")}>
              <Image className="size-4" /> Trocar logotipo
            </Button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              { l: "Nome fantasia", v: loja.nome },
              { l: "Razão social", v: loja.razao },
              { l: "CNPJ", v: loja.cnpj },
              { l: "Telefone", v: loja.telefone },
              { l: "WhatsApp de contato", v: loja.whatsapp },
              { l: "E-mail", v: loja.email },
              { l: "Endereço", v: loja.endereco },
              { l: "Horário de funcionamento", v: loja.horario },
              { l: "Instagram", v: loja.instagram },
              { l: "Site", v: loja.site },
            ].map((c) => (
              <div key={c.l}>
                <Label>{c.l}</Label>
                <Input defaultValue={c.v} className="mt-1.5" />
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="surface-card animate-rise p-5">
            <div className="flex items-center gap-2">
              <Palette className="size-5 text-primary" />
              <h2 className="font-display text-lg font-bold">Personalização visual</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Escolha a cor da marca — menus, botões e destaques se adaptam na hora.
            </p>
            <div className="mt-4 grid grid-cols-4 gap-3">
              {PALETAS.map((p) => (
                <button
                  key={p.nome}
                  onClick={() => setPrefs({ brandH: p.h, brandC: p.c })}
                  title={p.nome}
                  className="grid aspect-square place-items-center rounded-xl border-2 transition-transform hover:scale-105"
                  style={{
                    background: `oklch(0.55 ${p.c} ${p.h})`,
                    borderColor: prefs.brandH === p.h ? "var(--foreground)" : "transparent",
                  }}
                >
                  {prefs.brandH === p.h && <Check className="size-4 text-white" />}
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-semibold">Tema escuro</p>
                <p className="text-xs text-muted-foreground">Alterna entre tema claro e escuro</p>
              </div>
              <Switch checked={prefs.dark} onCheckedChange={(v) => setPrefs({ dark: v })} />
            </div>

            <div className="mt-4 rounded-xl border border-border p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Pré-visualização
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button size="sm">Botão principal</Button>
                <Button size="sm" variant="secondary">
                  Secundário
                </Button>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  Destaque
                </span>
              </div>
            </div>
          </section>

          <section className="surface-card animate-rise p-5">
            <h2 className="font-display text-lg font-bold">Preferências do sistema</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="msg">Mensagem automática ao cliente</Label>
                <Textarea
                  id="msg"
                  className="mt-1.5 min-h-28"
                  value={prefs.mensagem}
                  onChange={(e) => setPrefs({ mensagem: e.target.value })}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Use {"{cliente}"}, {"{aparelho}"}, {"{valor}"} e {"{link}"}.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <div>
                  <p className="text-sm font-semibold">Notificações por status</p>
                  <p className="text-xs text-muted-foreground">Avisar o cliente a cada mudança de status</p>
                </div>
                <Switch
                  checked={prefs.notificacoes}
                  onCheckedChange={(v) => setPrefs({ notificacoes: v })}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="surface-card animate-rise mt-6 p-5">
        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Usuários e permissões</h2>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {PERFIS.map((p) => (
            <li key={p.nome} className="rounded-xl border border-border p-4">
              <p className="font-semibold">{p.nome}</p>
              <p className="mt-1 text-xs text-muted-foreground">{p.desc}</p>
              <p className="mt-3 text-xs font-medium">{p.pessoas}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-card animate-rise mt-6 p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-success" />
          <h2 className="font-display text-lg font-bold">Segurança, privacidade e LGPD</h2>
        </div>
        <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          <li>Login individual com permissões por perfil</li>
          <li>Dados em nuvem com backup automático</li>
          <li>Tratamento de dados pessoais alinhado à LGPD</li>
          <li>Senhas de desbloqueio tratadas como informação sensível</li>
          <li>Termo de responsabilidade digital registrado por ordem</li>
          <li>Histórico de ações por usuário</li>
        </ul>
      </section>
    </>
  );
}
