import {
  Anchor,
  Castle,
  CircleDot,
  Compass,
  Crosshair,
  Crown,
  Flag,
  Flame,
  Hexagon,
  Landmark,
  MapPin,
  Mountain,
  Shield,
  Ship,
  Skull,
  Sparkles,
  Star,
  Swords,
  Tent,
  Trees,
  type LucideIcon,
} from 'lucide-react';

export type IconCategory = 'Markers' | 'Settlements' | 'Terrain & Hazards';

export interface BuiltInIconDef {
  key: string;
  label: string;
  category: IconCategory;
  component: LucideIcon;
}

export const BUILT_IN_ICONS: BuiltInIconDef[] = [
  // Markers & Nodes
  { key: 'node', label: 'Node', category: 'Markers', component: Compass },
  { key: 'waypoint', label: 'Waypoint', category: 'Markers', component: Crosshair },
  { key: 'pin', label: 'Pin', category: 'Markers', component: MapPin },
  { key: 'ley-hex', label: 'Arcane Hex', category: 'Markers', component: Hexagon },
  { key: 'arcane', label: 'Portal', category: 'Markers', component: Sparkles },
  { key: 'flag', label: 'Banner', category: 'Markers', component: Flag },

  // Settlements
  { key: 'capital', label: 'Capital', category: 'Settlements', component: Star },
  { key: 'crown', label: 'Royal Seat', category: 'Settlements', component: Crown },
  { key: 'town', label: 'Town', category: 'Settlements', component: CircleDot },
  { key: 'fortress', label: 'Fortress', category: 'Settlements', component: Castle },
  { key: 'temple', label: 'Landmark', category: 'Settlements', component: Landmark },
  { key: 'port', label: 'Port', category: 'Settlements', component: Anchor },
  { key: 'shield', label: 'Garrison', category: 'Settlements', component: Shield },

  // Terrain & Hazards
  { key: 'swords', label: 'Battle', category: 'Terrain & Hazards', component: Swords },
  { key: 'skull', label: 'Hazard', category: 'Terrain & Hazards', component: Skull },
  { key: 'mountain', label: 'Peak', category: 'Terrain & Hazards', component: Mountain },
  { key: 'forest', label: 'Woodland', category: 'Terrain & Hazards', component: Trees },
  { key: 'campfire', label: 'Camp', category: 'Terrain & Hazards', component: Flame },
  { key: 'camp', label: 'Encampment', category: 'Terrain & Hazards', component: Tent },
  { key: 'ship', label: 'Fleet', category: 'Terrain & Hazards', component: Ship },
];

export const BUILT_IN_ICON_MAP = new Map<string, BuiltInIconDef>(
  BUILT_IN_ICONS.map((icon) => [icon.key, icon]),
);

const LEGACY_ALIASES: Record<string, string> = {
  'sun-gear': 'node',
  'crossed-swords': 'swords',
  portal: 'arcane',
  sigil: 'ley-hex',
  ruin: 'temple',
  obelisk: 'temple',
  crystal: 'arcane',
  lighthouse: 'waypoint',
  village: 'town',
  tower: 'fortress',
  dragon: 'skull',
  dungeon: 'skull',
  mine: 'mountain',
};

export function resolveBuiltInIcon(key: string): BuiltInIconDef {
  const mappedKey = LEGACY_ALIASES[key] ?? key;
  return BUILT_IN_ICON_MAP.get(mappedKey) ?? BUILT_IN_ICONS[0]!;
}
