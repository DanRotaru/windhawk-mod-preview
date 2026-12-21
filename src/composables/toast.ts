import { reactive } from 'vue';

export type ToastKind = '' | 'success';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

export const toasts = reactive<Toast[]>([]);
let nextId = 1;

export function toast(message: string, kind: ToastKind = ''): void {
  const id = nextId++;
  toasts.push({ id, message, kind });
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id);
    if (i !== -1) toasts.splice(i, 1);
  }, 2600);
}

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied to the clipboard', 'success');
  } catch {
    toast('Could not copy to the clipboard');
  }
}
