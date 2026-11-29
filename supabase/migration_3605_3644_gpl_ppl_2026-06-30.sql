-- ─────────────────────────────────────────────────────────────────────────────
-- 3605 FOREST LAWN + 3644 OCEAN VIEW — GPL + PPL effective 30 June 2026
--
-- Run in the Supabase SQL Editor. Safe to re-run.
--
-- Source: the 3644 General Price List and Package Price List PDFs. The two
-- homes share a price list, so everything here is applied to both except the
-- No Service Option removal, which is Ocean View only.
--
-- This supersedes migration_3605_3644_gpl_2026-11-29.sql, which carried only
-- the Crematory Fee change read off a screenshot. That change is included
-- here. Running the older file afterwards would do no harm but no good.
--
-- Two instructions from the advisor that the PDFs do not say:
--   · the collection named inside each package is ignored — every package
--     keeps Remembrance Collection ($395) as its stationery, as it already
--     does. The PPL's Esteemed ($795) and Commemorative ($495) are not used.
--   · Ocean View no longer offers the No Service Option, so it is removed for
--     3644. Forest Lawn keeps it; the GPL still lists it for them.
--
-- Items and packages are matched BY NAME, not by id, so this file reads as the
-- price list itself. Anything that fails to match is reported rather than
-- failing silently.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

-- ─── 1. Prices that changed ──────────────────────────────────────────────────
-- Only five moved. Every other GPL price already matched; they are not
-- restated here because section 7 prints the whole list for checking.
with gpl(name, price) as (values
  ('Professional Services Fees for Memorial Service',                               4695.00),  -- was 4545
  ('Professional Service Fees of Funeral Director and Staff for Cremation Witness', 4695.00),  -- was 4545
  ('Crematory Fee',                                                                 1095.00),  -- was 995
  ('Supervision of Off-Site Venue',                                                  655.00),  -- was 595
  ('Basic Service Fees for No Service Option',                                      2065.00)   -- was 2225; 3605 only, see §6
)
update service_items si
   set price = gpl.price
  from gpl
 where si.funeral_home_id in ('3605', '3644')
   and lower(si.name) = lower(gpl.name);

-- ─── 2. GPL items the catalogue did not have ─────────────────────────────────
-- Twelve lines appear on the GPL with no item behind them, so an advisor could
-- not put them on a quote. 3644's ids mirror 3605's with an "ov" prefix, the
-- convention migration_3644_ocean_view_from_3605.sql established.
insert into service_items (id, funeral_home_id, category_id, name, description, price, is_cash_advance, active, sort_order) values
  ('si002401', '3605', 'c1000000-0000-0000-0000-000000000002', 'Facilities for Visitation',                     'Requires supervision of visitation first day and designated facilities used for visitation.', 595.00, false, true, 401),
  ('si002402', '3605', 'c1000000-0000-0000-0000-000000000002', 'Supervision of Interment of ashes',             NULL,  350.00, false, true, 402),
  ('si002403', '3605', 'c1000000-0000-0000-0000-000000000002', 'Supervision - Evening Charge',                  NULL,  595.00, false, true, 403),
  ('si002404', '3605', 'c1000000-0000-0000-0000-000000000002', 'Supervision for Visitation - Additional Days',  NULL,  350.00, false, true, 404),
  ('si002405', '3605', 'c1000000-0000-0000-0000-000000000002', 'Additional charge - Use of Facilities - Holidays', 'Additional charge for use of facilities and staff on holidays.', 1000.00, false, true, 405),
  ('si002406', '3605', 'c1000000-0000-0000-0000-000000000003', 'Additional Hours - Transportation',             'After 4 hours, limited to 8 hours total usage.', 150.00, false, true, 406),
  ('si002407', '3605', 'c1000000-0000-0000-0000-000000000005', 'Sterling Silver Oval Pendant/POS',              '.925 sterling silver, oval, pendant with thumbprint on a sterling silver, curb style chain with spring ring clasp.', 295.00, false, true, 407),
  ('si002408', '3605', 'c1000000-0000-0000-0000-000000000005', 'Star Gaze Frame 16x20',                         'Custom framed star chart of the night sky from a chosen date and place.', 295.00, false, true, 408),
  ('si002409', '3605', 'c1000000-0000-0000-0000-000000000005', 'Star Gaze Frame 11x14',                         'Custom framed star chart of the night sky from a chosen date and place.', 295.00, false, true, 409),
  ('si002410', '3605', 'c1000000-0000-0000-0000-000000000005', 'Single Small Medallion Case/240489',            NULL,   65.00, false, true, 410),
  ('si002411', '3605', 'c1000000-0000-0000-0000-000000000005', 'Triple Small Medallion Case/240490',            NULL,   95.00, false, true, 411),
  ('si002412', '3605', 'c1000000-0000-0000-0000-000000000006', 'Premier Design Upgrade (100)',                  'Upgrade standard program with additional design elements.', 130.00, false, true, 412)
on conflict (id) do update
  set name = excluded.name, price = excluded.price, category_id = excluded.category_id,
      description = excluded.description, active = true;

insert into service_items (id, funeral_home_id, category_id, name, description, price, is_cash_advance, active, sort_order)
select 'ov' || substr(id, 3), '3644', category_id, name, description, price, is_cash_advance, active, sort_order
  from service_items where id between 'si002401' and 'si002412'
on conflict (id) do update
  set name = excluded.name, price = excluded.price, category_id = excluded.category_id,
      description = excluded.description, active = true;

-- ─── 3. Service offerings that were missing items ────────────────────────────
-- Two of the GPL's offerings had fewer items in the catalogue than the GPL
-- lists them with, so picking the offering built a short quote. Adding these
-- makes every offering's item total equal the TOTAL printed on the GPL —
-- section 7 checks that rather than taking it on trust.
--
--   Witness Cremation     + Embalming, + Funeral Vehicle (Hearse)
--   Urn Committal Option  + Embalming, + Facilities for Visitation,
--                         + Supervision of Interment of ashes
insert into package_items (package_id, service_item_id, quantity)
select p.id, si.id, 1
  from packages p
  join service_items si on si.funeral_home_id = p.funeral_home_id
 where p.funeral_home_id in ('3605', '3644')
   and (
     (p.name = 'Witness Cremation'    and si.name in ('Embalming', 'Funeral Vehicle (Hearse)'))
  or (p.name = 'Urn Committal Option' and si.name in ('Embalming', 'Facilities for Visitation',
                                                      'Supervision of Interment of ashes'))
   )
   and not exists (select 1 from package_items pi
                    where pi.package_id = p.id and pi.service_item_id = si.id);

-- Tribute Cremation was built from an older PPL as an urn-committal package.
-- The new one makes it a witness cremation: the professional fee changes and
-- two items join it. That is the whole of the $1,930 its contents were short.
delete from package_items pi
 using packages p, service_items si
 where pi.package_id = p.id and pi.service_item_id = si.id
   and p.funeral_home_id in ('3605', '3644')
   and p.name = 'Dignity Memorial Tribute Cremation Service'
   and si.name = 'Professional Services Fees for Urn Committal';

insert into package_items (package_id, service_item_id, quantity)
select p.id, si.id, 1
  from packages p
  join service_items si on si.funeral_home_id = p.funeral_home_id
 where p.funeral_home_id in ('3605', '3644')
   and p.name = 'Dignity Memorial Tribute Cremation Service'
   and si.name in ('Professional Service Fees of Funeral Director and Staff for Cremation Witness',
                   'Embalming', 'Funeral Vehicle (Hearse)')
   and not exists (select 1 from package_items pi
                    where pi.package_id = p.id and pi.service_item_id = si.id);

-- ─── 4. Package savings from the PPL ─────────────────────────────────────────
-- Three moved; the other five already matched.
with ppl(name, savings) as (values
  ('Dignity Memorial Heritage Funeral Service',   605.00),
  ('Dignity Memorial Honour Funeral Service',     530.00),  -- was 515
  ('Dignity Memorial Tribute Funeral Service',    495.00),
  ('Dignity Jade Burial Plan',                    575.00),
  ('Dignity Memorial Heritage Cremation Service', 515.00),
  ('Dignity Memorial Honour Cremation Service',   425.00),  -- was 415
  ('Dignity Memorial Tribute Cremation Service',   50.00),
  ('Dignity Jade Cremation Plan',                 485.00)   -- was 460
)
update packages p
   set package_discount = ppl.savings
  from ppl
 where p.funeral_home_id in ('3605', '3644')
   and lower(p.name) = lower(ppl.name);

-- ─── 5. Package prices recomputed from their contents ────────────────────────
-- Every total_price was written at seed time against the April GPL and has
-- been stale since the first price rise: the items inside a package moved, the
-- figure shown for the package did not.
--
-- The PPL settles what the figure means. Its Heritage Funeral totals $20,304
-- all-in; take out the casket ($6,499, chosen separately here) and swap the
-- Esteemed Collection for Remembrance (−$400) and you get $13,405, exactly the
-- sum of that package's items in the catalogue. Its "Package Price with
-- Savings" is then that sum less the savings. So:
--
--     total_price = sum of the package's items − package_discount
--
-- which is also right for the à la carte offerings, where the discount is 0.
update packages p
   set total_price = coalesce(s.items_sum, 0) - coalesce(p.package_discount, 0)
  from (select pi.package_id, sum(si.price * pi.quantity) as items_sum
          from package_items pi
          join service_items si on si.id = pi.service_item_id
         group by pi.package_id) s
 where s.package_id = p.id
   and p.funeral_home_id in ('3605', '3644');

-- ─── 6. Ocean View no longer offers the No Service Option ────────────────────
-- 3644 only. Forest Lawn keeps it, and the GPL still prints it for them.
-- Quotes already built from it keep their own copied line items; this removes
-- it from what an advisor can pick from here on.
delete from package_items
 where package_id in (select id from packages
                       where funeral_home_id = '3644' and name = 'No Service Option');
delete from packages
 where funeral_home_id = '3644' and name = 'No Service Option';
-- The fee that only that offering used.
update service_items
   set active = false
 where funeral_home_id = '3644'
   and name = 'Basic Service Fees for No Service Option';

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Check — every service offering against the TOTAL printed on the GPL.
--    Each row should read "matches". A difference means an item price or a
--    package's contents is still wrong, and says by how much.
-- ─────────────────────────────────────────────────────────────────────────────
with printed(name, total) as (values
  ('Full Service',           9340.00),
  ('Witness Cremation',      9090.00),
  ('Service of Remembrance', 8965.00),
  ('Graveside Service',      8290.00),
  ('Urn Committal Option',   8730.00),
  ('Dignity Creative Event',10810.00),
  ('Disinterment',           4930.00),
  ('Forwarding of Remains',  9195.00),
  ('Receiving of Remains',   7430.00),
  ('No Service Option',      5385.00)   -- 3605 only; removed for 3644
)
select p.funeral_home_id as home, p.name,
       sum(si.price * pi.quantity) as computed,
       printed.total                as gpl_pdf,
       case when sum(si.price * pi.quantity) = printed.total then 'matches'
            else 'OFF BY ' || (sum(si.price * pi.quantity) - printed.total) end as result
  from packages p
  join printed on lower(printed.name) = lower(p.name)
  join package_items pi on pi.package_id = p.id
  join service_items si on si.id = pi.service_item_id
 where p.funeral_home_id in ('3605', '3644')
 group by p.funeral_home_id, p.name, printed.total
 order by p.name, p.funeral_home_id;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Check — the eight PPL packages against the PDF.
--
--    A package here holds everything the PPL lists except the casket or urn
--    and its container, which the family chooses separately, and with the
--    collection left as Remembrance. expected_sum is the PPL's Total Package
--    Price with those taken out; each row should read "matches".
-- ─────────────────────────────────────────────────────────────────────────────
with ppl(name, expected_sum) as (values
  ('Dignity Memorial Heritage Funeral Service',   13405.00),  -- 20,304 − casket 6,499 − (Esteemed→Remembrance 400)
  ('Dignity Memorial Honour Funeral Service',     13005.00),  -- 17,804 − 4,699 − (Commemorative→Remembrance 100)
  ('Dignity Memorial Tribute Funeral Service',    12505.00),  -- 16,604 − 4,099
  ('Dignity Jade Burial Plan',                    12815.00),  -- 19,314 − 6,499
  ('Dignity Memorial Heritage Cremation Service', 14305.00),  -- 17,299 − urn 995 − container 1,599 − 400
  ('Dignity Memorial Honour Cremation Service',   12435.00),  -- 14,180 − 795 − 850 − 100
  ('Dignity Memorial Tribute Cremation Service',   9385.00),  -- 10,830 − 595 − 850
  ('Dignity Jade Cremation Plan',                 14205.00)   -- 16,250 − 995 − 1,050
)
select p.funeral_home_id as home, p.name,
       sum(si.price * pi.quantity) as items_sum,
       ppl.expected_sum,
       p.package_discount as savings,
       p.total_price      as package_price,
       case when sum(si.price * pi.quantity) = ppl.expected_sum then 'matches'
            else 'OFF BY ' || (sum(si.price * pi.quantity) - ppl.expected_sum) end as result
  from packages p
  join ppl on lower(ppl.name) = lower(p.name)
  join package_items pi on pi.package_id = p.id
  join service_items si on si.id = pi.service_item_id
 where p.funeral_home_id in ('3605', '3644')
 group by p.funeral_home_id, p.id, p.name, p.package_discount, p.total_price, ppl.expected_sum
 order by p.name, p.funeral_home_id;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. Check — No Service Option is gone from Ocean View and intact at Forest Lawn.
-- ─────────────────────────────────────────────────────────────────────────────
select funeral_home_id as home, 'package' as kind, name, null::boolean as active
  from packages where name = 'No Service Option' and funeral_home_id in ('3605','3644')
union all
select funeral_home_id, 'item', name, active
  from service_items where name = 'Basic Service Fees for No Service Option'
   and funeral_home_id in ('3605','3644')
 order by home, kind;
