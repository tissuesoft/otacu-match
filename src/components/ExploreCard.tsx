"use client";

import {
  ChatModeBadges,
  OpennessBadges,
  PurposeBadges,
} from "@/components/Badges";
import type { RecommendCard } from "@/lib/types";

type Props = {
  card: RecommendCard;
  likesLeft: number;
  onLike: () => void;
  onPass: () => void;
  busy?: boolean;
};

export function ExploreCard({ card, likesLeft, onLike, onPass, busy }: Props) {
  const { profile, commonTags, tags, compatPercent } = card;

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-sm">
      <div className="border-b border-[var(--line)] bg-[var(--bg-soft)] px-4 py-4">
        <p className="text-xs font-medium tracking-wide text-[var(--muted)]">
          공통 취향
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {commonTags.length > 0 ? (
            commonTags.map((t) => (
              <span
                key={t.id}
                className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-semibold text-[var(--accent)]"
              >
                {t.label}
              </span>
            ))
          ) : (
            <span className="text-sm text-[var(--muted)]">공통 태그 없음</span>
          )}
        </div>
        <p className="mt-3 text-3xl font-bold tabular-nums text-[var(--accent)]">
          {compatPercent}
          <span className="ml-1 text-base font-medium">궁합</span>
        </p>
      </div>

      <div className="flex gap-3 px-4 py-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--chip)]">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-lg font-bold text-[var(--muted)]">
              {(profile.nickname ?? "?").slice(0, 1)}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">
            {profile.nickname}
          </h2>
          <p className="text-sm text-[var(--muted)]">{profile.region}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <OpennessBadges values={profile.taste_opennesses} />
            <ChatModeBadges values={profile.chat_modes} />
            <PurposeBadges values={profile.meeting_purposes} />
          </div>
        </div>
      </div>

      <div className="px-4 pb-3">
        <p className="mb-1.5 text-xs text-[var(--muted)]">취향 태그</p>
        <div className="flex flex-wrap gap-1.5">
          {tags.slice(0, 10).map((t) => (
            <span
              key={t.id}
              className="rounded-md bg-[var(--chip)] px-2 py-0.5 text-xs"
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-2 border-t border-[var(--line)] p-3">
        <button
          type="button"
          disabled={busy}
          onClick={onPass}
          className="flex-1 rounded-xl border border-[var(--line)] py-3 text-sm font-medium hover:bg-[var(--chip)] disabled:opacity-50"
        >
          패스
        </button>
        <button
          type="button"
          disabled={busy || likesLeft <= 0}
          onClick={onLike}
          className="flex-1 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          좋아요 ({likesLeft})
        </button>
      </div>
    </article>
  );
}
