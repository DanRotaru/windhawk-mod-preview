import { nextTick, ref, type Ref } from 'vue';

const DEBOUNCE_MS = 350;

/** The "Edit source" pane: edits are written back to `source` after a short pause. */
export function useLiveEditor(source: Ref<string>) {
  const open = ref(false);
  const text = ref('');
  const status = ref('');
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Caret and scroll at the top of the source (focusing puts the caret at the end otherwise). */
  function toStart(focus = false): void {
    const ta = document.getElementById('sourceEditor') as HTMLTextAreaElement | null;
    if (!ta) return;
    ta.setSelectionRange(0, 0);
    if (focus) ta.focus({ preventScroll: true });
    ta.closest('.code-editor')?.scrollTo(0, 0);
  }

  function toggle(): void {
    open.value = !open.value;
    if (open.value) {
      text.value = source.value;
      nextTick(() => toStart(true));
    }
  }

  function onInput(): void {
    clearTimeout(timer);
    status.value = 'Editing...';
    timer = setTimeout(() => {
      source.value = text.value;
      status.value = 'Preview updated';
    }, DEBOUNCE_MS);
  }

  /** Tab inserts spaces instead of leaving the editor (keeps the undo history). */
  function onTab(e: KeyboardEvent): void {
    e.preventDefault();
    document.execCommand('insertText', false, '    ');
  }

  return { open, text, status, toggle, toStart, onInput, onTab };
}
