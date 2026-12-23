import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_ITEMS = 100;

const useWishlistStore = create(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) =>
        set((state) =>
          state.ids.includes(id)
            ? { ids: state.ids.filter((item) => item !== id) }
            : { ids: [id, ...state.ids].slice(0, MAX_ITEMS) },
        ),
      clear: () => set({ ids: [] }),
    }),
    { name: "trendmart-wishlist" },
  ),
);

export default useWishlistStore;
