<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import ScalarControl from './ScalarControl.vue';
import { ICONS } from '../icons';
import { LANG_KEY } from '../keys';
import {
  defaultValue,
  defaultsOf,
  isPlainObject,
  locGet,
  newArrayItem,
  optionsOf,
  type Field,
  type SettingValue,
  type SettingsValues,
} from '../lib/parser';

defineOptions({ name: 'SettingField' });

// One setting, like an item of Windhawk's mod settings list: title, description, control.
// Groups and arrays of objects render nested SettingFields.
const props = defineProps<{
  field: Field;
  container: SettingsValues;
}>();

const lang = inject(LANG_KEY, ref(''));

// Make sure the value exists and has the right shape before rendering
{
  const f = props.field;
  const c = props.container;
  if (f.kind === 'object') {
    if (!isPlainObject(c[f.key])) c[f.key] = defaultsOf(f.fields);
  } else if (f.kind === 'array' || f.kind === 'objectArray') {
    if (!Array.isArray(c[f.key])) c[f.key] = defaultValue(f);
  } else if (!(f.key in c)) {
    c[f.key] = defaultValue(f);
  }
}

const title = computed(() => {
  const name = locGet(props.field.meta, '$name', lang.value);
  return name != null && name !== '' ? String(name) : props.field.key;
});

const description = computed(() => {
  const d = locGet(props.field.meta, '$description', lang.value);
  return d != null && String(d).trim() !== '' ? String(d).replace(/\n+$/, '') : '';
});

const options = computed(() => {
  const f = props.field;
  if (f.kind === 'object' || f.kind === 'objectArray') return null;
  const type = f.kind === 'array' ? f.elemType : f.kind;
  return optionsOf(f.meta, type === 'number', lang.value);
});

const groupValue = computed(() => props.container[props.field.key] as SettingsValues);
const list = computed(() => props.container[props.field.key] as SettingValue[]);

// Stable keys for object items, so removing one doesn't shift the others' state
const ids = new WeakMap<object, number>();
let nextId = 0;
function keyOf(item: SettingValue, i: number): string | number {
  if (!item || typeof item !== 'object') return 'i' + i;
  if (!ids.has(item)) ids.set(item, ++nextId);
  return ids.get(item)!;
}

function add(): void {
  const f = props.field;
  if (f.kind === 'array' || f.kind === 'objectArray') list.value.push(newArrayItem(f, options.value));
}

function removeAt(i: number): void {
  list.value.splice(i, 1);
}
</script>

<template>
  <div class="setting" :data-key="field.key">
    <div class="setting-title">{{ title }}</div>
    <div v-if="description" class="setting-desc">{{ description }}</div>
    <div class="setting-control">
      <div v-if="field.kind === 'object'" class="setting-group">
        <SettingField v-for="sub in field.fields" :key="sub.key" :field="sub" :container="groupValue" />
      </div>

      <div v-else-if="field.kind === 'objectArray'" class="array-list">
        <div v-for="(item, i) in list" :key="keyOf(item, i)" class="array-item">
          <div class="array-item-index">#{{ i + 1 }}</div>
          <div class="array-item-fields">
            <SettingField v-for="sub in field.template" :key="sub.key" :field="sub" :container="item as SettingsValues" />
          </div>
          <button type="button" class="icon-btn danger remove-btn" title="Remove item" @click="removeAt(i)" v-html="ICONS.remove"></button>
        </div>
        <button type="button" class="btn btn-dashed" @click="add">
          <span class="btn-icon" v-html="ICONS.plus"></span>
          <span>Add new item</span>
        </button>
      </div>

      <div v-else-if="field.kind === 'array'" class="array-list">
        <div v-for="(_, i) in list" :key="i" class="array-row">
          <ScalarControl :kind="field.elemType" :options="options" :container="list" :k="i" />
          <button type="button" class="icon-btn danger remove-btn" title="Remove item" @click="removeAt(i)" v-html="ICONS.remove"></button>
        </div>
        <button type="button" class="btn btn-dashed" @click="add">
          <span class="btn-icon" v-html="ICONS.plus"></span>
          <span>Add new item</span>
        </button>
      </div>

      <ScalarControl v-else :kind="field.kind" :options="options" :container="container" :k="field.key" />
    </div>
  </div>
</template>
