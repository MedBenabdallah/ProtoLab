import asyncio
import json
import logging
from contextlib import suppress
from typing import Any

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

from ..config import settings
from .simulator import SimulatorAdapter

logger = logging.getLogger(__name__)


class WokwiMCPClient(SimulatorAdapter):
    """Manages Wokwi MCP and an offline Smart Barrier telemetry loop."""

    def __init__(self):
        self._session: ClientSession | None = None
        self._session_task: asyncio.Task | None = None
        self._session_done: asyncio.Event | None = None
        self._lifecycle_lock = asyncio.Lock()
        self._is_running = False
        self._mock_mode = False
        self._current_dist = 35.0

    async def _run_session(
        self, ready: asyncio.Future, finished: asyncio.Event
    ) -> None:
        params = StdioServerParameters(
            command=settings.resolve_wokwi_path(),
            args=["mcp"],
            env={"WOKWI_CLI_TOKEN": settings.WOKWI_CLI_TOKEN},
            cwd=str(settings.WORKSPACE_DIR),
        )
        try:
            async with stdio_client(params) as (read_stream, write_stream):
                async with ClientSession(read_stream, write_stream) as session:
                    await session.initialize()
                    ready.set_result(session)
                    await finished.wait()
        except Exception:
            if not ready.done():
                ready.set_result(None)
            logger.warning("The Wokwi MCP session could not be maintained.")

    async def _close_session(self):
        task = self._session_task
        if task and self._session_done:
            self._session_done.set()
            with suppress(TimeoutError, asyncio.CancelledError):
                await asyncio.wait_for(task, timeout=4)
        self._session = None
        self._session_task = None
        self._session_done = None

    async def _call_tool(self, name: str, args: dict, timeout: float = 3):
        if self._session is None:
            raise RuntimeError("Wokwi MCP session unavailable")
        result = await asyncio.wait_for(self._session.call_tool(name, args), timeout)
        if result.isError:
            raise RuntimeError(f"Wokwi MCP could not complete {name}")
        return result

    async def start(self) -> dict[str, Any]:
        async with self._lifecycle_lock:
            if self._is_running:
                return {"success": True, "mode": "local_loop" if self._mock_mode else "wokwi_mcp"}

            self._mock_mode = not settings.WOKWI_CLI_TOKEN.strip()
            if self._mock_mode:
                self._current_dist = 35.0
                self._is_running = True
                return {"success": True, "mode": "local_loop"}

            ready = asyncio.get_running_loop().create_future()
            self._session_done = asyncio.Event()
            self._session_task = asyncio.create_task(self._run_session(ready, self._session_done))
            try:
                self._session = await asyncio.wait_for(asyncio.shield(ready), timeout=8)
                await self._call_tool("wokwi_start_simulation", {}, timeout=10)
            except asyncio.CancelledError:
                await self._close_session()
                raise
            except Exception:
                await self._close_session()
                return {
                    "success": False,
                    "mode": "wokwi_mcp",
                    "error": "Wokwi MCP did not start. Check the token, CLI and compiled workspace.",
                }
            self._is_running = True
            return {"success": True, "mode": "wokwi_mcp"}

    async def stop(self) -> dict[str, Any]:
        async with self._lifecycle_lock:
            self._is_running = False
            try:
                if self._session is not None:
                    await self._call_tool("wokwi_stop_simulation", {}, timeout=2)
            except Exception:
                logger.warning("Wokwi did not acknowledge the stop request.")
            finally:
                await self._close_session()
            return {"success": True, "status": "stopped"}

    async def set_control(self, part_id: str, control: str, value: Any) -> dict[str, Any]:
        if self._is_running and self._mock_mode and "dist" in control.lower():
            try:
                self._current_dist = float(value)
            except (TypeError, ValueError):
                return {"success": False, "error": "Distance must be numeric."}

        if self._is_running and not self._mock_mode:
            try:
                await self._call_tool(
                    "wokwi_set_control", {"part": part_id, "control": control, "value": str(value)}
                )
            except Exception:
                return {"success": False, "error": "Wokwi could not update this control."}
        return {"success": True, "part": part_id, "control": control, "value": value}

    async def read_serial(self, timeout_ms: int = 500) -> str:
        if not self._is_running:
            return ""
        if self._mock_mode:
            near = 0 < self._current_dist < 20
            return json.dumps({
                "dist": round(self._current_dist, 1),
                "angle": 90 if near else 0,
                "led": int(near),
                "estop": False,
            })
        try:
            result = await self._call_tool("wokwi_read_serial", {}, timeout=max(timeout_ms / 1000, 1))
            return "".join(getattr(item, "text", "") for item in result.content).strip()
        except Exception:
            return ""

    async def write_serial(self, data: str) -> None:
        if self._is_running and not self._mock_mode:
            with suppress(Exception):
                await self._call_tool("wokwi_write_serial", {"data": data})

    async def read_pin(self, pin: str) -> int | None:
        if not self._is_running:
            return None
        if self._mock_mode:
            return int(pin in {"13", "led1:A"} and 0 < self._current_dist < 20)
        try:
            result = await self._call_tool("wokwi_read_pin", {"pin": pin})
            text = "".join(getattr(item, "text", "") for item in result.content).strip().lower()
            if text in {"0", "low"}:
                return 0
            if text in {"1", "high"}:
                return 1
        except Exception:
            pass
        return None

    async def take_screenshot(self) -> str | None:
        if self._is_running and not self._mock_mode:
            with suppress(Exception):
                result = await self._call_tool("wokwi_take_screenshot", {})
                return next((item.data for item in result.content if hasattr(item, "data")), None)
        return None

    def is_running(self) -> bool:
        return self._is_running


wokwi_mcp_client = WokwiMCPClient()
