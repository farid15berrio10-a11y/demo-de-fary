export const tabSearch = (s: Record<string, unknown>): { tab?: string } =>
  typeof s["tab"] === "string" ? { tab: s["tab"] } : {};
export const pickTab = <T extends string>(tab: string | undefined, ids: readonly T[]): T =>
  (ids.find((i) => i === tab) ?? ids[0]) as T;
