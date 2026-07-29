import { NextResponse } from "next/server";
import {
  MAX_MEETING_PURPOSES,
  type ChatMode,
  type MeetingPurpose,
  type TasteOpenness,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

const OPENNESS = new Set(["strict", "balanced", "open"]);
const PURPOSES = new Set(["friend", "event", "watch", "dating"]);
const MODES = new Set(["one_to_one", "group"]);

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("taste_opennesses, meeting_purposes, chat_modes")
    .eq("id", user.id)
    .single();

  return NextResponse.json({
    taste_opennesses: profile?.taste_opennesses ?? ["balanced"],
    meeting_purposes: profile?.meeting_purposes ?? ["friend"],
    chat_modes: profile?.chat_modes ?? ["one_to_one", "group"],
  });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const openness = [
    ...new Set(
      ((body.taste_opennesses ?? []) as TasteOpenness[]).filter((o) =>
        OPENNESS.has(o),
      ),
    ),
  ];
  let purposes = [
    ...new Set(
      ((body.meeting_purposes ?? []) as MeetingPurpose[]).filter((p) =>
        PURPOSES.has(p),
      ),
    ),
  ].slice(0, MAX_MEETING_PURPOSES);
  let modes = [
    ...new Set(
      ((body.chat_modes ?? []) as ChatMode[]).filter((m) => MODES.has(m)),
    ),
  ];

  if (openness.length < 1) {
    return NextResponse.json(
      { error: "취향 개방도를 하나 이상 선택하세요." },
      { status: 400 },
    );
  }
  if (purposes.length < 1) {
    return NextResponse.json(
      { error: "만남 목적을 하나 이상 선택하세요." },
      { status: 400 },
    );
  }
  if (purposes.includes("dating")) {
    modes = ["one_to_one"];
  }
  if (modes.length < 1) {
    return NextResponse.json(
      { error: "대화 형태를 하나 이상 선택하세요." },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      taste_opennesses: openness,
      meeting_purposes: purposes,
      chat_modes: modes,
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    taste_opennesses: openness,
    meeting_purposes: purposes,
    chat_modes: modes,
  });
}
