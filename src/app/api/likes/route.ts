import { NextResponse } from "next/server";
import { DAILY_LIKE_LIMIT } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const toId = body.toId as string;
  if (!toId || toId === user.id) {
    return NextResponse.json({ error: "잘못된 대상" }, { status: 400 });
  }

  const { data: blocked } = await supabase
    .from("blocks")
    .select("blocker_id")
    .or(
      `and(blocker_id.eq.${user.id},blocked_id.eq.${toId}),and(blocker_id.eq.${toId},blocked_id.eq.${user.id})`,
    )
    .maybeSingle();

  if (blocked) {
    return NextResponse.json({ error: "차단된 사용자" }, { status: 403 });
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const { count } = await supabase
    .from("likes")
    .select("*", { count: "exact", head: true })
    .eq("from_id", user.id)
    .gte("created_at", startOfDay.toISOString());

  if ((count ?? 0) >= DAILY_LIKE_LIMIT) {
    return NextResponse.json(
      { error: `하루 좋아요는 ${DAILY_LIKE_LIMIT}회까지입니다.` },
      { status: 429 },
    );
  }

  const { error: likeErr } = await supabase.from("likes").insert({
    from_id: user.id,
    to_id: toId,
  });
  if (likeErr) {
    return NextResponse.json({ error: likeErr.message }, { status: 400 });
  }

  const { data: mutual } = await supabase
    .from("likes")
    .select("from_id")
    .eq("from_id", toId)
    .eq("to_id", user.id)
    .maybeSingle();

  if (!mutual) {
    return NextResponse.json({ matched: false });
  }

  const [userA, userB] =
    user.id < toId ? [user.id, toId] : [toId, user.id];

  const { data: existing } = await supabase
    .from("matches")
    .select("id, conversation_id")
    .eq("user_a", userA)
    .eq("user_b", userB)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({
      matched: true,
      conversationId: existing.conversation_id,
    });
  }

  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .insert({ type: "dm" })
    .select("id")
    .single();

  if (convErr || !conv) {
    return NextResponse.json(
      { error: convErr?.message ?? "대화방 생성 실패" },
      { status: 500 },
    );
  }

  await supabase.from("conversation_members").insert([
    { conversation_id: conv.id, profile_id: userA },
    { conversation_id: conv.id, profile_id: userB },
  ]);

  const { data: match, error: matchErr } = await supabase
    .from("matches")
    .insert({
      user_a: userA,
      user_b: userB,
      conversation_id: conv.id,
    })
    .select("id")
    .single();

  if (matchErr) {
    return NextResponse.json({ error: matchErr.message }, { status: 500 });
  }

  return NextResponse.json({
    matched: true,
    matchId: match.id,
    conversationId: conv.id,
  });
}
