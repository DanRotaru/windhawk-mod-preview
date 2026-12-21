<script lang="ts">
/** Start page tabs. The last one used is kept for when the user comes back from a mod (not in the URL). */
const SOURCE_TABS = [
  { id: 'link', label: 'Link' },
  { id: 'paste', label: 'Paste code' },
  { id: 'file', label: 'File' },
] as const;
type SourceTab = (typeof SOURCE_TABS)[number]['id'];
let lastTab: SourceTab = 'link';
</script>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { ICONS } from '../icons';
import SiteFooter from './SiteFooter.vue';

const props = withDefaults(
  defineProps<{
    initialText?: string;
    initialUrl?: string;
    error?: string;
    canRestore?: boolean;
    loading?: boolean;
  }>(),
  { initialText: '', initialUrl: '', error: '', canRestore: false, loading: false },
);

const emit = defineEmits<{
  'open-text': [text: string];
  'load-url': [url: string];
  example: [];
  restore: [];
  'choose-file': [];
}>();

const text = ref(props.initialText);
const url = ref(props.initialUrl);
watch(() => props.initialUrl, (v) => { url.value = v; });


const tab = ref<SourceTab>(lastTab);
const urlInput = ref<HTMLInputElement | null>(null);
const codeInput = ref<HTMLTextAreaElement | null>(null);

function selectTab(id: SourceTab): void {
  tab.value = lastTab = id;
  nextTick(() => (id === 'link' ? urlInput.value : id === 'paste' ? codeInput.value : null)?.focus());
}

interface Feature {
  title: string;
  text: string;
}

const FEATURES: Feature[] = [
  { title: 'Readme', text: "The mod's Markdown readme with images, tables and code, plus its metadata." },
  { title: 'Settings form', text: 'Switches, dropdowns, groups and lists built from the settings YAML, with the values Windhawk stores.' },
  { title: 'Live editing', text: 'Edit the source next to the preview and see the readme and settings update as you type.' },
  { title: 'Translations', text: 'Switch between the languages a mod provides for its name, description and settings.' },
];
</script>

<template>
  <main class="landing">
    <div class="landing-inner">
      <h1>Preview a Windhawk mod</h1>
      <p class="muted">
        Load a mod from a link, paste its source, or drop a <code>.wh.cpp</code> file to see its details page,
        readme and settings the way Windhawk shows them. Nothing is uploaded: everything runs in your browser.
      </p>

      <nav class="tabs landing-tabs" role="tablist">
        <button
          v-for="t in SOURCE_TABS"
          :key="t.id"
          class="tab"
          :class="{ active: tab === t.id }"
          role="tab"
          :aria-selected="tab === t.id"
          @click="selectTab(t.id)"
        >
          {{ t.label }}
        </button>
      </nav>

      <section v-if="tab === 'link'" role="tabpanel">
        <form class="row" @submit.prevent="emit('load-url', url)">
          <input
            ref="urlInput"
            v-model="url"
            type="url"
            class="input grow"
            aria-label="Mod URL"
            placeholder="GitHub file, raw or pull request link"
          >
          <button class="btn btn-primary" type="submit" :disabled="loading">{{ loading ? 'Loading...' : 'Load' }}</button>
        </form>
        <div class="muted small hint">
          Paste a GitHub file link (<code>/blob/</code>), a raw link, or a pull request link. For a pull request, the
          <code>.wh.cpp</code> it changes is loaded from its latest commit; link to a file's diff to pick one when it changes several.
          A windhawk.net mod page link works too. Other servers must allow cross-origin requests.
          Share a preview with <code>?url=</code> followed by the link.
        </div>
      </section>

      <section v-else-if="tab === 'paste'" role="tabpanel">
        <textarea
          ref="codeInput"
          v-model="text"
          class="code-input"
          spellcheck="false"
          aria-label="Mod source code"
          placeholder="// ==WindhawkMod==&#10;// @id              my-mod&#10;// @name            My Mod&#10;..."
          @keydown.ctrl.enter="emit('open-text', text)"
          @keydown.meta.enter="emit('open-text', text)"
        ></textarea>
        <div class="row">
          <button class="btn btn-primary" @click="emit('open-text', text)">Preview mod</button>
        </div>
      </section>

      <section v-else role="tabpanel">
        <div
          class="dropzone"
          tabindex="0"
          role="button"
          aria-label="Choose a mod file"
          @click="emit('choose-file')"
          @keydown.enter.prevent="emit('choose-file')"
          @keydown.space.prevent="emit('choose-file')"
        >
          <span class="dropzone-icon" v-html="ICONS.upload"></span>
          <div class="dropzone-title">Drop a mod file here, or click to choose one</div>
          <div class="muted small">.wh.cpp</div>
        </div>
      </section>

      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <div class="row landing-extra">
        <button class="btn" @click="emit('example')">Load an example</button>
        <button v-if="canRestore" class="btn" @click="emit('restore')">Reopen last mod</button>
      </div>

      <ul class="landing-features">
        <li v-for="f in FEATURES" :key="f.title">
          <h2>{{ f.title }}</h2>
          <p>{{ f.text }}</p>
        </li>
      </ul>

      <SiteFooter />
    </div>
  </main>
</template>
