import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const DEFAULT_FOLDER_ID = "1RGGrAXKYsAJLcFbywWHGVjVglSroVs1W";
const FOLDER_ID =
  process.argv[2] || process.env.GDRIVE_MATERIALS_FOLDER_ID || DEFAULT_FOLDER_ID;
const CONCURRENCY = 8;

const ROOT_DIR = process.cwd();
const EPISODES_PATH = path.join(ROOT_DIR, "src/data/episodes.json");
const SHARED_MATERIALS_PATH = path.join(ROOT_DIR, "src/data/shared-materials.json");
const MATERIALS_DIR = path.join(ROOT_DIR, "public/materials");

function pad2(n) {
  return String(Number(n)).padStart(2, "0");
}

const FOLDER_MIME = "application/vnd.google-apps.folder";

const BONUS_FILE_MAP = {
  "ab_alphabet_tracing.pdf": {
    episodeId: "ab-L1-01",
    title: "알파블럭스 알파벳 따라쓰기 (대형)",
    isBonus: true,
  },
  "ab_alphabet_tracing_small.pdf": {
    episodeId: "ab-L1-01",
    title: "알파블럭스 알파벳 따라쓰기 (소형)",
    isBonus: true,
  },
};

function parseMaterialFile(fileName) {
  const bonus = BONUS_FILE_MAP[fileName.toLowerCase()];
  if (bonus) {
    return {
      ...bonus,
      baseName: path.basename(fileName, path.extname(fileName)),
    };
  }

  const nbMatch = fileName.match(/^NB_S(\d+)E(\d+)(?:_.*)?\.pdf$/i);
  if (nbMatch) {
    const season = Number(nbMatch[1]);
    const ep = Number(nbMatch[2]);
    return {
      episodeId: `nb-S${pad2(season)}E${pad2(ep)}`,
      title: `넘버블럭스 S${season}E${pad2(ep)} 활동지`,
      baseName: path.basename(fileName, path.extname(fileName)),
      isBonus: false,
    };
  }

  const abMatch = fileName.match(/^AB_L(\d+)[_-]?E?(\d+)(?:_.*)?\.pdf$/i);
  if (abMatch) {
    const level = Number(abMatch[1]);
    const ep = Number(abMatch[2]);
    return {
      episodeId: `ab-L${level}-${pad2(ep)}`,
      title: `알파블럭스 L${level}E${pad2(ep)} 활동지`,
      baseName: path.basename(fileName, path.extname(fileName)),
      isBonus: false,
    };
  }

  return null;
}

async function listDriveFilesRecursive(folderId) {
  const { stdout } = await execFileAsync(
    "gdrive",
    ["readonly", "ls", folderId, "--max", "0", "--json"],
    { maxBuffer: 20 * 1024 * 1024 }
  );

  const items = JSON.parse(stdout);
  const files = [];
  for (const item of items) {
    if (item.mimeType === FOLDER_MIME) {
      const children = await listDriveFilesRecursive(item.id);
      files.push(...children);
    } else {
      files.push(item);
    }
  }
  return files;
}

function isValidPdfHeader(filePath) {
  try {
    const fd = fs.openSync(filePath, "r");
    const buf = Buffer.alloc(5);
    const bytesRead = fs.readSync(fd, buf, 0, 5, 0);
    fs.closeSync(fd);
    return bytesRead === 5 && buf.toString("ascii") === "%PDF-";
  } catch {
    return false;
  }
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    runWorker()
  );
  await Promise.all(workers);
  return results;
}

async function main() {
  const episodes = JSON.parse(fs.readFileSync(EPISODES_PATH, "utf8"));
  const episodeMap = new Map(episodes.map((ep) => [ep.id, ep]));

  console.log(`Listing Google Drive folder recursively: ${FOLDER_ID}`);
  const driveFiles = await listDriveFilesRecursive(FOLDER_ID);
  const targets = [];
  const unmatched = [];

  for (const file of driveFiles) {
    const parsed = parseMaterialFile(file.name);
    if (!parsed) {
      unmatched.push(`${file.name} (filename pattern mismatch)`);
      continue;
    }
    const ep = episodeMap.get(parsed.episodeId);
    if (!ep) {
      unmatched.push(`${file.name} -> ${parsed.episodeId} (not in episodes.json)`);
      continue;
    }
    targets.push({
      file,
      episode: ep,
      ...parsed,
    });
  }

  targets.sort((a, b) => {
    if (a.episode.series !== b.episode.series) {
      return a.episode.series === "numberblocks" ? -1 : 1;
    }
    if (a.episode.order !== b.episode.order) {
      return a.episode.order - b.episode.order;
    }
    if (Boolean(a.isBonus) !== Boolean(b.isBonus)) {
      return a.isBonus ? 1 : -1;
    }
    return a.file.name.localeCompare(b.file.name);
  });

  console.log(
    `Matched ${targets.length} / ${driveFiles.length} files. Unmatched: ${unmatched.length}`
  );
  if (unmatched.length > 0) {
    console.warn("Unmatched files:", unmatched);
  }

  let downloadedCount = 0;
  let skippedCount = 0;

  const records = await runWithConcurrency(targets, CONCURRENCY, async (item) => {
    const destDir = path.join(MATERIALS_DIR, item.episodeId);
    const destPath = path.join(destDir, item.file.name);
    const expectedSize = Number(item.file.size || 0);

    fs.mkdirSync(destDir, { recursive: true });

    const alreadyValid =
      fs.existsSync(destPath) &&
      (expectedSize === 0 || fs.statSync(destPath).size === expectedSize) &&
      isValidPdfHeader(destPath);

    if (alreadyValid) {
      skippedCount++;
    } else {
      await execFileAsync("gdrive", [
        "readonly",
        "download",
        item.file.id,
        "--out",
        destPath,
      ]);
      downloadedCount++;
    }

    if (!isValidPdfHeader(destPath)) {
      throw new Error(`Invalid PDF header detected: ${destPath}`);
    }

    const actualSize = fs.statSync(destPath).size;
    if (expectedSize > 0 && actualSize !== expectedSize) {
      throw new Error(
        `Size mismatch for ${item.file.name}: expected ${expectedSize}, got ${actualSize}`
      );
    }

    return {
      id: `shared-${item.episodeId}-${item.baseName}`,
      episodeId: item.episodeId,
      title: item.title,
      fileName: item.file.name,
      url: `/materials/${item.episodeId}/${item.file.name}`,
      mimeType: "application/pdf",
      size: actualSize,
      ext: "pdf",
      source: "shared",
      uploadedAt: item.file.modifiedTime || new Date().toISOString(),
    };
  });

  fs.writeFileSync(
    SHARED_MATERIALS_PATH,
    `${JSON.stringify(records, null, 2)}\n`,
    "utf8"
  );

  const byGroup = {};
  let totalBytes = 0;
  for (const r of records) {
    const ep = episodeMap.get(r.episodeId);
    const g = ep ? `${ep.series === "numberblocks" ? "NB" : "AB"}-${ep.group}` : "unknown";
    byGroup[g] = (byGroup[g] || 0) + 1;
    totalBytes += r.size;
  }

  console.log("=== Sync Summary ===");
  console.log(`Total synced: ${records.length} PDFs (downloaded: ${downloadedCount}, skipped valid: ${skippedCount})`);
  console.log("By group:", byGroup);
  console.log(`Total size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Verified %PDF- headers: ${records.length}/${records.length}`);
  console.log(`Wrote: ${SHARED_MATERIALS_PATH}`);
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
