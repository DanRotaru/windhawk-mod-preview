import { ref } from 'vue';

const STORAGE_KEY = 'whp:editorWidth';
const MIN_WIDTH = 320; // same as .editor-pane min-width
const MIN_PREVIEW = 320; // the preview keeps at least this much room

function readWidth(): number | null {
  try {
    const v = Number(localStorage.getItem(STORAGE_KEY));
    return v >= MIN_WIDTH ? v : null;
  } catch {
    return null;
  }
}

/** Width of the source pane, changed by dragging the handle next to it; remembered between visits. */
export function usePaneResize() {
  const width = ref<number | null>(readWidth());
  const resizing = ref(false);

  const clamp = (w: number): number => Math.round(Math.max(MIN_WIDTH, Math.min(w, window.innerWidth - MIN_PREVIEW)));

  function start(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget as HTMLElement;
    const pane = handle.previousElementSibling as HTMLElement | null;
    const startX = e.clientX;
    const startWidth = pane?.getBoundingClientRect().width ?? width.value ?? 0;
    handle.setPointerCapture(e.pointerId);
    resizing.value = true;

    const move = (ev: PointerEvent): void => {
      width.value = clamp(startWidth + ev.clientX - startX);
    };
    const end = (): void => {
      resizing.value = false;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      try {
        if (width.value) localStorage.setItem(STORAGE_KEY, String(width.value));
      } catch {
        /* storage blocked */
      }
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  /** Keyboard resizing for the focused handle (arrow keys), double-click resets. */
  function onKey(e: KeyboardEvent): void {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const pane = (e.currentTarget as HTMLElement).previousElementSibling as HTMLElement | null;
    const current = width.value ?? pane?.getBoundingClientRect().width ?? 0;
    width.value = clamp(current + (e.key === 'ArrowRight' ? 20 : -20));
    try {
      localStorage.setItem(STORAGE_KEY, String(width.value));
    } catch {
      /* storage blocked */
    }
  }

  function reset(): void {
    width.value = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage blocked */
    }
  }

  return { width, resizing, start, onKey, reset };
}
