import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { buildExcel } from "@/lib/excel";

// 대시보드 탭별 데이터를 엑셀로 내려받기.
// RLS가 그대로 적용되므로 로그인한 사용자 권한 안에서만 데이터가 나감.
const SHEETS: Record<string, { view: string; headers: string[]; cols: string[] }> = {
  valuation: {
    view: "v_inventory_valuation",
    headers: ["SKU", "품목명", "재고수량", "단가(원)", "재고금액(원)"],
    cols: ["sku", "product_name", "total_stock", "unit_cost", "inventory_value"],
  },
  dead: {
    view: "v_dead_stock",
    headers: ["SKU", "품목명", "재고수량", "재고금액(원)", "마지막 출고일"],
    cols: ["sku", "product_name", "total_stock", "inventory_value", "last_outbound_date"],
  },
  outbound: {
    view: "v_outbound_summary",
    headers: ["SKU", "품목명", "1일 출고량", "14일 출고량", "30일 출고량"],
    cols: ["sku", "product_name", "out_1d", "out_14d", "out_30d"],
  },
  monthly: {
    view: "v_monthly_outbound",
    headers: ["월", "SKU", "품목명", "출고수량"],
    cols: ["month", "sku", "product_name", "total_out"],
  },
};

export async function GET(req: NextRequest) {
  await requireProfile(); // 로그인 안 했으면 여기서 리다이렉트/차단

  const type = req.nextUrl.searchParams.get("type") || "valuation";
  const sheet = SHEETS[type] ?? SHEETS.valuation;

  const supabase = createClient();
  const { data, error } = await supabase.from(sheet.view).select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data ?? []).map((r: any) => sheet.cols.map((c) => r[c] ?? null));
  const buffer = await buildExcel(type, sheet.headers, rows);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${type}_${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
}
