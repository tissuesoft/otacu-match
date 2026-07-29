"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CHAT_MODE,
  MAX_MEETING_PURPOSES,
  MAX_TAGS,
  MEETING_PURPOSE,
  MIN_TAGS,
  REGIONS,
  TASTE_OPENNESS,
  type ChatMode,
  type MeetingPurpose,
  type TasteOpenness,
} from "@/lib/constants";
import { asChatModeList, asOpennessList } from "@/lib/matching/score";
import { createClient } from "@/lib/supabase/client";

function toggleIn<T extends string>(list: T[], value: T, max?: number): T[] {
  if (list.includes(value)) return list.filter((x) => x !== value);
  if (max && list.length >= max) return list;
  return [...list, value];
}

export default function ProfilePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [region, setRegion] = useState("");
  const [openness, setOpenness] = useState<TasteOpenness[]>(["balanced"]);
  const [purposes, setPurposes] = useState<MeetingPurpose[]>([]);
  const [chatModes, setChatModes] = useState<ChatMode[]>(["one_to_one", "group"]);
  const [tagLabels, setTagLabels] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [birthdate, setBirthdate] = useState("");
  const [message, setMessage] = useState<string | null>(null);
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
        .select("*")
        .eq("id", user.id)
        .single();
      if (!profile?.onboarding_completed) {
        router.replace("/onboarding");
        return;
      }
      setNickname(profile.nickname ?? "");
      setRegion(profile.region ?? REGIONS[0]);
      setBirthdate(profile.birthdate ?? "");
      setOpenness(asOpennessList(profile.taste_opennesses));
      setPurposes(profile.meeting_purposes ?? []);
      setChatModes(asChatModeList(profile.chat_modes));
      setAvatarUrl(profile.avatar_url);

      const { data: mine } = await supabase
        .from("profile_tags")
        .select("taste_tags(label)")
        .eq("profile_id", user.id);
      setTagLabels(
        (mine ?? [])
          .map((r) => (r.taste_tags as unknown as { label: string } | null)?.label)
          .filter((x): x is string => !!x),
      );
    })();
  }, [router]);

  const datingForces = purposes.includes("dating");
  const effectiveModes: ChatMode[] = datingForces ? ["one_to_one"] : chatModes;

  function addTag() {
    const label = tagInput.trim();
    if (!label || tagLabels.includes(label) || tagLabels.length >= MAX_TAGS) return;
    setTagLabels((prev) => [...prev, label]);
    setTagInput("");
  }

  async function save() {
    setLoading(true);
    setError(null);
    setMessage(null);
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
          taste_opennesses: openness,
          meeting_purposes: purposes,
          chat_modes: effectiveModes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "저장 실패");
      setMessage("저장되었습니다.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장 실패");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <main className="px-5 py-6 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">내정보</h1>
        <div className="flex gap-3 text-sm">
          <Link href="/settings" className="text-[var(--muted)] underline">
            설정
          </Link>
          <button type="button" onClick={() => void logout()} className="underline">
            로그아웃
          </button>
        </div>
      </div>

      <section className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">닉네임</span>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">지역</span>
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

        <div>
          <p className="mb-2 text-sm font-medium">
            취향 태그 ({tagLabels.length}/{MAX_TAGS}, 최소 {MIN_TAGS})
          </p>
          <div className="flex gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="직접 입력 후 Enter"
              className="flex-1 rounded-xl border border-[var(--line)] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addTag}
              className="rounded-xl bg-[var(--chip)] px-3 py-2 text-sm"
            >
              추가
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {tagLabels.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTagLabels((prev) => prev.filter((x) => x !== t))}
                className="rounded-md bg-[var(--accent)] px-2 py-1 text-xs text-white"
              >
                {t} ×
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">취향 개방도 (복수)</p>
          <div className="space-y-2">
            {(Object.keys(TASTE_OPENNESS) as TasteOpenness[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setOpenness((prev) => toggleIn(prev, k))}
                className={`block w-full rounded-xl border px-3 py-2 text-left text-sm ${
                  openness.includes(k)
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--line)] bg-[var(--surface)]"
                }`}
              >
                {TASTE_OPENNESS[k]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">
            만남 목적 (복수, 최대 {MAX_MEETING_PURPOSES})
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MEETING_PURPOSE) as MeetingPurpose[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() =>
                  setPurposes((prev) => toggleIn(prev, k, MAX_MEETING_PURPOSES))
                }
                className={`rounded-lg px-3 py-1.5 text-sm ${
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
          <p className="mb-2 text-sm font-medium">대화 형태 (복수)</p>
          {datingForces && (
            <p className="mb-2 text-xs text-[var(--warm)]">
              연애 포함 시 1:1로 고정됩니다.
            </p>
          )}
          <div className="space-y-2">
            {(Object.keys(CHAT_MODE) as ChatMode[]).map((k) => (
              <button
                key={k}
                type="button"
                disabled={datingForces && k !== "one_to_one"}
                onClick={() => setChatModes((prev) => toggleIn(prev, k))}
                className={`block w-full rounded-xl border px-3 py-2 text-left text-sm disabled:opacity-40 ${
                  effectiveModes.includes(k)
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--line)] bg-[var(--surface)]"
                }`}
              >
                {CHAT_MODE[k]}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--accent)]">
            {message}
          </p>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void save()}
          className="w-full rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "저장 중…" : "저장"}
        </button>
      </section>
    </main>
  );
}
