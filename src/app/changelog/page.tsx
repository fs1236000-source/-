import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// 업데이트 로그 페이지. app_versions 테이블에 배포할 때마다 한 줄씩 추가.
export default async function ChangelogPage() {
  await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from("app_versions")
    .select("*")
    .order("released_at", { ascending: false });

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">업데이트 로그</h1>
      <div className="space-y-4">
        {(data ?? []).map((v: any) => (
          <div key={v.id} className="bg-white rounded-xl shadow p-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-semibold">v{v.version}</span>
              <span className="text-gray-400">{v.released_at}</span>
            </div>
            <p className="text-sm text-gray-600">{v.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
