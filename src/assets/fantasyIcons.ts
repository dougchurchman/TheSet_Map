export type IconCategory =
  | 'Arcane & Nodes'
  | 'Settlements'
  | 'Landmarks & Hazards';

export interface BuiltInIconDef {
  key: string;
  label: string;
  category: IconCategory;
  /** Raw SVG elements authored for a 0 0 24 24 viewBox using currentColor */
  svgMarkup: string;
}

export const BUILT_IN_ICONS: BuiltInIconDef[] = [
  // Arcane & Nodes
  {
    key: 'sun-gear',
    label: 'Pact Node',
    category: 'Arcane & Nodes',
    svgMarkup:
      '<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    key: 'crystal',
    label: 'Ley Crystal',
    category: 'Arcane & Nodes',
    svgMarkup:
      '<path d="M12 2.5L17.5 8.5L15 21.5H9L6.5 8.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 2.5V21.5M6.5 8.5H17.5" stroke="currentColor" stroke-width="1.4"/>',
  },
  {
    key: 'obelisk',
    label: 'Obelisk',
    category: 'Arcane & Nodes',
    svgMarkup:
      '<path d="M12 2.5L15.5 7L16.5 21H7.5L8.5 7Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M5.5 21h13M10.5 11.5h3M10.5 15h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    key: 'portal',
    label: 'Rift Portal',
    category: 'Arcane & Nodes',
    svgMarkup:
      '<ellipse cx="12" cy="12" rx="5.5" ry="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 6c2 2 2 4 0 6s-2 4 0 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  },
  {
    key: 'sigil',
    label: 'Arcane Sigil',
    category: 'Arcane & Nodes',
    svgMarkup:
      '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="12,4 19,16.5 5,16.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12.5" r="1.6" fill="currentColor"/>',
  },
  {
    key: 'lighthouse',
    label: 'Beacon',
    category: 'Arcane & Nodes',
    svgMarkup:
      '<path d="M9.5 21L10.5 9h3L14.5 21Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 9h6l-1.2-3.5h-3.6Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 21h10M4 7.5l3 1M20 7.5l-3 1M12 2.5v1.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },

  // Settlements
  {
    key: 'capital',
    label: 'Capital',
    category: 'Settlements',
    svgMarkup:
      '<polygon points="12,3 14.7,8.7 21,9.5 16.4,13.9 17.6,20.2 12,17.2 6.4,20.2 7.6,13.9 3,9.5 9.3,8.7" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
  },
  {
    key: 'crown',
    label: 'Royal Seat',
    category: 'Settlements',
    svgMarkup:
      '<path d="M3.5 17.5L5 8l4.5 4L12 6l2.5 6L19 8l1.5 9.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M4.5 20h15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    key: 'town',
    label: 'Walled Town',
    category: 'Settlements',
    svgMarkup:
      '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  },
  {
    key: 'village',
    label: 'Village',
    category: 'Settlements',
    svgMarkup:
      '<path d="M4 11.5L12 5l8 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 10.5V19.5h11V10.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="10.2" y="14" width="3.6" height="5.5" fill="currentColor"/>',
  },
  {
    key: 'fortress',
    label: 'Fortress',
    category: 'Settlements',
    svgMarkup:
      '<path d="M5 20V8h3v3h2.5V8h3v3H16V8h3v12Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.2 20v-4.5a1.8 1.8 0 0 1 3.6 0V20" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  },
  {
    key: 'tower',
    label: 'Watchtower',
    category: 'Settlements',
    svgMarkup:
      '<path d="M8 4h2v2.5h4V4h2v4l-1.2 1.5V20H9.2V9.5L8 8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 20h11M11 13h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    key: 'port',
    label: 'Harbor Port',
    category: 'Settlements',
    svgMarkup:
      '<circle cx="12" cy="6" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8.2V20M8 11h8M5.5 14.5a6.5 6.5 0 0 0 13 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    key: 'temple',
    label: 'Temple',
    category: 'Settlements',
    svgMarkup:
      '<path d="M3.5 9.5L12 4l8.5 5.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 9.5V18M10 9.5V18M14 9.5V18M17.5 9.5V18M4 19.5h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },

  // Landmarks & Hazards
  {
    key: 'crossed-swords',
    label: 'Battle Site',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M4.5 19.5L18.5 5.5M15.5 5.5h3v3M5 15l4 4M19.5 19.5L5.5 5.5M8.5 5.5h-3v3M19 15l-4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    key: 'ruin',
    label: 'Ancient Ruin',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M5 19V9l3 1.5V19M10.5 19V6l3.5 2v11M16 19v-7l3 1.5V19M3.5 19.5h17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    key: 'skull',
    label: 'Hazard',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M6.5 11.5a5.5 5.5 0 1 1 11 0c0 2.1-1.1 3.7-2.2 4.6V19H8.7v-2.9c-1.1-.9-2.2-2.5-2.2-4.6Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9.8" cy="11.5" r="1.2" fill="currentColor"/><circle cx="14.2" cy="11.5" r="1.2" fill="currentColor"/><path d="M10.8 19v-2.2M13.2 19v-2.2" stroke="currentColor" stroke-width="1.5"/>',
  },
  {
    key: 'dragon',
    label: 'Wyrm Lair',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M4.5 17.5C6 12 10 8.5 15.5 7l2-3 1.5 3.5 2 1-3 3c.5 3-1 6-4 7.5-3 1.5-6.5.5-9.5-1.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="15" cy="9.8" r="1" fill="currentColor"/>',
  },
  {
    key: 'dungeon',
    label: 'Dungeon',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M4 20V11a8 8 0 0 1 16 0v9Z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 20v-7a3.5 3.5 0 0 1 7 0v7" fill="currentColor" opacity="0.85"/>',
  },
  {
    key: 'campfire',
    label: 'Camp',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M12 4.5c2 3 4 5 4 7.5a4 4 0 0 1-8 0c0-2.5 2-4.5 4-7.5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.5l14-3M5 16.5l14 3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    key: 'mine',
    label: 'Mine',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M5 7c4-3 10-3 14 0M12 5v14M7 19l10-10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    key: 'mountain',
    label: 'Peak',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M3 19L9.5 7l4 6.5 2.5-3.5L21 19Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  },
  {
    key: 'forest',
    label: 'Woodland',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M12 3.5L6.5 11.5h3.2L5.5 17h13l-4.2-5.5h3.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 17v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    key: 'ship',
    label: 'Vessel',
    category: 'Landmarks & Hazards',
    svgMarkup:
      '<path d="M12 4v10M12 5l6 7h-6M4.5 15.5h15l-2 4h-11Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  },
];

export const BUILT_IN_ICON_MAP = new Map(
  BUILT_IN_ICONS.map((icon) => [icon.key, icon]),
);
