import { createId, type MapProject } from './schema';

function svgToDataUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

function buildDemoBaseSvg(shattered: boolean): string {
  const southernCoast = shattered
    ? 'M 1030 740 Q 1120 710 1165 775 Q 1190 835 1230 890 Q 1150 930 1180 1005 Q 1110 1045 1045 995 Q 1000 940 1045 865 Q 995 805 1030 740 Z'
    : 'M 1015 735 Q 1110 715 1175 765 Q 1235 820 1240 895 Q 1205 975 1175 1030 Q 1095 1065 1035 1005 Q 970 940 995 855 Q 975 785 1015 735 Z';

  const shatterRift = shattered
    ? `<path d="M 1085 785 Q 1140 815 1155 865 Q 1105 895 1065 855 Z" fill="#6D807C" stroke="#536662" stroke-width="2" />
       <circle cx="1115" cy="835" r="34" fill="#5D716D" opacity="0.55" />`
    : `<ellipse cx="1125" cy="842" rx="46" ry="30" fill="#6E827D" stroke="#536662" stroke-width="2" />`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1120" viewBox="0 0 2000 1120">
  <defs>
    <radialGradient id="oceanGlow" cx="52%" cy="48%" r="65%">
      <stop offset="0%" stop-color="#7F928C" />
      <stop offset="100%" stop-color="#5E716D" />
    </radialGradient>
  </defs>
  <rect width="2000" height="1120" fill="url(#oceanGlow)" />

  <!-- Subtle bathymetry rings -->
  <g fill="#8DA098" opacity="0.34">
    <ellipse cx="1115" cy="545" rx="420" ry="430" />
    <ellipse cx="445" cy="675" rx="225" ry="205" />
    <ellipse cx="775" cy="275" rx="140" ry="95" />
  </g>
  <g fill="#9EB0A6" opacity="0.38">
    <ellipse cx="1115" cy="545" rx="365" ry="375" />
    <ellipse cx="445" cy="675" rx="175" ry="155" />
    <ellipse cx="775" cy="275" rx="105" ry="68" />
  </g>

  <!-- Western Archipelago -->
  <path d="M 290 615 Q 345 555 430 570 Q 495 540 535 595 Q 570 645 525 710 Q 560 765 490 795 Q 415 825 360 770 Q 290 775 265 710 Q 245 655 290 615 Z"
        fill="#DCCBA5" stroke="#5B6B65" stroke-width="3" />
  <path d="M 555 745 Q 585 735 595 765 Q 580 790 552 778 Z" fill="#DCCBA5" stroke="#5B6B65" stroke-width="2.5" />
  <path d="M 330 820 Q 375 812 385 842 Q 355 868 320 848 Z" fill="#DCCBA5" stroke="#5B6B65" stroke-width="2.5" />

  <!-- Northern Crown Isle -->
  <path d="M 850 115 Q 925 82 1005 110 Q 1095 92 1175 130 Q 1235 162 1195 205 Q 1125 225 1045 202 Q 960 225 895 195 Q 825 182 850 115 Z"
        fill="#D6D9B8" stroke="#5B6B65" stroke-width="3" />

  <!-- West Isle -->
  <path d="M 700 245 Q 765 215 835 245 Q 860 295 815 330 Q 745 342 695 305 Q 675 275 700 245 Z"
        fill="#C9D8B8" stroke="#5B6B65" stroke-width="3" />

  <!-- Main Heartland Continent -->
  <path d="M 915 295 Q 1005 220 1135 235 Q 1245 205 1315 265 Q 1375 355 1345 480 Q 1375 585 1335 675 Q 1285 745 1230 785 Q 1165 745 1085 755 Q 1015 785 925 765 Q 845 735 815 655 Q 785 570 835 485 Q 815 385 915 295 Z"
        fill="#DDD6B8" stroke="#5B6B65" stroke-width="3.2" />

  <!-- Southern Peninsula -->
  <path d="${southernCoast}" fill="#D6DDB5" stroke="#5B6B65" stroke-width="3" />

  <!-- Inland Sea / Shattered Bay -->
  ${shatterRift}

  <!-- Natural Rivers -->
  <g fill="none" stroke="#587D8C" stroke-width="2.4" stroke-linecap="round" opacity="0.78">
    <path d="M 1030 290 Q 1055 370 1015 445 Q 985 510 920 535" />
    <path d="M 1140 265 Q 1175 340 1230 390 Q 1275 430 1335 445" />
    <path d="M 1110 470 Q 1095 575 1135 660 Q 1150 715 1125 815" />
    <path d="M 945 645 Q 890 670 840 660" />
  </g>
</svg>`;
}

export function createDemoProject(): MapProject {
  const projectId = createId();

  const era1Id = createId();
  const era2Id = createId();
  const era3Id = createId();

  const baseEra1Id = createId();
  const baseShatteredId = createId();

  const layerRegionsEra1Id = createId();
  const layerRegionsLaterId = createId();
  const layerPathsId = createId();
  const layerNetworkId = createId();
  const layerLabelsId = createId();
  const layerSecretsId = createId();

  // Six hexagon tower icons
  const towerNorthId = createId();
  const towerNorthEastId = createId();
  const towerSouthEastId = createId();
  const towerSouthId = createId();
  const towerSouthWestId = createId();
  const towerNorthWestId = createId();

  const battleIconId = createId();
  const pactHexId = createId();
  const portalWestId = createId();
  const portalEastId = createId();
  const faultLineId = createId();

  return {
    schemaVersion: 1,
    id: projectId,
    name: 'The Six-Tower Pact (Demo Atlas)',
    updatedAt: new Date().toISOString(),
    canvas: {
      width: 2000,
      height: 1120,
      backgroundColor: '#677B76',
      defaultBaseMapAssetId: baseEra1Id,
    },
    scale: {
      pixelsPerUnit: 0.38,
      unit: 'mi',
      showScaleBar: true,
    },
    grid: {
      type: 'none',
      cellSizeUnits: 200,
      color: '#2F261A',
      opacity: 0.2,
    },
    eras: [
      {
        id: era1Id,
        name: 'Age of the Six Towers',
        subtitle: 'Years 1 – 412',
        order: 0,
        baseMapAssetId: null,
      },
      {
        id: era2Id,
        name: 'The Shattering',
        subtitle: 'Years 413 – 489',
        order: 1,
        baseMapAssetId: baseShatteredId,
      },
      {
        id: era3Id,
        name: 'Present Day',
        subtitle: 'Year 620',
        order: 2,
        baseMapAssetId: baseShatteredId,
      },
    ],
    layers: [
      {
        id: layerRegionsEra1Id,
        name: 'First Pact Realms',
        order: 0,
        visible: true,
        locked: false,
        opacity: 0.9,
        dmOnly: false,
        eraSpan: { mode: 'range', startEraId: era1Id, endEraId: era1Id },
      },
      {
        id: layerRegionsLaterId,
        name: 'Post-Shattering Kingdoms',
        order: 1,
        visible: true,
        locked: false,
        opacity: 0.9,
        dmOnly: false,
        eraSpan: { mode: 'range', startEraId: era2Id, endEraId: null },
      },
      {
        id: layerPathsId,
        name: 'Highways & Sea Lanes',
        order: 2,
        visible: true,
        locked: false,
        opacity: 0.95,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerNetworkId,
        name: 'Six-Tower Pact Network',
        order: 3,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerLabelsId,
        name: 'Atlas Typography',
        order: 4,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerSecretsId,
        name: 'DM Secrets — Ley Faults',
        order: 5,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: true,
        eraSpan: { mode: 'timeless' },
      },
    ],
    features: [
      // Era 1 Regions
      {
        id: createId(),
        layerId: layerRegionsEra1Id,
        name: 'Aurelian Crownlands',
        notes: 'United northern heartland before the Shattering.',
        tags: ['kingdom', 'pact'],
        type: 'region',
        points: [
          { x: 915, y: 295 },
          { x: 1135, y: 235 },
          { x: 1295, y: 265 },
          { x: 1320, y: 470 },
          { x: 1110, y: 495 },
          { x: 870, y: 490 },
          { x: 835, y: 390 },
        ],
        fillColor: '#E8A889',
        fillOpacity: 0.45,
        strokeColor: '#6F3B27',
        strokeWidth: 2,
        strokeStyle: 'solid',
        showLabel: true,
        labelFontSize: 34,
        labelColor: '#231A11',
      },
      {
        id: createId(),
        layerId: layerRegionsEra1Id,
        name: 'Verdant Marches',
        notes: 'Southern federation guarding the inland sea.',
        tags: ['kingdom'],
        type: 'region',
        points: [
          { x: 855, y: 495 },
          { x: 1110, y: 495 },
          { x: 1315, y: 525 },
          { x: 1235, y: 765 },
          { x: 1030, y: 765 },
          { x: 835, y: 710 },
          { x: 805, y: 585 },
        ],
        fillColor: '#A8C39A',
        fillOpacity: 0.42,
        strokeColor: '#3F5C3B',
        strokeWidth: 2,
        strokeStyle: 'solid',
        showLabel: true,
        labelFontSize: 32,
        labelColor: '#231A11',
      },

      // Era 2-3 Shifted Regions
      {
        id: createId(),
        layerId: layerRegionsLaterId,
        name: 'Free City of Kest',
        notes: 'Seceded northern province following the civil war.',
        tags: ['city-state'],
        type: 'region',
        points: [
          { x: 910, y: 295 },
          { x: 1140, y: 235 },
          { x: 1155, y: 410 },
          { x: 960, y: 430 },
          { x: 855, y: 375 },
        ],
        fillColor: '#E5A888',
        fillOpacity: 0.46,
        strokeColor: '#7A3B28',
        strokeWidth: 2,
        strokeStyle: 'solid',
        showLabel: true,
        labelFontSize: 30,
        labelColor: '#231A11',
      },
      {
        id: createId(),
        layerId: layerRegionsLaterId,
        name: 'Eastern Reach',
        notes: 'Merchant league controlling the eastern coast.',
        tags: ['league'],
        type: 'region',
        points: [
          { x: 1145, y: 245 },
          { x: 1315, y: 270 },
          { x: 1345, y: 515 },
          { x: 1210, y: 530 },
          { x: 1155, y: 410 },
        ],
        fillColor: '#8FC8AE',
        fillOpacity: 0.44,
        strokeColor: '#2A5B4E',
        strokeWidth: 2,
        strokeStyle: 'solid',
        showLabel: true,
        labelFontSize: 28,
        labelColor: '#231A11',
      },
      {
        id: createId(),
        layerId: layerRegionsLaterId,
        name: 'Shattered Baronies',
        notes: 'Fragmented frontier bordering the sunken caldera.',
        tags: ['baronies'],
        type: 'region',
        points: [
          { x: 840, y: 495 },
          { x: 1190, y: 515 },
          { x: 1315, y: 560 },
          { x: 1230, y: 765 },
          { x: 1005, y: 765 },
          { x: 825, y: 695 },
        ],
        fillColor: '#DFC77A',
        fillOpacity: 0.42,
        strokeColor: '#745B22',
        strokeWidth: 2,
        strokeStyle: 'dashed',
        showLabel: true,
        labelFontSize: 30,
        labelColor: '#231A11',
      },

      // Curved roads & sea lanes
      {
        id: createId(),
        layerId: layerPathsId,
        name: 'Old Pilgrim Road',
        tags: ['road'],
        type: 'path',
        points: [
          { x: 960, y: 375 },
          { x: 1055, y: 455 },
          { x: 1135, y: 555 },
          { x: 1140, y: 665 },
        ],
        smooth: true,
        strokeColor: '#7D4E2D',
        strokeWidth: 3,
        lineStyle: 'dashed',
      },
      {
        id: createId(),
        layerId: layerPathsId,
        name: 'Western Sea Route',
        tags: ['sea-lane'],
        type: 'path',
        points: [
          { x: 485, y: 650 },
          { x: 645, y: 625 },
          { x: 810, y: 610 },
          { x: 935, y: 615 },
        ],
        smooth: true,
        strokeColor: '#DCE5DD',
        strokeWidth: 2.5,
        lineStyle: 'dotted',
      },

      // Six Hexagon Tower Icons
      {
        id: towerNorthId,
        layerId: layerNetworkId,
        name: 'North Crown Spire',
        notes: 'Drag this icon to watch connected edges and distances update live.',
        tags: ['tower', 'pact'],
        type: 'icon',
        x: 1135,
        y: 230,
        iconKey: 'sun-gear',
        size: 36,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: towerNorthEastId,
        layerId: layerNetworkId,
        name: 'Eastwatch Spire',
        tags: ['tower', 'pact'],
        type: 'icon',
        x: 1320,
        y: 380,
        iconKey: 'sun-gear',
        size: 36,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: towerSouthEastId,
        layerId: layerNetworkId,
        name: 'Suncoast Spire',
        tags: ['tower', 'pact'],
        type: 'icon',
        x: 1315,
        y: 625,
        iconKey: 'sun-gear',
        size: 36,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: towerSouthId,
        layerId: layerNetworkId,
        name: 'Caldera Anchor',
        tags: ['tower', 'pact'],
        type: 'icon',
        x: 1125,
        y: 830,
        iconKey: 'sun-gear',
        size: 36,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: towerSouthWestId,
        layerId: layerNetworkId,
        name: 'Westgate Spire',
        tags: ['tower', 'pact'],
        type: 'icon',
        x: 940,
        y: 625,
        iconKey: 'sun-gear',
        size: 36,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: towerNorthWestId,
        layerId: layerNetworkId,
        name: 'Highhearth Spire',
        tags: ['tower', 'pact'],
        type: 'icon',
        x: 945,
        y: 380,
        iconKey: 'sun-gear',
        size: 36,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },

      // Battle icon with per-feature Era Override (appears Eras 2-3 only)
      {
        id: battleIconId,
        layerId: layerNetworkId,
        name: 'Siege of Ashfield',
        notes: 'Appears from The Shattering onward via per-Feature Era Override.',
        tags: ['battle'],
        eraSpanOverride: { mode: 'range', startEraId: era2Id, endEraId: null },
        type: 'icon',
        x: 1135,
        y: 525,
        iconKey: 'crossed-swords',
        size: 34,
        pinStyle: 'badge',
        color: '#8E3728',
        fillColor: '#FAF4E4',
        showLabel: true,
        labelOffsetY: 30,
      },

      // Closed straight-line hexagon bound to the 6 tower icons
      {
        id: pactHexId,
        layerId: layerNetworkId,
        name: 'Hexagon of the Six Towers',
        notes: 'Bound directly to the six spire icons; distances recalculate live when any tower moves.',
        tags: ['ley-network', 'geometry'],
        type: 'straight-line',
        nodes: [
          { kind: 'icon', iconId: towerNorthId },
          { kind: 'icon', iconId: towerNorthEastId },
          { kind: 'icon', iconId: towerSouthEastId },
          { kind: 'icon', iconId: towerSouthId },
          { kind: 'icon', iconId: towerSouthWestId },
          { kind: 'icon', iconId: towerNorthWestId },
        ],
        closed: true,
        strokeColor: '#231A11',
        strokeWidth: 3,
        lineStyle: 'dashed',
        arrowEnd: false,
        showDistances: true,
        distanceLabelSize: 16,
      },

      // Standalone Curved & Straight Labels
      {
        id: createId(),
        layerId: layerLabelsId,
        name: 'Western Archipelago',
        tags: ['region-label'],
        type: 'label',
        x: 410,
        y: 695,
        text: 'Salyan Isles',
        fontSize: 34,
        fontFamily: 'display',
        color: '#231A11',
        haloColor: '#EDE2C8',
        letterSpacing: 3,
        rotation: -6,
        curveAmount: 18,
      },
      {
        id: createId(),
        layerId: layerLabelsId,
        name: 'Northern Crown',
        tags: ['region-label'],
        type: 'label',
        x: 1025,
        y: 165,
        text: 'Kest',
        fontSize: 36,
        fontFamily: 'display',
        color: '#231A11',
        haloColor: '#EDE2C8',
        letterSpacing: 4,
        rotation: 0,
        curveAmount: 0,
      },
      {
        id: createId(),
        layerId: layerLabelsId,
        name: 'Sea Label',
        tags: ['sea'],
        type: 'label',
        x: 640,
        y: 485,
        text: 'Sea of Quiet Tides',
        fontSize: 28,
        fontFamily: 'italic',
        color: '#1E2D2A',
        haloColor: '#9DB0AA',
        letterSpacing: 4,
        rotation: -14,
        curveAmount: -22,
      },

      // DM-Only Secrets Layer
      {
        id: portalWestId,
        layerId: layerSecretsId,
        name: 'Sunken Rift Gate',
        notes: 'DM Secret: Underwater planar anchor active since Year 1.',
        tags: ['secret', 'portal'],
        type: 'icon',
        x: 430,
        y: 675,
        iconKey: 'portal',
        size: 32,
        pinStyle: 'shield',
        color: '#FCF9F2',
        fillColor: '#6D3B7A',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: portalEastId,
        layerId: layerSecretsId,
        name: 'Under-Caldera Sanctum',
        notes: 'DM Secret: True source of the Shattering.',
        tags: ['secret', 'dungeon'],
        type: 'icon',
        x: 1125,
        y: 830,
        iconKey: 'sigil',
        size: 32,
        pinStyle: 'shield',
        color: '#FCF9F2',
        fillColor: '#6D3B7A',
        showLabel: true,
        labelOffsetY: 30,
      },
      {
        id: faultLineId,
        layerId: layerSecretsId,
        name: 'Hidden Planar Conduit',
        notes: 'DM Secret: Direct teleportation conduit linking the Rift Gate and Sanctum.',
        tags: ['secret', 'ley'],
        type: 'straight-line',
        nodes: [
          { kind: 'icon', iconId: portalWestId },
          { kind: 'icon', iconId: portalEastId },
        ],
        closed: false,
        strokeColor: '#7C3E8C',
        strokeWidth: 3.5,
        lineStyle: 'glow',
        arrowEnd: true,
        showDistances: true,
        distanceLabelSize: 16,
      },
    ],
    assets: {
      [baseEra1Id]: {
        id: baseEra1Id,
        kind: 'base-map',
        name: 'Heartland Coastline (Era 1)',
        mimeType: 'image/svg+xml',
        dataUrl: svgToDataUrl(buildDemoBaseSvg(false)),
        width: 2000,
        height: 1120,
      },
      [baseShatteredId]: {
        id: baseShatteredId,
        kind: 'base-map',
        name: 'Shattered Coastline (Eras 2–3)',
        mimeType: 'image/svg+xml',
        dataUrl: svgToDataUrl(buildDemoBaseSvg(true)),
        width: 2000,
        height: 1120,
      },
    },
  };
}
