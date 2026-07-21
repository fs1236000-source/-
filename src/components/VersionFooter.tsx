// 화면 하단 버전 표기. 배포된 버전이 헷갈리지 않게 항상 보이도록 함.
export default function VersionFooter() {
  const version = process.env.NEXT_PUBLIC_APP_VERSION || "0.0.0";
  return (
    <footer className="text-center text-xs text-gray-400 py-4">
      <a href="/changelog" className="underline">
        v{version} 업데이트 로그
      </a>
    </footer>
  );
}
