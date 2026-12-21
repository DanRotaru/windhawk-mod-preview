<script setup lang="ts">
import { computed, ref } from 'vue';
import SettingField from './SettingField.vue';
import { flatten, type Field, type SettingsValues } from '../lib/parser';
import { copyText } from '../composables/toast';

const props = defineProps<{
  fields: Field[];
  values: SettingsValues;
  savedJson: string;
  error: string | null;
}>();

const emit = defineEmits<{
  save: [];
  reset: [];
}>();

type ValuesMode = 'flat' | 'nested';

const showValues = ref(false);
const mode = ref<ValuesMode>('flat');

const dirty = computed(() => JSON.stringify(props.values) !== props.savedJson);

const valuesText = computed(() => {
  if (mode.value === 'nested') return JSON.stringify(props.values, null, 2);
  return flatten(props.values)
    .map(([k, v]) => k + ' = ' + (typeof v === 'string' ? JSON.stringify(v) : v))
    .join('\n');
});
</script>

<template>
  <div>
    <div v-if="error" class="alert alert-error"><strong>The settings could not be parsed: </strong>{{ error }}</div>

    <div v-if="!fields.length && !error" class="settings-empty">This mod has no settings.</div>

    <template v-if="fields.length">
      <div class="settings-list">
        <SettingField v-for="f in fields" :key="f.key" :field="f" :container="values" />
      </div>

      <div class="settings-footer">
        <button class="btn btn-primary" :disabled="!dirty" @click="emit('save')">Save settings</button>
        <button class="btn" @click="emit('reset')">Reset to defaults</button>
        <span class="grow"></span>
        <button class="btn btn-ghost" @click="showValues = !showValues">{{ showValues ? 'Hide values' : 'Show values' }}</button>
      </div>

      <div v-if="showValues" class="card json-card">
        <div class="json-head">
          <div class="segmented">
            <button
              :class="{ active: mode === 'flat' }"
              title="The names to pass to Wh_GetIntSetting / Wh_GetStringSetting"
              @click="mode = 'flat'"
            >Setting paths</button>
            <button :class="{ active: mode === 'nested' }" @click="mode = 'nested'">JSON</button>
          </div>
          <button class="btn btn-ghost small-btn" @click="copyText(valuesText)">Copy</button>
        </div>
        <pre class="json-view"><code>{{ valuesText }}</code></pre>
      </div>
    </template>
  </div>
</template>
