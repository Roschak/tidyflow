import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { FolderArchive, Sparkles, Database } from "lucide-react";

export const metadata: Metadata = {
  title: "TidyFlow — AI-Powered File Intelligence & Workspace Organizer",
  description: "Turn messy ZIP archives into organized, searchable, reviewable, and exportable workspaces.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl text-indigo-600 hover:text-indigo-700 transition">
              <FolderArchive className="w-6 h-6 text-indigo-600" />
              <span>TidyFlow</span>
              <span className="text-xs bg-indigo-100 text-indigo-800 font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> AI Vercel Edition
              </span>
            </Link>
            <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
              <Link href="/" className="hover:text-indigo-600 transition">Workspaces</Link>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-indigo-600 transition"
              >
                Docs & PRD
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4">
            TidyFlow · AI recommends; user controls · Safe archive processing & post-export lifecycle management.
          </div>
        </footer>
      </body>
    </html>
  );
}
