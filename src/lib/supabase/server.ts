// 서버 컴포넌트/라우트 핸들러에서 쓰는 Supabase 클라이언트
// 로그인 세션(쿠키)을 읽어서 RLS가 "로그인한 사용자" 기준으로 동작하게 함
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // 서버 컴포넌트에서 호출되면 무시 (미들웨어가 세션 갱신 처리)
          }
        },
      },
    }
  );
}
