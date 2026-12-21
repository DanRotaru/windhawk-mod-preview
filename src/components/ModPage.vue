<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import SettingsPanel from './SettingsPanel.vue';
import CodeView from './CodeView.vue';
import SiteFooter from './SiteFooter.vue';
import { ICONS } from '../icons';
import { LANG_KEY } from '../keys';
import { metaValue, safeUrl, type ParsedMod, type SettingsValues } from '../lib/parser';
import { copyText } from '../composables/toast';
import type { TabId } from '../types';

// Readme links open in a new tab
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  const href = node.tagName === 'A' ? node.getAttribute('href') : null;
  if (href && !href.startsWith('#')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

const props = defineProps<{
  mod: ParsedMod;
  source: string;
  values: SettingsValues;
  savedJson: string;
}>();

const emit = defineEmits<{
  back: [];
  save: [];
  reset: [];
}>();

const tab = defineModel<TabId>('tab', { required: true });

const lang = inject(LANG_KEY, ref(''));
const meta = computed(() => props.mod.meta);

const name = computed(() => metaValue(meta.value, 'name', lang.value) || metaValue(meta.value, 'id') || 'Untitled mod');
const version = computed(() => metaValue(meta.value, 'version'));
const id = computed(() => metaValue(meta.value, 'id'));


/** The mod's windhawk.net page, which has its own "Open in Windhawk" (and handles Windhawk not being installed). */
const siteHref = computed(() => (id.value ? 'https://windhawk.net/mods/' + encodeURIComponent(id.value) : ''));
const description = computed(() => metaValue(meta.value, 'description', lang.value) || '');
const author = computed(() => metaValue(meta.value, 'author'));

interface AuthorLink {
  key: string;
  label: string;
  icon: string;
  url: string;
}

const LINK_DEFS: [key: string, label: string, icon: string][] = [
  ['github', 'GitHub', ICONS.github],
  ['twitter', 'Twitter', ICONS.twitter],
  ['homepage', 'Homepage', ICONS.homepage],
  ['donateUrl', 'Donate', ICONS.donate],
];

const links = computed<AuthorLink[]>(() =>
  LINK_DEFS.flatMap(([key, label, icon]) => {
    const url = safeUrl(metaValue(meta.value, key) || '');
    return url ? [{ key, label, icon, url }] : [];
  }),
);

const readmeHtml = computed(() => {
  const md = props.mod.readme;
  if (!md || !md.trim()) return '';
  return DOMPurify.sanitize(marked.parse(md, { gfm: true, async: false }));
});

interface InfoRow {
  label: string;
  code?: string;
  text?: string;
  tags?: string[];
}

const tags = (values: string[] | undefined): string[] => (values ?? []).flatMap((v) => v.split(/\s+/).filter(Boolean));

const info = computed<InfoRow[]>(() => {
  const m = meta.value;
  const first = (k: string): string => m[k]?.[0] ?? '';
  const rows: InfoRow[] = [
    { label: 'Id', code: first('id') },
    { label: 'Version', text: first('version') },
    { label: 'Author', text: first('author') },
    { label: 'Processes', tags: tags(m.include) },
    { label: 'Excluded', tags: tags(m.exclude) },
    { label: 'Architecture', tags: tags(m.architecture) },
    { label: 'Compiler options', tags: tags(m.compilerOptions) },
    { label: 'License', text: first('license') },
    { label: 'Languages', tags: props.mod.locales },
  ];
  return rows.filter((r) => r.code || r.text || r.tags?.length);
});

const tabs = computed<{ id: TabId; label: string; count?: number }[]>(() => [
  { id: 'details', label: 'Details' },
  { id: 'settings', label: 'Settings', count: props.mod.fields.length },
  { id: 'code', label: 'Code' },
]);
</script>

<template>
  <div class="mod-page-inner">
    <header class="mod-header">
      <button class="icon-btn back-btn" title="Back" aria-label="Back" @click="emit('back')" v-html="ICONS.back"></button>
      <div class="mod-header-main">
        <div class="mod-title-row">
          <h1 class="mod-name">{{ name }}</h1>
          <span v-if="version" class="mod-version">v{{ version }}</span>
        </div>
        <div class="mod-author">
          <button v-if="id" class="mod-id" title="Mod id, click to copy" @click="copyText(id)">{{ id }}</button>
          <span v-if="author">by <span class="author-name">{{ author }}</span></span>
          <span v-if="links.length" class="links">
            <a
              v-for="l in links"
              :key="l.key"
              :href="l.url"
              target="_blank"
              rel="noopener noreferrer"
              :title="l.label + ': ' + l.url"
              :aria-label="l.label"
              v-html="l.icon"
            ></a>
          </span>
        </div>
        <div v-if="description" class="mod-description">{{ description }}</div>
      </div>
      <div class="mod-header-actions">
        <a
          v-if="siteHref"
          class="btn btn-primary"
          :href="siteHref"
          target="_blank"
          rel="noopener"
          title="Open this mod's page on windhawk.net (only mods published in the Windhawk repository have one)"
        >Open in Windhawk</a>
      </div>
    </header>

    <nav class="tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.id"
        class="tab"
        :class="{ active: tab === t.id }"
        role="tab"
        :aria-selected="tab === t.id"
        @click="tab = t.id"
      >
        {{ t.label }}<span v-if="t.count" class="count">{{ t.count }}</span>
      </button>
    </nav>

    <section v-if="tab === 'details'">
      <div v-if="mod.warnings.length" class="alert alert-warning">
        <strong>Heads up: </strong>{{ mod.warnings.join('\n') }}
      </div>
      <article v-if="readmeHtml" class="readme markdown" v-html="readmeHtml"></article>
      <p v-else class="empty-readme">This mod has no readme.</p>

      <div v-if="info.length" class="card info-card">
        <h2 class="card-title">Mod information</h2>
        <dl class="info-list">
          <template v-for="row in info" :key="row.label">
            <dt>{{ row.label }}</dt>
            <dd>
              <code v-if="row.code">{{ row.code }}</code>
              <template v-else-if="row.text">{{ row.text }}</template>
              <template v-else><span v-for="(t, i) in row.tags" :key="i" class="tag">{{ t }}</span></template>
            </dd>
          </template>
        </dl>
      </div>
    </section>

    <section v-else-if="tab === 'settings'">
      <SettingsPanel
        :fields="mod.fields"
        :values="values"
        :saved-json="savedJson"
        :error="mod.settingsError"
        @save="emit('save')"
        @reset="emit('reset')"
      />
    </section>

    <section v-else-if="tab === 'code'">
      <CodeView :source="source" />
    </section>

    <SiteFooter />
  </div>
</template>
