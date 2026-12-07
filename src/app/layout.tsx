import type { Metadata } from "next";
import "./globals.css";

// Restore the last palette before the browser paints a bookmarked page.
const restoreAppearance = `
try {
  const root = document.documentElement;
  root.dataset.rail = localStorage.getItem("clivo:rail") === "open" ? "open" : "closed";
  const saved = JSON.parse(localStorage.getItem("clivo:appearance") || "null");
  if (saved) {
    root.dataset.theme = saved.theme === "system"
      ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : saved.theme;
    root.dataset.density = saved.density;
    root.dataset.surface = saved.surface;
    root.dataset.motion = saved.motion;
    const colors = JSON.parse(localStorage.getItem("clivo:appearance-css") || "{}");
    for (const [name, value] of Object.entries(colors)) {
      if (name.startsWith("--") && typeof value === "string") root.style.setProperty(name, value);
    }
  }
} catch {}
`;

export const metadata: Metadata = {
  title: "Clivo — sales CRM",
  description: "Every client, deal and touchpoint in one calm, animated CRM.",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreAppearance }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
