import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function nicknameFromMeta(meta: Record<string, unknown>): string | null {
  const candidates = [
    meta.nickname,
    meta.full_name,
    meta.name,
    meta.user_name,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim().slice(0, 32);
  }
  return null;
}

function avatarFromMeta(meta: Record<string, unknown>): string | null {
  const candidates = [meta.avatar_url, meta.picture, meta.profile_image];
  for (const c of candidates) {
    if (typeof c === "string" && c.startsWith("http")) return c;
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/explore";
  if (!next.startsWith("/")) next = "/explore";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        `${origin}/auth?error=${encodeURIComponent(error.message)}`,
      );
    }

    const user = data.user;
    if (user) {
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const patch: Record<string, string | null> = {};
      const nick = nicknameFromMeta(meta);
      const avatar = avatarFromMeta(meta);
      if (nick) patch.nickname = nick;
      if (avatar) patch.avatar_url = avatar;
      if (Object.keys(patch).length) {
        await supabase.from("profiles").update(patch).eq("id", user.id);
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile?.onboarding_completed) {
        next = "/onboarding";
      }
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
