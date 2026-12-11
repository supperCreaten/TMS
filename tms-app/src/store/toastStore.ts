import { create } from 'zustand';

export type ToastType = 'error' | 'success' | 'info';

export type ToastItem = {
  id: number;
  type: ToastType;
  message: string;
  duration: number;
};

type ToastState = {
  toasts: ToastItem[];
  show: (message: string, type?: ToastType, duration?: number) => void;
  dismiss: (id: number) => void;
  clear: () => void;
};

let seed = 1;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, type = 'info', duration = 2500) => {
    const text = message?.trim() || '系统提示';
    const id = seed++;
    set({
      toasts: [...get().toasts.filter((item) => item.message !== text), { id, type, message: text, duration }],
    });
  },
  dismiss: (id) => {
    set({ toasts: get().toasts.filter((item) => item.id !== id) });
  },
  clear: () => set({ toasts: [] }),
}));
