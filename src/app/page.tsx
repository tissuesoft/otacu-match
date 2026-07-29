import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="relative flex min-h-[100dvh] flex-col justify-end overflow-hidden px-6 pb-16 pt-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(180deg, transparent 20%, rgba(243,239,230,0.85) 70%, #f3efe6 100%), url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%230f6b5c' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />

      <div className="mb-auto">
        <p className="text-sm font-semibold tracking-[0.2em] text-[var(--accent)]">
          MATCH
        </p>
      </div>

      <div className="space-y-4 animate-[fadeUp_0.7s_ease-out]">
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          취향 숨기지 말고,
          <br />
          같이 덕질할 사람
        </h1>
        <p className="max-w-md text-base leading-relaxed text-[var(--muted)]">
          작품·장르·목적·대화 형태를 맞추고, 1:1 또는 소그룹으로 동행을
          찾습니다. 소개팅 앱이 아닙니다.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Link
            href="/auth"
            className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            카카오·구글로 시작
          </Link>
          <Link
            href="/safety"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-6 py-3.5 text-sm font-medium"
          >
            안전 가이드
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
