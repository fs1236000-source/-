"use client";

// Next.js가 처리 못한 치명적 에러를 잡는 최상위 화면.
// 화면이 하얗게 죽는 대신 안내 문구를 보여주고, 서버로 에러를 보고해서
// 관리자(대표)에게 이메일 알림이 가게 함.
import { useEffect } from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    fetch("/api/alert-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: error.message,
        digest: error.digest,
        stack: error.stack,
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <html lang="ko">
      <body className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8">
          <h1 className="text-xl font-bold mb-2">일시적인 오류가 발생했습니다</h1>
          <p className="text-sm text-gray-500 mb-4">
            관리자에게 자동으로 알림이 전송되었습니다. 잠시 후 다시 시도해주세요.
          </p>
          <a href="/dashboard" className="text-sm underline">
            대시보드로 돌아가기
          </a>
        </div>
      </body>
    </html>
  );
}
