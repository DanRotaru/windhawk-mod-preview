import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { defaultsOf, metaValue, parseMod, safeUrl, type SettingsValues } from '../lib/parser';
import { resolveModUrl } from '../lib/github';
import { toast } from './toast';
import { isTabId, type TabId } from '../types';

const STORAGE_KEY = 'whp:lastSource';

/** History entry state of an open mod; the start page's entry has no state. */
const MOD_STATE = { whp: 'mod' } as const;
const isModEntry = (state: unknown): boolean => (state as { whp?: string } | null)?.whp === 'mod';

export type View = 'landing' | 'mod';

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** App state: the loaded mod, its settings values, the open tab and the language. */
export function useModPreview() {
  const defaultTitle = document.title;

  const view = ref<View>('landing');
  const source = ref('');
  const lang = ref('');
  const tab = ref<TabId>('details');
  const values = ref<SettingsValues>({});
  const savedJson = ref('{}');
  const error = ref('');
  const loading = ref(false);
  const urlParam = ref(new URLSearchParams(location.search).get('url') ?? '');
  const canRestore = ref(!!readSaved());
  /** The start page entry right before the mod's was added by this page, so history.back() stays on the site. */
  let pushedModEntry = false;

  const mod = computed(() => (source.value ? parseMod(source.value) : null));

  /** Values back to the defaults, and nothing to save. */
  function resetValues(): void {
    values.value = mod.value ? defaultsOf(mod.value.fields) : {};
    savedJson.value = JSON.stringify(values.value);
  }

  /** Values back to the defaults; "Save settings" turns on if they differ from the saved ones. */
  function resetToDefaults(): void {
    values.value = mod.value ? defaultsOf(mod.value.fields) : {};
  }

  function saveSettings(): void {
    savedJson.value = JSON.stringify(values.value);
    toast('Settings saved (preview only)', 'success');
  }

  // New settings block (another mod, or the settings were edited): start from the defaults.
  // Edits elsewhere in the source keep the values.
  watch(() => mod.value?.settingsText, resetValues);

  watch(mod, (m) => {
    if (m && lang.value && !m.locales.includes(lang.value)) lang.value = '';
  });

  watch([view, mod, lang], () => {
    document.title = view.value === 'mod' && mod.value
      ? (metaValue(mod.value.meta, 'name', lang.value) || 'Untitled mod') + ' - Windhawk Mod Preview'
      : defaultTitle;
  });

  // The open mod tab is kept in the URL hash (#settings, #code)
  watch([view, tab], () => {
    if (view.value !== 'mod') return;
    const hash = tab.value !== 'details' ? '#' + tab.value : '';
    history.replaceState(MOD_STATE, '', location.pathname + location.search + hash);
  });

  /**
   * Shows a mod. Opened from the start page, the mod gets its own history entry,
   * so the browser's Back button returns to the start page.
   * `search` is the query of the mod's address (`?url=...` for a mod loaded from a link).
   */
  function open(text: string | null, search = ''): void {
    if (!text || !text.trim()) {
      error.value = 'The mod code is empty.';
      return;
    }
    error.value = '';
    lang.value = '';
    source.value = text;
    resetValues();
    const hashTab = location.hash.slice(1);
    tab.value = isTabId(hashTab) ? hashTab : 'details';
    const modUrl = location.pathname + search + (tab.value !== 'details' ? '#' + tab.value : '');
    if (view.value === 'landing' && !isModEntry(history.state)) {
      // The start page entry has no ?url= of a shared link and no hash
      history.replaceState(null, '', location.pathname);
      history.pushState(MOD_STATE, '', modUrl);
      pushedModEntry = true;
    } else {
      history.replaceState(MOD_STATE, '', modUrl);
    }
    urlParam.value = new URLSearchParams(search).get('url') ?? '';
    view.value = 'mod';
    try {
      localStorage.setItem(STORAGE_KEY, text);
      canRestore.value = true;
    } catch {
      /* storage full or blocked */
    }
  }

  function restore(): void {
    open(readSaved());
  }

  /** Shows the start page (the history entry is already the start page's, or set by the caller). */
  function showLanding(): void {
    view.value = 'landing';
    error.value = '';
    urlParam.value = '';
    window.scrollTo(0, 0);
  }

  function goHome(): void {
    // Step back to the start page entry so Forward reopens the mod
    if (view.value === 'mod' && isModEntry(history.state) && pushedModEntry) {
      history.back();
      return;
    }
    history.replaceState(null, '', location.pathname);
    showLanding();
  }

  // Back / Forward between the start page and the mod
  function onPopState(e: PopStateEvent): void {
    if (isModEntry(e.state) && mod.value) {
      const hashTab = location.hash.slice(1);
      tab.value = isTabId(hashTab) ? hashTab : 'details';
      urlParam.value = new URLSearchParams(location.search).get('url') ?? '';
      view.value = 'mod';
    } else if (view.value === 'mod') {
      showLanding();
    }
  }

  onMounted(() => {
    // Reloaded on a mod opened from a file or pasted code: the source is gone, so this is the start page now
    if (isModEntry(history.state) && !urlParam.value) history.replaceState(null, '', location.pathname);
    window.addEventListener('popstate', onPopState);
  });
  onBeforeUnmount(() => window.removeEventListener('popstate', onPopState));

  async function loadUrl(input: string): Promise<void> {
    const url = input.trim();
    if (!safeUrl(url)) {
      error.value = 'Enter an http or https URL.';
      return;
    }
    loading.value = true;
    error.value = '';
    let raw = url;
    try {
      const resolved = await resolveModUrl(url);
      raw = resolved.raw;
      if (resolved.note) toast(resolved.note);
      const res = await fetch(raw);
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + res.statusText);
      const text = await res.text();
      open(text, '?' + new URLSearchParams({ url }).toString());
    } catch (e) {
      view.value = 'landing';
      error.value = 'Could not load ' + raw + '\n' + (e instanceof Error ? e.message : String(e));
    } finally {
      loading.value = false;
    }
  }

  function loadFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => open(String(reader.result));
    reader.onerror = () => {
      error.value = 'Could not read ' + file.name + '.';
    };
    reader.readAsText(file);
  }

  return {
    view, source, mod, lang, tab, values, savedJson, error, loading, urlParam, canRestore,
    open, restore, goHome, loadUrl, loadFile, saveSettings, resetToDefaults,
  };
}
