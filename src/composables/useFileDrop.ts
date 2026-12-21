import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/** Accepts a file dropped anywhere on the page; `dragging` is true while a file is dragged over it. */
export function useFileDrop(onFile: (file: File) => void): { dragging: Ref<boolean> } {
  const dragging = ref(false);
  let depth = 0;

  const hasFiles = (e: DragEvent): boolean => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');

  function onDragEnter(e: DragEvent): void {
    if (!hasFiles(e)) return;
    depth++;
    dragging.value = true;
  }

  function onDragLeave(e: DragEvent): void {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) dragging.value = false;
  }

  function onDragOver(e: DragEvent): void {
    if (hasFiles(e)) e.preventDefault();
  }

  function onDrop(e: DragEvent): void {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    dragging.value = false;
    const file = e.dataTransfer?.files[0];
    if (file) onFile(file);
  }

  onMounted(() => {
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('dragenter', onDragEnter);
    window.removeEventListener('dragleave', onDragLeave);
    window.removeEventListener('dragover', onDragOver);
    window.removeEventListener('drop', onDrop);
  });

  return { dragging };
}
