-- =========================================================
-- 0004_reporting_views.sql
-- 대시보드에서 쓰는 조회 전용 뷰
-- 뷰는 RLS를 base table 기준으로 그대로 물려받음
-- (security_invoker=on: 뷰를 조회하는 사람 권한으로 다시 체크)
-- =========================================================

-- ---------------------------------------------------------
-- 재고 원가/순위: 품목별 현재 재고금액 = 재고수량 합계 x 단가
-- ---------------------------------------------------------
create view v_inventory_valuation
with (security_invoker = on) as
select
  p.id as product_id,
  p.brand_id,
  p.sku,
  p.name as product_name,
  p.unit_cost,
  coalesce(sum(s.current_stock), 0) as total_stock,
  p.unit_cost * coalesce(sum(s.current_stock), 0) as inventory_value
from products p
left join product_warehouse_stock s on s.product_id = p.id
where p.deleted_at is null
group by p.id, p.brand_id, p.sku, p.name, p.unit_cost
order by inventory_value desc;

-- ---------------------------------------------------------
-- 창고별 재고 상세 (품목 x 창고)
-- ---------------------------------------------------------
create view v_stock_by_warehouse
with (security_invoker = on) as
select
  p.id as product_id,
  p.brand_id,
  p.sku,
  p.name as product_name,
  w.id as warehouse_id,
  w.name as warehouse_name,
  coalesce(s.current_stock, 0) as current_stock
from products p
cross join warehouses w
left join product_warehouse_stock s on s.product_id = p.id and s.warehouse_id = w.id
where p.deleted_at is null and w.deleted_at is null and w.brand_id = p.brand_id;

-- ---------------------------------------------------------
-- 출고량 요약: 최근 1일/14일/30일 출고 수량
-- (Asia/Seoul 기준 오늘 날짜로 계산)
-- ---------------------------------------------------------
create view v_outbound_summary
with (security_invoker = on) as
select
  p.id as product_id,
  p.brand_id,
  p.sku,
  p.name as product_name,
  coalesce(sum(t.quantity) filter (
    where t.transaction_date >= ((now() at time zone 'Asia/Seoul')::date - interval '1 day')
  ), 0)::int as out_1d,
  coalesce(sum(t.quantity) filter (
    where t.transaction_date >= ((now() at time zone 'Asia/Seoul')::date - interval '14 day')
  ), 0)::int as out_14d,
  coalesce(sum(t.quantity) filter (
    where t.transaction_date >= ((now() at time zone 'Asia/Seoul')::date - interval '30 day')
  ), 0)::int as out_30d,
  max(t.transaction_date) filter (where t.type = 'out') as last_outbound_date
from products p
left join inventory_transactions t
  on t.product_id = p.id and t.type = 'out' and t.deleted_at is null
where p.deleted_at is null
group by p.id, p.brand_id, p.sku, p.name;

-- ---------------------------------------------------------
-- 부진 재고: 재고는 있는데 최근 30일간 출고가 없었던 품목
-- ---------------------------------------------------------
create view v_dead_stock
with (security_invoker = on) as
select
  v.product_id,
  v.brand_id,
  v.sku,
  v.product_name,
  v.total_stock,
  v.inventory_value,
  o.last_outbound_date
from v_inventory_valuation v
join v_outbound_summary o on o.product_id = v.product_id
where v.total_stock > 0
  and (o.last_outbound_date is null or o.last_outbound_date < ((now() at time zone 'Asia/Seoul')::date - interval '30 day'))
order by v.inventory_value desc;

-- ---------------------------------------------------------
-- 월별 출고수량: 품목 x 월(YYYY-MM) 별 출고 합계
-- ---------------------------------------------------------
create view v_monthly_outbound
with (security_invoker = on) as
select
  p.id as product_id,
  p.brand_id,
  p.sku,
  p.name as product_name,
  to_char(t.transaction_date, 'YYYY-MM') as month,
  sum(t.quantity)::int as total_out
from products p
join inventory_transactions t
  on t.product_id = p.id and t.type = 'out' and t.deleted_at is null
where p.deleted_at is null
group by p.id, p.brand_id, p.sku, p.name, to_char(t.transaction_date, 'YYYY-MM')
order by month desc;
