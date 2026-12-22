import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SHEETS = [
  {
    key: "nb_s1_5",
    tmpPath: "/tmp/nb_s1_5.json",
    spreadsheetId: "1oLNcjqvqkQqRpHPOr7btXg4fHMXftzimw_UPRc5Ak2Q",
    range: "전체목록!A1:L200",
  },
  {
    key: "nb_s6_9",
    tmpPath: "/tmp/nb_s6_9.json",
    spreadsheetId: "1U7AijyeAp2cOAFC_w93CB0f2vbo9qNORqWbzSS-sTsA",
    range: "심화_S6이상!A1:K100",
  },
  {
    key: "ab_l1_5",
    tmpPath: "/tmp/ab_l1_5.json",
    spreadsheetId: "1PXcwtiFMm4Js36WU-lcUCAV5bcuoem3YwuinhGQzKvo",
    range: "알파블럭스_L1-L5!A1:K120",
  },
];

const NB_GROUP_LABELS = {
  S1: "시즌 1",
  S2: "시즌 2",
  S3: "시즌 3",
  S4: "시즌 4",
  S5: "시즌 5",
  S6: "시즌 6",
  S7: "시즌 7",
  S8: "시즌 8",
  S9: "시즌 9",
  SP: "스페셜",
};

const AB_GROUP_LABELS = {
  L1: "Level 1 · Red",
  L2: "Level 2 · Orange",
  L3: "Level 3 · Yellow",
  L4: "Level 4 · Green",
  L5: "Level 5 · Blue",
};

function readSheetRows(sheet) {
  let rawText;
  if (fs.existsSync(sheet.tmpPath)) {
    rawText = fs.readFileSync(sheet.tmpPath, "utf8");
  } else {
    rawText = execFileSync(
      "gsheets",
      ["readonly", "read", sheet.spreadsheetId, sheet.range, "--json"],
      { encoding: "utf8" }
    );
  }
  const parsed = JSON.parse(rawText);
  return Array.isArray(parsed) ? parsed : parsed.values || parsed.rows || [];
}

function extractYoutubeId(url) {
  if (!url || typeof url !== "string") return null;
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

function cleanText(val) {
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

function mapAgeTiers(label) {
  const s = (label || "").trim();
  if (["4세 입문", "4세 핵심", "4세 확장", "기초·복습"].includes(s)) {
    return ["age4"];
  }
  if (["4세·6세 입문", "4세·6세 기초"].includes(s)) {
    return ["age4", "age6_core"];
  }
  if (s === "6세 핵심") {
    return ["age6_core"];
  }
  if (s === "6세 심화") {
    return ["age6_deep"];
  }
  if (["초1 권장", "초2 권장"].includes(s)) {
    return ["elem"];
  }
  throw new Error(`Unrecognized recommendLabel: "${s}"`);
}

function parseEpisodeNum(code, fallbackIndex) {
  if (!code) return fallbackIndex;
  const m = String(code).match(/E(\d+)/i);
  if (m) return Number.parseInt(m[1], 10);
  const digits = String(code).match(/(\d+)/g);
  if (digits && digits.length > 0) {
    return Number.parseInt(digits[digits.length - 1], 10);
  }
  return fallbackIndex;
}

function main() {
  const episodes = [];
  let nbOrder = 1;
  let abOrder = 1;

  // Numberblocks S1-S5
  const nb15Rows = readSheetRows(SHEETS[0]).slice(1);
  const groupCounters = {};
  for (const row of nb15Rows) {
    const group = cleanText(row[0]);
    if (!group) continue;
    groupCounters[group] = (groupCounters[group] || 0) + 1;
    const rawCode = cleanText(row[1]) || `${group}E${String(groupCounters[group]).padStart(2, "0")}`;
    const rawTitleKo = cleanText(row[2]);
    const titleKo = rawTitleKo === "한국어판 없음" ? null : rawTitleKo;
    const titleEn = cleanText(row[3]) || titleKo || rawCode;
    const recommendLabel = cleanText(row[7]) || "기초·복습";

    const youtubeKoId = extractYoutubeId(row[8]);
    const youtubeEnId = extractYoutubeId(row[9]);

    episodes.push({
      id: `nb-${rawCode}`,
      series: "numberblocks",
      group,
      groupLabel: NB_GROUP_LABELS[group] || group,
      episodeCode: rawCode,
      episodeNum: parseEpisodeNum(rawCode, groupCounters[group]),
      order: nbOrder++,
      titleKo,
      titleEn,
      topic: cleanText(row[5]) || "",
      summary: cleanText(row[6]) || "",
      recommendLabel,
      ageTiers: mapAgeTiers(recommendLabel),
      youtubeKoId,
      youtubeEnId,
      hasVideo: Boolean(youtubeKoId || youtubeEnId),
      note: cleanText(row[10]),
    });
  }

  // Numberblocks S6-S9 + SP
  const nb69Rows = readSheetRows(SHEETS[1]).slice(1);
  for (const row of nb69Rows) {
    const group = cleanText(row[0]);
    if (!group) continue;
    groupCounters[group] = (groupCounters[group] || 0) + 1;
    const rawCode = cleanText(row[1]) || `${group}E${String(groupCounters[group]).padStart(2, "0")}`;
    const rawTitleKo = cleanText(row[2]);
    const titleKo = rawTitleKo === "한국어판 없음" ? null : rawTitleKo;
    const titleEn = cleanText(row[3]) || titleKo || rawCode;
    const recommendLabel = cleanText(row[7]) || "6세 심화";
    const youtubeKoId = extractYoutubeId(row[8]);
    const youtubeEnId = extractYoutubeId(row[9]);

    episodes.push({
      id: `nb-${rawCode}`,
      series: "numberblocks",
      group,
      groupLabel: NB_GROUP_LABELS[group] || group,
      episodeCode: rawCode,
      episodeNum: parseEpisodeNum(rawCode, groupCounters[group]),
      order: nbOrder++,
      titleKo,
      titleEn,
      topic: cleanText(row[5]) || "",
      summary: cleanText(row[6]) || "",
      recommendLabel,
      ageTiers: mapAgeTiers(recommendLabel),
      youtubeKoId,
      youtubeEnId,
      hasVideo: Boolean(youtubeKoId || youtubeEnId),
      note: cleanText(row[10]),
    });
  }

  // Alphablocks L1-L5
  const abRows = readSheetRows(SHEETS[2]).slice(1);
  for (const row of abRows) {
    const group = cleanText(row[0]);
    if (!group) continue;
    groupCounters[group] = (groupCounters[group] || 0) + 1;
    const seqRaw = cleanText(row[2]);
    const seqNum = seqRaw ? Number.parseInt(seqRaw, 10) : groupCounters[group];
    const episodeNum = Number.isFinite(seqNum) ? seqNum : groupCounters[group];
    const titleEn = cleanText(row[3]) || `${group} #${episodeNum}`;
    const episodeCode = cleanText(row[4]) || `${group}-${episodeNum}`;
    const recommendLabel = cleanText(row[7]) || "4세·6세 입문";
    const youtubeEnId = extractYoutubeId(row[8]);

    episodes.push({
      id: `ab-${group}-${String(episodeNum).padStart(2, "0")}`,
      series: "alphablocks",
      group,
      groupLabel: AB_GROUP_LABELS[group] || group,
      episodeCode,
      episodeNum,
      order: abOrder++,
      titleKo: null,
      titleEn,
      topic: cleanText(row[5]) || "",
      summary: cleanText(row[6]) || "",
      recommendLabel,
      ageTiers: mapAgeTiers(recommendLabel),
      youtubeKoId: null,
      youtubeEnId,
      hasVideo: Boolean(youtubeEnId),
      note: cleanText(row[10]),
    });
  }

  // Validation
  const seenIds = new Set();
  for (const ep of episodes) {
    if (seenIds.has(ep.id)) {
      throw new Error(`Duplicate episode id detected: ${ep.id}`);
    }
    seenIds.add(ep.id);
    if (!ep.hasVideo) {
      console.warn("Missing YouTube ID (preparing):", ep.id, ep.titleEn);
    }
  }

  const nbCount = episodes.filter((e) => e.series === "numberblocks").length;
  const abCount = episodes.filter((e) => e.series === "alphablocks").length;
  const nbKoCount = episodes.filter((e) => e.series === "numberblocks" && e.youtubeKoId).length;
  const nbMissing = episodes.filter((e) => e.series === "numberblocks" && !e.hasVideo).length;
  const missingBoth = episodes.filter((e) => !e.hasVideo).length;

  const outPath = path.join(process.cwd(), "src", "data", "episodes.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(episodes, null, 2) + "\n", "utf8");

  console.log(
    JSON.stringify({
      output: outPath,
      total: episodes.length,
      numberblocks: nbCount,
      numberblocksWithKo: nbKoCount,
      alphablocks: abCount,
      missingBoth,
    })
  );

  if (nbCount !== 189 || abCount !== 91 || episodes.length !== 280) {
    throw new Error(
      `Validation failed: expected 280 episodes (NB 189 + AB 91), got total=${episodes.length} (NB ${nbCount}, AB ${abCount})`
    );
  }
  if (nbMissing > 0) {
    throw new Error(`Validation failed: Numberblocks has ${nbMissing} episode(s) missing video ID`);
  }
  if (missingBoth !== 9) {
    console.warn(`Warning: expected 9 preparing Alphablocks episodes, got ${missingBoth}`);
  }
  if (missingBoth > 9) {
    throw new Error(`Validation failed: missingBoth (${missingBoth}) exceeded expected maximum of 9`);
  }
}

main();
