import { NextResponse } from "next/server";
import {
  MAX_MEETING_PURPOSES,
  MAX_TAGS,
  MIN_TAGS,
  type ChatMode,
  type MeetingPurpose,
  type TasteOpenness,
} from "@/lib/constants";
import { isAdult } from "@/lib/age";
import { createClient } from "@/lib/supabase/server";

const OPENNESS = new Set(["strict", "balanced", "open"]);
const PURPOSES = new Set(["friend", "event", "watch", "dating"]);
const MODES = new Set(["one_to_one", "group"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    nickname,
    birthdate,
    region,
    avatar_url,
    tagLabels,
    taste_opennesses,
    meeting_purposes,
    chat_modes,
  } = body as {
    nickname: string;
    birthdate: string;
    region: string;
    avatar_url?: string | null;
    tagLabels: string[];
    taste_opennesses: TasteOpenness[];
    meeting_purposes: MeetingPurpose[];
    chat_modes: ChatMode[];
  };

  if (!nickname?.trim() || !birthdate || !region) {
    return NextResponse.json({ error: "필수 항목을 입력하세요." }, { status: 400 });
  }
  if (!isAdult(birthdate)) {
    return NextResponse.json(
      { error: "만 19세 이상만 가입할 수 있습니다." },
      { status: 400 },
    );
  }

  const openness = [
    ...new Set((taste_opennesses ?? []).filter((o) => OPENNESS.has(o))),
  ] as TasteOpenness[];
  if (openness.length < 1) {
    return NextResponse.json(
      { error: "취향 개방도를 하나 이상 선택하세요." },
      { status: 400 },
    );
  }

  let purposes = [
    ...new Set((meeting_purposes ?? []).filter((p) => PURPOSES.has(p))),
  ].slice(0, MAX_MEETING_PURPOSES) as MeetingPurpose[];
  if (purposes.length < 1) {
    return NextResponse.json({ error: "만남 목적을 선택하세요." }, { status: 400 });
  }

  let modes = [
    ...new Set((chat_modes ?? []).filter((m) => MODES.has(m))),
  ] as ChatMode[];
  if (purposes.includes("dating")) {
    modes = ["one_to_one"];
  }
  if (modes.length < 1) {
    return NextResponse.json(
      { error: "대화 형태를 하나 이상 선택하세요." },
      { status: 400 },
    );
  }

  const labels = [
    ...new Set(
      (tagLabels ?? [])
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && l.length <= 40),
    ),
  ];
  if (labels.length < MIN_TAGS || labels.length > MAX_TAGS) {
    return NextResponse.json(
      { error: `취향 태그는 ${MIN_TAGS}~${MAX_TAGS}개여야 합니다.` },
      { status: 400 },
    );
  }

  const tagIds: string[] = [];
  for (const label of labels) {
    const { data: existing } = await supabase
      .from("taste_tags")
      .select("id")
      .eq("label", label)
      .limit(1)
      .maybeSingle();

    if (existing) {
      tagIds.push(existing.id);
      continue;
    }

    const { data: created, error: createErr } = await supabase
      .from("taste_tags")
      .insert({
        label,
        category: "기타",
        is_preset: false,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (createErr || !created) {
      // race: try select again
      const { data: again } = await supabase
        .from("taste_tags")
        .select("id")
        .eq("label", label)
        .limit(1)
        .maybeSingle();
      if (!again) {
        return NextResponse.json(
          { error: createErr?.message ?? "태그 생성 실패" },
          { status: 400 },
        );
      }
      tagIds.push(again.id);
    } else {
      tagIds.push(created.id);
    }
  }

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({
      nickname: nickname.trim(),
      birthdate,
      region,
      avatar_url: avatar_url ?? null,
      taste_opennesses: openness,
      meeting_purposes: purposes,
      chat_modes: modes,
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 400 });
  }

  await supabase.from("profile_tags").delete().eq("profile_id", user.id);
  const { error: tagErr } = await supabase.from("profile_tags").insert(
    [...new Set(tagIds)].map((tag_id) => ({ profile_id: user.id, tag_id })),
  );
  if (tagErr) {
    return NextResponse.json({ error: tagErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, chat_modes: modes });
}
