// Maps a Shopify order's shipping title to a Honey's Place ship-by code.
// Matching is case-insensitive. Titles are compared after trim + lowercasing.

export function shipCodeFor(order) {
  const title = (order.shipping_lines?.[0]?.title || '').toLowerCase().trim();

  // Expedited / Priority Mail first, so names like "Expedited Priority Mail"
  // send P002 (USPS Priority Mail). Confirmed by Maria at Honey's Place, May 29, 2026.
  if (title.includes('expedited') || title.includes('priority')) {
    return 'P002';
  }

  // Exact matches that are not covered by the contains rules above.
  const exact = {
    standard: 'P009',
    'fedex ground': 'F006',
    pickup: 'PICKUP',
    'local pickup': 'PICKUP'
  };

  if (exact[title]) {
    return exact[title];
  }

  // Free Standard, any other standard title, or a generic "ground" title
  // (not "fedex ground", already returned above) send P009 (USPS Ground Advantage).
  // Confirmed by Lexi at Honey's Place, July 2, 2026.
  if (title.includes('standard') || title.includes('ground')) {
    return 'P009';
  }

  return process.env.HP_DEFAULT_SHIP || 'RTSHOP';
}
