import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";

type KakaoTokenResponse = {
  access_token?: string;
  id_token?: string;
  error?: string;
  error_description?: string;
};

type KakaoUser = {
  id: number;
  kakao_account?: {
    profile?: {
      nickname?: string;
      profile_image_url?: string;
      thumbnail_image_url?: string;
    };
  };
  properties?: {
    nickname?: string;
    profile_image?: string;
    thumbnail_image?: string;
  };
};

async function exchangeCode(code: string, redirectUri: string) {
  const clientId = process.env.NEXT_PUBLIC_KAKAO_REST_API_KEY!;
  const clientSecret = process.env.KAKAO_CLIENT_SECRET;

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    redirect_uri: redirectUri,
    code,
  });
  if (clientSecret) body.set("client_secret", clientSecret);

  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
  });
  return (await res.json()) as KakaoTokenResponse;
}

async function fetchKakaoUser(accessToken: string) {
  const res = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("카카오 사용자 정보 조회 실패");
  return (await res.json()) as KakaoUser;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const kakaoError = searchParams.get("error");

  if (kakaoError || !code) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent(
        kakaoError || "카카오 인가 코드가 없습니다.",
      )}`,
    );
  }

  if (!process.env.NEXT_PUBLIC_KAKAO_REST_API_KEY) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent("카카오 REST API 키 미설정")}`,
    );
  }

  try {
    const redirectUri = `${origin}/auth/kakao/callback`;
    const token = await exchangeCode(code, redirectUri);
    if (!token.access_token) {
      throw new Error(token.error_description || token.error || "토큰 발급 실패");
    }

    // OIDC id_token이 있으면 Supabase 네이티브 경로 시도
    if (token.id_token) {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithIdToken({
        provider: "kakao",
        token: token.id_token,
      });
      if (!error) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "")
          .maybeSingle();
        if (!profile?.onboarding_completed) {
          return NextResponse.redirect(`${origin}/onboarding`);
        }
        return NextResponse.redirect(`${origin}/explore`);
      }
    }

    const kakaoUser = await fetchKakaoUser(token.access_token);
    const nickname =
      kakaoUser.kakao_account?.profile?.nickname ||
      kakaoUser.properties?.nickname ||
      `카카오유저${String(kakaoUser.id).slice(-4)}`;
    const avatar =
      kakaoUser.kakao_account?.profile?.profile_image_url ||
      kakaoUser.properties?.profile_image ||
      null;

    // 이메일이 없어도 로그인 가능하도록 내부용 이메일 사용
    const email = `kakao_${kakaoUser.id}@kakao.otacu-match.local`;
    const password = `kakao_${kakaoUser.id}_${process.env.KAKAO_CLIENT_SECRET || "match"}`;

    const admin = createServiceClient();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        nickname,
        full_name: nickname,
        avatar_url: avatar,
        provider: "kakao",
        kakao_id: String(kakaoUser.id),
      },
    });

    if (createErr && !createErr.message.toLowerCase().includes("already")) {
      // 이미 있으면 비밀번호 갱신 후 로그인
      const { data: listed } = await admin.auth.admin.listUsers({ perPage: 1000 });
      const existing = listed.users.find((u) => u.email === email);
      if (!existing) throw createErr;
      await admin.auth.admin.updateUserById(existing.id, {
        password,
        user_metadata: {
          nickname,
          full_name: nickname,
          avatar_url: avatar,
          provider: "kakao",
          kakao_id: String(kakaoUser.id),
        },
      });
    } else if (created.user) {
      await admin
        .from("profiles")
        .update({
          nickname,
          avatar_url: avatar,
        })
        .eq("id", created.user.id);
    }

    const supabase = await createClient();
    const { error: signErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signErr) throw signErr;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .maybeSingle();
      if (!profile?.onboarding_completed) {
        return NextResponse.redirect(`${origin}/onboarding`);
      }
    }

    return NextResponse.redirect(`${origin}/explore`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "카카오 로그인 실패";
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent(message)}`,
    );
  }
}
