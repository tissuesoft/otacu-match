export const DAILY_LIKE_LIMIT = 20;
export const RECOMMENDATION_LIMIT = 8;
export const MIN_TAGS = 3;
export const MAX_TAGS = 15;
export const MAX_MEETING_PURPOSES = 4;
export const MIN_AGE = 19;
export const GROUP_MIN_SIZE = 3;
export const GROUP_MAX_SIZE = 4;
export const GROUP_MIN_ACCEPT = 3;

export const TASTE_OPENNESS = {
  strict: "같은 취향끼리",
  balanced: "비슷하면 OK",
  open: "취향 달라도 OK",
} as const;

export const MEETING_PURPOSE = {
  friend: "친구",
  event: "행사 동행",
  watch: "같이 보기",
  dating: "연애",
} as const;

/** 복수 선택: 1:1 / 그룹 (둘 다 고르면 예전 both) */
export const CHAT_MODE = {
  one_to_one: "1:1",
  group: "그룹",
} as const;

export const TAG_CATEGORIES = [
  "작품/애니",
  "캐릭터",
  "장르",
  "VTuber/성우",
  "게임",
  "기타",
] as const;

export const REGIONS = [
  "서울 강남구",
  "서울 서초구",
  "서울 마포구",
  "서울 홍대/연남",
  "서울 건대/성수",
  "서울 종로/광화문",
  "서울 기타",
  "경기 수원",
  "경기 성남/분당",
  "경기 일산",
  "경기 기타",
  "인천",
  "부산",
  "대구",
  "광주",
  "대전",
  "울산",
  "세종",
  "강원",
  "충북",
  "충남",
  "전북",
  "전남",
  "경북",
  "경남",
  "제주",
  "기타/온라인",
] as const;

export type TasteOpenness = keyof typeof TASTE_OPENNESS;
export type MeetingPurpose = keyof typeof MEETING_PURPOSE;
export type ChatMode = keyof typeof CHAT_MODE;
