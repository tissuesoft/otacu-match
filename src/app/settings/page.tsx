"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type BlockRow = {
  blocked_id: string;
  profiles: { id: string; nickname: string | null } | null;
};

export default function SettingsPage() {
  const router = useRouter();
  const [blocks, setBlocks] = useState<BlockRow[]>([]);

  async function load() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/auth");
      return;
    }
    const { data } = await supabase
      .from("blocks")
      .select("blocked_id, profiles:blocked_id(id, nickname)")
      .eq("blocker_id", user.id);
    setBlocks((data as unknown as BlockRow[]) ?? []);
  }

  useEffect(() => {
    void load();
  }, [router]);

  async function unblock(id: string) {
    await fetch("/api/blocks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockedId: id }),
    });
    await load();
  }

  return (
    <main className="px-5 py-6">
      <Link href="/profile" className="text-sm text-[var(--muted)]">
        ← 내정보
      </Link>
      <h1 className="mt-3 text-2xl font-bold">설정</h1>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">차단 목록</h2>
        {blocks.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">차단한 사용자가 없습니다.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {blocks.map((b) => (
              <li
                key={b.blocked_id}
                className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3"
              >
                <span>{b.profiles?.nickname ?? b.blocked_id.slice(0, 8)}</span>
                <button
                  type="button"
                  onClick={() => void unblock(b.blocked_id)}
                  className="text-sm text-[var(--accent)] underline"
                >
                  해제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 space-y-2 text-sm">
        <Link href="/safety" className="block underline">
          안전 가이드
        </Link>
        <Link href="/share/compat" className="block underline">
          궁합 공유 (체험)
        </Link>
        <p className="text-[var(--muted)]">본인인증(추후) · 로그인: 카카오 / Google</p>
      </section>
    </main>
  );
}
