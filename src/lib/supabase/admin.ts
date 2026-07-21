// service_role 키를 쓰는 관리자용 클라이언트.
// *** 서버 전용 *** - API 라우트/서버 함수에서만 import 할 것.
// 절대 클라이언트 컴포넌트("use client")에서 import 하면 안 됨.
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다 (서버 환경변수 확인)");
  }
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
