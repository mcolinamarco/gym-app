// Miguel's running shoes, newest purchase first.
// Snapshot taken 2026-12-06:
//   name + miles: Strava gear list in the "Training Plan" Google Sheet (Dashboard tab)
//   bought + colour: order emails and store receipts in Gmail
//   photo: the product image from each order email (src/gear/photos/)
// bought: null = no purchase email found; these sit where they appear in the Strava gear order.
// miles: 0 = still in the box.
export const SHOES = [
  { name: 'ASICS Superblast 2', colour: 'Lake Grey / White Sage', bought: '2026-04-27', miles: 0, photo: 'superblast-2-sage' },
  { name: 'ASICS Superblast 2 Ekiden', colour: 'Vital Green / Black', bought: '2026-04-06', miles: 222, photo: 'superblast-2-ekiden-green' },
  { name: 'ASICS Novablast 5 Wide', colour: 'White / Fawn', bought: '2025-08-03', miles: 368, photo: 'novablast-5-wide-cream' },
  { name: 'ASICS Novablast 4', colour: 'White', bought: '2024-12-02', miles: 115, photo: 'novablast-4-white' },
  { name: 'ASICS Novablast 4', colour: 'Black', bought: '2024-12-02', miles: 276, photo: 'novablast-4-black' },
  { name: 'Saucony Endorphin Pro 3', colour: 'Prospect Quartz', bought: '2024-05-01', miles: 0, photo: 'endorphin-pro-3' },
  { name: 'Saucony Endorphin Pro 3', colour: 'Prospect Quartz', bought: '2024-04-10', miles: 166, photo: 'endorphin-pro-3' },
  { name: 'Saucony Triumph 21', colour: null, bought: '2024-04-06', miles: 254, photo: 'triumph-21' },
  { name: 'Saucony Endorphin Speed 3', colour: 'Indigo / Black', bought: '2024-02-18', miles: 89, photo: 'endorphin-speed-3' },
  { name: 'ASICS Magic Speed 2', colour: 'Spice Latte / White', bought: '2024-01-29', miles: 107, photo: 'magic-speed-2' },
  { name: 'ASICS Novablast 3', colour: 'Cream / Fawn', bought: '2023-11-27', miles: 298, photo: 'novablast-3-cream' },
  { name: 'ASICS Novablast 3', colour: 'Black / Amber', bought: '2023-11-27', miles: 507, photo: 'novablast-3-black' },
  { name: 'ASICS Novablast 3', colour: 'Glow Yellow / White', bought: '2023-11-22', miles: 155, photo: 'novablast-3-yellow' },
  { name: 'ASICS Novablast 3', colour: 'Glow Yellow / White', bought: '2023-11-09', miles: 443, photo: 'novablast-3-yellow' },
  { name: 'ASICS GT-2000 12', colour: 'Ocean Haze / Foggy Teal', bought: '2023-08-28', miles: 282, photo: 'gt-2000-12' },
  { name: 'ASICS GT-2000 11', colour: 'Black / White', bought: '2023-01-27', miles: 324, photo: 'gt-2000-11' },
  { name: 'ASICS Gel-Nimbus 24', colour: null, bought: null, miles: 219, photo: null },
  { name: 'HOKA Arahi 5', colour: 'Harbor Mist / Aquarelle', bought: '2021-10-24', miles: 318, photo: 'arahi-5' },
  { name: 'HOKA Arahi 5', colour: 'Harbor Mist / Aquarelle', bought: '2021-07-20', miles: 255, photo: 'arahi-5' },
  { name: 'New Balance Minimus 10v1 Trail', colour: null, bought: null, miles: 33, photo: null },
  { name: 'New Balance Fresh Foam Zante Pursuit', colour: null, bought: null, miles: 200, photo: null },
  { name: 'New Balance Fresh Foam 860v9', colour: null, bought: null, miles: 225, photo: null },
];
