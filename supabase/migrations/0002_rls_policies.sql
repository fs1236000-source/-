-- =========================================================
-- 0002_rls_policies.sql
-- 역할별/브랜드별 데이터 접근 제한 (Row Level Security)
-- 대표(owner) > 팀장(manager) > 직원(staff) 순으로 권한이 넓어짐
-- =========================================================

-- ---------------------------------------------------------
-- 헬퍼 함수: 로그인한 사용자의 brand_id / role 조회
-- security definer로 profiles 테이블을 우회 조회 (RLS 재귀 방지)
-- ---------------------------------------------------------
create or replace function auth_brand_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select brand_id from profiles where id = auth.uid() and deleted_at is null limit 1;
$$;

create or replace function auth_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from profiles where id = auth.uid() and deleted_at is null limit 1;
$$;

-- ---------------------------------------------------------
-- RLS 활성화
-- ---------------------------------------------------------
alter table brands enable row level security;
alter table profiles enable row level security;
alter table warehouses enable row level security;
alter table products enable row level security;
alter table product_warehouse_stock enable row level security;
alter table inventory_transactions enable row level security;
alter table audit_logs enable row level security;
alter table app_versions enable row level security;

-- ---------------------------------------------------------
-- brands: 내 브랜드만 조회, 수정은 owner만
-- ---------------------------------------------------------
create policy brands_select on brands
  for select using (id = auth_brand_id());

create policy brands_update_owner on brands
  for update using (id = auth_brand_id() and auth_role() = 'owner');

-- ---------------------------------------------------------
-- profiles: 내 프로필은 항상 조회 가능, 같은 브랜드는 owner/manager가 조회
-- 역할(role) 변경은 owner만 가능 (앱단에서 강제, DB는 update 허용 범위만 제한)
-- ---------------------------------------------------------
create policy profiles_select_self on profiles
  for select using (id = auth.uid());

create policy profiles_select_same_brand on profiles
  for select using (brand_id = auth_brand_id() and auth_role() in ('owner', 'manager'));

create policy profiles_update_owner on profiles
  for update using (brand_id = auth_brand_id() and auth_role() = 'owner');

-- ---------------------------------------------------------
-- warehouses: 같은 브랜드만 조회, 등록/수정은 owner/manager
-- ---------------------------------------------------------
create policy warehouses_select on warehouses
  for select using (brand_id = auth_brand_id());

create policy warehouses_write on warehouses
  for insert with check (brand_id = auth_brand_id() and auth_role() in ('owner', 'manager'));

create policy warehouses_update on warehouses
  for update using (brand_id = auth_brand_id() and auth_role() in ('owner', 'manager'));

-- ---------------------------------------------------------
-- products: 같은 브랜드만 조회. 등록은 owner/manager.
-- 원가(unit_cost) 컬럼 자체는 DB 레벨에서 직원에게 숨기지 않음
-- (Supabase RLS는 컬럼 단위 제한이 어려움) -> 화면(앱) 레벨에서
-- staff 역할이면 원가를 렌더링하지 않도록 처리함. 컬럼 단위 DB
-- 제한이 꼭 필요하면 2차 확장 때 별도 view + 권한 분리로 강화 가능.
-- ---------------------------------------------------------
create policy products_select on products
  for select using (brand_id = auth_brand_id());

create policy products_write on products
  for insert with check (brand_id = auth_brand_id() and auth_role() in ('owner', 'manager'));

create policy products_update on products
  for update using (brand_id = auth_brand_id() and auth_role() in ('owner', 'manager'));

-- ---------------------------------------------------------
-- product_warehouse_stock: 조회만, 수정은 트리거만 (직접 write 불가)
-- ---------------------------------------------------------
create policy stock_select on product_warehouse_stock
  for select using (
    exists (select 1 from products p where p.id = product_id and p.brand_id = auth_brand_id())
  );

-- ---------------------------------------------------------
-- inventory_transactions: 같은 브랜드는 전원 조회/입력 가능(현장 직원용)
-- 수정(소프트삭제 포함)은 owner/manager만
-- ---------------------------------------------------------
create policy tx_select on inventory_transactions
  for select using (brand_id = auth_brand_id());

create policy tx_insert on inventory_transactions
  for insert with check (brand_id = auth_brand_id());

create policy tx_update on inventory_transactions
  for update using (brand_id = auth_brand_id() and auth_role() in ('owner', 'manager'));

-- ---------------------------------------------------------
-- audit_logs: owner만 조회 가능. insert는 트리거(security definer)만.
-- ---------------------------------------------------------
create policy audit_select_owner on audit_logs
  for select using (auth_role() = 'owner');

-- ---------------------------------------------------------
-- app_versions: 로그인한 사람 전원 조회
-- ---------------------------------------------------------
create policy app_versions_select on app_versions
  for select using (auth.uid() is not null);

-- ---------------------------------------------------------
-- brand_id 자동 채우기: 클라이언트에서 매번 내 brand_id를 안 넣어도
-- 되게 기본값을 auth_brand_id() 함수로 설정 (로그인한 사용자의 소속 브랜드)
-- ---------------------------------------------------------
alter table products alter column brand_id set default auth_brand_id();
alter table warehouses alter column brand_id set default auth_brand_id();
alter table inventory_transactions alter column brand_id set default auth_brand_id();
