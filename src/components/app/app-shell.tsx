import { Link, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import {
  BarChart3,
  Bell,
  ChevronDown,
  FileText,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLista, usePerfil, type Ordem, type Produto } from "@/lib/db";
import { diasRestantes } from "@/lib/format";
import { usePrefs } from "@/components/app/prefs";
import { AssistenteVirtual } from "@/components/app/assistente";

const NAV = [
  { to: "/painel", label: "Painel Principal", icon: LayoutDashboard },
  { to: "/ordens", label: "Mesa de Reparo", icon: Wrench },
  { to: "/orcamentos", label: "Orçamentos", icon: FileText },
  { to: "/vendas", label: "Vendas de Produtos", icon: ShoppingBag },
  { to: "/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/garantias", label: "Termos e Garantias", icon: ShieldCheck },
  { to: "/cadastros", label: "Cadastros", icon: Users },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/configuracoes", label: "Perfil da Loja", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { prefs, setPrefs } = usePrefs();
  const [menuAberto, setMenuAberto] = useState(false);
  const [notifAberto, setNotifAberto] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  const { data: perfil } = usePerfil();
  const { data: ordens } = useLista<Ordem>("ordens", "entrada");
  const { data: produtos } = useLista<Produto>("produtos", "nome", true);

  const alertas = [
    ...(ordens ?? [])
      .filter((o) => o.previsao && o.status !== "Entregue" && diasRestantes(o.previsao) <= 1)
      .map((o) => ({ tipo: "Prazo", texto: `${o.numero} — ${o.aparelho} com entrega no limite` })),
    ...(produtos ?? [])
      .filter((p) => Number(p.estoque) <= Number(p.estoque_minimo))
      .map((p) => ({ tipo: "Estoque", texto: `${p.nome} abaixo do estoque mínimo` })),
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0",
          menuAberto ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="brand-gradient grid size-10 shrink-0 place-items-center rounded-xl font-display text-base font-bold text-primary-foreground">
            TC
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold">{perfil?.nome || "Sua loja"}</p>
            <p className="truncate text-[11px] opacity-60">Painel de gestão</p>
          </div>
          <button
            className="ml-auto lg:hidden"
            onClick={() => setMenuAberto(false)}
            aria-label="Fechar menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {NAV.map(({ to, label, icon: Icon }) => {
            const ativo = path.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuAberto(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  ativo
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-card"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-[18px] shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-sidebar-accent text-xs font-bold">
              AL
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Ana Lopes</p>
              <p className="text-[11px] opacity-60">Administrador</p>
            </div>
            <ChevronDown className="size-4 opacity-60" />
          </div>
        </div>
      </aside>

      {menuAberto && (
        <div
          className="fixed inset-0 z-30 bg-foreground/40 lg:hidden"
          onClick={() => setMenuAberto(false)}
        />
      )}

      {/* Conteúdo */}
      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <button className="lg:hidden" onClick={() => setMenuAberto(true)} aria-label="Abrir menu">
            <Menu className="size-5" />
          </button>

          <div className="relative hidden max-w-sm flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Buscar cliente, OS, aparelho..."
              className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setPrefs({ dark: !prefs.dark })}
              className="grid size-10 place-items-center rounded-xl border border-border bg-card transition-colors hover:bg-accent hover:text-accent-foreground"
              aria-label="Alternar tema"
            >
              {prefs.dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifAberto((v) => !v)}
                className="relative grid size-10 place-items-center rounded-xl border border-border bg-card transition-colors hover:bg-accent hover:text-accent-foreground"
                aria-label="Notificações"
              >
                <Bell className="size-[18px]" />
                {alertas.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                    {alertas.length}
                  </span>
                )}
              </button>
              {notifAberto && (
                <div className="animate-rise absolute right-0 top-12 w-80 overflow-hidden rounded-2xl border border-border bg-popover shadow-pop">
                  <p className="border-b border-border px-4 py-3 text-sm font-semibold">
                    Alertas do dia
                  </p>
                  <ul className="max-h-80 overflow-y-auto">
                    {alertas.map((a, i) => (
                      <li key={i} className="flex gap-3 border-b border-border px-4 py-3 text-sm last:border-0">
                        <span
                          className={cn(
                            "mt-1 size-2 shrink-0 rounded-full",
                            a.tipo === "Prazo" ? "bg-warning" : "bg-destructive",
                          )}
                        />
                        <span>
                          <span className="font-semibold">{a.tipo}: </span>
                          <span className="text-muted-foreground">{a.texto}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <AssistenteVirtual />
    </div>
  );
}
