export type ComponentCategory =
  | 'mcu'
  | 'leds'
  | 'displays'
  | 'inputs'
  | 'sensors'
  | 'actuators'
  | 'passives';

export interface PinInfo {
  name: string;
  x: number;
  y: number;
  signals?: string[];
  description?: string;
}

export interface CatalogPart {
  type: string;
  name: string;
  category: ComponentCategory;
  description: string;
  defaultAttrs: Record<string, any>;
  width: number;
  height: number;
  pinInfo: PinInfo[];
}

export interface CatalogData {
  version: string;
  updatedAt: string;
  parts: CatalogPart[];
}
