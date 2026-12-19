import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import { AuthProvider } from "@/lib/auth";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stride — academic & personal goals",
  description: "Track your academic and personal goals, keep streaks, and race your friends.",
  appleWebApp: { capable: true, title: "Stride", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#14234f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="navy" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <AuthProvider>
          <StoreProvider>
            <Shell>{children}</Shell>
          </StoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
