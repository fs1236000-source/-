import "./globals.css";
import VersionFooter from "@/components/VersionFooter";

export const metadata = {
  title: "재고관리",
  description: "내부 직원용 재고관리 시스템",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
        <div className="flex-1">{children}</div>
        <VersionFooter />
      </body>
    </html>
  );
}
