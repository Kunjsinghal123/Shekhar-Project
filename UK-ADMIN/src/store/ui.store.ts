import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Theme = "light" | "dark";

interface UIState {
  theme: Theme;
  sidebarCollapsed: boolean;
  hasHydrated: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
  setSidebar: (collapsed: boolean) => void;
  setHasHydrated: (v: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: "light",
      sidebarCollapsed: false,
      hasHydrated: false,
      toggleTheme: () => {
        const next = get().theme === "light" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", next);
        set({ theme: next });
      },
      setTheme: (theme) => { document.documentElement.setAttribute("data-theme", theme); set({ theme }); },
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebar: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setHasHydrated: (v) => set({ hasHydrated: v }),
    }),
    {
      name: "admin-ui",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ theme: state.theme, sidebarCollapsed: state.sidebarCollapsed }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) document.documentElement.setAttribute("data-theme", state.theme);
        state?.setHasHydrated(true);
      },
    }
  )
);

export const selectTheme = (s: UIState) => s.theme;
export const selectSidebarCollapsed = (s: UIState) => s.sidebarCollapsed;
export const selectHasHydrated = (s: UIState) => s.hasHydrated;