<script setup lang="ts">
import { computed } from 'vue';
import { copyText } from '../composables/toast';
import { highlightCpp } from '../lib/highlight';

const props = defineProps<{ source: string }>();

const html = computed(() => highlightCpp(props.source));

const lineCount = computed(() => props.source.split('\n').length);
const lineNumbers = computed(() => Array.from({ length: lineCount.value }, (_, i) => i + 1).join('\n'));

const stats = computed(() => {
  const lines = lineCount.value;
  return lines.toLocaleString() + ' lines, ' + (props.source.length / 1024).toFixed(1) + ' KB';
});
</script>

<template>
  <div>
    <div class="code-toolbar">
      <span class="muted small">{{ stats }}</span>
      <button class="btn btn-ghost small-btn" @click="copyText(source)">Copy code</button>
    </div>
    <div class="code-view">
      <pre class="code-gutter" aria-hidden="true">{{ lineNumbers }}</pre>
      <pre class="code-body"><code class="hljs language-cpp" v-html="html"></code></pre>
    </div>
  </div>
</template>
