import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import DashboardTabs from "./DashboardTabs";

// 재고 대시보드: 재고원가/재고순위, 부진재고, 1·14·30일 출고량, 월별 출고수량
// 한 화면 안에서 탭으로 전환. staff(직원)에게는 원가(금액) 컬럼을 숨김.
export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [valuation, deadStock, outbound, monthly] = await Promise.all([
    supabase.from("v_inventory_valuation").select("*").order("inventory_value", { ascending: false }),
    supabase.from("v_dead_stock").select("*"),
    supabase.from("v_outbound_summary").select("*"),
    supabase.from("v_monthly_outbound").select("*").order("month", { ascending: false }),
  ]);

  const canSeeCost = profile.role === "owner" || profile.role === "manager";

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">재고 대시보드</h1>
          <p className="text-sm text-gray-500">
            {profile.name}님 ({roleLabel(profile.role)})으로 로그인됨
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/inventory"
            className="text-sm bg-gray-900 text-white rounded-lg px-4 py-2"
          >
            입출고 등록
          </a>
          <form action="/api/auth/signout" method="post">
            <button className="text-sm border rounded-lg px-4 py-2">로그아웃</button>
          </form>
        </div>
      </div>

      <DashboardTabs
        canSeeCost={canSeeCost}
        valuation={valuation.data ?? []}
        deadStock={deadStock.data ?? []}
        outbound={outbound.data ?? []}
        monthly={monthly.data ?? []}
      />
    </div>
  );
}

function roleLabel(role: string) {
  if (role === "owner") return "대표";
  if (role === "manager") return "팀장";
  return "직원";
}
