import { cn } from "@/lib/utils";

const map: Record<string, string> = {
  // OS
  Recebido: "bg-info/12 text-info border-info/25",
  "Em Reparo": "bg-primary/10 text-primary border-primary/25",
  "Aguardando Peça": "bg-warning/18 text-warning-foreground border-warning/35",
  Pronto: "bg-success/12 text-success border-success/25",
  Entregue: "bg-muted text-muted-foreground border-border",
  Interrompido: "bg-destructive/10 text-destructive border-destructive/25",
  // Orçamento
  Pendente: "bg-warning/18 text-warning-foreground border-warning/35",
  Enviado: "bg-info/12 text-info border-info/25",
  Aprovado: "bg-success/12 text-success border-success/25",
  Recusado: "bg-destructive/10 text-destructive border-destructive/25",
  // Prioridade
  Alta: "bg-destructive/10 text-destructive border-destructive/25",
  Média: "bg-warning/18 text-warning-foreground border-warning/35",
  Baixa: "bg-muted text-muted-foreground border-border",
  // Financeiro / garantia
  Concluído: "bg-success/12 text-success border-success/25",
  "Dentro do prazo": "bg-success/12 text-success border-success/25",
  "Expirando em breve": "bg-warning/18 text-warning-foreground border-warning/35",
  Expirada: "bg-destructive/10 text-destructive border-destructive/25",
  Pago: "bg-success/12 text-success border-success/25",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        map[status] ?? "bg-secondary text-secondary-foreground border-border",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}
