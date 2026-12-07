# Niche urn pictures

One file per row in `cemetery.niche_urns`, named after the urn. The table
already stores the path, so a picture appears as soon as its file is
committed here, and a row whose file is missing simply shows no picture —
nothing breaks while the set is incomplete.

The name is the urn's name in lower case with every run of non-letters and
non-digits turned into a single hyphen, and `&` read as "and". The exact
list is in migration_cemetery_niche_urns.sql under `image_url`.

Same arrangement as `public/caskets/`.
