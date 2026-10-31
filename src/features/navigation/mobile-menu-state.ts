/** Pure state transitions shared by the small-screen menu and its offline tests. */
export type MobileMenuAction = "toggle" | "navigate" | "escape" | "outside" | "desktop";
export function nextMobileMenuOpen(open: boolean, action: MobileMenuAction): boolean {
  if (action === "toggle") return !open;
  return false;
}
