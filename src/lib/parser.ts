import { load as loadYaml, CORE_SCHEMA } from 'js-yaml';

// Parses a Windhawk mod source (.wh.cpp): metadata, readme and settings.

/** `// @key value` lines; a key can repeat (@include). */
export type ModMeta = Record<string, string[]>;

/** One "- key: value" entry of the settings YAML, with its $name, $description, $options... */
export type YamlEntry = Record<string, unknown>;

export type Scalar = string | number | boolean;
export type ScalarKind = 'string' | 'number' | 'boolean';
export type SettingValue = Scalar | SettingValue[] | SettingsValues;
export interface SettingsValues {
  [key: string]: SettingValue;
}

interface FieldBase {
  key: string;
  meta: YamlEntry;
}

export interface ScalarField extends FieldBase {
  kind: ScalarKind;
  default: Scalar;
}

/** A group of settings: `- group:` followed by `- subKey: value` entries. */
export interface ObjectField extends FieldBase {
  kind: 'object';
  fields: Field[];
}

/** An array of values: `- list: [a, b]`. */
export interface ArrayField extends FieldBase {
  kind: 'array';
  elemType: ScalarKind;
  defaultItems: Scalar[];
}

/** An array of objects: `- list:` followed by `- - key: value`; the first item is the template. */
export interface ObjectArrayField extends FieldBase {
  kind: 'objectArray';
  template: Field[];
  defaultItems: SettingsValues[];
}

export type Field = ScalarField | ObjectField | ArrayField | ObjectArrayField;

export interface SettingOption {
  value: Scalar;
  label: string;
}

export interface ParsedMod {
  meta: ModMeta;
  readme: string | null;
  settingsText: string | null;
  fields: Field[];
  settingsError: string | null;
  warnings: string[];
  locales: string[];
}

function extractBlock(src: string, name: string): string | null {
  const re = new RegExp('//[ \\t]*==' + name + '==[^\\n]*\\n([\\s\\S]*?)//[ \\t]*==/' + name + '==');
  const m = src.match(re);
  return m ? m[1] : null;
}

// The readme and settings are written inside /* ... */; anything else (// comments) is ignored.
function unwrapComment(block: string | null): string | null {
  if (block == null) return null;
  const m = block.match(/\/\*([\s\S]*)\*\//);
  return m ? m[1].replace(/^[ \t]*\r?\n/, '').replace(/\r\n/g, '\n') : '';
}

function parseMetadata(block: string | null): ModMeta {
  const meta: ModMeta = {};
  if (block == null) return meta;
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s*\/\/\s*@([\w.-]+(?::[\w-]+)?)(?:\s+(.*?))?\s*$/);
    if (!m) continue;
    (meta[m[1]] ??= []).push(m[2] || '');
  }
  return meta;
}

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

export function clone<T>(v: T): T {
  return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}

/** Looks up "key:lang", then "key:<base language>", then "key". */
export function locGet(obj: Record<string, unknown> | undefined, key: string, lang: string): unknown {
  if (!obj) return undefined;
  if (lang) {
    if (obj[key + ':' + lang] !== undefined) return obj[key + ':' + lang];
    const base = lang.split('-')[0];
    if (obj[key + ':' + base] !== undefined) return obj[key + ':' + base];
    const prefix = key + ':' + base + '-';
    for (const k of Object.keys(obj)) if (k.startsWith(prefix)) return obj[k];
  }
  return obj[key];
}

export function metaValue(meta: ModMeta, key: string, lang = ''): string | undefined {
  const v = locGet(meta, key, lang) as string[] | undefined;
  return v?.[0];
}

function scalarType(v: unknown): ScalarKind {
  if (typeof v === 'boolean') return 'boolean';
  if (typeof v === 'number') return 'number';
  return 'string';
}

function toScalar(v: unknown): Scalar {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
  return JSON.stringify(v);
}

function parseFields(list: unknown, where = 'the settings'): Field[] {
  if (!Array.isArray(list)) {
    throw new Error(where[0].toUpperCase() + where.slice(1) + ' must be a list of "- key: value" entries.');
  }
  return list.map((item: unknown, i) => {
    if (!isPlainObject(item)) {
      throw new Error('Entry ' + (i + 1) + ' of ' + where + ' is not a "key: value" entry: ' + JSON.stringify(item));
    }
    const key = Object.keys(item).find((k) => !k.startsWith('$'));
    if (key === undefined) {
      throw new Error('Entry ' + (i + 1) + ' of ' + where + ' has only $ properties and no setting key.');
    }
    return makeField(key, item[key], item);
  });
}

function makeField(key: string, value: unknown, meta: YamlEntry): Field {
  if (Array.isArray(value)) {
    if (value.length && value.every(Array.isArray)) {
      const template = parseFields(value[0], '"' + key + '"');
      const tplDefaults = defaultsOf(template);
      const defaultItems = value.map((arr: unknown, i) => {
        const fields = i === 0 ? template : parseFields(arr, '"' + key + '" item ' + (i + 1));
        return Object.assign(clone(tplDefaults), defaultsOf(fields));
      });
      return { key, meta, kind: 'objectArray', template, defaultItems };
    }
    if (value.length && value.every(isPlainObject)) {
      return { key, meta, kind: 'object', fields: parseFields(value, '"' + key + '"') };
    }
    return {
      key,
      meta,
      kind: 'array',
      elemType: scalarType(value.length ? value[0] : ''),
      defaultItems: value.map(toScalar),
    };
  }
  if (isPlainObject(value)) {
    throw new Error('"' + key + '": a group of settings must be written as a list ("- subKey: value"), not as a map.');
  }
  return { key, meta, kind: scalarType(value), default: toScalar(value) };
}

export function defaultValue(f: Field): SettingValue {
  switch (f.kind) {
    case 'object': return defaultsOf(f.fields);
    case 'objectArray': return clone(f.defaultItems);
    case 'array': return f.defaultItems.slice();
    default: return f.default;
  }
}

export function defaultsOf(fields: Field[]): SettingsValues {
  const o: SettingsValues = {};
  for (const f of fields) o[f.key] = defaultValue(f);
  return o;
}

export function newArrayItem(f: ArrayField | ObjectArrayField, options: SettingOption[] | null): SettingValue {
  if (f.kind === 'objectArray') return defaultsOf(f.template);
  if (options?.length) return options[0].value;
  return f.elemType === 'number' ? 0 : f.elemType === 'boolean' ? false : '';
}

export function optionsOf(meta: YamlEntry, isNumber: boolean, lang: string): SettingOption[] | null {
  const list = locGet(meta, '$options', lang);
  if (!Array.isArray(list)) return null;
  const out: SettingOption[] = [];
  for (const entry of list as unknown[]) {
    if (isPlainObject(entry)) {
      const k = Object.keys(entry)[0];
      if (k === undefined) continue;
      out.push({ value: isNumber && !isNaN(Number(k)) ? Number(k) : k, label: String(entry[k] ?? k) });
    } else if (entry != null) {
      out.push({ value: toScalar(entry), label: String(entry) });
    }
  }
  return out;
}

function collectLocales(meta: ModMeta, settingsRaw: unknown): string[] {
  const set = new Set<string>();
  for (const k of Object.keys(meta)) {
    const m = k.match(/^(?:name|description):([\w-]+)$/);
    if (m) set.add(m[1]);
  }
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (isPlainObject(v)) {
      for (const k of Object.keys(v)) {
        const m = k.match(/^\$(?:name|description|options):([\w-]+)$/);
        if (m) set.add(m[1]);
        walk(v[k]);
      }
    }
  };
  walk(settingsRaw);
  return [...set].sort();
}

export function parseMod(src: string): ParsedMod {
  const warnings: string[] = [];
  const metaBlock = extractBlock(src, 'WindhawkMod');
  if (metaBlock == null) warnings.push('No "// ==WindhawkMod==" metadata block was found.');
  const meta = parseMetadata(metaBlock);
  if (metaBlock != null) {
    for (const k of ['id', 'name', 'version']) {
      if (!meta[k]) warnings.push('The metadata has no @' + k + '.');
    }
  }

  const readme = unwrapComment(extractBlock(src, 'WindhawkModReadme'));
  const settingsText = unwrapComment(extractBlock(src, 'WindhawkModSettings'));
  let settingsRaw: unknown = null;
  let fields: Field[] = [];
  let settingsError: string | null = null;
  if (settingsText != null && settingsText.trim()) {
    try {
      settingsRaw = loadYaml(settingsText, { schema: CORE_SCHEMA });
      if (settingsRaw != null) fields = parseFields(settingsRaw);
    } catch (e) {
      settingsError = e instanceof Error ? e.message : String(e);
      fields = [];
    }
  }

  return {
    meta,
    readme,
    settingsText,
    fields,
    settingsError,
    warnings,
    locales: collectLocales(meta, settingsRaw),
  };
}

/** Windhawk stores settings flattened: "group.key", "list[0]", "list[0].key"; booleans as 0/1. */
export function flatten(value: SettingValue, prefix = '', out: [string, string | number][] = []): [string, string | number][] {
  if (Array.isArray(value)) {
    value.forEach((v, i) => flatten(v, prefix + '[' + i + ']', out));
  } else if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value as SettingsValues)) flatten(v, prefix ? prefix + '.' + k : k, out);
  } else if (typeof value === 'boolean') {
    out.push([prefix, value ? 1 : 0]);
  } else {
    out.push([prefix, value]);
  }
  return out;
}

export function safeUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Turns a github.com file link into its raw.githubusercontent.com link. */
export function toRawUrl(url: string): string {
  const m = url.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/([^?#]+)/);
  if (m) return 'https://raw.githubusercontent.com/' + m[1] + '/' + m[2] + '/' + m[3];
  // raw.githubusercontent.com ignores the query, but a #L10 anchor copied from GitHub is noise
  return /^https?:\/\/raw\.githubusercontent\.com\//.test(url) ? url.replace(/#.*$/, '') : url;
}
