<script setup lang="ts">
import { computed } from 'vue';
import { ICONS } from '../icons';

const props = withDefaults(
  defineProps<{
    modOpen?: boolean;
    locales?: string[];
    editorOpen?: boolean;
  }>(),
  { modOpen: false, locales: () => [], editorOpen: false },
);

const emit = defineEmits<{
  'toggle-editor': [];
  'open-file': [];
  home: [];
}>();

const lang = defineModel<string>('lang', { default: '' });

const localeOptions = computed(() => {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([navigator.language || 'en'], { type: 'language' });
  } catch {
    /* old browser */
  }
  return props.locales.map((loc) => {
    let label = loc;
    try {
      const display = names?.of(loc);
      if (display) label = display + ' (' + loc + ')';
    } catch {
      /* invalid tag */
    }
    return { value: loc, label };
  });
});
</script>

<template>
  <header class="app-header">
    <div class="app-header-inner">
      <a class="brand" href="./" title="Windhawk Mod Preview" @click.prevent="emit('home')">
        <span class="brand-logo" v-html="ICONS.logo"></span>
        <span class="brand-name">Windhawk Mod Preview</span>
        <span class="brand-tag">unofficial</span>
      </a>
      <nav class="header-actions" aria-label="Tools">
        <label v-if="modOpen && locales.length" class="lang-select" title="Language of the mod's name, description and settings">
          <span class="lang-icon" v-html="ICONS.globe"></span>
          <select v-model="lang" aria-label="Language">
            <option value="">English (default)</option>
            <option v-for="o in localeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
        <button
          v-if="modOpen"
          class="btn btn-ghost"
          :class="{ active: editorOpen }"
          title="Show the source next to the preview; changes update it live"
          @click="emit('toggle-editor')"
        >
          <span class="btn-icon" v-html="ICONS.code"></span>
          <span class="btn-label">Edit source</span>
        </button>
        <button class="btn btn-ghost" title="Open a .wh.cpp file" @click="emit('open-file')">
          <span class="btn-icon" v-html="ICONS.folder"></span>
          <span class="btn-label">Open file</span>
        </button>
      </nav>
    </div>
  </header>
</template>
