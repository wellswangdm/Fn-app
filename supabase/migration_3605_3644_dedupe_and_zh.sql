-- ─────────────────────────────────────────────────────────────────────────────
-- 3605 FOREST LAWN + 3644 OCEAN VIEW — duplicates, dashes, and Chinese names
--
-- Run in the Supabase SQL Editor, after the 30 June GPL/PPL migration.
-- Safe to re-run.
--
-- The cremation witness fee showed no Chinese because the translation is
-- keyed on "Professional Service Fees for Cremation Witness" while the item
-- is called "Professional Service Fees of Funeral Director and Staff for
-- Cremation Witness". The key never matched, so the line printed in English.
--
-- Looking for that turned up a bigger version of the same problem, and a
-- mistake of mine in the 30 June file:
--
--   · Six catalogue names use an en dash (–) where the GPL and the
--     translation table use a hyphen (-). "Supervision – Evening Charge" has
--     had a Chinese name all along under "Supervision - Evening Charge" and
--     has never once used it.
--   · Because my check for "on the GPL but missing from the catalogue"
--     compared names exactly, those en-dash items looked missing, and eight of
--     the twelve items I added were duplicates. They are removed here.
--   · One of them hid a real price error: Supervision – Evening Charge is
--     $350 in the catalogue and $595 on the GPL.
--
-- §4's Chinese names are my own translations in the house style of the
-- existing table. They go on quotes a family reads, so they are worth a look
-- before anyone relies on them.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

-- ─── 1. Remove the duplicates added on 30 June ───────────────────────────────
-- Nothing should reference them — they were created days ago and the package
-- contents point at the older rows — but a row that something does reference
-- is deactivated instead of deleted, so no quote loses a line.
create temp table dupes on commit drop as
select id from service_items
 where funeral_home_id in ('3605', '3644')
   and id similar to '(si|ov)0024(03|04|05|06|07|10|11|12)';

update service_items set active = false
 where id in (select id from dupes)
   and (exists (select 1 from package_items pi where pi.service_item_id = service_items.id)
     or exists (select 1 from quote_items  qi where qi.service_item_id = service_items.id));

delete from service_items
 where id in (select id from dupes)
   and not exists (select 1 from package_items pi where pi.service_item_id = service_items.id)
   and not exists (select 1 from quote_items  qi where qi.service_item_id = service_items.id);

-- Eight of the twelve were duplicates. The four that stay are the ones the
-- catalogue genuinely had nothing for: Facilities for Visitation and
-- Supervision of Interment of ashes (si002401/402), and the two Star Gaze
-- frames (si002408/409).

-- ─── 2. One spelling of a dash ───────────────────────────────────────────────
-- The GPL and the translation table both use a plain hyphen. Renaming is safe:
-- packages reference items by id, and a saved quote keeps its own copy of the
-- name it was built with.
update service_items
   set name = replace(name, ' – ', ' - ')
 where funeral_home_id in ('3605', '3644')
   and name like '% – %';

-- ─── 3. The price that the dash was hiding ───────────────────────────────────
update service_items
   set price = 595.00                                    -- was 350
 where funeral_home_id in ('3605', '3644')
   and name = 'Supervision - Evening Charge';

-- ─── 4. Chinese names ────────────────────────────────────────────────────────
-- Keyed on the English name, shared by every home that uses that name.
insert into item_name_translations (item_name, name_zh) values
  -- the one that sent us looking
  ('Professional Service Fees of Funeral Director and Staff for Cremation Witness', '專業及職員服務-見證火化服務'),
  ('Limited Funeral Director and Staff Services',        '專業及職員服務-簡化服務'),

  -- Facilities & supervision
  ('Additional Charge - Use of Facilities - Holidays',   '非辦公時間服務費'),
  ('Supervision for Visitation - Additional Days',       '瞻仰儀容-加日'),
  ('Supervision of Interment of ashes',                  '骨灰安放監督'),
  ('Evening Visitation for 2 Hours',                     '瞻仰儀容-晚間兩小時'),

  -- Transportation
  ('Additional Hours - Transportation',                  '車輛服務-超時費'),

  -- Family support options
  ('Plan Support Option (Select 1)',                     '項目（可選）'),
  ('Plan Support Options (Select 2)',                    '項目（可選）'),
  ('Cremation Plan Support Option (Select 1)',           '項目（可選）'),
  ('Cremation Plan Support Options (Select 2)',          '項目（可選）'),
  ('Chinese Funeral Custom Items',                       '中式喪禮用品'),
  ('Timeless Touch Fingerprint Selection',               '指紋紀念品'),

  -- Flowers — the table already renders every flower line as 花
  ('Dignity Heritage Burial Flowers',                    '花'),
  ('Dignity Heritage Cremation Flowers',                 '花'),
  ('Dignity Honour Burial Flowers',                      '花'),
  ('Dignity Honour Cremation Flowers',                   '花'),
  ('Dignity Tribute Burial Flowers',                     '花'),

  -- Catering & reception
  ('Catered Receptions I',                               '茶點招待'),
  ('Catered Receptions II',                              '茶點招待'),
  ('Catered Receptions III',                             '茶點招待'),
  ('Dignity Celebrant',                                  '司儀 / 主禮人'),
  ('Audio Visual Equipment Rental',                      '影音設備租用'),

  -- Stationery and printed matter
  ('Medium Memory Book',                                 '簽到簿冊'),
  ('Memory Register Book',                               '簽到簿冊'),
  ('Memorial Cards',                                     '儀式卡片'),
  ('Personalized Service Folders',                       '儀式卡片'),
  ('Large Memory Booklets or Memory Cards (Per 100)',    '儀式卡片'),
  ('Medium Memory Cards or Memory Folders (Per 100)',    '儀式卡片'),
  ('Small Memory Folders or Memory Cards (Per 100)',     '儀式卡片'),
  ('Our Collection Folders or Prayer Cards (Per 100)',   '儀式卡片'),
  ('Premier Design Upgrade (Per 100)',                   '儀式卡片-設計升級'),
  ('Our Collection Thank You Cards (Per 50)',            '感謝卡'),
  ('Personalized Thank You Cards (Per 25)',              '感謝卡'),
  ('Soft Touch Bookmarks (50)',                          '紀念書籤'),

  -- Keepsakes and merchandise
  ('Keepsake Box',                                       '紀念盒'),
  ('Casket Medallions',                                  '棺木紀念章'),
  ('Single Small Medallion Case',                        '紀念章盒'),
  ('Triple Small Medallion Case',                        '紀念章盒'),
  ('Cremation Jewellery Bundle',                         '紀念首飾組合'),
  ('Star Gaze Frame 11x14',                              '星空紀念相框'),
  ('Star Gaze Frame 16x20',                              '星空紀念相框'),
  ('Retractable Floor Banner',                           '直立式紀念橫幅'),

  -- Ashes
  ('Scattering of Ashes at Sea',                         '海上撒灰'),
  ('Shipping of Ashes Domestic',                         '骨灰寄運-本地'),
  ('Shipping of Ashes International',                    '骨灰寄運-國際'),
  ('Witness of Ashes Transfer',                          '見證骨灰轉移'),
  ('Staff Services for Urn Committal',                   '骨灰安位職員服務'),
  ('Sheltering of Remains Charge Per Day',               '低溫遺體停放-一日'),

  -- Cash advances
  ('Celebrant - Officiant for Service',                  '司儀 / 主禮人'),
  ('Clergy Honorarium',                                  '神職人員酬金'),
  ('Death Certificate',                                  '死亡證明書'),
  ('Hostess Fee',                                        '接待人員'),
  ('Newspaper Notice',                                   '報章訃告'),
  ('Organist',                                           '風琴師'),
  ('Public Transportation',                              '公共交通'),
  ('Reception Facility Rental',                          '接待場地租用'),
  ('Soloist',                                            '獨唱者')
on conflict (item_name) do update
  set name_zh = excluded.name_zh, updated_at = now();

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — the item this started with.
-- ─────────────────────────────────────────────────────────────────────────────
select si.funeral_home_id as home, si.name, t.name_zh
  from service_items si
  left join item_name_translations t on t.item_name = si.name
 where si.funeral_home_id in ('3605', '3644')
   and si.name ilike '%cremation witness%'
 order by si.funeral_home_id;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — nothing left without Chinese, caskets, urns and jewellery aside
-- (those carry their own product names and are not translated).
-- ─────────────────────────────────────────────────────────────────────────────
select si.name, c.name as category
  from service_items si
  left join service_categories c on c.id = si.category_id
 where si.funeral_home_id = '3644' and si.active
   and coalesce(c.name, '') not in ('Caskets & Containers', 'Urns', 'Jewelry', 'Keepsakes')
   and not exists (select 1 from item_name_translations t where t.item_name = si.name)
 order by c.sort_order, si.name;

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — no two active items share a name in either home.
--
-- One pair is expected and is not mine to settle: "Sterling Silver Oval
-- Pendant" exists twice at the same price, once under Miscellaneous and once
-- under Jewelry. It predates this work. Which category it belongs in is a
-- call for whoever keeps the catalogue, so it is reported, not guessed at.
-- ─────────────────────────────────────────────────────────────────────────────
select funeral_home_id as home, name, count(*) as copies
  from service_items
 where funeral_home_id in ('3605', '3644') and active
 group by funeral_home_id, name
having count(*) > 1
 order by funeral_home_id, name;
