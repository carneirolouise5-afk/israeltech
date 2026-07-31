import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface Prefs {
  brandH: number;
  brandC: number;
  dark: boolean;
  notificacoes: boolean;
  mensagem: string;
}

const DEFAULTS: Prefs = {
  brandH: 248,
  brandC: 0.16,
  dark: false,
  notificacoes: true,
  mensagem:
    "Olá {cliente}! Seu {aparelho} está pronto para retirada 🎉\nValor a pagar: {valor}\nAcompanhe todos os detalhes: {link}",
};

const KEY = "techcare-prefs";

const Ctx = createContext<{
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
}>({ prefs: DEFAULTS, setPrefs: () => {} });

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setState] = useState<Prefs>(DEFAULTS);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {
      /* ignora */
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--brand-h", String(prefs.brandH));
    root.style.setProperty("--brand-c", String(prefs.brandC));
    root.classList.toggle("dark", prefs.dark);
  }, [prefs]);

  const setPrefs = (p: Partial<Prefs>) => {
    setState((prev) => {
      const next = { ...prev, ...p };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignora */
      }
      return next;
    });
  };

  return <Ctx.Provider value={{ prefs, setPrefs }}>{children}</Ctx.Provider>;
}

export const usePrefs = () => useContext(Ctx);

export const PALETAS = [
  { nome: "Índigo", h: 268, c: 0.16 },
  { nome: "Azul", h: 248, c: 0.16 },
  { nome: "Ciano", h: 210, c: 0.13 },
  { nome: "Esmeralda", h: 158, c: 0.13 },
  { nome: "Âmbar", h: 70, c: 0.15 },
  { nome: "Coral", h: 28, c: 0.16 },
  { nome: "Rubi", h: 12, c: 0.17 },
  { nome: "Grafite", h: 262, c: 0.02 },
];
