export interface TelemetryPacket {
  dist?: number;     // Mesure ultrason en cm
  angle?: number;    // Angle servo actuel en degrés (0-180)
  led?: number;      // État LED (0 ou 1)
  estop?: boolean;   // Arrêt d'urgence
  pot?: number;      // Valeur potentiomètre (0-1023)
  btn?: number;      // État bouton (0 ou 1)
  raw?: string;      // Trame brute
  timestamp: number; // Horodatage en ms
}

export interface McpToolEvent {
  callId: string;
  tool: string;
  input?: Record<string, any>;
  result?: any;
  success?: boolean;
  durationMs?: number;
  status: 'started' | 'completed' | 'failed';
  timestamp: number;
}
