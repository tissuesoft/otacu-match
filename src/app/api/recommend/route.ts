import { NextResponse } from "next/server";
import { DAILY_LIKE_LIMIT, RECOMMENDATION_LIMIT } from "@/lib/constants";
import {
  asChatModeList,
  asOpennessList,
  chatModesCompatible,
  computeCompatScore,
  toCompatPercent,
} from "@/lib/matching/score";
import { createClient } from "@/lib/supabase/server";
import type { MeetingPurpose } from "@/lib/constants";
import type { Profile, RecommendCard, TasteTag } from "@/lib/types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: me } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!me?.onboarding_completed) {
    return NextResponse.json({ error: "온보딩 필요" }, { status: 403 });
  }

  const myModes = asChatModeList(me.chat_modes);
  if (!myModes.includes("one_to_one")) {
    return NextResponse.json({ recommendations: [], likesLeft: 0 });
  }

  const { data: myTagRows } = await supabase
    .from("profile_tags")
    .select("tag_id")
    .eq("profile_id", user.id);
  const myTags = (myTagRows ?? []).map((r) => r.tag_id);

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { count: likesToday } = await supabase
    .from("likes")
    .select("*", { count: "exact", head: true })
    .eq("from_id", user.id)
    .gte("created_at", startOfDay.toISOString());

  const likesLeft = Math.max(0, DAILY_LIKE_LIMIT - (likesToday ?? 0));

  const [{ data: liked }, { data: passed }, { data: blocks }] =
    await Promise.all([
      supabase.from("likes").select("to_id").eq("from_id", user.id),
      supabase.from("passes").select("to_id").eq("from_id", user.id),
      supabase
        .from("blocks")
        .select("blocker_id, blocked_id")
        .or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`),
    ]);

  const exclude = new Set<string>([
    user.id,
    ...(liked ?? []).map((r) => r.to_id),
    ...(passed ?? []).map((r) => r.to_id),
  ]);
  for (const b of blocks ?? []) {
    exclude.add(b.blocker_id === user.id ? b.blocked_id : b.blocker_id);
  }

  const { data: candidates } = await supabase
    .from("profiles")
    .select("*")
    .eq("onboarding_completed", true)
    .limit(80);

  const filtered = ((candidates as Profile[]) ?? []).filter((p) => {
    if (exclude.has(p.id)) return false;
    const modes = asChatModeList(p.chat_modes);
    return modes.includes("one_to_one");
  });

  const ids = filtered.map((p) => p.id);
  const { data: allTagRows } = ids.length
    ? await supabase
        .from("profile_tags")
        .select("profile_id, tag_id, taste_tags(id, label, category, is_preset)")
        .in("profile_id", ids)
    : { data: [] };

  const tagsByProfile = new Map<string, TasteTag[]>();
  for (const row of allTagRows ?? []) {
    const tag = row.taste_tags as unknown as TasteTag;
    if (!tag) continue;
    const list = tagsByProfile.get(row.profile_id) ?? [];
    list.push(tag);
    tagsByProfile.set(row.profile_id, list);
  }

  const myOpenness = asOpennessList(me.taste_opennesses);
  const scored: RecommendCard[] = [];
  for (const p of filtered) {
    const theirModes = asChatModeList(p.chat_modes);
    if (!chatModesCompatible(myModes, theirModes)) continue;
    const theirTags = tagsByProfile.get(p.id) ?? [];
    const theirTagIds = theirTags.map((t) => t.id);
    const score = computeCompatScore({
      myTags,
      theirTags: theirTagIds,
      myPurposes: me.meeting_purposes as MeetingPurpose[],
      theirPurposes: p.meeting_purposes as MeetingPurpose[],
      myRegion: me.region,
      theirRegion: p.region,
      myOpenness,
      theirOpenness: asOpennessList(p.taste_opennesses),
      myChatModes: myModes,
      theirChatModes: theirModes,
    });
    if (score === null) continue;
    const commonIds = new Set(myTags.filter((id) => theirTagIds.includes(id)));
    scored.push({
      profile: p,
      tags: theirTags,
      commonTags: theirTags.filter((t) => commonIds.has(t.id)),
      score,
      compatPercent: toCompatPercent(score),
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return NextResponse.json({
    recommendations: scored.slice(0, RECOMMENDATION_LIMIT),
    likesLeft,
  });
}
