# A type scale from one base and one ratio

Pick one base size and one ratio, then multiply. Hand-picked sizes drift. The idea comes from Tim Brown's modular scale piece in A List Apart, and the body-size and line-length numbers come from Matthew Butterick's Practical Typography (see CREDITS.md).

## Inputs

- **Base.** Body text on screens between 15 and 25 px (Butterick). Dense tools sit near 14 to 15 px, reading pages near 17 to 19 px.
- **Ratio.** 1.2 (minor third) for compact UI, 1.25 (major third) for general products, 1.333 for editorial pages. One ratio per product.
- **Line height.** 1.2 to 1.45 times the size. Headings sit at the low end, long reading text at the high end.
- **Line length.** 45 to 90 characters including spaces. Check with the alphabet test: two to three lowercase alphabets across the column.

## Steps from a 16px base at ratio 1.25

| Token | Calculation | Size |
|---|---|---|
| --text-xs | 16 / 1.25 / 1.25 | 10.2, round to 11 |
| --text-sm | 16 / 1.25 | 12.8, round to 13 |
| --text-base | 16 | 16 |
| --text-lg | 16 x 1.25 | 20 |
| --text-xl | 16 x 1.25 x 1.25 | 25 |
| --text-2xl | x 1.25 | 31 |
| --text-3xl | x 1.25 | 39 |

Round to whole pixels once, and keep the rounded values. Six sizes cover most products. If a design uses ten, it has no scale.

