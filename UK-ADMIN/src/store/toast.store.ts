import { create } from "zustand";
import { nanoid } from "nanoid";

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
}

interface ToastOptions { duration?: number; type?: ToastType; }

interface ToastState {
  toasts: Toast[];
  show: (message: string, type?: ToastType, duration?: number) => string;
  showOptions: (message: string, options?: ToastOptions) => string;
  remove: (id: string) => void;
  clear: () => void;
  success: (message: string, duration?: number) => string;
  error: (message: string, duration?: number) => string;
  info: (message: string, duration?: number) => string;
  warning: (message: string, duration?: number) => string;
}

const DEFAULT_DURATION: Record<ToastType, number> = { success: 3000, error: 5000, info: 3000, warning: 4000 };
const MAX_TOASTS = 5;

export const useToastStore = create<ToastState>((set) => {
  const push = (message: string, type: ToastType, duration?: number): string => {
    const id = nanoid();
    const resolvedDuration = duration ?? DEFAULT_DURATION[type];
    set((state) => {
      const updated = [...state.toasts, { id, message, type, duration: resolvedDuration }];
      return { toasts: updated.length > MAX_TOASTS ? updated.slice(updated.length - MAX_TOASTS) : updated };
    });
    return id;
  };
  return {
    toasts: [],
    show: (message, type = "info", duration) => push(message, type, duration),
    showOptions: (message, options = {}) => push(message, options.type ?? "info", options.duration),
    remove: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
    clear: () => set({ toasts: [] }),
    success: (message, duration) => push(message, "success", duration),
    error: (message, duration) => push(message, "error", duration),
    info: (message, duration) => push(message, "info", duration),
    warning: (message, duration) => push(message, "warning", duration),
  };
});

export const toast = {
  show: (message: string, type?: ToastType, duration?: number) => useToastStore.getState().show(message, type, duration),
  success: (message: string, duration?: number) => useToastStore.getState().success(message, duration),
  error: (message: string, duration?: number) => useToastStore.getState().error(message, duration),
  info: (message: string, duration?: number) => useToastStore.getState().info(message, duration),
  warning: (message: string, duration?: number) => useToastStore.getState().warning(message, duration),
  clear: () => useToastStore.getState().clear(),
};