import { type ReactNode } from "react";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Painel({
  titulo,
  acao,
  children,
  className,
}: {
  titulo?: string;
  acao?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "animate-rise rounded-2xl border border-border bg-card p-5 shadow-card",
        className,
      )}
    >
      {(titulo || acao) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="font-display text-base font-bold">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

export function Botao({
  children,
  onClick,
  variante = "primario",
  disabled,
  className,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variante?: "primario" | "contorno" | "sutil" | "perigo";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const estilos = {
    primario: "bg-primary text-primary-foreground hover:opacity-90",
    contorno: "border border-input bg-card hover:bg-accent hover:text-accent-foreground",
    sutil: "bg-muted text-foreground hover:bg-accent",
    perigo: "bg-destructive text-destructive-foreground hover:opacity-90",
  }[variante];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all disabled:opacity-50",
        estilos,
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Campo({
  rotulo,
  children,
  className,
}: {
  rotulo: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block text-xs font-semibold text-muted-foreground", className)}>
      {rotulo}
      <div className="mt-1 font-normal text-foreground">{children}</div>
    </label>
  );
}

const base =
  "h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring";

export function Entrada(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(base, props.className)} />;
}

export function Selecao(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(base, props.className)} />;
}

export function Area(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(base, "h-auto min-h-20 py-2 leading-relaxed", props.className)}
    />
  );
}

export function Modal({
  aberto,
  titulo,
  descricao,
  onFechar,
  children,
  largura = "max-w-lg",
}: {
  aberto: boolean;
  titulo: string;
  descricao?: string;
  onFechar: () => void;
  children: ReactNode;
  largura?: string;
}) {
  if (!aberto) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/50 p-4 backdrop-blur-sm sm:items-center"
      onClick={onFechar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "animate-rise my-auto w-full overflow-hidden rounded-2xl border border-border bg-card shadow-pop",
          largura,
        )}
      >
        <div className="flex items-start gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold">{titulo}</p>
            {descricao && <p className="mt-0.5 text-xs text-muted-foreground">{descricao}</p>}
          </div>
          <button onClick={onFechar} aria-label="Fechar" className="text-muted-foreground">
            <X className="size-5" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Vazio({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao: string;
  acao?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-10 text-center">
      <p className="font-display text-sm font-bold">{titulo}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">{descricao}</p>
      {acao && <div className="mt-4 flex justify-center">{acao}</div>}
    </div>
  );
}

export function Carregando() {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" /> Carregando seus dados...
    </div>
  );
}

export function Chip({ children, tom = "neutro" }: { children: ReactNode; tom?: string }) {
  const tons: Record<string, string> = {
    neutro: "bg-muted text-muted-foreground",
    ok: "bg-success/15 text-success",
    alerta: "bg-warning/15 text-warning",
    erro: "bg-destructive/15 text-destructive",
    marca: "bg-primary/12 text-primary",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold",
        tons[tom] ?? tons["neutro"],
      )}
    >
      {children}
    </span>
  );
}
