import { NextResponse } from "next/server";

/** Supabase가 account_email을 강제하는 문제를 피하기 위해 카카오로 직접 인가 요청 */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const clientId = process.env.NEXT_PUBLIC_KAKAO_REST_API_KEY;

  if (!clientId) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent(
        "NEXT_PUBLIC_KAKAO_REST_API_KEY 가 .env.local 에 없습니다. 카카오 REST API 키를 넣어주세요.",
      )}`,
    );
  }

  const redirectUri = `${origin}/auth/kakao/callback`;
  const authorize = new URL("https://kauth.kakao.com/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  // 이메일은 요청하지 않음 (비즈앱 불필요)
  authorize.searchParams.set("scope", "profile_nickname profile_image");

  return NextResponse.redirect(authorize.toString());
}
