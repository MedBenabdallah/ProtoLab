import catalogJson from '@shared/catalog.json';
import { CatalogData, CatalogPart, ComponentCategory, PinInfo } from '../types/catalog';
import { DiagramPart } from '../types/diagram';

export const catalogData: CatalogData = catalogJson as unknown as CatalogData;

const partsMap = new Map<string, CatalogPart>();
catalogData.parts.forEach((p) => {
  partsMap.set(p.type, p);
});

export type PinSide = 'top' | 'bottom' | 'left' | 'right';

interface LiveMetrics {
  pinInfo: PinInfo[];
  width: number;
  height: number;
}

// Live DOM-measured dimensions & pinInfo from rendered @wokwi/elements Web Components
const liveByPartId = new Map<string, LiveMetrics>();
const liveByPartType = new Map<string, LiveMetrics>();

export function registerLivePartMetrics(
  partId: string,
  partType: string,
  pinInfo: PinInfo[],
  width: number,
  height: number
): void {
  if (!width || !height) return;
  const entry: LiveMetrics = { pinInfo, width, height };
  liveByPartId.set(partId, entry);
  if (pinInfo.length > 0) {
    liveByPartType.set(partType, entry);
  }
}

export function getLivePartMetrics(partType: string, partId?: string): LiveMetrics | undefined {
  if (partId && liveByPartId.has(partId)) {
    return liveByPartId.get(partId);
  }
  return liveByPartType.get(partType);
}

export function getCatalogPart(type: string): CatalogPart | undefined {
  return partsMap.get(type);
}

export function getAllCatalogParts(): CatalogPart[] {
  return catalogData.parts;
}

export function filterCatalog(
  category: ComponentCategory | 'all',
  searchQuery: string
): CatalogPart[] {
  const query = searchQuery.trim().toLowerCase();
  return catalogData.parts.filter((p) => {
    const matchCategory = category === 'all' || p.category === category;
    const matchSearch =
      !query ||
      p.name.toLowerCase().includes(query) ||
      p.type.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query);
    return matchCategory && matchSearch;
  });
}

const PIN_ALIASES: Record<string, string[]> = {
  VCC: ['V+', '5V', '3.3V', 'VIN'],
  'V+': ['VCC', '5V'],
  SCL: ['A5.2', 'A5'],
  SDA: ['A4.2', 'A4'],
  A5: ['A5.2', 'SCL'],
  A4: ['A4.2', 'SDA'],
  OUT: ['SIG', 'DO', 'AO'],
  SIG: ['OUT', 'AO'],
  COM: ['COM.1', 'COM.2']
};

/**
 * Matches a pin name accurately without prefix collisions (e.g. never matching pin "1" to "10").
 */
export function resolvePinFromList(pinList: PinInfo[], pinName: string): PinInfo | undefined {
  if (!pinList || pinList.length === 0) return undefined;

  // 1. Exact match
  let pin = pinList.find((pi) => pi.name === pinName);
  if (pin) return pin;

  // 2. Case-insensitive exact match
  const lower = pinName.toLowerCase();
  pin = pinList.find((pi) => pi.name.toLowerCase() === lower);
  if (pin) return pin;

  // 3. Dotted suffix match ONLY (e.g. "GND" -> "GND.1", never "1" -> "10")
  pin = pinList.find(
    (pi) =>
      pi.name.toLowerCase().startsWith(`${lower}.`) ||
      lower.startsWith(`${pi.name.toLowerCase()}.`)
  );
  if (pin) return pin;

  // 4. Known signal aliases
  const aliases = PIN_ALIASES[pinName.toUpperCase()];
  if (aliases) {
    for (const alias of aliases) {
      const hit = pinList.find((pi) => pi.name.toLowerCase() === alias.toLowerCase());
      if (hit) return hit;
    }
  }

  return undefined;
}

/**
 * Returns unrotated size of a part, preferring live DOM-measured @wokwi/elements metrics.
 */
export function getPartSize(
  partType: string,
  partId?: string
): { width: number; height: number } {
  const live = getLivePartMetrics(partType, partId);
  if (live && live.width > 0 && live.height > 0) {
    return { width: live.width, height: live.height };
  }
  const cat = getCatalogPart(partType);
  return {
    width: cat?.width || 80,
    height: cat?.height || 60
  };
}

/**
 * Computes visual bounding box of a part in canvas coordinates (accounting for 90°/180°/270° rotation).
 */
export function getPartBoundingBox(part: DiagramPart): {
  left: number;
  top: number;
  width: number;
  height: number;
} {
  const { width, height } = getPartSize(part.type, part.id);
  const rot = ((part.rotate || 0) % 360 + 360) % 360;
  if (rot === 90 || rot === 270) {
    const cx = part.left + width / 2;
    const cy = part.top + height / 2;
    return {
      left: cx - height / 2,
      top: cy - width / 2,
      width: height,
      height: width
    };
  }
  return { left: part.left, top: part.top, width, height };
}

function rotateSide(side: PinSide, rotate: number): PinSide {
  const steps = Math.round((((rotate % 360) + 360) % 360) / 90) % 4;
  const order: PinSide[] = ['top', 'right', 'bottom', 'left'];
  const idx = order.indexOf(side);
  return order[(idx + steps) % 4];
}

function inferPinSide(localX: number, localY: number, width: number, height: number): PinSide {
  const distTop = Math.abs(localY);
  const distBottom = Math.abs(height - localY);
  const distLeft = Math.abs(localX);
  const distRight = Math.abs(width - localX);
  const min = Math.min(distTop, distBottom, distLeft, distRight);
  if (min === distTop) return 'top';
  if (min === distBottom) return 'bottom';
  if (min === distLeft) return 'left';
  return 'right';
}

/**
 * Calculates absolute canvas coordinate + exit edge of a component's pin,
 * prioritizing real DOM-measured @wokwi/elements pinInfo and bounding box.
 */
export function getPinWithSide(
  partType: string,
  pinName: string,
  top: number,
  left: number,
  rotate: number = 0,
  partId?: string
): { x: number; y: number; side: PinSide } {
  const live = getLivePartMetrics(partType, partId);
  const catalogPart = getCatalogPart(partType);

  const pinList =
    live && live.pinInfo.length > 0 ? live.pinInfo : catalogPart?.pinInfo || [];
  const width = live?.width || catalogPart?.width || 80;
  const height = live?.height || catalogPart?.height || 60;

  const pin = resolvePinFromList(pinList, pinName);
  if (!pin) {
    return { x: left + width / 2, y: top + height / 2, side: 'top' };
  }

  let localX = pin.x;
  let localY = pin.y;
  const baseSide = inferPinSide(localX, localY, width, height);

  if (rotate !== 0) {
    const rad = (rotate * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const dx = localX - cx;
    const dy = localY - cy;
    localX = cx + (dx * Math.cos(rad) - dy * Math.sin(rad));
    localY = cy + (dx * Math.sin(rad) + dy * Math.cos(rad));
  }

  return {
    x: left + localX,
    y: top + localY,
    side: rotateSide(baseSide, rotate)
  };
}

/**
 * Calculates absolute (canvas-level) coordinate of a component's pin,
 * taking into account live @wokwi/elements measurements, top/left, and rotation.
 */
export function getPinAbsolutePosition(
  partType: string,
  pinName: string,
  top: number,
  left: number,
  rotate: number = 0,
  partId?: string
): { x: number; y: number } {
  const { x, y } = getPinWithSide(partType, pinName, top, left, rotate, partId);
  return { x, y };
}
