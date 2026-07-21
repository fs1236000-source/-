// 브라우저(클라이언트 컴포넌트)에서 쓰는 Supabase 클라이언트
// anon key만 사용 - 이 파일은 브라우저로 그대로 전송되므로
// service_role 키는 절대 여기에 넣으면 안 됨
"use client";

import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
