import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function MatchesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: matches } = await supabase
    .from("matches")
    .select("id, user_a, user_b, conversation_id, created_at")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
    .order("created_at", { ascending: false });

  const otherIds = (matches ?? []).map((m) =>
    m.user_a === user.id ? m.user_b : m.user_a,
  );

  const { data: profiles } = otherIds.length
    ? await supabase
        .from("profiles")
        .select("id, nickname, avatar_url, region")
        .in("id", otherIds)
    : { data: [] };

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const { data: groupConvs } = await supabase
    .from("conversation_members")
    .select("conversation_id, conversations(id, type, purpose, created_at)")
    .eq("profile_id", user.id)
    .is("left_at", null);

  const groups = (groupConvs ?? [])
    .map((r) => r.conversations as unknown as {
      id: string;
      type: string;
      purpose: string | null;
      created_at: string;
    } | null)
    .filter((c): c is NonNullable<typeof c> => !!c && c.type === "group");

  return (
    <main className="px-5 py-6">
      <h1 className="text-2xl font-bold">매칭</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        서로 좋아요한 1:1과 성사된 그룹
      </p>

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold">1:1</h2>
        {(matches ?? []).length === 0 ? (
          <p className="text-sm text-[var(--muted)]">아직 매칭이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {(matches ?? []).map((m) => {
              const oid = m.user_a === user.id ? m.user_b : m.user_a;
              const p = profileMap.get(oid);
              return (
                <li key={m.id}>
                  <Link
                    href={m.conversation_id ? `/chat/${m.conversation_id}` : "/chat"}
                    className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3"
                  >
                    <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg bg-[var(--chip)] text-sm font-bold">
                      {p?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.avatar_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        (p?.nickname ?? "?").slice(0, 1)
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{p?.nickname ?? "알 수 없음"}</p>
                      <p className="text-xs text-[var(--muted)]">{p?.region}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold">그룹</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">성사된 그룹이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {groups.map((g) => (
              <li key={g.id}>
                <Link
                  href={`/chat/${g.id}`}
                  className="block rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3"
                >
                  <p className="font-medium">그룹 채팅</p>
                  <p className="text-xs text-[var(--muted)]">
                    {g.purpose ?? "목적 미지정"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
