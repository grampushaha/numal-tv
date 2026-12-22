export type SeriesType = "numberblocks" | "alphablocks";

export type AgeTier = "age4" | "age6_core" | "age6_deep" | "elem";

export interface Episode {
  id: string;
  series: SeriesType;
  group: string;
  groupLabel: string;
  episodeCode: string;
  episodeNum: number;
  order: number;
  titleKo: string | null;
  titleEn: string;
  topic: string;
  summary: string;
  recommendLabel: string;
  ageTiers: AgeTier[];
  youtubeKoId: string | null;
  youtubeEnId: string | null;
  hasVideo: boolean;
  note: string | null;
}

export interface SharedMaterial {
  id: string;
  episodeId: string;
  title: string;
  fileName: string;
  url: string;
  mimeType: string;
  size: number;
  ext: string;
  source: "shared";
  uploadedAt: string;
}

export interface LocalMaterialRecord {
  id: string;
  episodeId: string;
  title: string;
  fileName: string;
  mimeType: string;
  size: number;
  ext: string;
  blob: Blob;
  source: "local";
  uploadedAt: string;
}

export interface MaterialItem {
  id: string;
  episodeId: string;
  title: string;
  fileName: string;
  url: string;
  mimeType: string;
  size: number;
  ext: string;
  source: "shared" | "local";
  uploadedAt: string;
}

export interface WatchLog {
  date: string;
  count: number;
}

export interface DeviceState {
  version: 1;
  onboardingCompleted: boolean;
  childName: string;
  parentPin: string;
  hiddenIds: string[];
  watchedIds: string[];
  favoriteIds: string[];
  defaultLanguage: "ko" | "en";
  dailyLimit: number | null;
  todayWatchLog: WatchLog;
}

export const NB_GROUP_META: Record<
  string,
  { label: string; shortLabel: string; subtitle: string; color: string; bg: string }
> = {
  S1: { label: "시즌 1", shortLabel: "S1", subtitle: "1~5 기초", color: "#E11D48", bg: "#FFE4E6" },
  S2: { label: "시즌 2", shortLabel: "S2", subtitle: "6~10 확장", color: "#16A34A", bg: "#DCFCE7" },
  S3: { label: "시즌 3", shortLabel: "S3", subtitle: "0과 11~15", color: "#CA8A04", bg: "#FEF9C3" },
  S4: { label: "시즌 4", shortLabel: "S4", subtitle: "16~20과 100", color: "#EA580C", bg: "#FFEDD5" },
  S5: { label: "시즌 5", shortLabel: "S5", subtitle: "덧셈 심화·구구단", color: "#2563EB", bg: "#DBEAFE" },
  S6: { label: "시즌 6", shortLabel: "S6", subtitle: "도형·측정·규칙", color: "#7C3AED", bg: "#EDE9FE" },
  S7: { label: "시즌 7", shortLabel: "S7", subtitle: "배수·구구단", color: "#0D9488", bg: "#CCFBF1" },
  S8: { label: "시즌 8", shortLabel: "S8", subtitle: "시계·그래프·분수", color: "#DB2777", bg: "#FCE7F3" },
  S9: { label: "시즌 9", shortLabel: "S9", subtitle: "50까지·소수", color: "#4F46E5", bg: "#E0E7FF" },
  SP: { label: "스페셜", shortLabel: "SP", subtitle: "수학 특별편", color: "#D97706", bg: "#FEF3C7" },
};

export const AB_GROUP_META: Record<
  string,
  { label: string; shortLabel: string; subtitle: string; color: string; bg: string; dot: string }
> = {
  L1: { label: "Level 1 · Red", shortLabel: "L1", subtitle: "첫 음가·단어", color: "#DC2626", bg: "#FEE2E2", dot: "#EF4444" },
  L2: { label: "Level 2 · Orange", shortLabel: "L2", subtitle: "알파벳 완성", color: "#EA580C", bg: "#FFEDD5", dot: "#F97316" },
  L3: { label: "Level 3 · Yellow", shortLabel: "L3", subtitle: "이중글자", color: "#B45309", bg: "#FEF3C7", dot: "#EAB308" },
  L4: { label: "Level 4 · Green", shortLabel: "L4", subtitle: "자음군 블렌드", color: "#15803D", bg: "#DCFCE7", dot: "#22C55E" },
  L5: { label: "Level 5 · Blue", shortLabel: "L5", subtitle: "장모음·매직E", color: "#1D4ED8", bg: "#DBEAFE", dot: "#3B82F6" },
};

export const AGE_TIER_META: Record<
  AgeTier,
  { label: string; emoji: string; badgeClass: string }
> = {
  age4: {
    label: "4세 추천",
    emoji: "🌱",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  age6_core: {
    label: "6세 핵심",
    emoji: "⭐",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  age6_deep: {
    label: "6세 심화",
    emoji: "🚀",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  elem: {
    label: "초1~2 권장",
    emoji: "🎓",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
};
