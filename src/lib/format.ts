export const brl = (v: number) =>
  (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export const brlExato = (v: number) =>
  (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const dataBr = (iso?: string | null) =>
  iso ? new Date(iso + "T12:00:00").toLocaleDateString("pt-BR") : "—";

export const hojeIso = () => new Date().toISOString().slice(0, 10);

export const diasRestantes = (iso?: string | null) => {
  if (!iso) return 0;
  const hoje = new Date();
  hoje.setHours(12, 0, 0, 0);
  return Math.round((new Date(iso + "T12:00:00").getTime() - hoje.getTime()) / 86400000);
};

/** Remove tudo que não é dígito e prefixa o DDI do Brasil quando necessário. */
export function telefoneWhats(telefone: string) {
  const so = (telefone || "").replace(/\D/g, "");
  if (!so) return "";
  if (so.startsWith("55")) return so;
  return "55" + so;
}

/** Link real do WhatsApp com número e mensagem já preenchidos. */
export function linkWhatsApp(telefone: string, mensagem: string) {
  const numero = telefoneWhats(telefone);
  const texto = encodeURIComponent(mensagem);
  return numero ? `https://wa.me/${numero}?text=${texto}` : `https://wa.me/?text=${texto}`;
}

export function abrirWhatsApp(telefone: string, mensagem: string) {
  window.open(linkWhatsApp(telefone, mensagem), "_blank", "noopener,noreferrer");
}

/** Substitui as tags do modelo de mensagem pelos valores reais. */
export function aplicarTags(modelo: string, valores: Record<string, string>) {
  return Object.entries(valores).reduce(
    (texto, [tag, valor]) => texto.replaceAll(`{${tag}}`, valor),
    modelo,
  );
}
