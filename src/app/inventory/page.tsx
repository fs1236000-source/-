import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import InventoryForm from "./InventoryForm";

// 입출고 등록 화면. 현장에서 폰으로 쓰는 걸 감안해 폼을 세로로 단순하게 구성.
export default async function InventoryPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [products, warehouses, recentTx] = await Promise.all([
    supabase
      .from("products")
      .select("id, sku, name")
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("warehouses")
      .select("id, name")
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("inventory_transactions")
      .select("id, type, quantity, transaction_date, memo, products(name), warehouses(name)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">입출고 등록</h1>
        <a href="/dashboard" className="text-sm border rounded-lg px-4 py-2">
          대시보드로
        </a>
      </div>

      <InventoryForm
        products={products.data ?? []}
        warehouses={warehouses.data ?? []}
      />

      <div className="mt-8">
        <h2 className="text-sm font-semibold text-gray-500 mb-2">최근 입출고 내역</h2>
        <div className="bg-white rounded-xl shadow divide-y">
          {(recentTx.data ?? []).length === 0 && (
            <p className="text-sm text-gray-400 p-4">등록된 내역이 없습니다.</p>
          )}
          {(recentTx.data ?? []).map((tx: any) => (
            <div key={tx.id} className="p-3 text-sm flex justify-between">
              <div>
                <span
                  className={`inline-block w-10 text-center rounded text-xs font-medium mr-2 ${
                    tx.type === "in" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                  }`}
                >
                  {tx.type === "in" ? "입고" : "출고"}
                </span>
                {tx.products?.name} · {tx.warehouses?.name}
              </div>
              <div className="text-gray-500 whitespace-nowrap ml-2">
                {tx.quantity.toLocaleString("ko-KR")} · {tx.transaction_date}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
