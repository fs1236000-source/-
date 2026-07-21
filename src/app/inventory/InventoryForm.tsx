"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Option = { id: string; name: string; sku?: string };

export default function InventoryForm({
  products,
  warehouses,
}: {
  products: Option[];
  warehouses: Option[];
}) {
  const router = useRouter();
  const supabase = createClient();

  const [productId, setProductId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [type, setType] = useState<"in" | "out">("out");
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const { error } = await supabase.from("inventory_transactions").insert({
      product_id: productId,
      warehouse_id: warehouseId,
      type,
      quantity: Number(quantity),
      transaction_date: date,
      memo: memo || null,
      // brand_id, created_by는 DB 기본값(auth_brand_id(), auth.uid())으로 자동 채워짐
    });

    if (error) {
      setMessage({ type: "error", text: `등록 실패: ${error.message}` });
      setSaving(false);
      return;
    }

    setMessage({ type: "ok", text: "등록되었습니다." });
    setQuantity("");
    setMemo("");
    setSaving(false);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-5 space-y-4">
      {message && (
        <div
          className={`text-sm rounded p-2 ${
            message.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setType("in")}
          className={`rounded-lg py-3 text-sm font-medium border ${
            type === "in" ? "bg-blue-600 text-white border-blue-600" : "text-gray-600"
          }`}
        >
          입고
        </button>
        <button
          type="button"
          onClick={() => setType("out")}
          className={`rounded-lg py-3 text-sm font-medium border ${
            type === "out" ? "bg-orange-600 text-white border-orange-600" : "text-gray-600"
          }`}
        >
          출고
        </button>
      </div>

      <div>
        <label className="block text-sm mb-1">품목</label>
        <select
          required
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">선택하세요</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku ? `[${p.sku}] ` : ""}
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm mb-1">창고</label>
        <select
          required
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">선택하세요</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm mb-1">수량</label>
          <input
            type="number"
            min={1}
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">일자</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm mb-1">메모 (선택)</label>
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-gray-900 text-white rounded-lg py-3 text-sm font-medium disabled:opacity-50"
      >
        {saving ? "등록 중..." : "등록"}
      </button>
    </form>
  );
}
