import { NextResponse } from "next/server";
import type { SyncPayload } from "@/types/sync";
import {
  decryptSyncPayload,
  encryptSyncPayload,
  generateSyncCode,
  hashSyncCode,
  isValidSyncCode,
} from "@/lib/sync-crypto";
import {
  deleteSyncGroupData,
  getSyncUploadMode,
  groupStateExists,
  readEncryptedGroupState,
  writeEncryptedGroupState,
} from "@/lib/sync-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidPayload(value: unknown): value is SyncPayload {
  if (!value || typeof value !== "object") return false;
  const p = value as Partial<SyncPayload>;
  return (
    p.version === 1 &&
    Boolean(p.childName) &&
    Boolean(p.parentPin) &&
    Boolean(p.todayWatchLog) &&
    typeof p.hidden === "object" &&
    typeof p.watched === "object" &&
    typeof p.favorite === "object" &&
    typeof p.materials === "object"
  );
}

function getHeaderCode(request: Request): string | null {
  const raw = request.headers.get("x-sync-code");
  if (!raw || !isValidSyncCode(raw)) return null;
  return raw;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { payload?: unknown };
    if (!isValidPayload(body?.payload)) {
      return NextResponse.json(
        { error: "유효하지 않은 동기화 데이터 형식이에요." },
        { status: 400 }
      );
    }

    let code = "";
    let groupKey = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateSyncCode();
      const key = hashSyncCode(candidate);
      const exists = await groupStateExists(key);
      if (!exists) {
        code = candidate;
        groupKey = key;
        break;
      }
    }

    if (!code || !groupKey) {
      return NextResponse.json(
        { error: "동기화 코드 생성에 실패했어요. 잠시 후 다시 시도해 주세요." },
        { status: 500 }
      );
    }

    const envelope = encryptSyncPayload(code, body.payload, 1);
    await writeEncryptedGroupState(groupKey, envelope);

    return NextResponse.json(
      {
        code,
        revision: 1,
        uploadMode: getSyncUploadMode(),
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    console.error("[sync/state POST]", err);
    return NextResponse.json(
      { error: "동기화 그룹 생성 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const code = getHeaderCode(request);
  if (!code) {
    return NextResponse.json(
      { error: "올바른 8자리 동기화 코드를 입력해 주세요." },
      { status: 400 }
    );
  }

  try {
    const groupKey = hashSyncCode(code);
    const envelope = await readEncryptedGroupState(groupKey);
    if (!envelope) {
      return NextResponse.json(
        { error: "해당 동기화 코드를 찾을 수 없어요. 코드를 다시 확인해 주세요." },
        { status: 404 }
      );
    }

    const { revision, payload } = decryptSyncPayload(code, envelope);
    return NextResponse.json(
      {
        revision,
        payload,
        uploadMode: getSyncUploadMode(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[sync/state GET]", err);
    return NextResponse.json(
      { error: "동기화 데이터를 불러오지 못했어요." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const code = getHeaderCode(request);
  if (!code) {
    return NextResponse.json(
      { error: "올바른 8자리 동기화 코드를 입력해 주세요." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      expectedRevision?: unknown;
      payload?: unknown;
    };
    const expectedRevision =
      typeof body?.expectedRevision === "number" ? body.expectedRevision : -1;
    if (!isValidPayload(body?.payload) || expectedRevision < 0) {
      return NextResponse.json(
        { error: "유효하지 않은 동기화 요청이에요." },
        { status: 400 }
      );
    }

    const groupKey = hashSyncCode(code);
    const currentEnvelope = await readEncryptedGroupState(groupKey);
    if (!currentEnvelope) {
      return NextResponse.json(
        { error: "동기화 그룹이 삭제되었거나 존재하지 않아요." },
        { status: 404 }
      );
    }

    const current = decryptSyncPayload(code, currentEnvelope);
    if (current.revision !== expectedRevision) {
      return NextResponse.json(
        {
          error: "REVISION_CONFLICT",
          revision: current.revision,
          payload: current.payload,
          uploadMode: getSyncUploadMode(),
        },
        {
          status: 409,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const nextRevision = current.revision + 1;
    const nextEnvelope = encryptSyncPayload(code, body.payload, nextRevision);
    await writeEncryptedGroupState(groupKey, nextEnvelope);

    return NextResponse.json(
      {
        revision: nextRevision,
        uploadMode: getSyncUploadMode(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[sync/state PUT]", err);
    return NextResponse.json(
      { error: "동기화 상태 저장 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const code = getHeaderCode(request);
  if (!code) {
    return NextResponse.json(
      { error: "올바른 8자리 동기화 코드를 입력해 주세요." },
      { status: 400 }
    );
  }

  try {
    const groupKey = hashSyncCode(code);
    await deleteSyncGroupData(groupKey);
    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[sync/state DELETE]", err);
    return NextResponse.json(
      { error: "동기화 그룹 삭제 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}
