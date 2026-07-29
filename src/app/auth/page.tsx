"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type OAuthProvider = "kakao" | "google";

function AuthForm() {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(params.get("error"));
  const [loading, setLoading] = useState<OAuthProvider | null>(null);

  async function signIn(provider: OAuthProvider) {
    setError(null);
    setLoading(provider);

    // 카카오: Supabase 기본 OAuth는 account_email을 강제 → 비즈앱 없이도 되도록 자체 플로우
    if (provider === "kakao") {
      window.location.href = "/auth/kakao";
      return;
    }

    const supabase = createClient();
    const next = params.get("next") || "/explore";
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { access_type: "offline", prompt: "select_account" },
      },
    });

    if (err) {
      setError(err.message);
      setLoading(null);
    }
  }

  return (
    <main className="px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-[var(--accent)]">
        MATCH
      </Link>
      <h1 className="mt-6 text-2xl font-bold">로그인</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        카카오 또는 구글로 시작하세요. 닉네임·생년월일·취향은 가입 후 온보딩에서
        입력합니다.
      </p>

      <div className="mt-8 space-y-3">
        <button
          type="button"
          disabled={!!loading}
          onClick={() => void signIn("kakao")}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] py-3.5 text-sm font-semibold text-[#191919] disabled:opacity-50"
        >
          {loading === "kakao" ? "이동 중…" : "카카오로 계속하기"}
        </button>
        <button
          type="button"
          disabled={!!loading}
          onClick={() => void signIn("google")}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] py-3.5 text-sm font-semibold disabled:opacity-50"
        >
          {loading === "google" ? "이동 중…" : "Google로 계속하기"}
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <p className="mt-6 text-xs leading-relaxed text-[var(--muted)]">
        만 19세 이상만 이용할 수 있습니다. 소셜 로그인 후 온보딩에서 생년월일을
        확인합니다. 본인인증(추후).
      </p>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
