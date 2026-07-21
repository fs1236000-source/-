-- =========================================================
-- 0003_triggers.sql
-- 1) 입출고 등록/취소 시 재고수량 자동 계산
-- 2) 주요 테이블 변경 시 감사로그(audit_logs) 자동 기록
-- =========================================================

-- ---------------------------------------------------------
-- 재고수량 자동 계산
-- - 입고 등록 -> 해당 창고 재고 +수량
-- - 출고 등록 -> 해당 창고 재고 -수량
-- - 소프트삭제(deleted_at 세팅) -> 반대로 되돌림
-- - 소프트삭제 복구(deleted_at 해제) -> 다시 반영
-- ---------------------------------------------------------
create or replace function apply_stock_delta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  delta integer;
begin
  if TG_OP = 'INSERT' then
    if new.deleted_at is null then
      delta := case when new.type = 'in' then new.quantity else -new.quantity end;
      insert into product_warehouse_stock (product_id, warehouse_id, current_stock, updated_at)
      values (new.product_id, new.warehouse_id, delta, now())
      on conflict (product_id, warehouse_id)
      do update set current_stock = product_warehouse_stock.current_stock + delta, updated_at = now();
    end if;
    return new;
  end if;

  if TG_OP = 'UPDATE' then
    -- 소프트삭제 처리 (null -> not null): 되돌리기
    if old.deleted_at is null and new.deleted_at is not null then
      delta := case when old.type = 'in' then -old.quantity else old.quantity end;
      insert into product_warehouse_stock (product_id, warehouse_id, current_stock, updated_at)
      values (old.product_id, old.warehouse_id, delta, now())
      on conflict (product_id, warehouse_id)
      do update set current_stock = product_warehouse_stock.current_stock + delta, updated_at = now();
    -- 복구 처리 (not null -> null): 다시 반영
    elsif old.deleted_at is not null and new.deleted_at is null then
      delta := case when new.type = 'in' then new.quantity else -new.quantity end;
      insert into product_warehouse_stock (product_id, warehouse_id, current_stock, updated_at)
      values (new.product_id, new.warehouse_id, delta, now())
      on conflict (product_id, warehouse_id)
      do update set current_stock = product_warehouse_stock.current_stock + delta, updated_at = now();
    end if;
    return new;
  end if;

  return null;
end;
$$;

create trigger trg_inventory_tx_stock
  after insert or update on inventory_transactions
  for each row execute function apply_stock_delta();

-- ---------------------------------------------------------
-- 감사로그 자동 기록
-- request.headers 에서 IP/User-Agent 추출 (PostgREST 경유 요청일 때만 존재)
-- 직접 SQL로 마이그레이션 실행 시에는 값이 없을 수 있어 예외처리함
-- ---------------------------------------------------------
create or replace function log_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ip text;
  v_agent text;
  v_headers json;
begin
  begin
    v_headers := current_setting('request.headers', true)::json;
    v_ip := coalesce(v_headers->>'x-forwarded-for', v_headers->>'x-real-ip');
    v_agent := v_headers->>'user-agent';
  exception when others then
    v_ip := null;
    v_agent := null;
  end;

  if TG_OP = 'INSERT' then
    insert into audit_logs (table_name, record_id, action, changed_by, ip_address, user_agent, new_data)
    values (TG_TABLE_NAME, new.id, 'insert', auth.uid(), v_ip, v_agent, to_jsonb(new));
    return new;
  elsif TG_OP = 'UPDATE' then
    insert into audit_logs (table_name, record_id, action, changed_by, ip_address, user_agent, old_data, new_data)
    values (TG_TABLE_NAME, new.id, 'update', auth.uid(), v_ip, v_agent, to_jsonb(old), to_jsonb(new));
    return new;
  elsif TG_OP = 'DELETE' then
    insert into audit_logs (table_name, record_id, action, changed_by, ip_address, user_agent, old_data)
    values (TG_TABLE_NAME, old.id, 'delete', auth.uid(), v_ip, v_agent, to_jsonb(old));
    return old;
  end if;
  return null;
end;
$$;

create trigger trg_audit_products
  after insert or update or delete on products
  for each row execute function log_audit();

create trigger trg_audit_inventory_tx
  after insert or update or delete on inventory_transactions
  for each row execute function log_audit();

create trigger trg_audit_profiles
  after insert or update or delete on profiles
  for each row execute function log_audit();

create trigger trg_audit_warehouses
  after insert or update or delete on warehouses
  for each row execute function log_audit();

-- ---------------------------------------------------------
-- updated_at 자동 갱신 (모든 테이블 공통)
-- ---------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_updated_at_brands before update on brands for each row execute function set_updated_at();
create trigger trg_updated_at_profiles before update on profiles for each row execute function set_updated_at();
create trigger trg_updated_at_warehouses before update on warehouses for each row execute function set_updated_at();
create trigger trg_updated_at_products before update on products for each row execute function set_updated_at();
create trigger trg_updated_at_tx before update on inventory_transactions for each row execute function set_updated_at();
