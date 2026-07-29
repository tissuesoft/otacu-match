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

  const { toId } = await request.json();
  if (!toId || toId === user.id) {
    return NextResponse.json({ error: "잘못된 대상" }, { status: 400 });
  }

  const { error } = await supabase.from("passes").upsert({
    from_id: user.id,
    to_id: toId,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
