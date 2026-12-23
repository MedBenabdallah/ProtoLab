# ProtoLab

ProtoLab is a local mechatronics studio that connects an Arduino circuit, a 3D model, and its firmware in one workspace. Load a reproducible preset, inspect its wiring and code, compile it for Arduino Uno, and watch telemetry drive the digital twin.

![Smart Barrier demo showing the compiled sketch, wired circuit, 3D model and local telemetry](docs/smart-barrier.png)

## Try the Smart Barrier

Choose **Preset 1 · Barrière Intelligente (HC-SR04 + Servo)** from **Presets Démo**. ProtoLab wires an Arduino Uno, ultrasonic sensor and servo, creates the parametric assembly, then lints the diagram and compiles the C++ sketch. Its verification sequence places the obstacle at **12 cm** and then **35 cm**. The expected telemetry is **90° with the LED on**, followed by **0° with the LED off**.

With no Wokwi token configured, the preset uses a local telemetry loop that models these state changes. Wokwi lint and Arduino compilation still run with the installed CLIs. A configured Wokwi token enables the experimental MCP connection for firmware simulation.

## Architecture

```mermaid
flowchart LR
    UI["React studio: circuit, 3D twin, Blockly and Monaco"] <-->|WebSocket| API["FastAPI and workspace"]
    API --> P["Presets or optional Gemini generation"]
    API --> B["Wokwi lint and Arduino CLI"]
    API --> S["Local telemetry or Wokwi MCP"]
```

- **Circuit editor** uses a shared 55-component catalog and pin-aware wire routing.
- **3D twin** uses Three.js and React Three Fiber with adjustable geometry and servo torque estimates.
- **Code Studio** has Blockly, C++ and MicroPython views. The Arduino Uno build uses the C++ sketch.
- **Backend** uses FastAPI and the Google Gen AI SDK. The Gemini path generates a diagram and sketch. Presets provide deterministic demo flows.

## Run locally

Use **Node.js 24 LTS**, **Python 3.13**, and [uv](https://docs.astral.sh/uv/). Install the [Arduino CLI](https://docs.arduino.cc/arduino-cli/installation) and [Wokwi CLI](https://docs.wokwi.com/wokwi-ci/cli-installation) and add them to your PATH. If you install either elsewhere, set its executable path in the root `.env`.

```powershell
arduino-cli core update-index
arduino-cli core install arduino:avr
arduino-cli lib install Servo
```

From the repository root, run the backend in one PowerShell terminal.

```powershell
uv venv --python 3.13 backend/.venv
uv pip sync backend/requirements.txt --python .\backend\.venv\Scripts\python.exe --require-hashes
Copy-Item .env.example .env
.\backend\.venv\Scripts\python.exe -m backend.app.main
```

Run the frontend in a second terminal from the repository root.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Leave `GEMINI_API_KEY` and `WOKWI_CLI_TOKEN` blank for the built-in demo. A Gemini key enables custom generation. A Wokwi CLI token enables the experimental simulator integration. Keep both credentials in the backend environment. [Wokwi MCP setup](https://docs.wokwi.com/wokwi-ci/mcp-support)

The browser connects to `ws://127.0.0.1:8000/ws`. If you change the API port, set `VITE_WS_URL` in `frontend/.env`. The development servers bind to loopback by default. The API checks browser origins for writes and WebSocket connections and uses a shared local workspace.

## Checks

From the repository root, run the backend smoke test with the compiler mocked or use the installed CLIs to verify the generated firmware. Both commands use local telemetry and a temporary workspace.

```powershell
.\backend\.venv\Scripts\python.exe -m backend.tests.test_backend_pipeline
.\backend\.venv\Scripts\python.exe -m backend.tests.test_backend_pipeline --toolchain
Set-Location frontend
npm.cmd run build
```

The frontend build runs TypeScript and Vite. `npm.cmd run build:catalog` regenerates the catalog used by both applications. Generated diagrams, sketches and firmware are written to `backend/workspace/`.
