"use client";

import {
  CHAT_MODE,
  MAX_MEETING_PURPOSES,
  MEETING_PURPOSE,
  TASTE_OPENNESS,
  type ChatMode,
  type MeetingPurpose,
  type TasteOpenness,
} from "@/lib/constants";

function toggleIn<T extends string>(list: T[], value: T, max?: number): T[] {
  if (list.includes(value)) return list.filter((x) => x !== value);
  if (max && list.length >= max) return list;
  return [...list, value];
}

type Props = {
  openness: TasteOpenness[];
  purposes: MeetingPurpose[];
  chatModes: ChatMode[];
  onOpenness: (v: TasteOpenness[]) => void;
  onPurposes: (v: MeetingPurpose[]) => void;
  onChatModes: (v: ChatMode[]) => void;
  onApply: () => void;
  applying?: boolean;
};

export function MatchPrefsPanel({
  openness,
  purposes,
  chatModes,
  onOpenness,
  onPurposes,
  onChatModes,
  onApply,
  applying,
}: Props) {
  const dating = purposes.includes("dating");
  const effectiveModes = dating ? (["one_to_one"] as ChatMode[]) : chatModes;

  return (
    <section className="mb-5 space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
      <div>
        <h2 className="text-sm font-semibold">이번 매칭 조건</h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          취향 개방도·목적·대화 형태를 고른 뒤 적용하세요.
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-[var(--muted)]">
          취향 개방도 (복수)
        </p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TASTE_OPENNESS) as TasteOpenness[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onOpenness(toggleIn(openness, k))}
              className={`rounded-lg px-2.5 py-1.5 text-xs ${
                openness.includes(k)
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--chip)]"
              }`}
            >
              {TASTE_OPENNESS[k]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-[var(--muted)]">
          만남 목적 (복수)
        </p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MEETING_PURPOSE) as MeetingPurpose[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() =>
                onPurposes(toggleIn(purposes, k, MAX_MEETING_PURPOSES))
              }
              className={`rounded-lg px-2.5 py-1.5 text-xs ${
                purposes.includes(k)
                  ? "bg-[var(--warm)] text-white"
                  : "bg-[var(--chip)]"
              }`}
            >
              {MEETING_PURPOSE[k]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-[var(--muted)]">
          대화 형태 (복수)
        </p>
        {dating && (
          <p className="mb-2 text-xs text-[var(--warm)]">
            연애 포함 시 1:1만 가능합니다.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CHAT_MODE) as ChatMode[]).map((k) => (
            <button
              key={k}
              type="button"
              disabled={dating && k !== "one_to_one"}
              onClick={() => onChatModes(toggleIn(chatModes, k))}
              className={`rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-40 ${
                effectiveModes.includes(k)
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent)]"
                  : "bg-[var(--chip)]"
              }`}
            >
              {CHAT_MODE[k]}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={applying || openness.length < 1 || purposes.length < 1 || effectiveModes.length < 1}
        onClick={onApply}
        className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-white disabled:opacity-40"
      >
        {applying ? "적용 중…" : "조건 적용하고 추천 보기"}
      </button>
    </section>
  );
}
