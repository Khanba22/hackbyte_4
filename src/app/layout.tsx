import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { FlowContextProvider } from "@/context/FlowContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { ModalProvider } from "@/context/ModalContext";
import { PanelProvider } from "@/context/PanelContext";
import { StateManagerProvider } from "@/context/StateManagerContext";
import { CodeGenerationLoadingProvider } from "@/context/CodeGenerationLoadingContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Modern Workspace",
  description: "A modern workspace template",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen dar`}
      >
        <ThemeProvider>
          <ModalProvider>
            <StateManagerProvider>
              <CodeGenerationLoadingProvider>
                <FlowContextProvider>
                  <PanelProvider>
                    <AuthProvider>
                      <main className="flex-1">{children}</main>
                    </AuthProvider>
                  </PanelProvider>
                </FlowContextProvider>
              </CodeGenerationLoadingProvider>
            </StateManagerProvider>
          </ModalProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
