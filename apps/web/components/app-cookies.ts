// App shell state kept in cookies, so the server draws it right and a reload doesn't jump.

/** "folded" while the app sidebar is folded. */
export const sidebarCookie = "sidebar";
/** "hidden" once the visitor has closed the "Write an agent" card. */
export const agentCardCookie = "agent-card";

export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}
