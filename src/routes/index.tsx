import { ehAReceber, valorAbs } from "@/lib/financas";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock,
  Instagram,
  LayoutDashboard,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  saldoOrdem,
  urlArquivo,
  useLista,
  usePerfil,
  type Cliente,
  type Ordem,
  type Transacao,
  type Venda,
} from "@/lib/db";
import { brl, hojeIso } from "@/lib/format";

export const Route = createFileRoute("/")({
  component: BoasVindas,
  head: () => ({
    meta: [
      { title: "Painel da Assistência Técnica · Gestão completa da sua loja" },
      {
        name: "description",
        content:
          "Ordens de serviço, orçamentos, vendas, financeiro, garantias e assistente com IA lendo os dados reais da sua assistência técnica.",
      },
      { property: "og:title", content: "Painel da Assistência Técnica · Gestão completa da sua loja" },
      {
        property: "og:description",
        content:
          "Ordens de serviço, orçamentos, vendas, financeiro, garantias e assistente com IA lendo os dados reais da sua assistência técnica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function BoasVindas() {
  const [logado, setLogado] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setLogado(!!data.user));
  }, []);

  const ativo = logado === true;
  const { data: perfil } = usePerfil();
  const { data: ordens } = useLista<Ordem>("ordens", "entrada");
  const { data: clientes } = useLista<Cliente>("clientes", "nome", true);
  const { data: vendas } = useLista<Venda>("vendas", "data");
  const { data: transacoes } = useLista<Transacao>("transacoes", "data");
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    if (perfil?.logo_path) urlArquivo(perfil.logo_path).then(setLogo);
    else setLogo(null);
  }, [perfil?.logo_path]);

  const mes = hojeIso().slice(0, 7);
  const abertas = (ordens ?? []).filter((o) => o.status !== "Entregue");
  const prontas = (ordens ?? []).filter((o) => o.status === "Pronto");
  const receitaMes =
    (ordens ?? [])
      .filter((o) => o.entrada?.startsWith(mes))
      .reduce((s, o) => s + Number(o.valor), 0) +
    (vendas ?? []).filter((v) => v.data?.startsWith(mes)).reduce((s, v) => s + Number(v.total), 0);
  const aReceber =
    (transacoes ?? []).filter(ehAReceber).reduce((s, t) => s + valorAbs(t), 0) +
    (ordens ?? []).reduce((s, o) => s + saldoOrdem(o), 0);

  const contatos = [
    perfil?.telefone && { icone: Phone, texto: perfil.telefone },
    perfil?.whatsapp && { icone: Phone, texto: `WhatsApp ${perfil.whatsapp}` },
    perfil?.email && { icone: Mail, texto: perfil.email },
    perfil?.endereco && { icone: MapPin, texto: perfil.endereco },
    perfil?.horario && { icone: Clock, texto: perfil.horario },
    perfil?.instagram && { icone: Instagram, texto: perfil.instagram },
  ].filter(Boolean) as { icone: typeof Phone; texto: string }[];

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-14">
      <section className="animate-rise rounded-3xl border border-border bg-card p-8 shadow-card sm:p-12">
        <div className="flex flex-wrap items-center gap-4">
          {logo ? (
            <img
              src={logo}
              alt={`Logotipo de ${perfil?.nome ?? "sua loja"}`}
              className="size-16 rounded-2xl object-cover"
            />
          ) : (
            <span className="brand-gradient grid size-16 place-items-center rounded-2xl text-primary-foreground">
              <Wrench className="size-8" />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {ativo ? "Bem-vindo de volta" : "Painel de gestão para assistência técnica"}
            </p>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              {perfil?.nome || (ativo ? "Sua assistência técnica" : "Gestão completa da sua loja")}
            </h1>
            {perfil?.razao && <p className="text-sm text-muted-foreground">{perfil.razao}</p>}
          </div>
        </div>

        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {ativo
            ? "Continue de onde parou: bancada, orçamentos, estoque, caixa, garantias e relatórios sempre com os dados reais da sua loja."
            : "Controle ordens de serviço, orçamentos, vendas, financeiro e garantias em um só lugar — com PDFs, avisos por WhatsApp e um assistente que lê os dados da sua loja. Entre para começar."}
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          {ativo ? (
            <>
              <Link
                to="/painel"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <LayoutDashboard className="size-4" /> Abrir meu painel
              </Link>
              <Link
                to="/ordens"
                className="inline-flex items-center gap-2 rounded-xl border border-input bg-card px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Mesa de reparo <ArrowRight className="size-4" />
              </Link>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Entrar no painel <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </section>

      {ativo && (
        <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icone: Users,
              rotulo: "Clientes cadastrados",
              valor: String((clientes ?? []).length),
              nota: "base real da sua loja",
            },
            {
              icone: Wrench,
              rotulo: "Ordens em andamento",
              valor: String(abertas.length),
              nota: `${prontas.length} aguardando retirada`,
            },
            {
              icone: Wallet,
              rotulo: "Faturamento do mês",
              valor: brl(receitaMes),
              nota: "reparos + vendas",
            },
            {
              icone: ShieldCheck,
              rotulo: "A receber",
              valor: brl(aReceber),
              nota: "pendências e saldo devedor",
            },
          ].map((k) => (
            <div key={k.rotulo} className="animate-rise rounded-2xl border border-border bg-card p-4 shadow-card">
              <k.icone className="size-5 text-primary" />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {k.rotulo}
              </p>
              <p className="font-display text-2xl font-bold tabular-nums">{k.valor}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{k.nota}</p>
            </div>
          ))}
        </section>
      )}

      {ativo && contatos.length > 0 && (
        <section className="animate-rise mt-6 rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="font-display text-base font-bold">Dados da sua loja</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Essas informações aparecem nos PDFs de orçamento, ordem de serviço e garantia. Ajuste em
            Perfil da Loja.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {contatos.map((c) => (
              <li key={c.texto} className="flex items-center gap-2 text-sm">
                <c.icone className="size-4 shrink-0 text-primary" />
                <span className="truncate">{c.texto}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/configuracoes"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            Editar perfil da loja <ArrowRight className="size-4" />
          </Link>
        </section>
      )}

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ["Bancada e orçamentos", "Ordens com status, prazo, técnico e aviso automático no WhatsApp."],
          ["Vendas e estoque", "Aparelhos e acessórios separados por tipo, com baixa automática."],
          ["Relatórios e IA", "Exportação completa do período e assistente que lê seus dados."],
        ].map(([titulo, desc]) => (
          <div key={titulo} className="rounded-2xl border border-border bg-card p-5">
            <Sparkles className="size-5 text-primary" />
            <p className="mt-2 font-display text-sm font-bold">{titulo}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
