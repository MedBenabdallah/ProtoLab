import asyncio
import json
import logging
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .agent.graph import run_mechatronics_agent
from .agent.tools import (
    compile_and_lint,
    get_workspace_assembly,
    get_workspace_diagram,
    reset_workspace,
    wokwi_set_control,
    wokwi_start_simulation,
    wokwi_stop_simulation,
)
from .config import settings
from .services.catalog_service import catalog_service
from .services.tool_interceptor import tool_interceptor
from .services.wokwi_mcp_client import wokwi_mcp_client

logger = logging.getLogger(__name__)


async def telemetry_poll_loop():
    while True:
        try:
            if wokwi_mcp_client.is_running():
                output = await wokwi_mcp_client.read_serial(timeout_ms=300)
                if output:
                    await tool_interceptor.process_serial_chunk(output)
            await asyncio.sleep(settings.TELEMETRY_INTERVAL_MS / 1000)
        except Exception:
            await asyncio.sleep(0.5)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.WORKSPACE_DIR.mkdir(parents=True, exist_ok=True)
    app.state.agent_task = None
    telemetry_task = asyncio.create_task(telemetry_poll_loop())
    try:
        yield
    finally:
        agent_task = app.state.agent_task
        if agent_task and not agent_task.done():
            agent_task.cancel()
            with suppress(asyncio.CancelledError):
                await agent_task
        telemetry_task.cancel()
        with suppress(asyncio.CancelledError):
            await telemetry_task
        await wokwi_mcp_client.stop()


app = FastAPI(title="ProtoLab API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def origin_allowed(origin: str | None) -> bool:
    return origin is None or origin in settings.frontend_origins


@app.middleware("http")
async def restrict_browser_writes(request: Request, call_next):
    if request.method == "POST" and not origin_allowed(request.headers.get("origin")):
        return JSONResponse({"detail": "Origin not allowed"}, status_code=403)
    return await call_next(request)


def agent_running() -> bool:
    task = getattr(app.state, "agent_task", None)
    return task is not None and not task.done()


async def execute_prompt(prompt: str, preset_id: str | None):
    try:
        result = await run_mechatronics_agent(prompt, preset_id)
        if result.get("status") != "error":
            await tool_interceptor.broadcast(await workspace_sync_message())
            return
        message = result.get("message") or "La conception a échoué."
    except Exception:
        logger.warning("ProtoLab could not finish the requested design.")
        message = "La conception a échoué. Vérifiez la configuration locale."

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": message},
    })


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "arduino_cli": Path(settings.resolve_arduino_path()).name,
        "wokwi_cli": Path(settings.resolve_wokwi_path()).name,
        "catalog_components": len(catalog_service.get_all_parts()),
        "simulation_running": wokwi_mcp_client.is_running(),
    }


@app.get("/api/catalog")
async def get_catalog(category: str = "all"):
    return catalog_service.list_parts(category)


@app.get("/api/workspace")
async def get_workspace():
    sketch_path = settings.WORKSPACE_DIR / "sketch" / "sketch.ino"
    return {
        "diagram": get_workspace_diagram(),
        "assembly": get_workspace_assembly(),
        "sketch": sketch_path.read_text(encoding="utf-8") if sketch_path.is_file() else "",
    }


async def workspace_sync_message() -> dict:
    workspace = await get_workspace()
    return {
        "type": "workspace:sync",
        "payload": {
            "diagram": workspace["diagram"],
            "assembly": workspace["assembly"],
            "cppCode": workspace["sketch"],
            "pythonCode": "",
        },
    }


@app.post("/api/compile")
async def trigger_compile():
    if agent_running():
        raise HTTPException(status_code=409, detail="A design is already running")
    return await compile_and_lint()


@app.post("/api/simulation/toggle")
async def toggle_sim(action: Literal["start", "stop"] = "start"):
    if agent_running():
        raise HTTPException(status_code=409, detail="A design is already running")
    if action == "start":
        return await wokwi_start_simulation()
    return await wokwi_stop_simulation()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    if not origin_allowed(websocket.headers.get("origin")):
        await websocket.close(code=1008)
        return

    await tool_interceptor.connect(websocket)
    try:
        await websocket.send_json(await workspace_sync_message())

        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
            except json.JSONDecodeError:
                continue
            if not isinstance(msg, dict) or not isinstance(msg.get("payload", {}), dict):
                continue

            msg_type = msg.get("type")
            payload = msg.get("payload", {})
            if agent_running() and msg_type in {
                "chat:send_prompt", "ui:manual_compile", "ui:simulation_toggle", "ui:reset_workspace"
            }:
                continue

            if msg_type == "chat:send_prompt":
                prompt = payload.get("prompt", "")
                preset_id = payload.get("presetId")
                if isinstance(prompt, str) and len(prompt) <= 4096 and (
                    preset_id is None or isinstance(preset_id, str)
                ):
                    app.state.agent_task = asyncio.create_task(execute_prompt(prompt, preset_id))
            elif msg_type == "ui:3d_sensor_update":
                part_id = payload.get("partId", "ultrasonic1")
                control = payload.get("control", "distance")
                value = payload.get("value")
                if isinstance(part_id, str) and isinstance(control, str) and isinstance(value, (int, float)):
                    await wokwi_set_control(part_id, control, value)
            elif msg_type == "ui:manual_compile":
                code = payload.get("inoCode")
                if isinstance(code, str) and len(code.encode("utf-8")) <= 65_536:
                    await compile_and_lint(code)
            elif msg_type == "ui:simulation_toggle":
                if payload.get("action", "start") == "start":
                    await wokwi_start_simulation()
                elif payload["action"] == "stop":
                    await wokwi_stop_simulation()
            elif msg_type == "ui:reset_workspace":
                await reset_workspace()
    except WebSocketDisconnect:
        pass
    finally:
        tool_interceptor.disconnect(websocket)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.app.main:app", host=settings.HOST, port=settings.PORT)
