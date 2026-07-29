"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/explore", label: "탐색" },
  { href: "/matches", label: "매칭" },
  { href: "/chat", label: "채팅" },
  { href: "/profile", label: "내정보" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const hidden =
    pathname === "/" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/share");

  if (hidden) return null;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur">
      <ul className="mx-auto flex max-w-lg items-stretch justify-around md:max-w-3xl">
        {TABS.map((tab) => {
          const active =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className={`flex h-14 flex-col items-center justify-center text-xs font-medium ${
                  active
                    ? "text-[var(--accent)]"
                    : "text-[var(--muted)]"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
