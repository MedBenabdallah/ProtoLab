export interface DiagramPart {
  type: string;
  id: string;
  top: number;
  left: number;
  rotate?: number;
  attrs: Record<string, any>;
}

export type WireConnection = [
  from: string, // e.g. "uno:10"
  to: string,   // e.g. "servo1:PWM"
  color: string,
  routing?: string[]
];

export interface DiagramData {
  version: number;
  author?: string;
  editor?: string;
  parts: DiagramPart[];
  connections: WireConnection[];
  dependencies?: Record<string, string>;
}
