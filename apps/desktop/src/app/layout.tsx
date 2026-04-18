import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trixty IDE",
  description: "AI-native desktop IDE built with Tauri, React, and vinext.",
};

import { AgentProvider } from "@/context/AgentContext";
import { AppProvider } from "@/context/AppContext";
import { ExtensionProvider } from "@/context/ExtensionContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#1e1e1e] text-white">
        <AppProvider>
          <AgentProvider>
            <ExtensionProvider>{children}</ExtensionProvider>
          </AgentProvider>
        </AppProvider>
      </body>
    </html>
  );
}
