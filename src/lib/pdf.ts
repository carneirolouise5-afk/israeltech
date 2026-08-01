import { jsPDF } from "jspdf";
import { brlExato, dataBr } from "./format";
import type { Garantia, Ordem, Orcamento, PerfilLoja, Venda } from "./db";

interface Linha {
  descricao: string;
  valor: number;
}

interface DocumentoPdf {
  titulo: string;
  subtitulo: string;
  loja: PerfilLoja | null;
  campos: [string, string][];
  linhas?: Linha[];
  total?: number;
  rodape?: string[];
}

function montar({ titulo, subtitulo, loja, campos, linhas, total, rodape }: DocumentoPdf) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const M = 48;
  const L = 595 - M * 2;
  let y = M;

  doc.setFillColor(24, 26, 43);
  doc.rect(0, 0, 595, 96, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold").setFontSize(17);
  doc.text(loja?.nome || "Assistência Técnica", M, 42);
  doc.setFont("helvetica", "normal").setFontSize(9);
  const contato = [loja?.telefone, loja?.whatsapp, loja?.email].filter(Boolean).join("  ·  ");
  if (contato) doc.text(contato, M, 60);
  const linha2 = [loja?.endereco, loja?.cnpj ? `CNPJ ${loja.cnpj}` : ""].filter(Boolean).join("  ·  ");
  if (linha2) doc.text(linha2, M, 74);

  y = 132;
  doc.setTextColor(20, 20, 20);
  doc.setFont("helvetica", "bold").setFontSize(15);
  doc.text(titulo, M, y);
  y += 18;
  doc.setFont("helvetica", "normal").setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(subtitulo, M, y);
  doc.setTextColor(20, 20, 20);
  y += 26;

  campos.forEach(([rotulo, valor], i) => {
    const col = i % 2;
    if (col === 0 && i > 0) y += 30;
    const x = M + col * (L / 2);
    doc.setFontSize(8).setTextColor(120, 120, 120);
    doc.text(rotulo.toUpperCase(), x, y);
    doc.setFontSize(10.5).setTextColor(20, 20, 20);
    doc.text(doc.splitTextToSize(valor || "—", L / 2 - 14), x, y + 14);
  });
  y += 44;

  if (linhas?.length) {
    doc.setDrawColor(220, 220, 220);
    doc.line(M, y, M + L, y);
    y += 18;
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(120, 120, 120);
    doc.text("DESCRIÇÃO", M, y);
    doc.text("VALOR", M + L, y, { align: "right" });
    y += 8;
    doc.line(M, y, M + L, y);
    y += 18;
    doc.setFont("helvetica", "normal").setFontSize(10.5).setTextColor(20, 20, 20);
    linhas.forEach((l) => {
      doc.text(doc.splitTextToSize(l.descricao, L - 120), M, y);
      doc.text(brlExato(l.valor), M + L, y, { align: "right" });
      y += 20;
    });
    y += 4;
    doc.line(M, y, M + L, y);
    y += 22;
  }

  if (typeof total === "number") {
    doc.setFont("helvetica", "bold").setFontSize(13);
    doc.text("Total", M, y);
    doc.text(brlExato(total), M + L, y, { align: "right" });
    y += 30;
  }

  if (rodape?.length) {
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(100, 100, 100);
    rodape.forEach((t) => {
      const partes = doc.splitTextToSize(t, L);
      doc.text(partes, M, y);
      y += 14 * partes.length + 4;
    });
  }

  doc.setFontSize(8).setTextColor(150, 150, 150);
  doc.text(
    `Documento emitido em ${new Date().toLocaleString("pt-BR")}`,
    M,
    820,
  );
  return doc;
}

export type ModoPdf = "download" | "preview";

function entregar(doc: jsPDF, nome: string, modo: ModoPdf) {
  if (modo === "preview") {
    const url = doc.output("bloburl");
    window.open(url as unknown as string, "_blank", "noopener,noreferrer");
    return;
  }
  doc.save(nome);
}

export function pdfOrcamento(
  o: Orcamento,
  loja: PerfilLoja | null,
  modo: ModoPdf = "download",
) {
  const servicos = Array.isArray(o.servicos) ? o.servicos : [];
  const total = servicos.reduce((s, x) => s + Number(x.valor || 0), 0);
  const doc = montar({
    titulo: `Orçamento ${o.numero}`,
    subtitulo: `Emitido em ${dataBr(o.created_at?.slice(0, 10))} · Status: ${o.status}`,
    loja,
    campos: [
      ["Cliente", o.cliente_nome],
      ["Telefone", o.cliente_telefone],
      ["Aparelho", o.aparelho],
      ["Senha / desbloqueio", o.senha],
      ["Problema relatado", o.problema],
      ["Acessórios entregues", o.acessorios],
    ],
    linhas: servicos.map((s) => ({ descricao: s.descricao, valor: Number(s.valor || 0) })),
    total,
    rodape: [
      "Orçamento válido por 7 dias. A execução do serviço só é iniciada após aprovação do cliente.",
      "Peças substituídas ficam à disposição do cliente por 30 dias.",
    ],
  });
  entregar(doc, `orcamento-${o.numero}.pdf`, modo);
}

export function pdfOrdem(o: Ordem, loja: PerfilLoja | null, modo: ModoPdf = "download") {
  const doc = montar({
    titulo: `Ordem de Serviço ${o.numero}`,
    subtitulo: `Entrada ${dataBr(o.entrada)} · Previsão ${dataBr(o.previsao)} · ${o.status}`,
    loja,
    campos: [
      ["Cliente", o.cliente_nome],
      ["Telefone", o.cliente_telefone],
      ["Aparelho", o.aparelho],
      ["Técnico responsável", o.tecnico_nome],
      ["Problema relatado", o.problema],
      ["Senha / desbloqueio", o.senha],
      ["Acessórios entregues", o.acessorios],
      ["Prioridade", o.prioridade],
    ],
    linhas: [{ descricao: "Serviço técnico contratado", valor: Number(o.valor || 0) }],
    total: Number(o.valor || 0),
    rodape: [
      "Termo de responsabilidade: o cliente declara ter entregue o aparelho nas condições descritas acima.",
      "Aparelhos com danos por líquido ou oxidação não possuem garantia de funcionamento após o reparo.",
      "Aparelhos não retirados em 90 dias após o aviso de conclusão poderão ser cobrados por armazenagem.",
      `Assinatura do cliente: ____________________________________  Data: ${new Date().toLocaleDateString("pt-BR")}`,
    ],
  });
  entregar(doc, `os-${o.numero}.pdf`, modo);
}

export function pdfGarantia(g: Garantia, loja: PerfilLoja | null, modo: ModoPdf = "download") {
  const doc = montar({
    titulo: "Termo de Garantia",
    subtitulo: `${g.tipo} · Serviço em ${dataBr(g.servico_em)} · Vence em ${dataBr(g.vence_em)}`,
    loja,
    campos: [
      ["Cliente", g.cliente_nome],
      ["Telefone", g.cliente_telefone],
      ["Item / serviço", g.item],
      ["Tipo", g.tipo],
    ],
    rodape: [
      `Este termo garante o item descrito acima até ${dataBr(g.vence_em)}, cobrindo exclusivamente defeitos relacionados ao serviço ou produto informado.`,
      "A garantia não cobre: quedas, contato com líquidos, violação por terceiros, mau uso e danos elétricos externos.",
      "Para acionar a garantia, apresente este termo junto ao aparelho na loja.",
    ],
  });
  entregar(doc, `garantia-${g.cliente_nome || "cliente"}.pdf`, modo);
}

export function pdfComprovanteVenda(
  v: Venda,
  loja: PerfilLoja | null,
  modo: ModoPdf = "download",
) {
  const doc = montar({
    titulo: "Comprovante de Venda",
    subtitulo: `${dataBr(v.data)} · Pagamento em ${v.pagamento}`,
    loja,
    campos: [
      ["Cliente", v.cliente_nome || "Consumidor"],
      ["Telefone", v.cliente_telefone],
      ["Produto", v.produto_nome],
      ["Quantidade", String(v.quantidade)],
    ],
    linhas: [
      {
        descricao: `${v.produto_nome} (${v.quantidade} x ${brlExato(v.valor_unitario)})`,
        valor: Number(v.total || 0),
      },
    ],
    total: Number(v.total || 0),
    rodape: ["Guarde este comprovante para acionamento de garantia e trocas."],
  });
  entregar(doc, `venda-${v.id.slice(0, 8)}.pdf`, modo);
}
