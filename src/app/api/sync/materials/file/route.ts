import { NextResponse } from "next/server";
import {
  hashSyncCode,
  isSafeMaterialId,
  isValidSyncCode,
} from "@/lib/sync-crypto";
import {
  deleteMaterialFile,
  getSyncUploadMode,
  groupStateExists,
  readMaterialFile,
  writeLocalDevMaterialFile,
} from "@/lib/sync-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_MIME_SET = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25MB

function extractAuthParams(request: Request): {
  code: string;
  groupKey: string;
  materialId: string;
} | null {
  const code = request.headers.get("x-sync-code");
  const url = new URL(request.url);
  const materialId = url.searchParams.get("materialId");
  if (!code || !isValidSyncCode(code) || !materialId || !isSafeMaterialId(materialId)) {
    return null;
  }
  return {
    code,
    groupKey: hashSyncCode(code),
    materialId,
  };
}

export async function GET(request: Request) {
  const params = extractAuthParams(request);
  if (!params) {
    return NextResponse.json(
      { error: "유효하지 않은 요청이에요." },
      { status: 400 }
    );
  }

  try {
    const exists = await groupStateExists(params.groupKey);
    if (!exists) {
      return NextResponse.json(
        { error: "동기화 그룹을 찾을 수 없어요." },
        { status: 404 }
      );
    }

    const file = await readMaterialFile(params.groupKey, params.materialId);
    if (!file) {
      return NextResponse.json(
        { error: "동기화된 학습자료 파일을 찾을 수 없어요." },
        { status: 404 }
      );
    }

    const body: BodyInit = Buffer.isBuffer(file.stream)
      ? new Uint8Array(file.stream)
      : file.stream;

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[sync/materials/file GET]", err);
    return NextResponse.json(
      { error: "학습자료 다운로드 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  if (getSyncUploadMode() !== "local") {
    return NextResponse.json(
      { error: "프로덕션 환경에서는 클라이언트 Blob 직접 업로드를 사용해 주세요." },
      { status: 400 }
    );
  }

  const params = extractAuthParams(request);
  if (!params) {
    return NextResponse.json(
      { error: "유효하지 않은 요청이에요." },
      { status: 400 }
    );
  }

  try {
    const exists = await groupStateExists(params.groupKey);
    if (!exists) {
      return NextResponse.json(
        { error: "동기화 그룹을 찾을 수 없어요." },
        { status: 404 }
      );
    }

    const contentType =
      (request.headers.get("content-type") || "application/octet-stream")
        .split(";")[0]
        .trim()
        .toLowerCase();
    if (!ALLOWED_MIME_SET.has(contentType)) {
      return NextResponse.json(
        { error: "지원하지 않는 파일 형식이에요." },
        { status: 400 }
      );
    }

    const arrayBuffer = await request.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "파일 크기는 1B 이상 25MB 이하여야 해요." },
        { status: 400 }
      );
    }

    const pathname = await writeLocalDevMaterialFile(
      params.groupKey,
      params.materialId,
      Buffer.from(arrayBuffer),
      contentType
    );

    return NextResponse.json(
      { pathname },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[sync/materials/file PUT]", err);
    return NextResponse.json(
      { error: "로컬 개발 동기화 파일 저장 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const params = extractAuthParams(request);
  if (!params) {
    return NextResponse.json(
      { error: "유효하지 않은 요청이에요." },
      { status: 400 }
    );
  }

  try {
    await deleteMaterialFile(params.groupKey, params.materialId);
    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[sync/materials/file DELETE]", err);
    return NextResponse.json(
      { error: "동기화 파일 삭제 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}
