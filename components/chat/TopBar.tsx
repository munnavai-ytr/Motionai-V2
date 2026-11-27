"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Moon, PanelLeft, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { Avatar } from "@/components/ui/avatar";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type MobilePane = "chat" | "stage";

interface TopBarProps {
  onToggleSidebar: () => void;
  mobilePane: MobilePane;
  onChangeMobilePane: (pane: MobilePane) => void;
}

export function TopBar({
  onToggleSidebar,
  mobilePane,
  onChangeMobilePane,
}: TopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 sm:px-4">
      {/* Left: Sidebar toggle + Wordmark */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle thread sidebar"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <Link
          href="/"
          className="whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[var(--text-primary)]"
        >
          {APP_NAME}
        </Link>
      </div>

      {/* Center (mobile/tablet only): Chat / Stage pane switch */}
      <div
        role="tablist"
        aria-label="Workspace view"
        className="flex items-center gap-0.5 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "chat"}
          onClick={() => onChangeMobilePane("chat")}
          className={cn(
            "whitespace-nowrap shrink-0 rounded-[8px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
            mobilePane === "chat"
              ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          Chat
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "stage"}
          onClick={() => onChangeMobilePane("stage")}
          className={cn(
            "whitespace-nowrap shrink-0 rounded-[8px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
            mobilePane === "stage"
              ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          Stage
        </button>
      </div>

      {/* Right: Theme toggle + Account placeholder */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          title={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Account menu"
            aria-expanded={menuOpen}
            className="flex h-9 items-center rounded-full p-0.5 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
          >
            <Avatar initials="GU" size="md" />
          </button>

          {menuOpen ? (
            <div className="absolute right-0 mt-2 w-48 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-xl z-40">
              <div className="border-b border-[var(--border-hairline)] px-2.5 py-2">
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Guest studio
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Auth connects in next phase
                </p>
              </div>
              <div className="mt-1 flex flex-col gap-0.5">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-[8px] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-[8px] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                >
                  Create account
                </Link>
                <Link
                  href="/landing"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-[8px] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                >
                  About {APP_NAME}
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
