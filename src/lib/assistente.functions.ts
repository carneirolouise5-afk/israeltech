import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

interface Entrada {
  pergunta: string;
  historico: { papel: "user" | "assistant"; texto: string }[];
}

/**
 * Assistente conversacional: lê os dados reais da loja do usuário
 * e responde com base neles usando o Lovable AI.
 */
export const perguntarAssistente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: Entrada) => {
    if (!data?.pergunta?.trim()) throw new Error("Escreva uma pergunta.");
    return {
      pergunta: data.pergunta.slice(0, 1000),
      historico: (data.historico ?? []).slice(-8),
    };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    const [perfil, ordens, orcamentos, produtos, transacoes, garantias, clientes, vendas] =
      await Promise.all([
        supabase.from("perfil_loja").select("*").maybeSingle(),
        supabase.from("ordens").select("*").order("entrada", { ascending: false }).limit(60),
        supabase.from("orcamentos").select("*").order("created_at", { ascending: false }).limit(40),
        supabase.from("produtos").select("*").limit(80),
        supabase.from("transacoes").select("*").order("data", { ascending: false }).limit(80),
        supabase.from("garantias").select("*").limit(60),
        supabase.from("clientes").select("*").limit(80),
        supabase.from("vendas").select("*").order("data", { ascending: false }).limit(60),
      ]);

    const contexto = {
      loja: perfil.data,
      ordens: ordens.data ?? [],
      orcamentos: orcamentos.data ?? [],
      produtos: produtos.data ?? [],
      transacoes: transacoes.data ?? [],
      garantias: garantias.data ?? [],
      clientes: clientes.data ?? [],
      vendas: vendas.data ?? [],
      hoje: new Date().toISOString().slice(0, 10),
    };

    const sistema = [
      "Você é o assistente virtual de um sistema de gestão para assistências técnicas de celulares.",
      "Responda SEMPRE em português do Brasil, de forma curta, direta e prática (no máximo 6 linhas).",
      "Use exclusivamente os dados reais em JSON fornecidos para responder sobre ordens, orçamentos, estoque, finanças, garantias e clientes.",
      "Faça cálculos quando pedirem (faturamento, lucro, ticket médio, itens abaixo do estoque mínimo, garantias vencendo).",
      "Se a informação não existir nos dados, diga que ainda não há registro e explique onde cadastrar no sistema.",
      "Valores em reais no formato R$ 1.234,56. Nunca invente dados.",
      `DADOS REAIS DA LOJA: ${JSON.stringify(contexto)}`,
    ].join("\n");

    const resposta = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env["LOVABLE_API_KEY"]}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3.5-flash",
        messages: [
          { role: "system", content: sistema },
          ...data.historico.map((h) => ({
            role: h.papel === "user" ? "user" : "assistant",
            content: h.texto,
          })),
          { role: "user", content: data.pergunta },
        ],
      }),
    });

    if (!resposta.ok) {
      if (resposta.status === 429) {
        return { texto: "Muitas perguntas em sequência. Tente novamente em alguns segundos." };
      }
      console.error("Falha no assistente", resposta.status, await resposta.text());
      return { texto: "Não consegui consultar seus dados agora. Tente novamente em instantes." };
    }

    const json = (await resposta.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return {
      texto: json.choices?.[0]?.message?.content?.trim() || "Não encontrei uma resposta para isso.",
    };
  });
