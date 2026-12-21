export const TAB_IDS = ['details', 'settings', 'code'] as const;
export type TabId = (typeof TAB_IDS)[number];

export function isTabId(v: string): v is TabId {
  return (TAB_IDS as readonly string[]).includes(v);
}
