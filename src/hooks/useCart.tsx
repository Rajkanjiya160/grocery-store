import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Line = {
  variantId: string;
  productId: string;
  name: string;
  nameGu: string | null;
  label: string;
  labelGu: string | null;
  unit: string;
  price: number;
  image?: string;
  qty: number;
  mrp?: number;
};
type Ctx = {
  lines: Line[];
  count: number;
  subtotal: number;
  add: (l: Omit<Line, "qty">) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};
const CartCtx = createContext<Ctx>(null!);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("cart") || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(lines));
  }, [lines]);

  const add: Ctx["add"] = (l) =>
    setLines((p) =>
      p.some((x) => x.variantId === l.variantId)
        ? p.map((x) =>
            x.variantId === l.variantId
              ? { ...x, qty: Math.min(99, x.qty + 1) }
              : x,
          )
        : [...p, { ...l, qty: 1 }],
    );
  const setQty: Ctx["setQty"] = (id, qty) =>
    setLines((p) =>
      qty <= 0
        ? p.filter((x) => x.variantId !== id)
        : p.map((x) =>
            x.variantId === id ? { ...x, qty: Math.min(99, qty) } : x,
          ),
    );
  const remove: Ctx["remove"] = (id) =>
    setLines((p) => p.filter((x) => x.variantId !== id));
  const clear = () => setLines([]);

  return (
    <CartCtx.Provider
      value={{
        lines,
        add,
        setQty,
        remove,
        clear,
        count: lines.reduce((s, l) => s + l.qty, 0),
        subtotal: lines.reduce((s, l) => s + l.qty * l.price, 0),
      }}
    >
      {children}
    </CartCtx.Provider>
  );
}
export const useCart = () => useContext(CartCtx);
