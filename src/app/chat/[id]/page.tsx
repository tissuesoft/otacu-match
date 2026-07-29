"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChatModeBadges,
  OpennessBadges,
  PurposeBadges,
} from "@/components/Badges";
import type { MeetingPurpose } from "@/lib/constants";
import { asChatModeList, asOpennessList } from "@/lib/matching/score";
import { createClient } from "@/lib/supabase/client";
import type { Message, Profile, TasteTag } from "@/lib/types";

type MemberProfile = Pick<
  Profile,
  | "id"
  | "nickname"
  | "avatar_url"
  | "taste_opennesses"
  | "chat_modes"
  | "meeting_purposes"
  | "region"
>;

export default function ChatRoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [me, setMe] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [commonTags, setCommonTags] = useState<TasteTag[]>([]);
  const [convType, setConvType] = useState<"dm" | "group">("dm");
  const [purpose, setPurpose] = useState<MeetingPurpose | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const loadMeta = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/auth");
      return;
    }
    setMe(user.id);

    const { data: conv } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", id)
      .single();
    if (!conv) {
      setError("대화를 찾을 수 없습니다.");
      return;
    }
    setConvType(conv.type);
    setPurpose(conv.purpose);

    const { data: mems } = await supabase
      .from("conversation_members")
      .select(
        "profile_id, left_at, profiles(id, nickname, avatar_url, taste_opennesses, chat_modes, meeting_purposes, region)",
      )
      .eq("conversation_id", id)
      .is("left_at", null);

    const profiles = (mems ?? [])
      .map((m) => m.profiles as unknown as MemberProfile)
      .filter(Boolean);
    setMembers(profiles);

    const ids = profiles.map((p) => p.id);
    const { data: tagRows } = await supabase
      .from("profile_tags")
      .select("profile_id, taste_tags(id, label, category, is_preset)")
      .in("profile_id", ids);

    const byUser = new Map<string, TasteTag[]>();
    for (const row of tagRows ?? []) {
      const tag = row.taste_tags as unknown as TasteTag;
      if (!tag) continue;
      const list = byUser.get(row.profile_id) ?? [];
      list.push(tag);
      byUser.set(row.profile_id, list);
    }

    if (ids.length >= 2) {
      let common = byUser.get(ids[0]) ?? [];
      for (let i = 1; i < ids.length; i++) {
        const set = new Set((byUser.get(ids[i]) ?? []).map((t) => t.id));
        common = common.filter((t) => set.has(t.id));
      }
      setCommonTags(common);
    }

    const { data: msgs } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });
    setMessages((msgs as Message[]) ?? []);
  }, [id, router]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          const msg = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
          );
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [id]);

  const others = useMemo(
    () => members.filter((m) => m.id !== me),
    [members, me],
  );

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || !me) return;
    const supabase = createClient();
    const text = body.trim();
    setBody("");
    const { error: err } = await supabase.from("messages").insert({
      conversation_id: id,
      sender_id: me,
      body: text,
    });
    if (err) setError(err.message);
  }

  async function leave() {
    if (!me) return;
    const supabase = createClient();
    await supabase
      .from("conversation_members")
      .update({ left_at: new Date().toISOString() })
      .eq("conversation_id", id)
      .eq("profile_id", me);
    router.push("/chat");
  }

  async function blockUser(uid: string) {
    await fetch("/api/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockedId: uid }),
    });
    router.push("/chat");
  }

  async function submitReport() {
    if (!reportReason.trim() || !reportTarget) return;
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetUserId: reportTarget,
        reason: reportReason,
      }),
    });
    setReportOpen(false);
    setReportReason("");
  }

  const summaryOpenness = others[0]
    ? asOpennessList(others[0].taste_opennesses)
    : [];
  const summaryModes = others[0] ? asChatModeList(others[0].chat_modes) : [];
  const summaryPurposes = others[0]?.meeting_purposes ?? [];

  return (
    <main className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <Link href="/chat" className="text-sm text-[var(--muted)]">
            ← 목록
          </Link>
          <div className="flex gap-2 text-xs">
            {convType === "group" && (
              <button type="button" onClick={() => void leave()} className="underline">
                나가기
              </button>
            )}
            {others[0] && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(others[0].id);
                    setReportOpen(true);
                  }}
                  className="underline"
                >
                  신고
                </button>
                <button
                  type="button"
                  onClick={() => void blockUser(others[0].id)}
                  className="underline"
                >
                  차단
                </button>
              </>
            )}
          </div>
        </div>
        <div className="mt-2 rounded-xl bg-[var(--bg-soft)] p-3">
          <p className="text-xs font-medium text-[var(--muted)]">고정 요약</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {commonTags.slice(0, 8).map((t) => (
              <span
                key={t.id}
                className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--accent)]"
              >
                {t.label}
              </span>
            ))}
            {commonTags.length === 0 && (
              <span className="text-xs text-[var(--muted)]">공통 태그 계산 중/없음</span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {purpose && (
              <PurposeBadges values={[purpose as MeetingPurpose]} />
            )}
            {!purpose && summaryPurposes.length > 0 && (
              <PurposeBadges values={summaryPurposes} />
            )}
            {summaryOpenness.length > 0 && (
              <OpennessBadges values={summaryOpenness} />
            )}
            {summaryModes.length > 0 && (
              <ChatModeBadges values={summaryModes} />
            )}
          </div>
          {convType === "group" && (
            <p className="mt-2 text-xs text-[var(--muted)]">
              멤버: {members.map((m) => m.nickname).join(", ")}
            </p>
          )}
          {convType === "dm" && others[0] && (
            <p className="mt-2 text-sm font-medium">{others[0].nickname}</p>
          )}
        </div>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div
              key={m.id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface)] border border-[var(--line)]"
                }`}
              >
                {m.body}
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <p className="px-4 text-sm text-red-600">{error}</p>
      )}

      <form
        onSubmit={(e) => void send(e)}
        className="sticky bottom-16 border-t border-[var(--line)] bg-[var(--surface)] p-3 md:bottom-0"
      >
        <div className="flex gap-2">
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="메시지 입력"
            className="flex-1 rounded-xl border border-[var(--line)] px-3 py-2.5 text-sm"
            maxLength={2000}
          />
          <button
            type="submit"
            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white"
          >
            전송
          </button>
        </div>
      </form>

      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 p-4 sm:items-center sm:justify-center">
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] p-4">
            <h2 className="font-semibold">신고</h2>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[var(--line)] p-3 text-sm"
              rows={3}
              placeholder="사유"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="flex-1 rounded-xl border border-[var(--line)] py-2 text-sm"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void submitReport()}
                className="flex-1 rounded-xl bg-[var(--accent)] py-2 text-sm font-semibold text-white"
              >
                제출
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
