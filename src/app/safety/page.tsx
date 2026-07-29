import Link from "next/link";

export default function SafetyPage() {
  return (
    <main className="px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-[var(--accent)]">
        MATCH
      </Link>
      <h1 className="mt-4 text-2xl font-bold">안전 가이드</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--muted)]">
        <p>
          Match는 취향 기반 덕질 동행을 위한 서비스입니다. 만남 전에 채팅으로
          충분히 확인하세요.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>개인정보(실명, 주소, 계좌)를 성급히 공유하지 마세요.</li>
          <li>불편하면 바로 차단·신고할 수 있습니다.</li>
          <li>오프라인 만남은 공공장소에서, 지인에게 일정을 알려 두세요.</li>
          <li>금전 요구·외부 결제 유도는 신고 대상입니다.</li>
          <li>만 19세 미만은 이용할 수 없습니다.</li>
        </ul>
        <p>
          신고는 채팅방 또는 설정에서 할 수 있으며, MVP에서는 운영자가 수동으로
          확인합니다.
        </p>
      </div>
      <Link
        href="/explore"
        className="mt-8 inline-flex rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white"
      >
        탐색으로
      </Link>
    </main>
  );
}
