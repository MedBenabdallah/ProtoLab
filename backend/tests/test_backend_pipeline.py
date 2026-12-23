"""Verify the bundled Smart Barrier without using paid services."""

import argparse
from contextlib import ExitStack
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from backend.app.config import settings
from backend.app.main import app
from backend.app.services.compiler_service import compiler_service


def run_pipeline_test(use_toolchain: bool) -> None:
    with TemporaryDirectory(prefix="protolab-check-", dir=settings.WORKSPACE_DIR.parent) as tmp:
        workspace = Path(tmp)
        with ExitStack() as stack:
            stack.enter_context(patch.object(settings, "WORKSPACE_DIR", workspace))
            stack.enter_context(patch.object(settings, "GEMINI_API_KEY", ""))
            stack.enter_context(patch.object(settings, "WOKWI_CLI_TOKEN", ""))
            stack.enter_context(patch.object(settings, "AGENT_STEP_DELAY_MS", 0))
            if not use_toolchain:
                stack.enter_context(patch.object(
                    compiler_service, "lint_diagram", return_value={"success": True, "summary": "Mock lint OK"}
                ))
                stack.enter_context(patch.object(
                    compiler_service, "compile_sketch", return_value={"success": True, "summary": "Mock build OK"}
                ))

            with TestClient(app) as client:
                health = client.get("/api/health").json()
                assert health["status"] == "healthy" and health["catalog_components"] >= 50
                assert client.get("/api/catalog").status_code == 200
                assert client.post("/api/compile", headers={"Origin": "https://example.invalid"}).status_code == 403
                try:
                    with client.websocket_connect("/ws", headers={"Origin": "https://example.invalid"}):
                        raise AssertionError("Unexpected WebSocket origin was accepted")
                except WebSocketDisconnect as disconnect:
                    assert disconnect.code == 1008

                with client.websocket_connect("/ws", headers={"Origin": "http://127.0.0.1:5173"}) as ws:
                    assert ws.receive_json()["type"] == "workspace:sync"
                    ws.send_json({"type": "chat:send_prompt", "payload": {"prompt": "", "presetId": "smart_barrier"}})
                    events = []
                    while True:
                        event = ws.receive_json()
                        events.append(event)
                        if event["type"] == "agent:status" and event["payload"]["state"] == "idle":
                            assert "télémétrie vérifiée" in event["payload"]["message"], event
                            break

                assert any(
                    event["type"] == "mcp:tool_result"
                    and event["payload"]["tool"] == "compile_and_lint"
                    and event["payload"]["success"]
                    for event in events
                ), events
                assert any(
                    event["type"] == "sim:state" and event["payload"]["status"] == "local_loop"
                    for event in events
                )
                data = client.get("/api/workspace").json()
                assert len(data["diagram"]["parts"]) > 3 and data["diagram"]["connections"]
                assert data["assembly"]["template"] == "smart_barrier"
                assert "#include <Servo.h>" in data["sketch"]
                assert (workspace / "wokwi.toml").is_file()
                assert client.get("/api/health").json()["simulation_running"] is False
                if use_toolchain:
                    assert (workspace / "build" / "sketch.ino.hex").stat().st_size > 0
                    assert (workspace / "build" / "sketch.ino.elf").stat().st_size > 0

            edited_sketch = "void setup() { pinMode(LED_BUILTIN, OUTPUT); }\nvoid loop() {}\n"
            with TestClient(app) as client:
                with client.websocket_connect("/ws") as ws:
                    assert ws.receive_json()["type"] == "workspace:sync"
                    ws.send_json({"type": "ui:manual_compile", "payload": {"inoCode": edited_sketch}})
                    while True:
                        event = ws.receive_json()
                        if event["type"] == "mcp:tool_result" and event["payload"]["tool"] == "compile_and_lint":
                            assert event["payload"]["success"], event
                            break
                assert client.get("/api/workspace").json()["sketch"] == edited_sketch

    toolchain = "real Wokwi lint and Arduino build" if use_toolchain else "mocked firmware toolchain"
    print(f"PASS: API, browser origin checks, Smart Barrier, local telemetry, and editor compilation ({toolchain}).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--toolchain", action="store_true", help="Run Wokwi lint and Arduino CLI.")
    run_pipeline_test(parser.parse_args().toolchain)
