import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ChatListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: memberships } = await supabase
    .from("conversation_members")
    .select(
      "conversation_id, left_at, conversations(id, type, purpose, created_at)",
    )
    .eq("profile_id", user.id)
    .is("left_at", null);

  const convs = (memberships ?? [])
    .map((m) => m.conversations as unknown as {
      id: string;
      type: "dm" | "group";
      purpose: string | null;
      created_at: string;
    } | null)
    .filter((c): c is NonNullable<typeof c> => !!c);

  const dms = convs.filter((c) => c.type === "dm");
  const groups = convs.filter((c) => c.type === "group");

  const dmIds = dms.map((c) => c.id);
  const { data: members } = dmIds.length
    ? await supabase
        .from("conversation_members")
        .select("conversation_id, profile_id, profiles(id, nickname, avatar_url)")
        .in("conversation_id", dmIds)
        .neq("profile_id", user.id)
    : { data: [] };

  const otherByConv = new Map(
    (members ?? []).map((m) => [
      m.conversation_id,
      m.profiles as unknown as {
        id: string;
        nickname: string;
        avatar_url: string | null;
      },
    ]),
  );

  return (
    <main className="px-5 py-6">
      <h1 className="text-2xl font-bold">채팅</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">1:1 / 그룹 분리</p>

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold">1:1</h2>
        {dms.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">DM이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {dms.map((c) => {
              const other = otherByConv.get(c.id);
              return (
                <li key={c.id}>
                  <Link
                    href={`/chat/${c.id}`}
                    className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3"
                  >
                    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-[var(--chip)] text-sm font-bold">
                      {other?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={other.avatar_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        (other?.nickname ?? "?").slice(0, 1)
                      )}
                    </div>
                    <span className="font-medium">
                      {other?.nickname ?? "대화"}
                    </span>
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
          <p className="text-sm text-[var(--muted)]">그룹 채팅이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {groups.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/chat/${c.id}`}
                  className="block rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3 font-medium"
                >
                  그룹 · {c.purpose ?? "동행"}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
