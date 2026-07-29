"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ExploreCard } from "@/components/ExploreCard";
import { MatchPrefsPanel } from "@/components/MatchPrefsPanel";
import {
  MEETING_PURPOSE,
  type ChatMode,
  type MeetingPurpose,
  type TasteOpenness,
} from "@/lib/constants";
import { asChatModeList, asOpennessList } from "@/lib/matching/score";
import type { RecommendCard } from "@/lib/types";

type ProposalItem = {
  status: string;
  proposal_id: string;
  group_proposals: {
    id: string;
    status: string;
    purpose: MeetingPurpose;
    conversation_id: string | null;
  } | null;
};

export default function ExplorePage() {
  const [tab, setTab] = useState<"one" | "group">("one");
  const [cards, setCards] = useState<RecommendCard[]>([]);
  const [index, setIndex] = useState(0);
  const [likesLeft, setLikesLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [prefsApplying, setPrefsApplying] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);
  const [matchMsg, setMatchMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openness, setOpenness] = useState<TasteOpenness[]>(["balanced"]);
  const [purposes, setPurposes] = useState<MeetingPurpose[]>(["friend"]);
  const [chatModes, setChatModes] = useState<ChatMode[]>([
    "one_to_one",
    "group",
  ]);
  const [purpose, setPurpose] = useState<MeetingPurpose>("friend");
  const [inQueue, setInQueue] = useState(false);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);

  const loadRecommend = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/recommend");
    const json = await res.json();
    setCards(json.recommendations ?? []);
    setLikesLeft(json.likesLeft ?? 0);
    setIndex(0);
    setLoading(false);
  }, []);

  const loadGroup = useCallback(async () => {
    const res = await fetch("/api/group");
    const json = await res.json();
    setInQueue(!!json.queue);
    setProposals(json.proposals ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/match-prefs");
      if (res.ok) {
        const json = await res.json();
        setOpenness(asOpennessList(json.taste_opennesses));
        const ps = (json.meeting_purposes as MeetingPurpose[]) ?? ["friend"];
        setPurposes(ps.length ? ps : ["friend"]);
        setChatModes(asChatModeList(json.chat_modes));
        const groupPurpose = ps.find((p) => p !== "dating") ?? "friend";
        setPurpose(groupPurpose);
      }
      setPrefsReady(true);
      await loadRecommend();
      await loadGroup();
    })();
  }, [loadRecommend, loadGroup]);

  async function applyPrefs() {
    setPrefsApplying(true);
    setMatchMsg(null);
    const modes = purposes.includes("dating")
      ? (["one_to_one"] as ChatMode[])
      : chatModes;
    const res = await fetch("/api/match-prefs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taste_opennesses: openness,
        meeting_purposes: purposes,
        chat_modes: modes,
      }),
    });
    const json = await res.json();
    setPrefsApplying(false);
    if (!res.ok) {
      setMatchMsg(json.error || "조건 저장 실패");
      return;
    }
    setChatModes(modes);
    const groupPurpose =
      (json.meeting_purposes as MeetingPurpose[])?.find((p) => p !== "dating") ??
      "friend";
    setPurpose(groupPurpose);
    setMatchMsg("매칭 조건을 적용했습니다.");
    await loadRecommend();
  }

  async function like() {
    const card = cards[index];
    if (!card) return;
    setBusy(true);
    setMatchMsg(null);
    const res = await fetch("/api/likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toId: card.profile.id }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMatchMsg(json.error || "실패");
      return;
    }
    setLikesLeft((n) => Math.max(0, n - 1));
    if (json.matched) {
      setMatchMsg("서로 좋아요! 채팅방이 열렸습니다.");
    }
    setIndex((i) => i + 1);
  }

  async function pass() {
    const card = cards[index];
    if (!card) return;
    setBusy(true);
    await fetch("/api/passes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toId: card.profile.id }),
    });
    setBusy(false);
    setIndex((i) => i + 1);
  }

  async function joinQueue() {
    setBusy(true);
    const res = await fetch("/api/group", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", purpose }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMatchMsg(json.error);
      return;
    }
    setInQueue(true);
    await loadGroup();
  }

  async function leaveQueue() {
    await fetch("/api/group", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "leave" }),
    });
    setInQueue(false);
  }

  async function respond(proposalId: string, accept: boolean) {
    setBusy(true);
    const res = await fetch("/api/group", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "respond", proposalId, accept }),
    });
    const json = await res.json();
    setBusy(false);
    if (json.formed && json.conversationId) {
      setMatchMsg("그룹이 성사되었습니다!");
    }
    await loadGroup();
  }

  const current = cards[index];
  const groupPurposes = (
    purposes.filter((p) => p !== "dating") as MeetingPurpose[]
  ).length
    ? (purposes.filter((p) => p !== "dating") as MeetingPurpose[])
    : (["friend", "event", "watch"] as MeetingPurpose[]);

  return (
    <main className="px-5 py-6">
      <header className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--accent)]">MATCH</p>
          <h1 className="text-2xl font-bold">탐색</h1>
        </div>
        <Link href="/safety" className="text-xs text-[var(--muted)]">
          안전
        </Link>
      </header>

      {prefsReady && (
        <MatchPrefsPanel
          openness={openness}
          purposes={purposes}
          chatModes={chatModes}
          onOpenness={setOpenness}
          onPurposes={setPurposes}
          onChatModes={setChatModes}
          onApply={() => void applyPrefs()}
          applying={prefsApplying}
        />
      )}

      <div className="mb-5 flex gap-1 rounded-xl bg-[var(--chip)] p-1">
        <button
          type="button"
          onClick={() => setTab("one")}
          className={`flex-1 rounded-lg py-2 text-sm font-medium ${tab === "one" ? "bg-[var(--surface)] shadow-sm" : ""}`}
        >
          1:1
        </button>
        <button
          type="button"
          onClick={() => setTab("group")}
          className={`flex-1 rounded-lg py-2 text-sm font-medium ${tab === "group" ? "bg-[var(--surface)] shadow-sm" : ""}`}
        >
          그룹
        </button>
      </div>

      {matchMsg && (
        <p className="mb-4 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--accent)]">
          {matchMsg}{" "}
          {matchMsg.includes("채팅") && (
            <Link href="/chat" className="underline">
              채팅으로
            </Link>
          )}
        </p>
      )}

      {tab === "one" && (
        <div>
          <p className="mb-3 text-sm text-[var(--muted)]">
            오늘 추천 {cards.length}명 · 좋아요 남은 횟수 {likesLeft}
          </p>
          {loading ? (
            <p className="text-sm text-[var(--muted)]">불러오는 중…</p>
          ) : current ? (
            <ExploreCard
              card={current}
              likesLeft={likesLeft}
              onLike={() => void like()}
              onPass={() => void pass()}
              busy={busy}
            />
          ) : (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center">
              <p className="font-medium">조건에 맞는 추천이 없습니다.</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                위 매칭 조건을 바꾼 뒤 다시 적용해 보세요.
              </p>
              <button
                type="button"
                onClick={() => void loadRecommend()}
                className="mt-4 rounded-xl bg-[var(--chip)] px-4 py-2 text-sm font-medium"
              >
                다시 불러오기
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "group" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <h2 className="font-semibold">그룹 대기열</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              위에서 고른 조건 기준으로 모입니다. 공개 오픈방이 아닙니다.
            </p>
            <label className="mt-4 block text-sm">
              <span className="mb-1 block font-medium">이번 그룹 목적</span>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as MeetingPurpose)}
                className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5"
              >
                {groupPurposes.map((p) => (
                  <option key={p} value={p}>
                    {MEETING_PURPOSE[p]}
                  </option>
                ))}
              </select>
            </label>
            {inQueue ? (
              <button
                type="button"
                onClick={() => void leaveQueue()}
                className="mt-4 w-full rounded-xl border border-[var(--line)] py-3 text-sm font-medium"
              >
                대기 취소
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !chatModes.includes("group")}
                onClick={() => void joinQueue()}
                className="mt-4 w-full rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                대기열 참가
              </button>
            )}
            {!chatModes.includes("group") && (
              <p className="mt-2 text-xs text-[var(--warm)]">
                대화 형태에 그룹을 선택한 뒤 조건을 적용해야 참가할 수 있습니다.
              </p>
            )}
          </div>

          {proposals.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">수락 요청</h3>
              {proposals.map((p) => (
                <div
                  key={p.proposal_id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
                >
                  <p className="text-sm">
                    목적:{" "}
                    {p.group_proposals
                      ? MEETING_PURPOSE[p.group_proposals.purpose]
                      : "—"}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void respond(p.proposal_id, false)}
                      className="flex-1 rounded-xl border border-[var(--line)] py-2 text-sm"
                    >
                      거절
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void respond(p.proposal_id, true)}
                      className="flex-1 rounded-xl bg-[var(--accent)] py-2 text-sm font-semibold text-white"
                    >
                      수락
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
