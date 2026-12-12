import { createContext, useCallback, useContext, useMemo } from "react";
import { useLocalStorage } from "../lib/hooks";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const [items, setItems] = useLocalStorage("manor_wishlist", []);

  const has = useCallback((id) => items.some((i) => i.id === id), [items]);

  const toggle = useCallback(
    (product) => {
      const added = !items.some((i) => i.id === product.id);
      setItems((current) => {
        if (current.some((i) => i.id === product.id)) return current.filter((i) => i.id !== product.id);
        return [
          ...current,
          {
            id: product.id,
            slug: product.slug || product.id,
            name: product.name,
            image: product.image,
            price: product.price,
            final_price: product.final_price ?? product.price,
            discount_percent: product.discount_percent || 0,
            stock: product.stock,
            size_list: product.size_list || [],
            color_list: product.color_list || [],
          },
        ];
      });
      return added;
    },
    [items, setItems],
  );

  const remove = useCallback((id) => setItems((c) => c.filter((i) => i.id !== id)), [setItems]);

  const value = useMemo(() => ({ items, has, toggle, remove, count: items.length }), [items, has, toggle, remove]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist() {
  return useContext(WishlistContext);
}
