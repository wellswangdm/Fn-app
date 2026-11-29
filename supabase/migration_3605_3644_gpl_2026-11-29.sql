-- ─────────────────────────────────────────────────────────────────────────────
-- 3605 FOREST LAWN + 3644 OCEAN VIEW — GPL price update, 29 Nov 2026
--
-- Run in the Supabase SQL Editor. Safe to re-run.
--
-- Source: the Review screen for 3644 Ocean View, 28 Nov. The two homes share a
-- price list, so every change here is applied to both.
--
-- SCOPE — the screen was captured mid-scroll, so this covers only the nine
-- lines that were fully legible. There was a partial row above "Crematory Fee"
-- and the list continued below "Other Care and Preparation"; neither is
-- touched here. Section 3 prints what both homes now hold so the rest of the
-- list can be checked against the real screen.
--
-- Of those nine, eight already match the interim GPL. The only price that
-- moves is the Crematory Fee, 995 → 1,095. The other eight are restated
-- anyway so this file is the price list itself rather than a diff, and
-- re-running it puts both homes back to these numbers.
--
-- Items are matched BY NAME, not by id, so the file reads as the price list
-- and stays correct whichever home it lands in. A name that matches nothing is
-- reported at the bottom rather than failing silently.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

-- ─── 1. Prices ───────────────────────────────────────────────────────────────
with gpl(name, price) as (values
  ('Crematory Fee',                               1095.00),  -- was 995
  ('Cremation Witnessing Fee',                     695.00),
  ('Estate Fraud Protection',                      145.00),
  ('Registration and Documentation',               495.00),
  ('Premium Venue',                                655.00),
  ('Sheltering of Remains',                        495.00),
  ('Professional Services Fees for Full Service', 4695.00),
  ('Embalming',                                    625.00),
  ('Other Care and Preparation',                   445.00)
)
update service_items si
   set price = gpl.price
  from gpl
 where si.funeral_home_id in ('3605', '3644')
   and lower(si.name) = lower(gpl.name);

-- ─── 2. Anything that did not match ──────────────────────────────────────────
-- "Sheltering of Remains" must not be confused with "Sheltering of Remains
-- Charge Per Day" ($25). The equality match above keeps them apart.
do $$
declare missing text;
begin
  with gpl(name) as (values
    ('Crematory Fee'), ('Cremation Witnessing Fee'), ('Estate Fraud Protection'),
    ('Registration and Documentation'), ('Premium Venue'), ('Sheltering of Remains'),
    ('Professional Services Fees for Full Service'), ('Embalming'),
    ('Other Care and Preparation')
  ), homes(id) as (values ('3605'), ('3644'))
  select string_agg(homes.id || ': ' || gpl.name, E'\n       ' order by homes.id, gpl.name)
    into missing
    from gpl cross join homes
   where not exists (
     select 1 from service_items si
      where si.funeral_home_id = homes.id
        and lower(si.name) = lower(gpl.name));
  if missing is not null then
    raise warning E'These names matched no item and were NOT updated:\n       %', missing;
  else
    raise notice 'All 9 items matched in both homes.';
  end if;
end $$;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Check — what both homes now hold for these nine lines.
--    Compare this against the real screen for the rows the screenshot cut off.
-- ─────────────────────────────────────────────────────────────────────────────
select si.name,
       max(price) filter (where funeral_home_id = '3605') as "3605",
       max(price) filter (where funeral_home_id = '3644') as "3644"
  from service_items si
 where si.funeral_home_id in ('3605', '3644')
   and lower(si.name) in (
     'crematory fee', 'cremation witnessing fee', 'estate fraud protection',
     'registration and documentation', 'premium venue', 'sheltering of remains',
     'professional services fees for full service', 'embalming',
     'other care and preparation')
 group by si.name
 order by si.name;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Packages affected by the Crematory Fee rise.
--
--    The fee sits inside nine packages. A package sells at a fixed
--    total_price, so raising an item it contains does not raise the package —
--    it means the package now includes $100 more at the same price, and the
--    stored package_discount (the savings printed on the quote) is understated
--    by that much.
--
--    Nothing here is changed automatically: whether a package absorbs the $100
--    or passes it on is a pricing decision, not a data fix. This lists what to
--    decide on.
-- ─────────────────────────────────────────────────────────────────────────────
select p.funeral_home_id as home,
       p.name            as package,
       p.total_price,
       p.package_discount                   as stored_savings,
       sum(si.price * pi.quantity)          as items_now_total,
       sum(si.price * pi.quantity)
         - p.total_price                    as actual_savings,
       sum(si.price * pi.quantity)
         - p.total_price - p.package_discount as savings_understated_by
  from packages p
  join package_items pi on pi.package_id = p.id
  join service_items si on si.id = pi.service_item_id
 where p.funeral_home_id in ('3605', '3644')
   and exists (
     select 1 from package_items pi2
       join service_items si2 on si2.id = pi2.service_item_id
      where pi2.package_id = p.id
        and lower(si2.name) = 'crematory fee')
 group by p.funeral_home_id, p.id, p.name, p.total_price, p.package_discount
 order by p.funeral_home_id, p.name;
