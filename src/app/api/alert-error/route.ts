import { NextRequest, NextResponse } from "next/server";
import { sendErrorAlert } from "@/lib/alert";

// 화면(브라우저)에서 잡힌 치명적 에러를 서버로 전달받아 이메일 알림 발송
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  await sendErrorAlert(
    body.message || "알 수 없는 오류",
    `발생 위치: ${body.digest || "unknown"}\n\n${body.stack || ""}`
  );
  return NextResponse.json({ ok: true });
}
