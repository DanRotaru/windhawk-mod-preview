<script setup lang="ts">
import { computed, nextTick, onMounted, provide, ref, watch } from 'vue';
import AppHeader from './components/AppHeader.vue';
import LandingView from './components/LandingView.vue';
import ModPage from './components/ModPage.vue';
import CodeEditor from './components/CodeEditor.vue';
import { toasts } from './composables/toast';
import { useModPreview } from './composables/useModPreview';
import { useLiveEditor } from './composables/useLiveEditor';
import { useFileDrop } from './composables/useFileDrop';
import { usePaneResize } from './composables/usePaneResize';
import { LANG_KEY } from './keys';
import EXAMPLE_MOD from './lib/example';

const {
  view, source, mod, lang, tab, values, savedJson, error, loading, urlParam, canRestore,
  open, restore, goHome, loadUrl, loadFile, saveSettings, resetToDefaults,
} = useModPreview();

const editor = useLiveEditor(source);
const pane = usePaneResize();
const lineCount = computed(() => editor.text.value.split('\n').length);
const { dragging } = useFileDrop(loadFile);

provide(LANG_KEY, lang);

const fileInput = ref<HTMLInputElement | null>(null);
const modPage = ref<HTMLElement | null>(null);

function chooseFile(): void {
  fileInput.value?.click();
}

function onFileChange(e: Event): void {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) loadFile(file);
  input.value = '';
}

// A newly opened mod starts at the top, and the editor shows its source
watch(source, (text, old) => {
  if (text !== editor.text.value) {
    editor.text.value = text;
    if (old !== undefined) nextTick(() => {
      modPage.value?.scrollTo(0, 0);
      editor.toStart();
    });
  }
});

onMounted(() => {
  if (urlParam.value) loadUrl(urlParam.value);
});
</script>

<template>
  <AppHeader
    v-model:lang="lang"
    :mod-open="view === 'mod'"
    :locales="mod?.locales ?? []"
    :editor-open="editor.open.value"
    @toggle-editor="editor.toggle"
    @open-file="chooseFile"
    @home="goHome"
  />

  <LandingView
    v-if="view === 'landing'"
    :initial-text="source"
    :initial-url="urlParam"
    :error="error"
    :can-restore="canRestore"
    :loading="loading"
    @open-text="open"
    @load-url="loadUrl"
    @example="open(EXAMPLE_MOD)"
    @restore="restore"
    @choose-file="chooseFile"
  />

  <div v-else-if="mod" class="workspace" :class="{ resizing: pane.resizing.value }">
    <aside
      v-if="editor.open.value"
      class="editor-pane"
      :style="pane.width.value ? { width: pane.width.value + 'px', maxWidth: 'none' } : undefined"
    >
      <div class="editor-head">
        <span>Mod source <span class="muted small">&middot; {{ lineCount.toLocaleString() }} lines</span></span>
        <span class="muted small">{{ editor.status.value }}</span>
      </div>
      <CodeEditor v-model="editor.text.value" @input="editor.onInput" @tab="editor.onTab" />
    </aside>
    <div
      v-if="editor.open.value"
      class="pane-resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the source panel"
      title="Drag to resize, double-click to reset"
      tabindex="0"
      @pointerdown="pane.start"
      @dblclick="pane.reset"
      @keydown="pane.onKey"
    ></div>
    <main ref="modPage" class="mod-page">
      <ModPage
        v-model:tab="tab"
        :mod="mod"
        :source="source"
        :values="values"
        :saved-json="savedJson"
        @back="goHome"
        @save="saveSettings"
        @reset="resetToDefaults"
      />
    </main>
  </div>

  <input ref="fileInput" type="file" accept=".cpp,.c,.h,.txt,text/plain" hidden @change="onFileChange">

  <div v-if="dragging" class="drop-overlay"><div>Drop the mod file to preview it</div></div>

  <TransitionGroup name="toast" tag="div" class="toast-host">
    <div v-for="t in toasts" :key="t.id" class="toast" :class="t.kind">{{ t.message }}</div>
  </TransitionGroup>
</template>
