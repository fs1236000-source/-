// 무료 업타임 모니터링(예: UptimeRobot, cron-job.org)이 주기적으로 호출해서
// 앱이 살아있는지 확인하는 용도. 실패(비정상 응답)가 반복되면 모니터링
// 서비스가 이메일/문자로 알려줌 (README의 "에러 알림" 절 참고)
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, time: new Date().toISOString() });
}
