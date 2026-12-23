import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  buildMaterialPathname,
  hashSyncCode,
  isSafeMaterialId,
  isValidSyncCode,
} from "@/lib/sync-crypto";
import { groupStateExists, hasVercelBlobConfig } from "@/lib/sync-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_CONTENT_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25MB

export async function POST(request: Request) {
  if (!hasVercelBlobConfig()) {
    return NextResponse.json(
      { error: "로컬 개발 모드에서는 직접 업로드 엔드포인트를 사용해 주세요." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as HandleUploadBody;

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!clientPayload) {
          throw new Error("동기화 인증 정보가 누락되었어요.");
        }
        const parsed = JSON.parse(clientPayload) as {
          code?: string;
          materialId?: string;
        };
        if (!parsed.code || !isValidSyncCode(parsed.code)) {
          throw new Error("올바르지 않은 동기화 코드예요.");
        }
        if (!parsed.materialId || !isSafeMaterialId(parsed.materialId)) {
          throw new Error("올바르지 않은 학습자료 ID예요.");
        }

        const groupKey = hashSyncCode(parsed.code);
        const exists = await groupStateExists(groupKey);
        if (!exists) {
          throw new Error("존재하지 않는 동기화 그룹이에요.");
        }

        const expectedPathname = buildMaterialPathname(groupKey, parsed.materialId);
        if (pathname !== expectedPathname) {
          throw new Error("허용되지 않은 업로드 경로예요.");
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: false,
          allowOverwrite: true,
        };
      },
      onUploadCompleted: async () => {
        // State metadata is updated by the client after upload completes
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err) {
    console.error("[sync/materials/upload POST]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "학습자료 업로드 토큰 발급에 실패했어요.",
      },
      { status: 400 }
    );
  }
}
