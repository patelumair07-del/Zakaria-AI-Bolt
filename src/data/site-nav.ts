export interface NavItem {
  path: string;
  label: string;
}

export const navItems: NavItem[] = [
  { path: "/", label: "Home" },
  { path: "/daily-reflection", label: "Daily Reflection" },
  { path: "/journey", label: "Your Journey" },
  { path: "/ask", label: "Ask Zakaria AI" },
  { path: "/explore", label: "Explore" },
  { path: "/how-it-works", label: "How It Works" },
  { path: "/community", label: "Community" },
  { path: "/start-here", label: "Start Here" },
];
