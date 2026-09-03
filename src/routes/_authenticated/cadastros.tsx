import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  FolderTree,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  useLista,
  useRemover,
  useSalvar,
  type CategoriaProduto,
  type Cliente,
  type Fornecedor,
  type Ordem,
  type Peca,
  type Tecnico,
} from "@/lib/db";
import { abrirWhatsApp, brl, dataBr } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/cadastros")({
  head: () => ({
    meta: [
      { title: "Cadastros · Clientes, equipe, fornecedores e categorias" },
      {
        name: "description",
        content:
          "Base real da operação: clientes com histórico de ordens, técnicos com comissão, fornecedores e a árvore Categoria › Marca › Linha dos produtos.",
      },
      { property: "og:title", content: "Cadastros — clientes, equipe e categorias" },
      {
        property: "og:description",
        content: "Tudo o que alimenta as outras telas do sistema, salvo na sua conta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CadastrosPage,
});

type Aba = "clientes" | "tecnicos" | "fornecedores" | "pecas" | "categorias";

const VAZIOS = {
  clientes: { nome: "", telefone: "", email: "", cidade: "", observacoes: "" },
  tecnicos: { nome: "", especialidade: "", comissao: 10 },
  fornecedores: { nome: "", contato: "", categoria: "", prazo: "" },
  pecas: { nome: "", codigo: "", estoque: 0, estoque_minimo: 1, custo: 0, compatibilidade: "" },
  categorias: { nome: "", nivel: "categoria" as CategoriaProduto["nivel"], parent_id: null as string | null },
};

function CadastrosPage() {
  const { data: clientes, isLoading } = useLista<Cliente>("clientes", "nome", true);
  const { data: tecnicos } = useLista<Tecnico>("tecnicos", "nome", true);
  const { data: fornecedores } = useLista<Fornecedor>("fornecedores", "nome", true);
  const { data: pecas } = useLista<Peca>("pecas", "nome", true);
  const { data: categorias } = useLista<CategoriaProduto>("categorias_produto", "nome", true);
  const { data: ordens } = useLista<Ordem>("ordens", "entrada");

  const salvarCliente = useSalvar<Record<string, unknown> & { id?: string }>("clientes");
  const salvarTecnico = useSalvar<Record<string, unknown> & { id?: string }>("tecnicos");
  const salvarFornecedor = useSalvar<Record<string, unknown> & { id?: string }>("fornecedores");
  const salvarPeca = useSalvar<Record<string, unknown> & { id?: string }>("pecas");
  const salvarCategoria = useSalvar<Record<string, unknown> & { id?: string }>("categorias_produto");
  const removerCliente = useRemover("clientes");
  const removerTecnico = useRemover("tecnicos");
  const removerFornecedor = useRemover("fornecedores");
  const removerPeca = useRemover("pecas");
  const removerCategoria = useRemover("categorias_produto");

  const [aba, setAba] = useState<Aba>("clientes");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<Record<string, unknown> & { id?: string }>(VAZIOS.clientes);

  const salvadores = {
    clientes: salvarCliente,
    tecnicos: salvarTecnico,
    fornecedores: salvarFornecedor,
    pecas: salvarPeca,
    categorias: salvarCategoria,
  } as const;

  const filtra = (texto: string) => texto.toLowerCase().includes(busca.trim().toLowerCase());

  const porCliente = useMemo(() => {
    const mapa = new Map<string, { total: number; valor: number }>();
    (ordens ?? []).forEach((o) => {
      const chave = o.cliente_nome;
      const atual = mapa.get(chave) ?? { total: 0, valor: 0 };
      mapa.set(chave, { total: atual.total + 1, valor: atual.valor + Number(o.valor) });
    });
    return mapa;
  }, [ordens]);

  const porTecnico = useMemo(() => {
    const mapa = new Map<string, { ativas: number; concluidas: number }>();
    (ordens ?? []).forEach((o) => {
      if (!o.tecnico_nome) return;
      const atual = mapa.get(o.tecnico_nome) ?? { ativas: 0, concluidas: 0 };
      const fim = o.status === "Entregue" || o.status === "Pronto";
      mapa.set(o.tecnico_nome, {
        ativas: atual.ativas + (fim ? 0 : 1),
        concluidas: atual.concluidas + (fim ? 1 : 0),
      });
    });
    return mapa;
  }, [ordens]);

  const caminho = (id: string | null) => {
    const partes: string[] = [];
    let atual = (categorias ?? []).find((c) => c.id === id);
    let guarda = 0;
    while (atual && guarda++ < 5) {
      partes.unshift(atual.nome);
      const pai: string | null = atual.parent_id;
      atual = (categorias ?? []).find((c) => c.id === pai);
    }
    return partes.join(" › ");
  };

  function novo(tipo: Aba) {
    setAba(tipo);
    setForm({ ...VAZIOS[tipo] });
    setAberto(true);
  }

  async function gravar() {
    if (!String(form["nome"] ?? "").trim()) {
      toast.error("Informe o nome.");
      return;
    }
    try {
      await salvadores[aba].mutateAsync(form);
      toast.success("Cadastro salvo.");
      setAberto(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  if (isLoading) return <Carregando />;

  const th = "px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
  const td = "px-5 py-3";

  return (
    <>
      <PageHeader
        titulo="Cadastros"
        descricao="Clientes, técnicos, fornecedores, peças de reparo e a árvore de categorias dos produtos — a base que alimenta todas as outras telas."
        acoes={
          <Botao onClick={() => novo(aba)}>
            <Plus className="size-4" /> Novo cadastro
          </Botao>
        }
      />

      <Tabs value={aba} onValueChange={(v) => setAba(v as Aba)}>
        <div className="flex flex-wrap items-center gap-3">
          <TabsList className="flex-wrap">
            <TabsTrigger value="clientes">
              <Users className="size-4" /> Clientes
            </TabsTrigger>
            <TabsTrigger value="tecnicos">
              <UserCog className="size-4" /> Técnicos
            </TabsTrigger>
            <TabsTrigger value="fornecedores">
              <Truck className="size-4" /> Fornecedores
            </TabsTrigger>
            <TabsTrigger value="pecas">
              <Wrench className="size-4" /> Peças
            </TabsTrigger>
            <TabsTrigger value="categorias">
              <FolderTree className="size-4" /> Categorias
            </TabsTrigger>
          </TabsList>
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Entrada
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar..."
              className="pl-9"
            />
          </div>
        </div>

        <TabsContent value="clientes">
          {(clientes ?? []).length === 0 ? (
            <div className="mt-4">
              <Vazio
                titulo="Nenhum cliente cadastrado"
                descricao="Cadastre seus clientes com telefone e cidade. Eles ficam disponíveis nas ordens, orçamentos, vendas e garantias."
                acao={<Botao onClick={() => novo("clientes")}>Cadastrar cliente</Botao>}
              />
            </div>
          ) : (
            <Painel className="mt-4 overflow-x-auto p-0">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className={th}>Cliente</th>
                    <th className={th}>Contato</th>
                    <th className={th}>Cidade</th>
                    <th className={th}>Ordens</th>
                    <th className={th}>Cliente desde</th>
                    <th className={`${th} text-right`}>Total em serviços</th>
                    <th className={`${th} text-right`}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {(clientes ?? [])
                    .filter((c) => filtra(`${c.nome} ${c.telefone} ${c.cidade}`))
                    .map((c) => {
                      const hist = porCliente.get(c.nome) ?? { total: 0, valor: 0 };
                      return (
                        <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                          <td className={`${td} font-medium`}>{c.nome}</td>
                          <td className={`${td} text-muted-foreground`}>
                            {c.telefone || "—"}
                            <span className="block text-xs">{c.email}</span>
                          </td>
                          <td className={`${td} text-muted-foreground`}>{c.cidade || "—"}</td>
                          <td className={`${td} tabular-nums`}>{hist.total}</td>
                          <td className={`${td} text-muted-foreground`}>
                            {dataBr(c.created_at?.slice(0, 10))}
                          </td>
                          <td className={`${td} text-right font-semibold tabular-nums`}>
                            {brl(hist.valor)}
                          </td>
                          <td className={td}>
                            <div className="flex justify-end gap-1.5">
                              <Botao
                                variante="contorno"
                                className="h-8 px-2 text-xs"
                                onClick={() =>
                                  abrirWhatsApp(
                                    c.telefone,
                                    `Olá ${c.nome}! Tudo bem? Aqui é da assistência técnica.`,
                                  )
                                }
                              >
                                <MessageCircle className="size-3.5" />
                              </Botao>
                              <Botao
                                variante="sutil"
                                className="h-8 px-2 text-xs"
                                onClick={() => {
                                  setAba("clientes");
                                  setForm({ ...c });
                                  setAberto(true);
                                }}
                              >
                                <Pencil className="size-3.5" />
                              </Botao>
                              <Botao
                                variante="sutil"
                                className="h-8 px-2 text-xs text-destructive"
                                onClick={() => {
                                  if (confirm(`Excluir ${c.nome}?`)) removerCliente.mutate(c.id);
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
        </TabsContent>

        <TabsContent value="tecnicos">
          {(tecnicos ?? []).length === 0 ? (
            <div className="mt-4">
              <Vazio
                titulo="Equipe vazia"
                descricao="Cadastre os técnicos com especialidade e comissão para distribuir as ordens e medir a produtividade."
                acao={<Botao onClick={() => novo("tecnicos")}>Cadastrar técnico</Botao>}
              />
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {(tecnicos ?? [])
                .filter((t) => filtra(`${t.nome} ${t.especialidade}`))
                .map((t) => {
                  const p = porTecnico.get(t.nome) ?? { ativas: 0, concluidas: 0 };
                  return (
                    <Painel key={t.id}>
                      <div className="flex items-center gap-3">
                        <span className="brand-gradient grid size-11 place-items-center rounded-xl font-display font-bold text-primary-foreground">
                          {t.nome
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-bold">{t.nome}</h3>
                          <p className="text-xs text-muted-foreground">{t.especialidade || "Geral"}</p>
                        </div>
                      </div>
                      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-sm">
                        <div>
                          <dt className="text-[11px] uppercase text-muted-foreground">Ativas</dt>
                          <dd className="font-semibold tabular-nums">{p.ativas}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase text-muted-foreground">Concluídas</dt>
                          <dd className="font-semibold tabular-nums">{p.concluidas}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase text-muted-foreground">Comissão</dt>
                          <dd className="font-semibold tabular-nums">{Number(t.comissao)}%</dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex gap-1.5">
                        <Botao
                          variante="sutil"
                          className="h-8 px-2 text-xs"
                          onClick={() => {
                            setAba("tecnicos");
                            setForm({ ...t });
                            setAberto(true);
                          }}
                        >
                          <Pencil className="size-3.5" /> Editar
                        </Botao>
                        <Botao
                          variante="sutil"
                          className="h-8 px-2 text-xs text-destructive"
                          onClick={() => {
                            if (confirm(`Excluir ${t.nome}?`)) removerTecnico.mutate(t.id);
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </Botao>
                      </div>
                    </Painel>
                  );
                })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="fornecedores">
          {(fornecedores ?? []).length === 0 ? (
            <div className="mt-4">
              <Vazio
                titulo="Nenhum fornecedor"
                descricao="Cadastre os fornecedores de peças e acessórios com contato e prazo de entrega para agilizar a reposição."
                acao={<Botao onClick={() => novo("fornecedores")}>Cadastrar fornecedor</Botao>}
              />
            </div>
          ) : (
            <Painel className="mt-4 overflow-x-auto p-0">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className={th}>Fornecedor</th>
                    <th className={th}>Categoria</th>
                    <th className={th}>Contato</th>
                    <th className={th}>Prazo de entrega</th>
                    <th className={`${th} text-right`}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {(fornecedores ?? [])
                    .filter((f) => filtra(`${f.nome} ${f.categoria}`))
                    .map((f) => (
                      <tr key={f.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                        <td className={`${td} font-medium`}>{f.nome}</td>
                        <td className={`${td} text-muted-foreground`}>{f.categoria || "—"}</td>
                        <td className={`${td} text-muted-foreground`}>{f.contato || "—"}</td>
                        <td className={`${td} text-muted-foreground`}>{f.prazo || "—"}</td>
                        <td className={td}>
                          <div className="flex justify-end gap-1.5">
                            <Botao
                              variante="sutil"
                              className="h-8 px-2 text-xs"
                              onClick={() => {
                                setAba("fornecedores");
                                setForm({ ...f });
                                setAberto(true);
                              }}
                            >
                              <Pencil className="size-3.5" />
                            </Botao>
                            <Botao
                              variante="sutil"
                              className="h-8 px-2 text-xs text-destructive"
                              onClick={() => {
                                if (confirm(`Excluir ${f.nome}?`)) removerFornecedor.mutate(f.id);
                              }}
                            >
                              <Trash2 className="size-3.5" />
                            </Botao>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </Painel>
          )}
        </TabsContent>

        <TabsContent value="pecas">
          <Painel className="mt-4 p-0">
            <div className="border-b border-border p-5">
              <p className="text-sm text-muted-foreground">
                Peças usadas nos reparos (tela, bateria, conector...), separadas dos produtos de
                venda. Controle código, estoque, custo e em quais aparelhos a peça serve.
              </p>
            </div>
            {(pecas ?? []).length === 0 ? (
              <div className="p-5">
                <Vazio
                  titulo="Nenhuma peça cadastrada"
                  descricao="Cadastre as peças do estoque técnico para saber o que precisa repor antes de fechar um reparo."
                  acao={<Botao onClick={() => novo("pecas")}>Cadastrar peça</Botao>}
                />
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className={th}>Peça</th>
                    <th className={th}>Código</th>
                    <th className={th}>Compatibilidade</th>
                    <th className={th}>Estoque</th>
                    <th className={th}>Custo</th>
                    <th className={th} />
                  </tr>
                </thead>
                <tbody>
                  {(pecas ?? [])
                    .filter((p) => filtra(`${p.nome} ${p.codigo} ${p.compatibilidade}`))
                    .map((p) => {
                      const baixo = Number(p.estoque) <= Number(p.estoque_minimo);
                      return (
                        <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                          <td className={`${td} font-medium`}>{p.nome}</td>
                          <td className={`${td} text-xs text-muted-foreground`}>{p.codigo || "—"}</td>
                          <td className={`${td} text-xs text-muted-foreground`}>
                            {p.compatibilidade || "—"}
                          </td>
                          <td className={`${td} tabular-nums`}>
                            {p.estoque}{" "}
                            <span className="text-xs text-muted-foreground">
                              / mín. {p.estoque_minimo}
                            </span>
                            <div className="mt-1">
                              <Chip tom={baixo ? "alerta" : "ok"}>{baixo ? "Repor" : "Saudável"}</Chip>
                            </div>
                          </td>
                          <td className={`${td} tabular-nums`}>{brl(Number(p.custo))}</td>
                          <td className={td}>
                            <div className="flex justify-end gap-1.5">
                              <Botao
                                variante="sutil"
                                className="h-8 px-2 text-xs"
                                onClick={() => {
                                  setAba("pecas");
                                  setForm({ ...p });
                                  setAberto(true);
                                }}
                              >
                                <Pencil className="size-3.5" />
                              </Botao>
                              <Botao
                                variante="sutil"
                                className="h-8 px-2 text-xs text-destructive"
                                onClick={() => {
                                  if (confirm(`Excluir a peça ${p.nome}?`)) removerPeca.mutate(p.id);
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
            )}
          </Painel>
        </TabsContent>

        <TabsContent value="categorias">
          <Painel className="mt-4">
            <p className="text-sm text-muted-foreground">
              Organize os produtos em três níveis: <strong>Categoria</strong> (ex: Celulares) ›{" "}
              <strong>Marca</strong> (ex: Apple) › <strong>Linha</strong> (ex: iPhone 13). Ao cadastrar
              um produto você escolhe o caminho completo.
            </p>
            {(categorias ?? []).length === 0 ? (
              <div className="mt-4">
                <Vazio
                  titulo="Nenhuma classificação criada"
                  descricao="Comece criando a categoria principal e depois as marcas e linhas dentro dela."
                  acao={<Botao onClick={() => novo("categorias")}>Criar categoria</Botao>}
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {(categorias ?? [])
                  .filter((c) => filtra(c.nome))
                  .map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                      <Chip tom={c.nivel === "categoria" ? "marca" : c.nivel === "marca" ? "ok" : "neutro"}>
                        {c.nivel}
                      </Chip>
                      <span className="min-w-0 flex-1 font-medium">{caminho(c.id)}</span>
                      <Botao
                        variante="sutil"
                        className="h-8 px-2 text-xs"
                        onClick={() => {
                          setAba("categorias");
                          setForm({ ...c });
                          setAberto(true);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Botao>
                      <Botao
                        variante="sutil"
                        className="h-8 px-2 text-xs text-destructive"
                        onClick={() => {
                          if (confirm(`Excluir ${c.nome}?`)) removerCategoria.mutate(c.id);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Botao>
                    </li>
                  ))}
              </ul>
            )}
          </Painel>
        </TabsContent>
      </Tabs>

      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={form.id ? "Editar cadastro" : "Novo cadastro"}
        descricao={`Aba atual: ${aba}`}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome *" className="sm:col-span-2">
            <Entrada
              value={String(form["nome"] ?? "")}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
            />
          </Campo>

          {aba === "clientes" && (
            <>
              <Campo rotulo="WhatsApp / telefone">
                <Entrada
                  value={String(form["telefone"] ?? "")}
                  onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                  placeholder="(11) 98888-0000"
                />
              </Campo>
              <Campo rotulo="E-mail">
                <Entrada
                  type="email"
                  value={String(form["email"] ?? "")}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Campo>
              <Campo rotulo="Cidade">
                <Entrada
                  value={String(form["cidade"] ?? "")}
                  onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                />
              </Campo>
              <Campo rotulo="Observações" className="sm:col-span-2">
                <Area
                  value={String(form["observacoes"] ?? "")}
                  onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                />
              </Campo>
            </>
          )}

          {aba === "tecnicos" && (
            <>
              <Campo rotulo="Especialidade">
                <Entrada
                  value={String(form["especialidade"] ?? "")}
                  onChange={(e) => setForm({ ...form, especialidade: e.target.value })}
                  placeholder="Ex: Microssoldagem, placas, telas"
                />
              </Campo>
              <Campo rotulo="Comissão (%)">
                <Entrada
                  type="number"
                  min={0}
                  max={100}
                  value={Number(form["comissao"] ?? 0)}
                  onChange={(e) => setForm({ ...form, comissao: Number(e.target.value) })}
                />
              </Campo>
            </>
          )}

          {aba === "fornecedores" && (
            <>
              <Campo rotulo="Categoria de peças">
                <Entrada
                  value={String(form["categoria"] ?? "")}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                  placeholder="Telas, baterias, acessórios..."
                />
              </Campo>
              <Campo rotulo="Contato">
                <Entrada
                  value={String(form["contato"] ?? "")}
                  onChange={(e) => setForm({ ...form, contato: e.target.value })}
                />
              </Campo>
              <Campo rotulo="Prazo de entrega">
                <Entrada
                  value={String(form["prazo"] ?? "")}
                  onChange={(e) => setForm({ ...form, prazo: e.target.value })}
                  placeholder="Ex: 3 a 5 dias úteis"
                />
              </Campo>
            </>
          )}

          {aba === "pecas" && (
            <>
              <Campo rotulo="Código da peça">
                <Entrada
                  value={String(form["codigo"] ?? "")}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                  placeholder="Ex: TLA-A20-OLED"
                />
              </Campo>
              <Campo rotulo="Custo da peça (R$)">
                <Entrada
                  type="number"
                  min={0}
                  value={Number(form["custo"] ?? 0)}
                  onChange={(e) => setForm({ ...form, custo: Number(e.target.value) })}
                />
              </Campo>
              <Campo rotulo="Quantidade em estoque">
                <Entrada
                  type="number"
                  min={0}
                  value={Number(form["estoque"] ?? 0)}
                  onChange={(e) => setForm({ ...form, estoque: Number(e.target.value) })}
                />
              </Campo>
              <Campo rotulo="Estoque mínimo">
                <Entrada
                  type="number"
                  min={0}
                  value={Number(form["estoque_minimo"] ?? 0)}
                  onChange={(e) => setForm({ ...form, estoque_minimo: Number(e.target.value) })}
                />
              </Campo>
              <Campo rotulo="Compatibilidade" className="sm:col-span-2">
                <Area
                  value={String(form["compatibilidade"] ?? "")}
                  onChange={(e) => setForm({ ...form, compatibilidade: e.target.value })}
                  placeholder="Aparelhos em que essa peça serve. Ex: iPhone 11 / 11 Pro, Galaxy A20"
                />
              </Campo>
            </>
          )}

          {aba === "categorias" && (
            <>
              <Campo rotulo="Nível">
                <Selecao
                  value={String(form["nivel"] ?? "categoria")}
                  onChange={(e) => setForm({ ...form, nivel: e.target.value })}
                >
                  <option value="categoria">Categoria</option>
                  <option value="marca">Marca</option>
                  <option value="linha">Linha / modelo</option>
                </Selecao>
              </Campo>
              <Campo rotulo="Dentro de">
                <Selecao
                  value={String(form["parent_id"] ?? "")}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value || null })}
                >
                  <option value="">Nenhum (nível principal)</option>
                  {(categorias ?? [])
                    .filter((c) => c.id !== form.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {caminho(c.id)}
                      </option>
                    ))}
                </Selecao>
              </Campo>
            </>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="contorno" onClick={() => setAberto(false)}>
            Cancelar
          </Botao>
          <Botao onClick={gravar}>{form.id ? "Salvar alterações" : "Cadastrar"}</Botao>
        </div>
      </Modal>
    </>
  );
}
