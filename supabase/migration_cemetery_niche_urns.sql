-- ─────────────────────────────────────────────────────────────────────────────
-- cemetery.niche_urns — urns permitted in Ocean View's glass-fronted niches
--
-- Run in the Supabase SQL Editor. Safe to re-run.
--
-- A standalone list: which urns may be placed in a glass-fronted niche, how
-- many fit a single niche and how many fit an oversized 24" niche, with the
-- HMIS code and the each price. Nothing else reads it yet.
--
-- Each row keeps both forms of the fit:
--   · *_fit      the source's own wording — '1', '2', '1 pair', '2 - 4'
--   · *_max      that wording as a number, so it can be compared and filtered
-- A "pair" is one item sold as a left and a right, so 1 pair counts as 1.
-- A range counts as its upper bound.
--
-- park_id carries no foreign key yet: Ocean View Burial Park (0838) is not in
-- cemetery.parks — only Victory Memorial Park (6800) is seeded. Add the key
-- once the other three parks land.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists cemetery.niche_urns (
  id              bigint generated always as identity primary key,
  park_id         text    not null default '0838',   -- Ocean View Burial Park
  name            text    not null,
  supplier        text,
  hmis_code       text,
  price           numeric(10,2),
  single_fit      text,          -- as printed, e.g. '1', '2', '1 pair'
  single_max      int,           -- the same as a number
  oversized_fit   text,          -- as printed, e.g. '2', '2 - 4', '2 pairs'
  oversized_max   int,
  active          boolean not null default true,
  sort_order      int     not null default 0,
  created_at      timestamptz default now(),
  unique (park_id, name)
);

comment on table cemetery.niche_urns is
  'Urns permitted in glass-fronted niches, with how many fit a single and an oversized 24" niche.';

-- Read-only to a signed-in advisor, like every other cemetery catalogue table.
alter table cemetery.niche_urns enable row level security;
drop policy if exists cem_read on cemetery.niche_urns;
create policy cem_read on cemetery.niche_urns
  for select to authenticated using (true);

grant select on cemetery.niche_urns to authenticated;
revoke all on cemetery.niche_urns from anon;

-- ─── The list ────────────────────────────────────────────────────────────────
-- Matched on (park_id, name) so a re-run updates rather than duplicates.
insert into cemetery.niche_urns
  (name, supplier, hmis_code, price, single_fit, single_max, oversized_fit, oversized_max, sort_order)
values
  ('ARIA - Birds, Butterfly, Dolphin, Rose, or Tree of Life - Single', 'AVANTI',     'UMRC07ODZ',  495.00, '1',      1, '2',       2,  1),
  ('ANTIQUE WHITE',                                                   'BATESVILLE', 'UOMBFSBAC',  590.00, '1',      1, '2',       2,  2),
  ('BRIGHT STRIPE BLUE',                                              'AFS',        'UMBRFSAPE',  425.00, '1',      1, '2',       2,  3),
  ('BRIGHT STRIPE PURPLE',                                            'AFS',        'UMBRFSAUP',  425.00, '1',      1, '2',       2,  4),
  ('BRIGHT STRIPE RED',                                               'AFS',        'UMBRFSARS',  425.00, '1',      1, '2',       2,  5),
  ('DOVE VASE - Single',                                              'AFS',        'UMBRFSABQ',  495.00, '1',      1, '2',       2,  6),
  ('ESSENCE - Blue, Opal, Rose',                                      'AVANTI',     'UMRC12ODZ', 1460.00, '1',      1, '2',       2,  7),
  ('FIDELITY COUPLE - Left & Right',                                  'BEGIN',      'UMZNFSOII', 3895.00, '1 pair', 1, '1 pair',  1,  8),
  ('IVY BOOK - ENGRAVING - ATNEED ONLY',                              'MATTHEWS',   'UMCBFSMGT', 1970.00, '1',      1, '2 - 4',   4,  9),
  ('JADE LARGE GREEN (COMPOSITE)',                                    'AVANTI',     'UORC23ODZ', 2050.00, '1',      1, '2',       2, 10),
  ('MOONLIGHT BLUE - Single',                                         'AFS',        'UMBRFSADP',  460.00, '1',      1, '2',       2, 11),
  ('MOTHER OF PEARL - Single',                                        'AFS',        'UMBRFSAMP',  595.00, '1',      1, '2',       2, 12),
  ('OMEGA VASE - Single',                                             'BEGIN',      'UMCBFSADS',  545.00, '1',      1, '2',       2, 13),
  ('PERSONALIZED - Single - emblem # & position',                     'BEGIN',      'UMBZFSZPB',  895.00, '2',      2, '2 - 4',   4, 14),
  ('PEWTER HEART - Companion - left and right',                       'BEGIN',      'UMRC25ODZ', 1500.00, '1 pair', 1, '2 pairs', 2, 15),
  ('ROSES VASE - Single',                                             'BEGIN',      'UMCBFSZA7', 2895.00, '1',      1, '2',       2, 16),
  ('SATORI PINK PEARL - Single',                                      'AFS',        'UMBRFSASK',  795.00, '1',      1, '2',       2, 17),
  ('SATORI OCEAN PEARL - Single',                                     'AFS',        'UMBRFSASO',  795.00, '1',      1, '2',       2, 18),
  ('SANTORI WHITE PEARL - Single',                                    'AFS',        'UMBRFSASW',  795.00, '1',      1, '2',       2, 19),
  ('SILVER VASE - Single',                                            'AFS',        'UMBRFSAFM',  545.00, '1',      1, '2',       2, 20),
  ('SIMPLICITY - Single - emblem LEFT',                               'BEGIN',      'UMBZFSPLF',  665.00, '2',      2, '2 - 4',   4, 21),
  ('SIMPLICITY - Single - emblem RIGHT',                              'BEGIN',      'UMBZFSPRT',  665.00, '2',      2, '2 - 4',   4, 22),
  ('THE FLIGHT OF DOVES - Left and Right',                            'BEGIN',      'UMZNFSZA6',  990.00, '1 pair', 1, '2 pairs', 2, 23),
  ('THE FLIGHT OF DOVES - Left',                                      'BEGIN',      'UMZNFSZA4',  595.00, '2',      2, '2 - 4',   4, 24),
  ('THE FLIGHT OF DOVES - Right',                                     'BEGIN',      'UMZNFSZA5',  595.00, '2',      2, '2 - 4',   4, 25),
  ('THE UNISON BIG/SMALL HEART - Double',                             'BEGIN',      'UMRC23ODZ', 1500.00, '2',      2, '2 - 4',   4, 26),
  ('THE UNISON BIG HEART - Single',                                   'BEGIN',      'UMRC11ODZ',  750.00, '2',      2, '2 - 4',   4, 27),
  ('THE UNISON SMALL HEART - Single',                                 'BEGIN',      'UMRC11ODZ',  750.00, '2',      2, '2 - 4',   4, 28),
  ('THE VINE - Double',                                               'BEGIN',      'UMZNFSAGE', 1535.00, '1',      1, '2',       2, 29),
  ('VERSATILE SINGLE URN CHAMPAGNE',                                  'BEGIN',      'UMALFSPG0',  795.00, '2',      2, '2 - 4',   4, 30),
  ('VERSATILE SINGLE URN NAVY',                                       'BEGIN',      'UMALFSPG3',  795.00, '2',      2, '2 - 4',   4, 31),
  ('VERSATILE SINGLE URN WHITE',                                      'BEGIN',      'UMALFSPG5',  795.00, '2',      2, '2 - 4',   4, 32),
  ('VERSATILE SINGLE URN BRONZE',                                     'BEGIN',      'UMALFSPGZ',  795.00, '2',      2, '2 - 4',   4, 33),
  ('VERSATILE SINGLE URN CHARCOAL',                                   'BEGIN',      'UMALFSPG1',  795.00, '2',      2, '2 - 4',   4, 34),
  ('VERSATILE SINGLE URN PINK',                                       'BEGIN',      'UMALFSPG4',  795.00, '2',      2, '2 - 4',   4, 35)
on conflict (park_id, name) do update
  set supplier      = excluded.supplier,
      hmis_code     = excluded.hmis_code,
      price         = excluded.price,
      single_fit    = excluded.single_fit,
      single_max    = excluded.single_max,
      oversized_fit = excluded.oversized_fit,
      oversized_max = excluded.oversized_max,
      sort_order    = excluded.sort_order,
      active        = true;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — the whole list, as stored.
-- ─────────────────────────────────────────────────────────────────────────────
select sort_order, name, supplier, hmis_code, price,
       single_fit, oversized_fit
  from cemetery.niche_urns
 where park_id = '0838'
 order by sort_order;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — two things in the source worth a second look. Neither is changed
-- here; the list is stored exactly as supplied apart from the spacing noted
-- below.
--
--   1. One HMIS code is on two different urns.
--   2. "SANTORI WHITE PEARL" is spelled differently from the two SATORI
--      pearls beside it, same supplier and same price.
--
-- (The only edit made: the source writes the oversized fit as both '2 - 4'
--  and '2-4' for the same thing; stored as '2 - 4' throughout. oversized_max
--  is the column to compare on.)
-- ─────────────────────────────────────────────────────────────────────────────
select 'duplicate HMIS code' as flag, hmis_code as detail,
       string_agg(name, ' / ' order by name) as rows_affected
  from cemetery.niche_urns
 where park_id = '0838' and hmis_code is not null
 group by hmis_code
having count(*) > 1
union all
select 'spelling', name, supplier || ' · $' || price
  from cemetery.niche_urns
 where park_id = '0838' and name ilike 'SANTORI%';
