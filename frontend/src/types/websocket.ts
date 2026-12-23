import { DiagramData, DiagramPart, WireConnection } from './diagram';
import { Assembly3DConfig, CadParams } from './cad';
import { TelemetryPacket, McpToolEvent } from './telemetry';

export type WSClientMessage =
  | { type: 'chat:send_prompt'; payload: { prompt: string; presetId?: string } }
  | { type: 'ui:3d_sensor_update'; payload: { partId: string; control: string; value: number } }
  | { type: 'ui:set_cad_param'; payload: { param: keyof CadParams; value: number } }
  | { type: 'ui:manual_compile'; payload: { inoCode: string } }
  | { type: 'ui:simulation_toggle'; payload: { action: 'start' | 'stop' } }
  | { type: 'ui:reset_workspace'; payload?: Record<string, never> };

export type WSServerMessage =
  | { type: 'agent:status'; payload: { state: 'idle' | 'thinking' | 'acting' | 'verifying'; message: string } }
  | { type: 'agent:add_component'; payload: { partType: string; partId: string; top: number; left: number; attrs: Record<string, any>; delayMs?: number } }
  | { type: 'agent:connect_wire'; payload: { fromPart: string; fromPin: string; toPart: string; toPin: string; color: string } }
  | { type: 'agent:assembly3d_updated'; payload: Assembly3DConfig }
  | { type: 'agent:set_code'; payload: { blocklyWorkspace: any; cppCode: string; pythonCode: string } }
  | { type: 'workspace:sync'; payload: { diagram: DiagramData; assembly: Assembly3DConfig; cppCode: string; pythonCode: string } }
  | { type: 'mcp:tool_start'; payload: { callId: string; tool: string; input: Record<string, any> } }
  | { type: 'mcp:tool_result'; payload: { callId: string; tool: string; result: any; success: boolean; durationMs: number } }
  | { type: 'hardware:telemetry'; payload: TelemetryPacket }
  | { type: 'sim:serial_output'; payload: { text: string } }
  | { type: 'sim:screenshot'; payload: { base64: string } }
  | { type: 'sim:state'; payload: { running: boolean; status: string } };
