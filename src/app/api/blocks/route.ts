import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { blockedId } = await request.json();
  if (!blockedId || blockedId === user.id) {
    return NextResponse.json({ error: "잘못된 대상" }, { status: 400 });
  }

  const { error } = await supabase.from("blocks").upsert({
    blocker_id: user.id,
    blocked_id: blockedId,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // leave shared conversations (soft)
  const { data: myConvs } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("profile_id", user.id)
    .is("left_at", null);

  const convIds = (myConvs ?? []).map((c) => c.conversation_id);
  if (convIds.length) {
    await supabase
      .from("conversation_members")
      .update({ left_at: new Date().toISOString() })
      .eq("profile_id", blockedId)
      .in("conversation_id", convIds);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { blockedId } = await request.json();
  const { error } = await supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", blockedId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
