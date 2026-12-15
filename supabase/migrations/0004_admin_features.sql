-- Kusina Pickle Club: admin features (phase 4).
-- Adds admin notes on bookings, an Open Play cover image and the SECURITY DEFINER
-- RPCs the admin area uses for decisions that must be conflict-checked.
-- Run after 0003. Not re-runnable. Storage rules need no change: 0003 already lets
-- admins write to the court-photos bucket.

set search_path = public, extensions;

alter table public.bookings
  add column admin_note text check (length(admin_note) <= 500),
  add column decided_at timestamptz,
  add column decided_by uuid references public.profiles (id) on delete set null;

alter table public.open_plays add column image_url text;

create function public.assert_admin()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- True when [p_start, p_end) on a court clashes with an active booking, block or
-- Open Play. The ignore_* ids let an edit skip the row it is changing.
create function public.court_slot_taken(
  p_court_id uuid,
  p_start timestamptz,
  p_end timestamptz,
  p_ignore_booking uuid default null,
  p_ignore_open_play uuid default null
)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.bookings b
    where b.court_id = p_court_id and b.status in ('pending', 'approved')
      and b.id is distinct from p_ignore_booking
      and tstzrange(b.start_time, b.end_time, '[)') && tstzrange(p_start, p_end, '[)')
  ) or exists (
    select 1 from public.court_blocks k
    where k.court_id = p_court_id
      and tstzrange(k.start_time, k.end_time, '[)') && tstzrange(p_start, p_end, '[)')
  ) or exists (
    select 1 from public.open_plays o
    where o.court_id = p_court_id and o.status <> 'cancelled'
      and o.id is distinct from p_ignore_open_play
      and tstzrange(o.start_time, o.end_time, '[)') && tstzrange(p_start, p_end, '[)')
  );
$$;

create function public.decide_booking(p_booking_id uuid, p_decision text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_b public.bookings;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  perform public.assert_admin();
  if p_decision not in ('approve', 'reject') then
    raise exception 'invalid_decision';
  end if;
  if p_decision = 'reject' and v_note is null then
    raise exception 'note_required';
  end if;

  select * into v_b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'not_found';
  end if;
  if v_b.status <> 'pending' then
    raise exception 'not_pending';
  end if;

  -- Same per-court lock book_court takes, so a decision cannot race a new booking.
  perform 1 from public.courts where id = v_b.court_id for update;

  if p_decision = 'approve'
     and public.court_slot_taken(v_b.court_id, v_b.start_time, v_b.end_time, v_b.id) then
    raise exception 'slot_unavailable';
  end if;

  update public.bookings
  set status = case p_decision when 'approve' then 'approved' else 'rejected' end,
      admin_note = v_note,
      decided_at = now(),
      decided_by = (select auth.uid())
  where id = p_booking_id;
end;
$$;

create function public.create_court_block(p_court_id uuid, p_start timestamptz, p_end timestamptz, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform public.assert_admin();
  if p_end <= p_start then
    raise exception 'invalid_range';
  end if;
  perform 1 from public.courts where id = p_court_id for update;
  if not found then
    raise exception 'court_unavailable';
  end if;
  if public.court_slot_taken(p_court_id, p_start, p_end) then
    raise exception 'block_conflict';
  end if;
  insert into public.court_blocks (court_id, start_time, end_time, reason, created_by)
  values (p_court_id, p_start, p_end, nullif(trim(coalesce(p_reason, '')), ''), (select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;

create function public.delete_court_block(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  delete from public.court_blocks where id = p_id;
end;
$$;

create function public.save_open_play(
  p_id uuid,
  p_court_id uuid,
  p_title text,
  p_start timestamptz,
  p_end timestamptz,
  p_max_players integer,
  p_fee numeric,
  p_image_url text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_title text := trim(coalesce(p_title, ''));
  v_joined integer;
begin
  perform public.assert_admin();
  if p_end <= p_start then
    raise exception 'invalid_range';
  end if;
  if p_max_players is null or p_max_players < 1 then
    raise exception 'invalid_capacity';
  end if;
  if p_fee is null or p_fee < 0 then
    raise exception 'invalid_fee';
  end if;
  if v_title = '' then
    raise exception 'invalid_title';
  end if;

  perform 1 from public.courts where id = p_court_id for update;
  if not found then
    raise exception 'court_unavailable';
  end if;
  if public.court_slot_taken(p_court_id, p_start, p_end, null, p_id) then
    raise exception 'slot_unavailable';
  end if;

  if p_id is null then
    insert into public.open_plays (court_id, title, start_time, end_time, max_players, fee, image_url)
    values (p_court_id, v_title, p_start, p_end, p_max_players, p_fee, p_image_url)
    returning id into v_id;
  else
    perform 1 from public.open_plays where id = p_id for update;
    if not found then
      raise exception 'not_found';
    end if;
    select coalesce(sum(slots_reserved), 0) into v_joined
    from public.open_play_entries where open_play_id = p_id and status = 'joined';
    if p_max_players < v_joined then
      raise exception 'capacity_below_joined';
    end if;
    update public.open_plays
    set court_id = p_court_id, title = v_title, start_time = p_start, end_time = p_end,
        max_players = p_max_players, fee = p_fee, image_url = coalesce(p_image_url, image_url)
    where id = p_id;
  end if;
  return v_id;
end;
$$;

create function public.cancel_open_play(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  perform 1 from public.open_plays where id = p_id for update;
  if not found then
    raise exception 'not_found';
  end if;
  update public.open_plays set status = 'cancelled' where id = p_id;
  update public.open_play_entries set status = 'cancelled' where open_play_id = p_id and status = 'joined';
end;
$$;

create function public.delete_court(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  perform 1 from public.courts where id = p_id for update;
  if not found then
    raise exception 'not_found';
  end if;
  if exists (
       select 1 from public.bookings
       where court_id = p_id and status in ('pending', 'approved') and end_time > now())
     or exists (
       select 1 from public.open_plays
       where court_id = p_id and status <> 'cancelled' and end_time > now()) then
    raise exception 'court_in_use';
  end if;
  begin
    delete from public.courts where id = p_id;
  exception when foreign_key_violation then
    raise exception 'court_in_use';
  end;
end;
$$;

-- The first photo in the list is the cover; sync_court_cover keeps courts.image_url in step.
create function public.set_court_photo_order(p_court_id uuid, p_photo_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  perform public.assert_admin();
  perform 1 from public.courts where id = p_court_id for update;
  if not found then
    raise exception 'not_found';
  end if;

  select count(*) into v_total from public.court_photos where court_id = p_court_id;
  if coalesce(cardinality(p_photo_ids), 0) <> v_total
     or (select count(distinct x) from unnest(p_photo_ids) x) <> v_total
     or (select count(*) from public.court_photos
         where court_id = p_court_id and id = any (p_photo_ids)) <> v_total then
    raise exception 'invalid_photos';
  end if;

  update public.court_photos p
  set sort_order = o.pos - 1
  from unnest(p_photo_ids) with ordinality as o(id, pos)
  where p.id = o.id;
end;
$$;

-- New photos go to the end of the court's gallery.
create function public.court_photo_next_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select coalesce(max(sort_order) + 1, 0) into new.sort_order
  from public.court_photos where court_id = new.court_id;
  return new;
end;
$$;

create trigger court_photos_next_order
  before insert on public.court_photos
  for each row execute function public.court_photo_next_order();

create function public.sync_court_cover()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_court uuid := coalesce(new.court_id, old.court_id);
begin
  update public.courts
  set image_url = (
    select url from public.court_photos where court_id = v_court order by sort_order, id limit 1
  )
  where id = v_court;
  return null;
end;
$$;

create trigger court_photos_sync_cover
  after insert or delete or update of sort_order, url on public.court_photos
  for each row execute function public.sync_court_cover();

revoke execute on function
  public.court_photo_next_order(),
  public.sync_court_cover(),
  public.assert_admin(),
  public.court_slot_taken(uuid, timestamptz, timestamptz, uuid, uuid),
  public.decide_booking(uuid, text, text),
  public.create_court_block(uuid, timestamptz, timestamptz, text),
  public.delete_court_block(uuid),
  public.save_open_play(uuid, uuid, text, timestamptz, timestamptz, integer, numeric, text),
  public.cancel_open_play(uuid),
  public.delete_court(uuid),
  public.set_court_photo_order(uuid, uuid[])
from public, anon, authenticated;

grant execute on function
  public.decide_booking(uuid, text, text),
  public.create_court_block(uuid, timestamptz, timestamptz, text),
  public.delete_court_block(uuid),
  public.save_open_play(uuid, uuid, text, timestamptz, timestamptz, integer, numeric, text),
  public.cancel_open_play(uuid),
  public.delete_court(uuid),
  public.set_court_photo_order(uuid, uuid[])
to authenticated;
