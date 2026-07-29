import {
  CHAT_MODE,
  MEETING_PURPOSE,
  TASTE_OPENNESS,
  type ChatMode,
  type MeetingPurpose,
  type TasteOpenness,
} from "@/lib/constants";

export function Badge({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "accent" | "warm" | "muted";
}) {
  const tones = {
    default: "bg-[var(--chip)] text-[var(--foreground)]",
    accent: "bg-[var(--accent-soft)] text-[var(--accent)]",
    warm: "bg-[var(--warm-soft)] text-[var(--warm)]",
    muted: "bg-[var(--chip)] text-[var(--muted)]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function OpennessBadges({
  values,
}: {
  values: TasteOpenness[] | TasteOpenness;
}) {
  const list = Array.isArray(values) ? values : [values];
  return (
    <>
      {list.map((v) => (
        <Badge key={v} tone="accent">
          {TASTE_OPENNESS[v]}
        </Badge>
      ))}
    </>
  );
}

export function ChatModeBadges({
  values,
}: {
  values: ChatMode[] | ChatMode;
}) {
  const list = Array.isArray(values) ? values : [values];
  const normalized = list.flatMap((m) =>
    (m as string) === "both" ? (["one_to_one", "group"] as ChatMode[]) : [m],
  );
  return (
    <>
      {[...new Set(normalized)].map((v) => (
        <Badge key={v} tone="muted">
          {CHAT_MODE[v] ?? v}
        </Badge>
      ))}
    </>
  );
}

export function PurposeBadges({ values }: { values: MeetingPurpose[] }) {
  return (
    <>
      {values.map((p) => (
        <Badge key={p} tone="warm">
          {MEETING_PURPOSE[p]}
        </Badge>
      ))}
    </>
  );
}
