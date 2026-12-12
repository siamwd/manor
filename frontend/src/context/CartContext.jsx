import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useLocalStorage } from "../lib/hooks";
import { useStore } from "./StoreContext";

const CartContext = createContext(null);

const itemKey = (id, size, color) => `${id}::${size || ""}::${color || ""}`;

export function CartProvider({ children }) {
  const [items, setItems] = useLocalStorage("manor_cart", []);
  const [open, setOpen] = useState(false);
  const { config } = useStore();

  const add = useCallback(
    (product, { size = "", color = "", quantity = 1 } = {}) => {
      const key = itemKey(product.id, size, color);
      setItems((current) => {
        const existing = current.find((i) => i.key === key);
        const max = product.stock ?? 99;
        if (existing) {
          return current.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(i.quantity + quantity, max), stock: max } : i,
          );
        }
        return [
          ...current,
          {
            key,
            id: product.id,
            slug: product.slug || product.id,
            name: product.name,
            image: product.image,
            price: Number(product.final_price ?? product.price),
            originalPrice: Number(product.price),
            size,
            color,
            quantity: Math.min(quantity, max),
            stock: max,
          },
        ];
      });
    },
    [setItems],
  );

  const update = useCallback(
    (key, quantity) =>
      setItems((current) =>
        current
          .map((i) => (i.key === key ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock ?? 99)) } : i))
          .filter((i) => i.quantity > 0),
      ),
    [setItems],
  );

  const remove = useCallback((key) => setItems((c) => c.filter((i) => i.key !== key)), [setItems]);
  const clear = useCallback(() => setItems([]), [setItems]);

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const savings = items.reduce((s, i) => s + Math.max(0, i.originalPrice - i.price) * i.quantity, 0);
    const threshold = Number(config.free_shipping_threshold || 0);
    const freeShippingLeft = threshold ? Math.max(0, threshold - subtotal) : 0;
    return { items, count, subtotal, savings, freeShippingLeft, threshold, add, update, remove, clear, open, setOpen };
  }, [items, config, add, update, remove, clear, open]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  return useContext(CartContext);
}
