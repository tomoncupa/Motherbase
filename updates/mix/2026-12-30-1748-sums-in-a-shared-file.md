ELEMENT 1.0.15, native work
Changed: the food table, inputs, sums, slots and `toStatus` are in `shared/element.js`; the page takes them from there by the same names.
Why: HOME and the native Main Menu need today's plan without opening ELEMENT.
Know: change a sum there, not in the page. The page still writes `mix.plan`, which nothing in the suite reads now.
