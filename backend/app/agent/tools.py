import json
import time
import asyncio
from pathlib import Path
from typing import Dict, Any, Optional, List
from ..config import settings
from ..services.catalog_service import catalog_service
from ..services.compiler_service import compiler_service
from ..services.wokwi_mcp_client import wokwi_mcp_client
from ..services.tool_interceptor import tool_interceptor

def get_workspace_diagram() -> Dict[str, Any]:
    p = settings.WORKSPACE_DIR / "diagram.json"
    if p.exists():
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"version": 1, "author": "Agent MCP", "editor": "wokwi", "parts": [], "connections": []}

def save_workspace_diagram(data: Dict[str, Any]):
    p = settings.WORKSPACE_DIR / "diagram.json"
    with open(p, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

def get_workspace_assembly() -> Dict[str, Any]:
    p = settings.WORKSPACE_DIR / "assembly3d.json"
    if p.exists():
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return {
        "version": 1,
        "template": "smart_barrier",
        "params": {"armLengthMm": 160, "mountHeightMm": 90, "armThicknessMm": 6, "payloadGrams": 20},
        "bindings": {}
    }

def save_workspace_assembly(data: Dict[str, Any]):
    p = settings.WORKSPACE_DIR / "assembly3d.json"
    with open(p, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

# --- 1. list_available_parts ---
async def list_available_parts(category: Optional[str] = None) -> List[Dict[str, Any]]:
    """Returns available parts with pinInfo and descriptions."""
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "list_available_parts", {"category": category})
    t0 = time.time()
    parts = catalog_service.list_parts(category)
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "list_available_parts", f"{len(parts)} pièces", True, duration)
    return parts

# --- 2. reset_workspace ---
async def reset_workspace() -> Dict[str, Any]:
    """Cleans diagram.json and assembly3d.json to start fresh."""
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "reset_workspace", {})
    t0 = time.time()
    diagram = {
        "version": 1,
        "author": "Agent MCP",
        "editor": "wokwi",
        "parts": [{"type": "wokwi-arduino-uno", "id": "uno", "top": 120, "left": 100, "attrs": {}}],
        "connections": []
    }
    save_workspace_diagram(diagram)
    default_assembly = {
        "version": 1,
        "template": "smart_barrier",
        "params": {"armLengthMm": 160, "mountHeightMm": 90, "armThicknessMm": 6, "payloadGrams": 20},
        "bindings": {}
    }
    save_workspace_assembly(default_assembly)
    await tool_interceptor.broadcast({
        "type": "workspace:sync",
        "payload": {
            "diagram": diagram,
            "assembly": default_assembly,
            "cppCode": "",
            "pythonCode": ""
        }
    })
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "reset_workspace", "OK", True, duration)
    return {"status": "success", "message": "Workspace reset to Arduino Uno base."}

# --- 3. add_component ---
async def add_component(
    part_type: str,
    part_id: str,
    top: int,
    left: int,
    attrs: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """Adds a validated component from @wokwi/elements to diagram.json and animates AI Ghost Cursor."""
    call_id = f"call-{int(time.time()*1000)}"
    input_args = {"part_type": part_type, "part_id": part_id, "top": top, "left": left, "attrs": attrs or {}}
    await tool_interceptor.notify_tool_start(call_id, "add_component", input_args)
    t0 = time.time()

    part_meta = catalog_service.get_part(part_type)
    if not part_meta:
        duration = int((time.time() - t0) * 1000)
        err = f"Composant inconnu '{part_type}'. Consultez list_available_parts()."
        await tool_interceptor.notify_tool_result(call_id, "add_component", err, False, duration)
        return {"status": "error", "message": err}

    diagram = get_workspace_diagram()
    # Replace if exists or append
    diagram["parts"] = [p for p in diagram["parts"] if p["id"] != part_id]
    new_part = {
        "type": part_type,
        "id": part_id,
        "top": top,
        "left": left,
        "attrs": attrs or part_meta.get("defaultAttrs", {})
    }
    diagram["parts"].append(new_part)
    save_workspace_diagram(diagram)

    # Broadcast ghost cursor animation event
    await tool_interceptor.broadcast({
        "type": "agent:add_component",
        "payload": {
            "partType": part_type,
            "partId": part_id,
            "top": top,
            "left": left,
            "attrs": new_part["attrs"],
            "delayMs": settings.AGENT_STEP_DELAY_MS
        }
    })

    # Small delay for video readability
    await asyncio.sleep(settings.AGENT_STEP_DELAY_MS / 1000.0)

    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "add_component", f"Ajouté {part_id}", True, duration)
    return {"status": "success", "part": new_part}

# --- 4. connect_wire ---
async def connect_wire(
    from_part: str,
    from_pin: str,
    to_part: str,
    to_pin: str,
    color: str = "blue"
) -> Dict[str, Any]:
    """Connects two component pins with 90° orthogonal wire and broadcasts animation."""
    call_id = f"call-{int(time.time()*1000)}"
    input_args = {"from": f"{from_part}:{from_pin}", "to": f"{to_part}:{to_pin}", "color": color}
    await tool_interceptor.notify_tool_start(call_id, "connect_wire", input_args)
    t0 = time.time()

    diagram = get_workspace_diagram()
    parts_map = {p["id"]: p["type"] for p in diagram["parts"]}

    # Validate parts
    if from_part not in parts_map:
        err = f"Composant source '{from_part}' introuvable."
        await tool_interceptor.notify_tool_result(call_id, "connect_wire", err, False, int((time.time()-t0)*1000))
        return {"status": "error", "message": err}
    if to_part not in parts_map:
        err = f"Composant cible '{to_part}' introuvable."
        await tool_interceptor.notify_tool_result(call_id, "connect_wire", err, False, int((time.time()-t0)*1000))
        return {"status": "error", "message": err}

    # Validate pins
    if not catalog_service.validate_pin(parts_map[from_part], from_pin):
        valid = catalog_service.get_valid_pin_names(parts_map[from_part])
        err = f"Broche invalide '{from_pin}' sur '{from_part}'. Broches valides: {valid}"
        await tool_interceptor.notify_tool_result(call_id, "connect_wire", err, False, int((time.time()-t0)*1000))
        return {"status": "error", "message": err}
    if not catalog_service.validate_pin(parts_map[to_part], to_pin):
        valid = catalog_service.get_valid_pin_names(parts_map[to_part])
        err = f"Broche invalide '{to_pin}' sur '{to_part}'. Broches valides: {valid}"
        await tool_interceptor.notify_tool_result(call_id, "connect_wire", err, False, int((time.time()-t0)*1000))
        return {"status": "error", "message": err}

    conn = [f"{from_part}:{from_pin}", f"{to_part}:{to_pin}", color, ["v0"]]
    diagram["connections"].append(conn)
    save_workspace_diagram(diagram)

    # Broadcast wire drawing event
    await tool_interceptor.broadcast({
        "type": "agent:connect_wire",
        "payload": {
            "fromPart": from_part,
            "fromPin": from_pin,
            "toPart": to_part,
            "toPin": to_pin,
            "color": color,
            "delayMs": settings.AGENT_STEP_DELAY_MS
        }
    })

    await asyncio.sleep(settings.AGENT_STEP_DELAY_MS / 1000.0)

    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "connect_wire", f"Connecté {from_part}:{from_pin} -> {to_part}:{to_pin}", True, duration)
    return {"status": "success", "connection": conn}

# --- 5. configure_3d_assembly ---
async def configure_3d_assembly(
    template: str,
    params: Dict[str, Any],
    bindings: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    """Configures 3D parametric CAD assembly and broadcasts to 3D Viewport."""
    call_id = f"call-{int(time.time()*1000)}"
    input_args = {"template": template, "params": params, "bindings": bindings or {}}
    await tool_interceptor.notify_tool_start(call_id, "configure_3d_assembly", input_args)
    t0 = time.time()

    assembly = {
        "version": 1,
        "template": template,
        "params": {
            "armLengthMm": params.get("armLengthMm", 160),
            "mountHeightMm": params.get("mountHeightMm", 90),
            "armThicknessMm": params.get("armThicknessMm", 6),
            "payloadGrams": params.get("payloadGrams", 20)
        },
        "bindings": bindings or {
            "servoPartId": "servo1",
            "ledPartId": "led1",
            "ultrasonicPartId": "ultrasonic1"
        }
    }
    save_workspace_assembly(assembly)

    await tool_interceptor.broadcast({
        "type": "agent:assembly3d_updated",
        "payload": assembly
    })

    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "configure_3d_assembly", f"Gabarit 3D {template} configuré", True, duration)
    return {"status": "success", "assembly": assembly}

def save_sketch(cpp_code: str) -> Path:
    sketch_file = settings.WORKSPACE_DIR / "sketch" / "sketch.ino"
    sketch_file.parent.mkdir(parents=True, exist_ok=True)
    sketch_file.write_text(cpp_code, encoding="utf-8")
    return sketch_file


# --- 6. set_program_blocks ---
async def set_program_blocks(
    blockly_workspace_json: Optional[Dict[str, Any]],
    cpp_code: str,
    python_code: str
) -> Dict[str, Any]:
    """Saves sketch/sketch.ino and syncs 3 code tabs in frontend."""
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "set_program_blocks", {"lines_cpp": len(cpp_code.splitlines())})
    t0 = time.time()

    sketch_file = save_sketch(cpp_code)

    await tool_interceptor.broadcast({
        "type": "agent:set_code",
        "payload": {
            "blocklyWorkspace": blockly_workspace_json,
            "cppCode": cpp_code,
            "pythonCode": python_code
        }
    })

    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "set_program_blocks", "Code synchronisé", True, duration)
    return {"status": "success", "file": str(sketch_file)}

# --- 7. compile_and_lint ---
async def compile_and_lint(cpp_code: str | None = None) -> Dict[str, Any]:
    """Lints diagram.json and compiles sketch.ino with arduino-cli. Returns stderr on failure for self-correction."""
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "compile_and_lint", {})
    t0 = time.time()

    if cpp_code is not None:
        save_sketch(cpp_code)

    # Step 1: Lint
    lint_res = compiler_service.lint_diagram(settings.WORKSPACE_DIR / "diagram.json")
    if not lint_res["success"]:
        duration = int((time.time() - t0) * 1000)
        err = f"Lint Wokwi Échoué:\n{lint_res.get('stderr') or lint_res.get('error')}"
        await tool_interceptor.notify_tool_result(call_id, "compile_and_lint", err, False, duration)
        return {"success": False, "step": "lint", "error": err}

    # Step 2: Compile
    sketch_dir = settings.WORKSPACE_DIR / "sketch"
    build_dir = settings.WORKSPACE_DIR / "build"
    compile_res = compiler_service.compile_sketch(sketch_dir, build_dir, settings.ARDUINO_FQBN)
    duration = int((time.time() - t0) * 1000)

    if not compile_res["success"]:
        err = f"Erreur compilation arduino-cli:\n{compile_res.get('stderr') or compile_res.get('error')}"
        await tool_interceptor.notify_tool_result(call_id, "compile_and_lint", err, False, duration)
        return {"success": False, "step": "compile", "error": err}

    simulator_config = settings.WORKSPACE_DIR / "wokwi.toml"
    if not simulator_config.exists():
        simulator_config.write_text(
            '[wokwi]\nversion = 1\nfirmware = "build/sketch.ino.hex"\nelf = "build/sketch.ino.elf"\n',
            encoding="utf-8",
        )
    await tool_interceptor.notify_tool_result(call_id, "compile_and_lint", "Build OK (hex & elf prêts)", True, duration)
    return {"success": True, "summary": compile_res["summary"]}

# --- Native Wokwi Simulation Tools ---
async def wokwi_start_simulation() -> Dict[str, Any]:
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "wokwi_start_simulation", {})
    t0 = time.time()
    res = await wokwi_mcp_client.start()
    running = res["success"]
    status = res["mode"] if running else "error"
    await tool_interceptor.broadcast({"type": "sim:state", "payload": {"running": running, "status": status}})
    duration = int((time.time() - t0) * 1000)
    message = res.get("error") or ("Télémétrie simulée localement" if status == "local_loop" else "Simulation Wokwi démarrée")
    await tool_interceptor.notify_tool_result(call_id, "wokwi_start_simulation", message, running, duration)
    return res

async def wokwi_set_control(part_id: str, control: str, value: Any) -> Dict[str, Any]:
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "wokwi_set_control", {"part": part_id, "control": control, "value": value})
    t0 = time.time()
    res = await wokwi_mcp_client.set_control(part_id, control, value)
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(
        call_id, "wokwi_set_control", res.get("error") or f"{part_id}.{control}={value}", res["success"], duration
    )
    return res

async def wokwi_read_serial(timeout_ms: int = 500) -> str:
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "wokwi_read_serial", {"timeout_ms": timeout_ms})
    t0 = time.time()
    res = await wokwi_mcp_client.read_serial(timeout_ms)
    await tool_interceptor.process_serial_chunk(res)
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "wokwi_read_serial", res[:60] if res else "vide", True, duration)
    return res

async def wokwi_read_pin(pin: str) -> Optional[int]:
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "wokwi_read_pin", {"pin": pin})
    t0 = time.time()
    val = await wokwi_mcp_client.read_pin(pin)
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "wokwi_read_pin", f"pin {pin} = {val}", True, duration)
    return val

async def wokwi_take_screenshot() -> Optional[str]:
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "wokwi_take_screenshot", {})
    t0 = time.time()
    img = await wokwi_mcp_client.take_screenshot()
    if img:
        await tool_interceptor.broadcast({"type": "sim:screenshot", "payload": {"base64": img}})
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "wokwi_take_screenshot", "Capture prise" if img else "Aucun écran", True, duration)
    return img

async def wokwi_stop_simulation() -> Dict[str, Any]:
    call_id = f"call-{int(time.time()*1000)}"
    await tool_interceptor.notify_tool_start(call_id, "wokwi_stop_simulation", {})
    t0 = time.time()
    res = await wokwi_mcp_client.stop()
    await tool_interceptor.broadcast({"type": "sim:state", "payload": {"running": False, "status": "stopped"}})
    duration = int((time.time() - t0) * 1000)
    await tool_interceptor.notify_tool_result(call_id, "wokwi_stop_simulation", "Simulation arrêtée", True, duration)
    return res
