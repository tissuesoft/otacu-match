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

  const { targetUserId, targetMessageId, reason } = await request.json();
  if (!reason?.trim()) {
    return NextResponse.json({ error: "사유를 입력하세요." }, { status: 400 });
  }
  if (!targetUserId && !targetMessageId) {
    return NextResponse.json({ error: "신고 대상이 필요합니다." }, { status: 400 });
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_user_id: targetUserId ?? null,
    target_message_id: targetMessageId ?? null,
    reason: reason.trim(),
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
