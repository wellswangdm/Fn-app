-- ─────────────────────────────────────────────────────────────────────────────
-- 3605 FOREST LAWN + 3644 OCEAN VIEW — the order items appear in a package
--
-- Run in the Supabase SQL Editor. Safe to re-run.
--
-- package_items.sort_order defaults to 0, and the backfill that set it
-- (migration_package_items_sort_order.sql) covered only 3150 and 3730. Every
-- row for these two homes has therefore always been 0, so the order a package
-- unpacked in was whatever Postgres happened to return. It often looked right
-- by luck, which is why it went unnoticed until the 30 June migration added
-- items to three packages and they landed at the end.
--
-- This gives every row an explicit position, taken from the order the GPL and
-- PPL print them in. A package whose contents do not match the list below is
-- reported at the bottom rather than quietly left at 0.
--
-- Items are matched by name, so one list serves both homes.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

with printed(pkg, names) as (values
  -- ── GPL service offerings ──────────────────────────────────────────────────
  ('Full Service', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Estate Fraud Protection','Premium Venue']),
  ('Witness Cremation', array[
    'Professional Service Fees of Funeral Director and Staff for Cremation Witness',
    'Registration and Documentation','Embalming','Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Funeral Vehicle (Hearse)',
    'Estate Fraud Protection','Crematory Fee']),
  ('Service of Remembrance', array[
    'Professional Services Fees for Memorial Service','Registration and Documentation',
    'Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Estate Fraud Protection','Crematory Fee','Premium Venue']),
  ('Graveside Service', array[
    'Professional Services Fees for Graveside Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Estate Fraud Protection']),
  ('Urn Committal Option', array[
    'Professional Services Fees for Urn Committal','Registration and Documentation','Embalming',
    'Other Care and Preparation','Sheltering of Remains','Facilities for Visitation',
    'Supervision of Interment of ashes','Transfer of Remains from Place of Death to Funeral Home',
    'Estate Fraud Protection','Crematory Fee']),
  ('No Service Option', array[   -- 3605 only; removed from 3644
    'Basic Service Fees for No Service Option','Registration and Documentation',
    'Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Estate Fraud Protection',
    'Crematory Fee']),
  ('Dignity Creative Event', array[
    'Professional Services Fees for Gathering Celebrations','Registration and Documentation',
    'Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Estate Fraud Protection','Crematory Fee']),
  ('Disinterment', array[
    'Supervision of Disinterment','Other Care and Preparation','Sheltering of Remains',
    'Service Vehicle']),
  ('Forwarding of Remains', array[
    'Basic Professional Service Fee when Forwarding Remains','Registration and Documentation',
    'Embalming','Other Care and Preparation','Sheltering of Remains','Transfer to or from airport',
    'Transfer of Remains from Place of Death to Funeral Home','Funeral Vehicle (Hearse)',
    'Estate Fraud Protection','Premium Venue']),
  ('Receiving of Remains', array[
    'Basic Professional Service Fees when Receiving Remains','Other Care and Preparation',
    'Sheltering of Remains','Transfer to or from airport','Funeral Vehicle (Hearse)',
    'Estate Fraud Protection','Premium Venue']),

  -- ── PPL packages ───────────────────────────────────────────────────────────
  -- The casket, urn and container are chosen separately and are not rows here.
  -- The stationery stays Remembrance Collection whatever the PPL names.
  ('Dignity Memorial Heritage Funeral Service', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Everlasting Memorial','Estate Fraud Protection',
    'Dignity Heritage Burial Flowers','Premium Venue','Plan Support Option (Select 1)',
    'Catered Receptions III','Remembrance Collection']),
  ('Dignity Memorial Honour Funeral Service', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Everlasting Memorial','Estate Fraud Protection',
    'Dignity Honour Burial Flowers','Premium Venue','Plan Support Option (Select 1)',
    'Catered Receptions II','Remembrance Collection']),
  ('Dignity Memorial Tribute Funeral Service', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Everlasting Memorial','Estate Fraud Protection',
    'Dignity Tribute Burial Flowers','Premium Venue','Plan Support Option (Select 1)',
    'Catered Receptions I','Remembrance Collection']),
  ('Dignity Jade Burial Plan', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Estate Fraud Protection',
    'Dignity Heritage Burial Flowers','Premium Venue','Plan Support Options (Select 2)',
    'Catered Receptions III']),
  ('Dignity Memorial Heritage Cremation Service', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Everlasting Memorial','Estate Fraud Protection',
    'Dignity Heritage Cremation Flowers','Crematory Fee','Premium Venue',
    'Cremation Plan Support Option (Select 1)','Catered Receptions III','Remembrance Collection']),
  ('Dignity Memorial Honour Cremation Service', array[
    'Professional Services Fees for Memorial Service','Registration and Documentation',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Everlasting Memorial','Estate Fraud Protection','Dignity Honour Cremation Flowers',
    'Crematory Fee','Premium Venue','Cremation Plan Support Option (Select 1)',
    'Catered Receptions II','Remembrance Collection']),
  ('Dignity Memorial Tribute Cremation Service', array[
    'Professional Service Fees of Funeral Director and Staff for Cremation Witness',
    'Registration and Documentation','Embalming','Other Care and Preparation','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Funeral Vehicle (Hearse)',
    'Estate Fraud Protection','Crematory Fee','Cremation Plan Support Option (Select 1)']),
  ('Dignity Jade Cremation Plan', array[
    'Professional Services Fees for Full Service','Registration and Documentation','Embalming',
    'Other Care and Preparation','Reception Room','Sheltering of Remains',
    'Transfer of Remains from Place of Death to Funeral Home','Flower Vehicle',
    'Funeral Vehicle (Hearse)','Limousine','Estate Fraud Protection',
    'Dignity Heritage Burial Flowers','Crematory Fee','Premium Venue',
    'Cremation Plan Support Options (Select 2)','Catered Receptions III','Memory Portrait'])
), ord as (
  select printed.pkg, u.name, u.n
    from printed, unnest(printed.names) with ordinality u(name, n)
)
update package_items pi
   set sort_order = ord.n
  from packages p, service_items si, ord
 where pi.package_id = p.id
   and pi.service_item_id = si.id
   and p.funeral_home_id in ('3605', '3644')
   and lower(p.name) = lower(ord.pkg)
   and lower(si.name) = lower(ord.name);

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — anything still unplaced.
--
-- A row left at 0 means the package holds something the printed list above
-- does not, so it would sort to the front. Expect no rows.
-- ─────────────────────────────────────────────────────────────────────────────
select p.funeral_home_id as home, p.name as package, si.name as item, pi.sort_order
  from package_items pi
  join packages p      on p.id = pi.package_id
  join service_items si on si.id = pi.service_item_id
 where p.funeral_home_id in ('3605', '3644')
   and coalesce(pi.sort_order, 0) = 0
 order by p.funeral_home_id, p.name, si.name;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — the order each package will now unpack in, for one home.
-- ─────────────────────────────────────────────────────────────────────────────
select p.name as package, pi.sort_order as pos, si.name as item, si.price
  from package_items pi
  join packages p      on p.id = pi.package_id
  join service_items si on si.id = pi.service_item_id
 where p.funeral_home_id = '3644'
 order by p.pkg_type desc, p.sort_order, p.name, pi.sort_order;
