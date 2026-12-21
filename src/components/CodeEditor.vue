<script setup lang="ts">
import { computed } from 'vue';
import { highlightCpp } from '../lib/highlight';

/**
 * Source editor with C++ highlighting and line numbers: a transparent textarea over a highlighted copy of the text.
 * Both use the same font, padding and line height. The wrapper scrolls; the copy sets the size and the
 * textarea covers it, so the two never need their scroll kept in step.
 */
const text = defineModel<string>({ required: true });

const emit = defineEmits<{ input: []; tab: [e: KeyboardEvent] }>();

// The trailing newline keeps the last (empty) line, so the caret on it lines up
const html = computed(() => highlightCpp(text.value) + '\n');

const lineNumbers = computed(() => {
  let n = 1;
  for (let i = text.value.indexOf('\n'); i !== -1; i = text.value.indexOf('\n', i + 1)) n++;
  return Array.from({ length: n }, (_, i) => i + 1).join('\n');
});
</script>

<template>
  <div class="code-editor">
    <div class="code-editor-inner">
      <pre class="code-editor-gutter" aria-hidden="true"><span>{{ lineNumbers }}</span></pre>
      <div class="code-editor-body">
        <pre class="code-editor-hl" aria-hidden="true"><code class="hljs language-cpp" v-html="html"></code></pre>
        <textarea
          id="sourceEditor"
          v-model="text"
          class="code-editor-input"
          spellcheck="false"
          wrap="off"
          autocapitalize="off"
          autocomplete="off"
          aria-label="Mod source code"
          @input="emit('input')"
          @keydown.tab.exact="emit('tab', $event)"
        ></textarea>
      </div>
    </div>
  </div>
</template>
