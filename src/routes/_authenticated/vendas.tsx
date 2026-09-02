import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileDown, PackagePlus, Pencil, Plus, Search, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import {
  Area,
  Botao,
  Campo,
  Carregando,
  Chip,
  Entrada,
  Modal,
  Painel,
  Selecao,
  Vazio,
} from "@/components/app/ui-kit";
import {
  SUBTIPOS_ACESSORIO,
  useLista,
  usePerfil,
  useRemover,
  useSalvar,
  type CategoriaProduto,
  type Cliente,
  type Produto,
  type Transacao,
  type Venda,
} from "@/lib/db";
import { brl, dataBr, hojeIso } from "@/lib/format";
import { pdfComprovanteVenda } from "@/lib/pdf";

export const Route = createFileRoute("/_authenticated/vendas")({
  head: () => ({
    meta: [
      { title: "Vendas de Produtos · Estoque e comprovantes" },
      {
        name: "description",
        content:
          "Cadastre aparelhos e acessórios com categoria, marca e linha, registre vendas com baixa automática de estoque e emita comprovante em PDF.",
      },
      { property: "og:title", content: "Vendas de Produtos — estoque e comprovantes" },
      {
        property: "og:description",
        content: "Controle de estoque, margem por item e vendas com comprovante em PDF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VendasPage,
});

const PAGAMENTOS = ["Pix", "Dinheiro", "Crédito", "Débito", "Boleto"] as const;

const PRODUTO_VAZIO = {
  nome: "",
  tipo: "Acessórios" as Produto["tipo"],
  subtipo: "",
  categoria_id: null as string | null,
  condicao: "Novo" as Produto["condicao"],
  custo: 0,
  venda: 0,
  estoque: 0,
  estoque_minimo: 1,
  bateria: null as number | null,
  imei: "",
  cor: "",
  beneficios: "",
};

const VENDA_VAZIA = {
  produto_id: null as string | null,
  produto_nome: "",
  cliente_nome: "",
  cliente_telefone: "",
  quantidade: 1,
  valor_unitario: 0,
  pagamento: "Pix" as string,
  data: hojeIso(),
};

function VendasPage() {
  const { data: produtos, isLoading } = useLista<Produto>("produtos", "nome", true);
  const { data: vendas } = useLista<Venda>("vendas", "data");
  const { data: categorias } = useLista<CategoriaProduto>("categorias_produto", "nome", true);
  const { data: clientes } = useLista<Cliente>("clientes", "nome", true);
  const { data: perfil } = usePerfil();

  const salvarProduto = useSalvar<Partial<Produto> & { id?: string }>("produtos");
  const removerProduto = useRemover("produtos");
  const salvarVenda = useSalvar<Partial<Venda>>("vendas");
  const salvarTransacao = useSalvar<Partial<Transacao>>("transacoes");

  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"Todos" | Produto["tipo"]>("Todos");
  const [filtroSub, setFiltroSub] = useState("Todos");
  const [abertoProduto, setAbertoProduto] = useState(false);
  const [formProduto, setFormProduto] = useState<typeof PRODUTO_VAZIO & { id?: string }>(PRODUTO_VAZIO);
  const [abertoVenda, setAbertoVenda] = useState(false);
  const [formVenda, setFormVenda] = useState(VENDA_VAZIA);

  const caminho = (id: string | null) => {
    const partes: string[] = [];
    let atual = (categorias ?? []).find((c) => c.id === id);
    let guarda = 0;
    while (atual && guarda++ < 5) {
      partes.unshift(atual.nome);
      const pai = atual.parent_id;
      atual = (categorias ?? []).find((c) => c.id === pai);
    }
    return partes.join(" › ") || "Sem categoria";
  };

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (produtos ?? []).filter(
      (p) =>
        (filtroTipo === "Todos" || p.tipo === filtroTipo) &&
        (filtroSub === "Todos" || (p.subtipo || "Outros") === filtroSub) &&
        (!termo ||
          `${p.nome} ${p.subtipo} ${caminho(p.categoria_id)}`.toLowerCase().includes(termo)),
    );
  }, [produtos, busca, filtroTipo, filtroSub, categorias]);

  /** Quantos acessórios existem em cada tipo — visão separada e detalhada por tipo. */
  const porSubtipo = useMemo(() => {
    const mapa = new Map<string, { qtd: number; itens: number }>();
    (produtos ?? [])
      .filter((p) => p.tipo === "Acessórios")
      .forEach((p) => {
        const chave = p.subtipo || "Outros";
        const atual = mapa.get(chave) ?? { qtd: 0, itens: 0 };
        mapa.set(chave, { qtd: atual.qtd + 1, itens: atual.itens + Number(p.estoque) });
      });
    return [...mapa.entries()].sort((a, b) => b[1].itens - a[1].itens);
  }, [produtos]);

  const resumo = useMemo(() => {
    const p = produtos ?? [];
    const v = vendas ?? [];
    const mes = hojeIso().slice(0, 7);
    const doMes = v.filter((x) => x.data.startsWith(mes));
    return {
      itens: p.reduce((s, x) => s + Number(x.estoque), 0),
      investido: p.reduce((s, x) => s + Number(x.custo) * Number(x.estoque), 0),
      baixos: p.filter((x) => Number(x.estoque) <= Number(x.estoque_minimo)).length,
      faturado: doMes.reduce((s, x) => s + Number(x.total), 0),
    };
  }, [produtos, vendas]);

  /** Películas não geram comprovante em PDF — não se aplica a esse tipo de item. */
  function ehPelicula(v: Venda) {
    const produto = (produtos ?? []).find((p) => p.id === v.produto_id);
    const alvo = `${produto?.subtipo ?? ""} ${v.produto_nome}`.toLowerCase();
    return alvo.includes("pelicula") || alvo.includes("película");
  }

  function novoProduto() {
    setFormProduto(PRODUTO_VAZIO);
    setAbertoProduto(true);
  }

  async function gravarProduto() {
    if (!formProduto.nome.trim()) {
      toast.error("Informe o nome do produto.");
      return;
    }
    if (formProduto.tipo === "Acessórios" && !formProduto.subtipo) {
      toast.error("Escolha o tipo do acessório (Capa, Carregador, Película...).");
      return;
    }
    try {
      await salvarProduto.mutateAsync({
        ...formProduto,
        subtipo: formProduto.tipo === "Acessórios" ? formProduto.subtipo || "Outros" : "",
        custo: Number(formProduto.custo) || 0,
        venda: Number(formProduto.venda) || 0,
        estoque: Number(formProduto.estoque) || 0,
        estoque_minimo: Number(formProduto.estoque_minimo) || 0,
        bateria: formProduto.tipo === "Aparelhos" ? Number(formProduto.bateria) || null : null,
        imei: formProduto.tipo === "Aparelhos" ? formProduto.imei.trim() : "",
        cor: formProduto.tipo === "Aparelhos" ? formProduto.cor.trim() : "",
      });
      toast.success(formProduto.id ? "Produto atualizado." : "Produto cadastrado.");
      setAbertoProduto(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  function abrirVenda(p?: Produto) {
    setFormVenda({
      ...VENDA_VAZIA,
      produto_id: p?.id ?? null,
      produto_nome: p?.nome ?? "",
      valor_unitario: p ? Number(p.venda) : 0,
    });
    setAbertoVenda(true);
  }

  async function gravarVenda() {
    const produto = (produtos ?? []).find((p) => p.id === formVenda.produto_id);
    if (!formVenda.produto_nome.trim()) {
      toast.error("Escolha o produto vendido.");
      return;
    }
    const qtd = Number(formVenda.quantidade) || 1;
    if (produto && qtd > Number(produto.estoque)) {
      toast.error(`Estoque insuficiente: restam ${produto.estoque} unidades.`);
      return;
    }
    const total = qtd * (Number(formVenda.valor_unitario) || 0);
    try {
      const registrada = (await salvarVenda.mutateAsync({
        ...formVenda,
        quantidade: qtd,
        valor_unitario: Number(formVenda.valor_unitario) || 0,
        total,
      })) as Venda;
      if (produto) {
        await salvarProduto.mutateAsync({ id: produto.id, estoque: Number(produto.estoque) - qtd });
      }
      await salvarTransacao.mutateAsync({
        descricao: `Venda de ${formVenda.produto_nome}`,
        categoria: "Vendas de loja",
        pagamento: formVenda.pagamento as Transacao["pagamento"],
        status: "Concluído",
        valor: total,
        data: formVenda.data,
      });
      toast.success("Venda registrada, estoque e financeiro atualizados.");
      setAbertoVenda(false);
      if (registrada?.id && !ehPelicula(registrada)) pdfComprovanteVenda(registrada, perfil ?? null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registrar a venda.");
    }
  }

  if (isLoading) return <Carregando />;

  return (
    <>
      <PageHeader
        titulo="Vendas de Produtos"
        descricao="Aparelhos e acessórios com categoria, marca, linha, margem e baixa automática de estoque a cada venda."
        acoes={
          <div className="flex gap-2">
            <Botao variante="contorno" onClick={() => abrirVenda()}>
              <ShoppingCart className="size-4" /> Registrar venda
            </Botao>
            <Botao onClick={novoProduto}>
              <PackagePlus className="size-4" /> Novo produto
            </Botao>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Itens em estoque", String(resumo.itens), "unidades disponíveis"],
          ["Valor investido", brl(resumo.investido), "custo do estoque atual"],
          ["Abaixo do mínimo", String(resumo.baixos), "itens para repor"],
          ["Vendas do mês", brl(resumo.faturado), "faturamento de produtos"],
        ].map(([rotulo, valor, nota]) => (
          <Painel key={rotulo} className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {rotulo}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{valor}</p>
            <p className="mt-1 text-xs text-muted-foreground">{nota}</p>
          </Painel>
        ))}
      </div>

      <Painel className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Entrada
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar produto, marca ou linha"
              className="pl-9"
            />
          </div>
          <Selecao
            value={filtroTipo}
            onChange={(e) => {
              setFiltroTipo(e.target.value as "Todos" | Produto["tipo"]);
              if (e.target.value !== "Acessórios") setFiltroSub("Todos");
            }}
            className="w-44"
          >
            <option value="Todos">Todos os tipos</option>
            <option value="Aparelhos">Aparelhos</option>
            <option value="Acessórios">Acessórios</option>
          </Selecao>
          {filtroTipo === "Acessórios" && (
            <Selecao
              value={filtroSub}
              onChange={(e) => setFiltroSub(e.target.value)}
              className="w-52"
            >
              <option value="Todos">Todo tipo de acessório</option>
              {SUBTIPOS_ACESSORIO.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Selecao>
          )}
        </div>
        {porSubtipo.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
            <span className="text-xs font-semibold text-muted-foreground">Acessórios por tipo:</span>
            {porSubtipo.map(([nome, d]) => (
              <button
                key={nome}
                onClick={() => {
                  setFiltroTipo("Acessórios");
                  setFiltroSub(nome);
                }}
                className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {nome} · {d.qtd} itens ({d.itens} un.)
              </button>
            ))}
          </div>
        )}
      </Painel>

      {lista.length === 0 ? (
        <Vazio
          titulo="Estoque vazio"
          descricao="Cadastre seus aparelhos e acessórios com custo, preço de venda e estoque mínimo. O sistema calcula a margem e avisa quando repor."
          acao={<Botao onClick={novoProduto}>Cadastrar primeiro produto</Botao>}
        />
      ) : (
        <Painel className="overflow-x-auto p-0">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3">Produto</th>
                <th className="px-5 py-3">Classificação</th>
                <th className="px-5 py-3">Estoque</th>
                <th className="px-5 py-3">Custo / Venda</th>
                <th className="px-5 py-3 text-right">Margem</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => {
                const baixo = Number(p.estoque) <= Number(p.estoque_minimo);
                return (
                  <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <p className="font-medium">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.tipo}
                        {p.tipo === "Acessórios" ? ` · ${p.subtipo || "Outros"}` : ""} · {p.condicao}
                        {p.bateria ? ` · bateria ${p.bateria}%` : ""}
                        {p.cor ? ` · ${p.cor}` : ""}
                        {p.imei ? ` · IMEI ${p.imei}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{caminho(p.categoria_id)}</td>
                    <td className="px-5 py-3 tabular-nums">
                      {p.estoque}{" "}
                      <span className="text-xs text-muted-foreground">/ mín. {p.estoque_minimo}</span>
                      <div className="mt-1">
                        <Chip tom={baixo ? "alerta" : "ok"}>{baixo ? "Repor" : "Saudável"}</Chip>
                      </div>
                    </td>
                    <td className="px-5 py-3 tabular-nums text-xs">
                      {brl(Number(p.custo))} → <strong>{brl(Number(p.venda))}</strong>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-success">
                      {brl(Number(p.venda) - Number(p.custo))}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Botao onClick={() => abrirVenda(p)} className="h-8 px-2 text-xs">
                          <ShoppingCart className="size-3.5" /> Vender
                        </Botao>
                        <Botao
                          variante="sutil"
                          className="h-8 px-2 text-xs"
                          onClick={() => {
                            setFormProduto({ ...PRODUTO_VAZIO, ...p });
                            setAbertoProduto(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Botao>
                        <Botao
                          variante="sutil"
                          className="h-8 px-2 text-xs text-destructive"
                          onClick={() => {
                            if (confirm(`Excluir ${p.nome}?`)) removerProduto.mutate(p.id);
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </Botao>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Painel>
      )}

      <Painel titulo="Últimas vendas" className="mt-4">
        {(vendas ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma venda registrada ainda. Ao vender, o estoque baixa e o valor entra no financeiro.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {(vendas ?? []).slice(0, 8).map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{v.produto_nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {dataBr(v.data)} · {v.cliente_nome || "Consumidor"} · {v.quantidade}x ·{" "}
                    {v.pagamento}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{brl(Number(v.total))}</span>
                {!ehPelicula(v) && (
                  <Botao
                    variante="contorno"
                    className="h-8 px-2 text-xs"
                    onClick={() => pdfComprovanteVenda(v, perfil ?? null)}
                  >
                    <FileDown className="size-3.5" /> Comprovante
                  </Botao>
                )}
              </li>
            ))}
          </ul>
        )}
      </Painel>

      <Modal
        aberto={abertoProduto}
        onFechar={() => setAbertoProduto(false)}
        titulo={formProduto.id ? "Editar produto" : "Novo produto"}
        descricao="A classificação segue Categoria › Marca › Linha, cadastrada em Cadastros."
        largura="max-w-2xl"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome do produto *" className="sm:col-span-2">
            <Entrada
              value={formProduto.nome}
              onChange={(e) => setFormProduto({ ...formProduto, nome: e.target.value })}
              placeholder="Ex: iPhone 13 128GB · Película 3D"
            />
          </Campo>
          <Campo rotulo="Tipo">
            <Selecao
              value={formProduto.tipo}
              onChange={(e) =>
                setFormProduto({ ...formProduto, tipo: e.target.value as Produto["tipo"] })
              }
            >
              <option value="Aparelhos">Aparelhos</option>
              <option value="Acessórios">Acessórios</option>
            </Selecao>
          </Campo>
          {formProduto.tipo === "Acessórios" && (
            <Campo rotulo="Tipo de acessório *">
              <Selecao
                value={formProduto.subtipo}
                onChange={(e) => setFormProduto({ ...formProduto, subtipo: e.target.value })}
              >
                <option value="">Selecione o tipo</option>
                {SUBTIPOS_ACESSORIO.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Selecao>
            </Campo>
          )}
          <Campo rotulo="Classificação">
            <Selecao
              value={formProduto.categoria_id ?? ""}
              onChange={(e) =>
                setFormProduto({ ...formProduto, categoria_id: e.target.value || null })
              }
            >
              <option value="">Sem categoria</option>
              {(categorias ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {caminho(c.id)}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Condição">
            <Selecao
              value={formProduto.condicao}
              onChange={(e) =>
                setFormProduto({ ...formProduto, condicao: e.target.value as Produto["condicao"] })
              }
            >
              <option value="Novo">Novo</option>
              <option value="Usado">Usado / seminovo</option>
            </Selecao>
          </Campo>
          {formProduto.tipo === "Aparelhos" && (
            <Campo rotulo="Saúde da bateria (%)">
              <Entrada
                type="number"
                min={0}
                max={100}
                value={formProduto.bateria ?? ""}
                onChange={(e) =>
                  setFormProduto({ ...formProduto, bateria: Number(e.target.value) || null })
                }
              />
            </Campo>
          )}
          {formProduto.tipo === "Aparelhos" && (
            <Campo rotulo="Cor do aparelho">
              <Entrada
                value={formProduto.cor}
                placeholder="Ex: Preto, Azul meia-noite"
                onChange={(e) => setFormProduto({ ...formProduto, cor: e.target.value })}
              />
            </Campo>
          )}
          {formProduto.tipo === "Aparelhos" && (
            <Campo rotulo="IMEI" className="sm:col-span-2">
              <Entrada
                value={formProduto.imei}
                inputMode="numeric"
                placeholder="15 dígitos do aparelho (aparece no comprovante de venda)"
                onChange={(e) => setFormProduto({ ...formProduto, imei: e.target.value })}
              />
            </Campo>
          )}
          <Campo rotulo="Custo (R$)">
            <Entrada
              type="number"
              min={0}
              value={formProduto.custo}
              onChange={(e) => setFormProduto({ ...formProduto, custo: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Preço de venda (R$)">
            <Entrada
              type="number"
              min={0}
              value={formProduto.venda}
              onChange={(e) => setFormProduto({ ...formProduto, venda: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Estoque atual">
            <Entrada
              type="number"
              min={0}
              value={formProduto.estoque}
              onChange={(e) => setFormProduto({ ...formProduto, estoque: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Estoque mínimo">
            <Entrada
              type="number"
              min={0}
              value={formProduto.estoque_minimo}
              onChange={(e) =>
                setFormProduto({ ...formProduto, estoque_minimo: Number(e.target.value) })
              }
            />
          </Campo>
          <Campo rotulo="Benefícios / observações" className="sm:col-span-2">
            <Area
              value={formProduto.beneficios}
              onChange={(e) => setFormProduto({ ...formProduto, beneficios: e.target.value })}
              placeholder="Diferenciais que ajudam na venda: garantia, brindes, acessórios inclusos..."
            />
          </Campo>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAbertoProduto(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravarProduto} disabled={salvarProduto.isPending}>
            {formProduto.id ? "Salvar alterações" : "Cadastrar produto"}
          </Botao>
        </div>
      </Modal>

      <Modal
        aberto={abertoVenda}
        onFechar={() => setAbertoVenda(false)}
        titulo="Registrar venda"
        descricao="A venda baixa o estoque, lança no financeiro e gera o comprovante em PDF."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Produto *" className="sm:col-span-2">
            <Selecao
              value={formVenda.produto_id ?? ""}
              onChange={(e) => {
                const p = (produtos ?? []).find((x) => x.id === e.target.value);
                setFormVenda({
                  ...formVenda,
                  produto_id: p?.id ?? null,
                  produto_nome: p?.nome ?? "",
                  valor_unitario: p ? Number(p.venda) : formVenda.valor_unitario,
                });
              }}
            >
              <option value="">Selecione</option>
              {(produtos ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} · {p.estoque} em estoque
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Cliente">
            <Selecao
              value={formVenda.cliente_nome}
              onChange={(e) => {
                const c = (clientes ?? []).find((x) => x.nome === e.target.value);
                setFormVenda({
                  ...formVenda,
                  cliente_nome: e.target.value,
                  cliente_telefone: c?.telefone ?? formVenda.cliente_telefone,
                });
              }}
            >
              <option value="">Consumidor</option>
              {(clientes ?? []).map((c) => (
                <option key={c.id} value={c.nome}>
                  {c.nome}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="WhatsApp">
            <Entrada
              value={formVenda.cliente_telefone}
              onChange={(e) => setFormVenda({ ...formVenda, cliente_telefone: e.target.value })}
            />
          </Campo>
          <Campo rotulo="Quantidade">
            <Entrada
              type="number"
              min={1}
              value={formVenda.quantidade}
              onChange={(e) => setFormVenda({ ...formVenda, quantidade: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Valor unitário (R$)">
            <Entrada
              type="number"
              min={0}
              value={formVenda.valor_unitario}
              onChange={(e) => setFormVenda({ ...formVenda, valor_unitario: Number(e.target.value) })}
            />
          </Campo>
          <Campo rotulo="Forma de pagamento">
            <Selecao
              value={formVenda.pagamento}
              onChange={(e) => setFormVenda({ ...formVenda, pagamento: e.target.value })}
            >
              {PAGAMENTOS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Data da venda">
            <Entrada
              type="date"
              value={formVenda.data}
              onChange={(e) => setFormVenda({ ...formVenda, data: e.target.value })}
            />
          </Campo>
        </div>
        <p className="mt-4 rounded-xl bg-muted/60 px-4 py-3 text-sm">
          Total da venda:{" "}
          <strong className="tabular-nums">
            {brl((Number(formVenda.quantidade) || 0) * (Number(formVenda.valor_unitario) || 0))}
          </strong>
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAbertoVenda(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravarVenda} disabled={salvarVenda.isPending}>
            <Plus className="size-4" /> Concluir venda
          </Botao>
        </div>
      </Modal>
    </>
  );
}
