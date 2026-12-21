<script setup lang="ts">
import { computed } from 'vue';
import type { Scalar, ScalarKind, SettingOption, SettingValue, SettingsValues } from '../lib/parser';

// Edits one scalar value stored in container[k]: a dropdown when there are options,
// otherwise a switch (boolean), a number box or a text box.
const props = defineProps<{
  kind: ScalarKind;
  options: SettingOption[] | null;
  container: SettingsValues | SettingValue[];
  k: string | number;
}>();

// The settings object is shared and reactive: controls write into it directly
const store = computed(() => props.container as Record<string | number, SettingValue>);
const value = computed(() => store.value[props.k] as Scalar);
const options = computed(() => props.options ?? []);
const selectedIndex = computed(() => options.value.findIndex((o) => String(o.value) === String(value.value)));

function set(v: Scalar): void {
  store.value[props.k] = v;
}

function onSelect(e: Event): void {
  const i = Number((e.target as HTMLSelectElement).value);
  if (i >= 0) set(options.value[i].value);
}

function onText(e: Event): void {
  set((e.target as HTMLInputElement).value);
}

function onNumberInput(e: Event): void {
  const raw = (e.target as HTMLInputElement).value;
  const n = Number(raw);
  if (raw !== '' && !isNaN(n)) set(n);
}

function onNumberChange(e: Event): void {
  const input = e.target as HTMLInputElement;
  if (input.value === '' || isNaN(Number(input.value))) {
    set(0);
    input.value = '0';
  }
}
</script>

<template>
  <select v-if="options.length" :value="selectedIndex" @change="onSelect">
    <!-- A value that isn't one of the options is shown as is -->
    <option v-if="selectedIndex === -1" :value="-1">{{ value }}</option>
    <option v-for="(o, i) in options" :key="i" :value="i">{{ o.label }}</option>
  </select>
  <button
    v-else-if="kind === 'boolean'"
    type="button"
    class="switch"
    role="switch"
    :aria-checked="!!value"
    @click="set(!value)"
  ></button>
  <input
    v-else-if="kind === 'number'"
    type="number"
    :value="value"
    @input="onNumberInput"
    @change="onNumberChange"
  >
  <input v-else type="text" :value="value" spellcheck="false" @input="onText">
</template>
