"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MAX_TAGS,
  MIN_TAGS,
  REGIONS,
} from "@/lib/constants";
import { maxBirthdateForAdult } from "@/lib/age";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [tagInput, setTagInput] = useState("");
  const [tagLabels, setTagLabels] = useState<string[]>([]);
  const [nickname, setNickname] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [region, setRegion] = useState<string>(REGIONS[0]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/auth");
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("nickname, birthdate, onboarding_completed")
        .eq("id", user.id)
        .single();
      if (profile?.onboarding_completed) {
        router.replace("/explore");
        return;
      }
      if (profile?.nickname) setNickname(profile.nickname);
      if (profile?.birthdate) setBirthdate(profile.birthdate);
    })();
  }, [router]);

  function addTag(raw?: string) {
    const label = (raw ?? tagInput).trim();
    if (!label) return;
    if (tagLabels.includes(label)) {
      setTagInput("");
      return;
    }
    if (tagLabels.length >= MAX_TAGS) return;
    setTagLabels((prev) => [...prev, label]);
    setTagInput("");
  }

  function onTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag();
    }
  }

  async function uploadAvatar(file: File) {
    setUploading(true);
    setError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인이 필요합니다.");
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/avatar.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(`${data.publicUrl}?t=${Date.now()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "업로드 실패");
    } finally {
      setUploading(false);
    }
  }

  async function finish() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname,
          birthdate,
          region,
          avatar_url: avatarUrl,
          tagLabels,
          // 매칭 조건은 탐색에서 입력 — 온보딩은 안전한 기본값만
          taste_opennesses: ["balanced"],
          meeting_purposes: ["friend"],
          chat_modes: ["one_to_one", "group"],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "저장 실패");
      router.push("/explore");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장 실패");
    } finally {
      setLoading(false);
    }
  }

  const canNext =
    step === 0
      ? tagLabels.length >= MIN_TAGS && tagLabels.length <= MAX_TAGS
      : nickname.trim().length > 0 && !!region && !!birthdate;

  return (
    <main className="px-5 py-8">
      <p className="text-sm font-semibold text-[var(--accent)]">온보딩</p>
      <h1 className="mt-1 text-2xl font-bold">취향과 프로필을 알려주세요</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        만남 조건(개방도·목적·대화형태)은 탐색에서 고릅니다 · {step + 1}/2
      </p>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--chip)]">
        <div
          className="h-full bg-[var(--accent)] transition-all"
          style={{ width: `${((step + 1) / 2) * 100}%` }}
        />
      </div>

      {step === 0 && (
        <section className="mt-6 space-y-4">
          <p className="text-sm">
            좋아하는 작품·장르·캐릭터 등을 직접 입력 ({MIN_TAGS}~{MAX_TAGS}개,
            현재 {tagLabels.length}개)
          </p>
          <div className="flex gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={onTagKeyDown}
              placeholder="예: 진격의 거인, 원신"
              className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => addTag()}
              className="rounded-xl bg-[var(--chip)] px-4 py-2.5 text-sm font-medium"
            >
              추가
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tagLabels.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setTagLabels((prev) => prev.filter((x) => x !== t))
                }
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm text-white"
              >
                {t} ×
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="mt-6 space-y-4">
          <h2 className="font-semibold">프로필</h2>
          <label className="block text-sm">
            <span className="mb-1 block">닉네임</span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block">생년월일 (만 19세+)</span>
            <input
              type="date"
              max={maxBirthdateForAdult()}
              value={birthdate}
              onChange={(e) => setBirthdate(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block">지역</span>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block">프로필 사진 1장</span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadAvatar(f);
              }}
            />
            {avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                className="mt-2 h-24 w-24 rounded-xl object-cover"
              />
            )}
          </label>
        </section>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-8 flex gap-2">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="flex-1 rounded-xl border border-[var(--line)] py-3 text-sm font-medium"
          >
            이전
          </button>
        )}
        {step < 1 ? (
          <button
            type="button"
            disabled={!canNext}
            onClick={() => setStep(1)}
            className="flex-1 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            다음
          </button>
        ) : (
          <button
            type="button"
            disabled={!canNext || loading}
            onClick={() => void finish()}
            className="flex-1 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            {loading ? "저장 중…" : "탐색으로"}
          </button>
        )}
      </div>
    </main>
  );
}
