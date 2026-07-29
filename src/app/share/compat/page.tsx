"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  computeCompatScore,
  toCompatPercent,
} from "@/lib/matching/score";
import type { ChatMode, MeetingPurpose, TasteOpenness } from "@/lib/constants";

const SAMPLE_TAGS = [
  "진격의 거인",
  "주술회전",
  "봇치 더 록",
  "원신",
  "전투/액션",
  "일상/힐링",
  "아이돌",
  "호러",
];

export default function ShareCompatPage() {
  const [mine, setMine] = useState<string[]>(["진격의 거인", "전투/액션"]);
  const [theirs, setTheirs] = useState<string[]>(["진격의 거인", "주술회전"]);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    const myIds = mine;
    const theirIds = theirs;
    const score = computeCompatScore({
      myTags: myIds,
      theirTags: theirIds,
      myPurposes: ["friend"] as MeetingPurpose[],
      theirPurposes: ["friend"] as MeetingPurpose[],
      myRegion: "서울 마포구",
      theirRegion: "서울 마포구",
      myOpenness: ["balanced"] as TasteOpenness[],
      theirOpenness: ["balanced"] as TasteOpenness[],
      myChatModes: ["one_to_one", "group"] as ChatMode[],
      theirChatModes: ["one_to_one", "group"] as ChatMode[],
    });
    if (score === null) return null;
    return { score, percent: toCompatPercent(score) };
  }, [mine, theirs]);

  function toggle(list: string[], setList: (v: string[]) => void, tag: string) {
    setList(list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]);
  }

  async function share() {
    const text = result
      ? `Match 궁합 체험: ${result.percent}% — 취향 숨기지 말고, 같이 덕질할 사람`
      : "Match에서 취향 궁합을 확인해 보세요";
    if (navigator.share) {
      await navigator.share({ title: "Match 궁합", text, url: window.location.href });
    } else {
      await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <main className="px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-[var(--accent)]">
        MATCH
      </Link>
      <h1 className="mt-4 text-2xl font-bold">궁합 체험·공유</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        로그인 없이 태그로 간단 궁합을 계산합니다. (세션/정적 체험)
      </p>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">내 취향</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_TAGS.map((t) => (
            <button
              key={`m-${t}`}
              type="button"
              onClick={() => toggle(mine, setMine, t)}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                mine.includes(t) ? "bg-[var(--accent)] text-white" : "bg-[var(--chip)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">상대 취향</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_TAGS.map((t) => (
            <button
              key={`t-${t}`}
              type="button"
              onClick={() => toggle(theirs, setTheirs, t)}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                theirs.includes(t) ? "bg-[var(--warm)] text-white" : "bg-[var(--chip)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      <div className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center">
        {result ? (
          <>
            <p className="text-4xl font-bold text-[var(--accent)]">
              {result.percent}%
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">체험 궁합 점수</p>
          </>
        ) : (
          <p className="text-sm text-[var(--muted)]">호환되지 않거나 태그가 부족합니다.</p>
        )}
        <button
          type="button"
          onClick={() => void share()}
          className="mt-4 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {copied ? "복사됨" : "결과 공유"}
        </button>
      </div>
    </main>
  );
}
