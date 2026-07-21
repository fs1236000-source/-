"use client";

// 대시보드 탭 UI. 서버에서 미리 조회해온 데이터(props)를 화면에서
// 탭별로 나눠 보여주기만 함 (여기서 추가 DB 조회 안 함).
import { useState } from "react";

type Row = Record<string, any>;

export default function DashboardTabs({
  canSeeCost,
  valuation,
  deadStock,
  outbound,
  monthly,
}: {
  canSeeCost: boolean;
  valuation: Row[];
  deadStock: Row[];
  outbound: Row[];
  monthly: Row[];
}) {
  const tabs = [
    { key: "valuation", label: "재고원가·순위" },
    { key: "dead", label: "부진재고" },
    { key: "outbound", label: "출고량(1/14/30일)" },
    { key: "monthly", label: "월별 출고수량" },
  ] as const;
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("valuation");

  return (
    <div>
      <div className="flex gap-2 mb-4 border-b overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px ${
              tab === t.key
                ? "border-gray-900 font-semibold"
                : "border-transparent text-gray-500"
            }`}
          >
            {t.label}
          </button>
        ))}
        <a
          href={`/api/export?type=${tab}`}
          className="ml-auto text-sm text-blue-600 self-center whitespace-nowrap px-2"
        >
          엑셀 다운로드
        </a>
      </div>

      {tab === "valuation" && (
        <Table
          rows={valuation}
          columns={[
            { key: "sku", label: "SKU" },
            { key: "product_name", label: "품목명" },
            { key: "total_stock", label: "재고수량" },
            ...(canSeeCost
              ? [
                  { key: "unit_cost", label: "단가(원)" },
                  { key: "inventory_value", label: "재고금액(원)" },
                ]
              : []),
          ]}
        />
      )}

      {tab === "dead" && (
        <div>
          <p className="text-sm text-gray-500 mb-2">
            최근 30일간 출고가 없었던 재고 (부진재고)
          </p>
          <Table
            rows={deadStock}
            columns={[
              { key: "sku", label: "SKU" },
              { key: "product_name", label: "품목명" },
              { key: "total_stock", label: "재고수량" },
              ...(canSeeCost ? [{ key: "inventory_value", label: "재고금액(원)" }] : []),
              { key: "last_outbound_date", label: "마지막 출고일" },
            ]}
          />
        </div>
      )}

      {tab === "outbound" && (
        <Table
          rows={outbound}
          columns={[
            { key: "sku", label: "SKU" },
            { key: "product_name", label: "품목명" },
            { key: "out_1d", label: "1일 출고량" },
            { key: "out_14d", label: "14일 출고량" },
            { key: "out_30d", label: "30일 출고량" },
          ]}
        />
      )}

      {tab === "monthly" && (
        <Table
          rows={monthly}
          columns={[
            { key: "month", label: "월" },
            { key: "sku", label: "SKU" },
            { key: "product_name", label: "품목명" },
            { key: "total_out", label: "출고수량" },
          ]}
        />
      )}
    </div>
  );
}

function Table({
  rows,
  columns,
}: {
  rows: Row[];
  columns: { key: string; label: string }[];
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-gray-400 py-10 text-center">데이터가 없습니다.</p>;
  }
  return (
    <div className="overflow-x-auto bg-white rounded-xl shadow">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-gray-100 text-left">
            {columns.map((c) => (
              <th key={c.key} className="px-4 py-2 font-medium whitespace-nowrap">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              {columns.map((c) => (
                <td key={c.key} className="px-4 py-2 whitespace-nowrap">
                  {formatCell(r[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatCell(v: any) {
  if (v === null || v === undefined) return "-";
  if (typeof v === "number") return v.toLocaleString("ko-KR");
  return String(v);
}
