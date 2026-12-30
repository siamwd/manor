import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../lib/api";

const StoreContext = createContext(null);

const DEFAULT_CONFIG = {
  delivery_inside: 60,
  delivery_outside: 120,
  free_shipping_threshold: 3000,
  support_phone: "+880 1700-000000",
  support_email: "hello@manor.com.bd",
  youtube_video_url: "",
  announcements: [],
};

export function StoreProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loaded, setLoaded] = useState(false);

  const reloadConfig = useCallback(async () => {
    try {
      const { data } = await api.get("/store-config/");
      setConfig({ ...DEFAULT_CONFIG, ...data });
    } catch {
      /* keep defaults */
    }
  }, []);

  useEffect(() => {
    Promise.allSettled([api.get("/categories/"), reloadConfig()]).then(([cats]) => {
      if (cats.status === "fulfilled") setCategories(cats.value.data.filter((c) => c.is_active !== false));
      setLoaded(true);
    });
  }, [reloadConfig]);

  const value = useMemo(() => {
    const announcements = config.announcements || [];
    return {
      categories,
      config,
      setConfig,
      reloadConfig,
      loaded,
      topbar: announcements.filter((a) => a.placement === "topbar"),
      marquee: announcements.filter((a) => a.placement === "marquee"),
    };
  }, [categories, config, reloadConfig, loaded]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  return useContext(StoreContext);
}

/** "Free delivery over ৳3,000" or null when free delivery is off. */
// eslint-disable-next-line react-refresh/only-export-components
export function freeShippingText(config, prefix = "Free delivery over") {
  const t = Number(config?.free_shipping_threshold || 0);
  return t ? `${prefix} ৳${t.toLocaleString("en-IN")}` : null;
}
