-- ─────────────────────────────────────────────────────────────────────────────
-- cemetery.niche_urns — urns permitted in Ocean View's glass-fronted niches
--
-- Run in the Supabase SQL Editor. Safe to re-run, and safe to run over the
-- first version of this file.
--
-- This file IS the list. Re-running it adds what is missing, corrects what
-- has changed, and removes anything for this park that is no longer on it —
-- so running it over the first version retires the rows that version got
-- wrong without anyone having to find them:
--
--   · ARIA was one row covering five motifs; it is now five rows, sharing the
--     code UMRC07ODZ and the $495 price.
--   · ESSENCE was one row covering three colours; now three rows, sharing
--     UMRC12ODZ and $1,460.
--   · SANTORI WHITE PEARL was a misspelling of SATORI.
--
-- How many fit is kept as a plain number for each niche size. The first
-- version also stored the source's wording ('1 pair', '2 - 4'); that column
-- is dropped — the number is the whole of what anyone needs.
--
-- image_url points at a file in public/urns/, the same arrangement the casket
-- catalogue uses. The paths are filled in here, so a picture works as soon as
-- the file is committed under that name; a row whose file is not there yet
-- simply shows no picture.
--
-- park_id carries no foreign key: Ocean View Burial Park (0838) is not in
-- cemetery.parks yet — only Victory Memorial Park (6800) is seeded.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists cemetery.niche_urns (
  id              bigint generated always as identity primary key,
  park_id         text    not null default '0838',   -- Ocean View Burial Park
  name            text    not null,
  supplier        text,
  hmis_code       text,
  price           numeric(10,2),
  single_max      int,           -- most that fit a single niche
  oversized_max   int,           -- most that fit an oversized 24" niche
  image_url       text,
  active          boolean not null default true,
  sort_order      int     not null default 0,
  created_at      timestamptz default now(),
  unique (park_id, name)
);

comment on table cemetery.niche_urns is
  'Urns permitted in glass-fronted niches, with how many fit a single and an oversized 24" niche.';

-- Added after the first version; dropped from it.
alter table cemetery.niche_urns add column if not exists image_url text;
alter table cemetery.niche_urns drop column if exists single_fit;
alter table cemetery.niche_urns drop column if exists oversized_fit;

-- Read-only to a signed-in advisor, like every other cemetery catalogue table.
alter table cemetery.niche_urns enable row level security;
drop policy if exists cem_read on cemetery.niche_urns;
create policy cem_read on cemetery.niche_urns
  for select to authenticated using (true);

grant select on cemetery.niche_urns to authenticated;

-- Nothing is revoked from anon here on purpose. This file is re-run whenever
-- the price list changes, and a revoke would quietly switch off the signed-out
-- catalogue at /urns every time. Signed-out access is granted, and can be
-- taken away again, in migration_cemetery_niche_urns_public_read.sql — one
-- file, so there is one place to look when asking who can read this table.

begin;

create temp table niche_urn_list (
  name text, supplier text, hmis_code text, price numeric(10,2),
  single_max int, oversized_max int, image_url text, sort_order int
) on commit drop;

insert into niche_urn_list values
  ('ARIA - Birds - Single',                       'AVANTI',     'UMRC07ODZ',    495.00, 1, 2, '/urns/aria-birds-single.jpg',                       1),
  ('ARIA - Butterfly - Single',                   'AVANTI',     'UMRC07ODZ',    495.00, 1, 2, '/urns/aria-butterfly-single.jpg',                   2),
  ('ARIA - Dolphin - Single',                     'AVANTI',     'UMRC07ODZ',    495.00, 1, 2, '/urns/aria-dolphin-single.jpg',                     3),
  ('ARIA - Rose - Single',                        'AVANTI',     'UMRC07ODZ',    495.00, 1, 2, '/urns/aria-rose-single.jpg',                        4),
  ('ARIA - Tree of Life - Single',                'AVANTI',     'UMRC07ODZ',    495.00, 1, 2, '/urns/aria-tree-of-life-single.jpg',                5),
  ('ANTIQUE WHITE',                               'BATESVILLE', 'UOMBFSBAC',    590.00, 1, 2, '/urns/antique-white.jpg',                           6),
  ('BRIGHT STRIPE BLUE',                          'AFS',        'UMBRFSAPE',    425.00, 1, 2, '/urns/bright-stripe-blue.jpg',                      7),
  ('BRIGHT STRIPE PURPLE',                        'AFS',        'UMBRFSAUP',    425.00, 1, 2, '/urns/bright-stripe-purple.jpg',                    8),
  ('BRIGHT STRIPE RED',                           'AFS',        'UMBRFSARS',    425.00, 1, 2, '/urns/bright-stripe-red.jpg',                       9),
  ('DOVE VASE - Single',                          'AFS',        'UMBRFSABQ',    495.00, 1, 2, '/urns/dove-vase-single.jpg',                       10),
  ('ESSENCE - Blue',                              'AVANTI',     'UMRC12ODZ',   1460.00, 1, 2, '/urns/essence-blue.jpg',                           11),
  ('ESSENCE - Opal',                              'AVANTI',     'UMRC12ODZ',   1460.00, 1, 2, '/urns/essence-opal.jpg',                           12),
  ('ESSENCE - Rose',                              'AVANTI',     'UMRC12ODZ',   1460.00, 1, 2, '/urns/essence-rose.jpg',                           13),
  ('FIDELITY COUPLE - Left & Right',              'BEGIN',      'UMZNFSOII',   3895.00, 1, 1, '/urns/fidelity-couple-left-and-right.jpg',         14),
  ('IVY BOOK - ENGRAVING - ATNEED ONLY',          'MATTHEWS',   'UMCBFSMGT',   1970.00, 1, 4, '/urns/ivy-book-engraving-atneed-only.jpg',         15),
  ('JADE LARGE GREEN (COMPOSITE)',                'AVANTI',     'UORC23ODZ',   2050.00, 1, 2, '/urns/jade-large-green-composite.jpg',             16),
  ('MOONLIGHT BLUE - Single',                     'AFS',        'UMBRFSADP',    460.00, 1, 2, '/urns/moonlight-blue-single.jpg',                  17),
  ('MOTHER OF PEARL - Single',                    'AFS',        'UMBRFSAMP',    595.00, 1, 2, '/urns/mother-of-pearl-single.jpg',                 18),
  ('OMEGA VASE - Single',                         'BEGIN',      'UMCBFSADS',    545.00, 1, 2, '/urns/omega-vase-single.jpg',                      19),
  ('PERSONALIZED - Single - emblem # & position', 'BEGIN',      'UMBZFSZPB',    895.00, 2, 4, '/urns/personalized-single-emblem-and-position.jpg', 20),
  ('PEWTER HEART - Companion - left and right',   'BEGIN',      'UMRC25ODZ',   1500.00, 1, 2, '/urns/pewter-heart-companion-left-and-right.jpg',  21),
  ('ROSES VASE - Single',                         'BEGIN',      'UMCBFSZA7',   2895.00, 1, 2, '/urns/roses-vase-single.jpg',                      22),
  ('SATORI PINK PEARL - Single',                  'AFS',        'UMBRFSASK',    795.00, 1, 2, '/urns/satori-pink-pearl-single.jpg',               23),
  ('SATORI OCEAN PEARL - Single',                 'AFS',        'UMBRFSASO',    795.00, 1, 2, '/urns/satori-ocean-pearl-single.jpg',              24),
  ('SATORI WHITE PEARL - Single',                 'AFS',        'UMBRFSASW',    795.00, 1, 2, '/urns/satori-white-pearl-single.jpg',              25),
  ('SILVER VASE - Single',                        'AFS',        'UMBRFSAFM',    545.00, 1, 2, '/urns/silver-vase-single.jpg',                     26),
  ('SIMPLICITY - Single - emblem LEFT',           'BEGIN',      'UMBZFSPLF',    665.00, 2, 4, '/urns/simplicity-single-emblem-left.jpg',          27),
  ('SIMPLICITY - Single - emblem RIGHT',          'BEGIN',      'UMBZFSPRT',    665.00, 2, 4, '/urns/simplicity-single-emblem-right.jpg',         28),
  ('THE FLIGHT OF DOVES - Left and Right',        'BEGIN',      'UMZNFSZA6',    990.00, 1, 2, '/urns/the-flight-of-doves-left-and-right.jpg',     29),
  ('THE FLIGHT OF DOVES - Left',                  'BEGIN',      'UMZNFSZA4',    595.00, 2, 4, '/urns/the-flight-of-doves-left.jpg',               30),
  ('THE FLIGHT OF DOVES - Right',                 'BEGIN',      'UMZNFSZA5',    595.00, 2, 4, '/urns/the-flight-of-doves-right.jpg',              31),
  ('THE UNISON BIG/SMALL HEART - Double',         'BEGIN',      'UMRC23ODZ',   1500.00, 2, 4, '/urns/the-unison-big-small-heart-double.jpg',      32),
  ('THE UNISON BIG HEART - Single',               'BEGIN',      'UMRC11ODZ',    750.00, 2, 4, '/urns/the-unison-big-heart-single.jpg',            33),
  ('THE UNISON SMALL HEART - Single',             'BEGIN',      'UMRC11ODZ',    750.00, 2, 4, '/urns/the-unison-small-heart-single.jpg',          34),
  ('THE VINE - Double',                           'BEGIN',      'UMZNFSAGE',   1535.00, 1, 2, '/urns/the-vine-double.jpg',                        35),
  ('VERSATILE SINGLE URN CHAMPAGNE',              'BEGIN',      'UMALFSPG0',    795.00, 2, 4, '/urns/versatile-single-urn-champagne.jpg',         36),
  ('VERSATILE SINGLE URN NAVY',                   'BEGIN',      'UMALFSPG3',    795.00, 2, 4, '/urns/versatile-single-urn-navy.jpg',              37),
  ('VERSATILE SINGLE URN WHITE',                  'BEGIN',      'UMALFSPG5',    795.00, 2, 4, '/urns/versatile-single-urn-white.jpg',             38),
  ('VERSATILE SINGLE URN BRONZE',                 'BEGIN',      'UMALFSPGZ',    795.00, 2, 4, '/urns/versatile-single-urn-bronze.jpg',            39),
  ('VERSATILE SINGLE URN CHARCOAL',               'BEGIN',      'UMALFSPG1',    795.00, 2, 4, '/urns/versatile-single-urn-charcoal.jpg',          40),
  ('VERSATILE SINGLE URN PINK',                   'BEGIN',      'UMALFSPG4',    795.00, 2, 4, '/urns/versatile-single-urn-pink.jpg',              41);

insert into cemetery.niche_urns
  (name, supplier, hmis_code, price, single_max, oversized_max, image_url, sort_order)
select name, supplier, hmis_code, price, single_max, oversized_max, image_url, sort_order
  from niche_urn_list
on conflict (park_id, name) do update
  set supplier      = excluded.supplier,
      hmis_code     = excluded.hmis_code,
      price         = excluded.price,
      single_max    = excluded.single_max,
      oversized_max = excluded.oversized_max,
      image_url     = excluded.image_url,
      sort_order    = excluded.sort_order,
      active        = true;

-- Anything for this park that is no longer on the list. This is what retires
-- the first version's combined ARIA and ESSENCE rows and the SANTORI
-- spelling. Nothing references these rows yet, so they are deleted outright.
delete from cemetery.niche_urns u
 where u.park_id = '0838'
   and not exists (select 1 from niche_urn_list l where l.name = u.name);

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — the list as stored, and whether each picture is expected yet.
-- ─────────────────────────────────────────────────────────────────────────────
select sort_order, name, supplier, hmis_code, price,
       single_max as "single", oversized_max as "24in", image_url
  from cemetery.niche_urns
 where park_id = '0838'
 order by sort_order;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — the ARIA and ESSENCE splits, and that SANTORI is gone.
-- ─────────────────────────────────────────────────────────────────────────────
select split_part(name, ' - ', 1) as family, count(*) as rows,
       min(hmis_code) as code, min(price) as price
  from cemetery.niche_urns
 where park_id = '0838' and (name like 'ARIA%' or name like 'ESSENCE%')
 group by 1 order by 1;

select count(*) as santori_rows_should_be_zero
  from cemetery.niche_urns where park_id = '0838' and name ilike 'SANTORI%';

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — one HMIS code still sits on two different urns. Reported, not
-- changed: UMRC11ODZ is on both THE UNISON BIG HEART and THE UNISON SMALL
-- HEART in the supplied list.
-- ─────────────────────────────────────────────────────────────────────────────
select hmis_code, string_agg(name, ' / ' order by name) as on_these
  from cemetery.niche_urns
 where park_id = '0838' and hmis_code is not null
 group by hmis_code having count(*) > 1;
