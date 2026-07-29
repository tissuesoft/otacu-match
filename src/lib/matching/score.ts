import type { ChatMode, MeetingPurpose, TasteOpenness } from "../constants";

type ScoreInput = {
  myTags: string[];
  theirTags: string[];
  myPurposes: MeetingPurpose[];
  theirPurposes: MeetingPurpose[];
  myRegion: string | null;
  theirRegion: string | null;
  myOpenness: TasteOpenness[];
  theirOpenness: TasteOpenness[];
  myChatModes: ChatMode[];
  theirChatModes: ChatMode[];
};

const OPENNESS_COMPAT: Record<TasteOpenness, Record<TasteOpenness, number>> = {
  strict: { strict: 12, balanced: 4, open: -999 },
  balanced: { strict: 4, balanced: 10, open: 4 },
  open: { strict: -999, balanced: 4, open: 8 },
};

/** 복수 대화형태: 한쪽이 1:1만·다른쪽이 그룹만이면 비호환. 그 외(겹침·양쪽 보유)는 OK */
export function chatModesCompatible(
  a: ChatMode[] | ChatMode,
  b: ChatMode[] | ChatMode,
): boolean {
  const as = normalizeModes(a);
  const bs = normalizeModes(b);
  if (as.length === 0 || bs.length === 0) return false;
  const aOnlyO2O = as.length === 1 && as[0] === "one_to_one";
  const bOnlyO2O = bs.length === 1 && bs[0] === "one_to_one";
  const aOnlyGroup = as.length === 1 && as[0] === "group";
  const bOnlyGroup = bs.length === 1 && bs[0] === "group";
  if ((aOnlyO2O && bOnlyGroup) || (aOnlyGroup && bOnlyO2O)) return false;
  return true;
}

export function opennessCompatible(
  a: TasteOpenness[] | TasteOpenness,
  b: TasteOpenness[] | TasteOpenness,
): boolean {
  const as = normalizeOpenness(a);
  const bs = normalizeOpenness(b);
  for (const x of as) {
    for (const y of bs) {
      if (OPENNESS_COMPAT[x][y] >= 0) return true;
    }
  }
  return false;
}

export function bestOpennessBonus(
  a: TasteOpenness[],
  b: TasteOpenness[],
): number {
  let best = -999;
  for (const x of a) {
    for (const y of b) {
      best = Math.max(best, OPENNESS_COMPAT[x][y]);
    }
  }
  return best;
}

export function hasStrict(openness: TasteOpenness[]): boolean {
  return openness.includes("strict");
}

export function commonTagIds(a: string[], b: string[]): string[] {
  const setB = new Set(b);
  return a.filter((id) => setB.has(id));
}

export function passesHardFilters(input: ScoreInput): boolean {
  if (!chatModesCompatible(input.myChatModes, input.theirChatModes))
    return false;
  if (!opennessCompatible(input.myOpenness, input.theirOpenness)) return false;

  const common = commonTagIds(input.myTags, input.theirTags);
  if (hasStrict(input.myOpenness) || hasStrict(input.theirOpenness)) {
    if (common.length < 2) return false;
  }
  return true;
}

/** 서버 유틸: 공통 태그 + 목적 + 지역 + 개방도 호환 */
export function computeCompatScore(input: ScoreInput): number | null {
  if (!passesHardFilters(input)) return null;

  const common = commonTagIds(input.myTags, input.theirTags);
  const tagScore = common.length * 18;
  const purposeOverlap = input.myPurposes.filter((p) =>
    input.theirPurposes.includes(p),
  ).length;
  const purposeBonus = purposeOverlap * 15;
  const regionBonus =
    input.myRegion && input.theirRegion && input.myRegion === input.theirRegion
      ? 20
      : input.myRegion &&
          input.theirRegion &&
          input.myRegion.split(" ")[0] === input.theirRegion.split(" ")[0]
        ? 8
        : 0;
  const opennessBonus = bestOpennessBonus(input.myOpenness, input.theirOpenness);
  if (opennessBonus < 0) return null;

  return tagScore + purposeBonus + regionBonus + opennessBonus;
}

export function toCompatPercent(score: number): number {
  return Math.max(1, Math.min(99, Math.round(score * 0.7)));
}

function normalizeModes(v: ChatMode[] | ChatMode): ChatMode[] {
  const arr = Array.isArray(v) ? v : [v];
  // legacy 'both'
  const expanded = arr.flatMap((m) =>
    (m as string) === "both" ? (["one_to_one", "group"] as ChatMode[]) : [m],
  );
  return [...new Set(expanded.filter((m) => m === "one_to_one" || m === "group"))];
}

function normalizeOpenness(v: TasteOpenness[] | TasteOpenness): TasteOpenness[] {
  const arr = Array.isArray(v) ? v : [v];
  return [
    ...new Set(
      arr.filter((o) => o === "strict" || o === "balanced" || o === "open"),
    ),
  ];
}

/** UI/DB 헬퍼: 레거시 단일값도 배열로 */
export function asOpennessList(
  v: TasteOpenness[] | TasteOpenness | null | undefined,
): TasteOpenness[] {
  if (!v) return ["balanced"];
  return normalizeOpenness(v);
}

export function asChatModeList(
  v: ChatMode[] | ChatMode | null | undefined,
): ChatMode[] {
  if (!v) return ["one_to_one", "group"];
  return normalizeModes(v);
}
