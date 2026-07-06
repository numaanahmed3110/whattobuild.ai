// Small id helper usable on both client and server (Node 19+ and browsers
// both expose globalThis.crypto.randomUUID).
export function genId(prefix = "id"): string {
  const uuid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}_${uuid}`;
}
