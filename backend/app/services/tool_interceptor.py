import json
import time
from typing import Set, Dict, Any
from fastapi import WebSocket

class ToolInterceptor:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)
        print(f"[WebSocket] Client connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)
        print(f"[WebSocket] Client disconnected. Remaining: {len(self.active_connections)}")

    async def broadcast(self, message: Dict[str, Any]):
        """Broadcasts a normalized message to all connected clients."""
        if not self.active_connections:
            return

        payload_json = json.dumps({
            "timestamp": int(time.time() * 1000),
            **message
        })

        dead_connections = []
        for connection in tuple(self.active_connections):
            try:
                await connection.send_text(payload_json)
            except Exception:
                dead_connections.append(connection)

        for dead in dead_connections:
            self.active_connections.discard(dead)

    async def notify_tool_start(self, call_id: str, tool: str, input_args: Dict[str, Any]):
        await self.broadcast({
            "type": "mcp:tool_start",
            "payload": {
                "callId": call_id,
                "tool": tool,
                "input": input_args
            }
        })

    async def notify_tool_result(
        self,
        call_id: str,
        tool: str,
        result: Any,
        success: bool = True,
        duration_ms: int = 0
    ):
        await self.broadcast({
            "type": "mcp:tool_result",
            "payload": {
                "callId": call_id,
                "tool": tool,
                "result": result,
                "success": success,
                "durationMs": duration_ms
            }
        })

    async def process_serial_chunk(self, chunk: str):
        """Extracts JSON telemetry lines from raw serial output and broadcasts them."""
        if not chunk:
            return

        lines = chunk.splitlines()
        for line in lines:
            line = line.strip()
            if not line:
                continue

            # Broadcast raw text to serial console
            await self.broadcast({
                "type": "sim:serial_output",
                "payload": {"text": line}
            })

            # Check if this line is structured JSON telemetry
            if line.startswith("{") and line.endswith("}"):
                try:
                    data = json.loads(line)
                    await self.broadcast({
                        "type": "hardware:telemetry",
                        "payload": {
                            **data,
                            "raw": line,
                            "timestamp": int(time.time() * 1000)
                        }
                    })
                except json.JSONDecodeError:
                    pass

tool_interceptor = ToolInterceptor()
