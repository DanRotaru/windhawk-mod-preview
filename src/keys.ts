import type { InjectionKey, Ref } from 'vue';

/** The language picked in the header ('' = the mod's default, English). */
export const LANG_KEY: InjectionKey<Ref<string>> = Symbol('lang');
