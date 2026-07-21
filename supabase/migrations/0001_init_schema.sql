-- =========================================================
-- 0001_init_schema.sql
-- 재고관리 시스템 기본 테이블 생성
-- 타임존: Asia/Seoul 기준 운영 (날짜 계산은 앱/쿼리에서 처리)
-- 통화: 원 단위 정수(integer)로 저장 (소수점 없음)
-- =========================================================

create extension if not exists pgcrypto; -- gen_random_uuid() 사용

-- ---------------------------------------------------------
-- brands: 브랜드/법인. 지금은 1개만 쓰지만 나중에 여러 브랜드가
-- 붙을 걸 대비해서 처음부터 분리해둠. 모든 데이터는 brand_id로 격리됨.
-- ---------------------------------------------------------
create table brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) default auth.uid(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------
-- profiles: auth.users 1:1 확장 테이블. 역할/브랜드 소속 저장.
-- role: owner(대표) / manager(팀장) / staff(직원)
-- ---------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  brand_id uuid not null references brands(id),
  name text not null,
  role text not null check (role in ('owner', 'manager', 'staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) default auth.uid(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------
-- warehouses: 물류창고/3PL. 실제 운영상 상품 재고가 창고별로
-- 나뉘어 관리되는 경우가 많아 처음부터 창고 단위를 둠.
-- 예: "로지(볼드나인)(이천창고)", "지인(이지어드민)(안성창고)"
-- ---------------------------------------------------------
create table warehouses (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references brands(id),
  name text not null,
  company text, -- 물류대행사명 (예: 볼드나인, 이지어드민)
  location text, -- 창고 위치 (예: 이천창고, 안성창고)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) default auth.uid(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------
-- products: 품목 마스터
-- unit_cost: 원가 (원, 정수)
-- safety_stock: 안전재고 기준 수량 (이 밑으로 내려가면 경고용, 2차 확장)
-- ---------------------------------------------------------
create table products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references brands(id),
  sku text not null,
  name text not null,
  unit_cost integer not null default 0 check (unit_cost >= 0),
  safety_stock integer not null default 0 check (safety_stock >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) default auth.uid(),
  deleted_at timestamptz
);

-- 브랜드 내에서 SKU 중복 방지 (삭제된 건 제외)
create unique index products_brand_sku_unique
  on products (brand_id, sku)
  where deleted_at is null;

-- ---------------------------------------------------------
-- product_warehouse_stock: 품목 x 창고별 현재 재고 수량
-- inventory_transactions 트리거로 자동 갱신됨 (직접 수정 금지)
-- ---------------------------------------------------------
create table product_warehouse_stock (
  product_id uuid not null references products(id),
  warehouse_id uuid not null references warehouses(id),
  current_stock integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (product_id, warehouse_id)
);

-- ---------------------------------------------------------
-- inventory_transactions: 입출고 원장(ledger). 모든 재고 변동의 근거.
-- type: in(입고) / out(출고)
-- ---------------------------------------------------------
create table inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references brands(id),
  product_id uuid not null references products(id),
  warehouse_id uuid not null references warehouses(id),
  type text not null check (type in ('in', 'out')),
  quantity integer not null check (quantity > 0),
  transaction_date date not null default (now() at time zone 'Asia/Seoul')::date,
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) default auth.uid(),
  deleted_at timestamptz
);

create index inventory_transactions_lookup_idx
  on inventory_transactions (brand_id, product_id, transaction_date)
  where deleted_at is null;

-- ---------------------------------------------------------
-- audit_logs: 감사로그. 누가/언제/뭘/어디서(IP,기기) 바꿨는지 기록.
-- 앱에서 직접 insert하지 않고 트리거로만 채워짐 (0003 파일 참고).
-- ---------------------------------------------------------
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_id uuid not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now(),
  ip_address text,
  user_agent text,
  old_data jsonb,
  new_data jsonb
);

create index audit_logs_record_idx on audit_logs (table_name, record_id);

-- ---------------------------------------------------------
-- app_versions: 업데이트 로그 (화면 하단 버전 표기 페이지용)
-- ---------------------------------------------------------
create table app_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  released_at date not null default (now() at time zone 'Asia/Seoul')::date,
  summary text not null,
  created_at timestamptz not null default now()
);

insert into app_versions (version, summary) values
  ('0.1.0', '최초 배포: 로그인, 재고 대시보드, 입출고 등록 화면');
