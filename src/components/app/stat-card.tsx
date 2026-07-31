import { type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/use-count-up";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

type Tone = "brand" | "success" | "warning" | "info" | "destructive";

const toneBar: Record<Tone, string> = {
  brand: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  destructive: "bg-destructive",
};

const toneIcon: Record<Tone, string> = {
  brand: "bg-primary/10 text-primary",
  success: "bg-success/12 text-success",
  warning: "bg-warning/15 text-warning-foreground",
  info: "bg-info/12 text-info",
  destructive: "bg-destructive/10 text-destructive",
};

interface Props {
  label: string;
  value: number;
  format?: (n: number) => string;
  hint?: string;
  variacao?: number;
  icon: ReactNode;
  tone?: Tone;
  onClick?: () => void;
  delay?: number;
  alerta?: boolean;
}

export function StatCard({
  label,
  value,
  format = (n) => Math.round(n).toLocaleString("pt-BR"),
  hint,
  variacao,
  icon,
  tone = "brand",
  onClick,
  delay = 0,
  alerta,
}: Props) {
  const animated = useCountUp(value);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "group animate-rise surface-card relative w-full overflow-hidden p-5 text-left transition-all duration-300",
        onClick && "hover:-translate-y-1 hover:shadow-pop cursor-pointer",
        alerta && "animate-alert",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1.5", toneBar[tone])} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-foreground">
            {format(animated)}
          </p>
          {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
            toneIcon[tone],
          )}
        >
          {icon}
        </span>
      </div>
      {variacao !== undefined && (
        <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
              variacao >= 0 ? "bg-success/12 text-success" : "bg-destructive/10 text-destructive",
            )}
          >
            {variacao >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(variacao)}%
          </span>
          <span className="font-normal text-muted-foreground">vs. mês anterior</span>
        </div>
      )}
    </button>
  );
}
