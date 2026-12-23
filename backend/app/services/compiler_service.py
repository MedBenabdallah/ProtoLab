import os
import subprocess
from pathlib import Path
from typing import Dict, Any
from ..config import settings


PROVIDER_KEYS = {"GEMINI_API_KEY", "GOOGLE_API_KEY", "OPENAI_API_KEY", "WOKWI_CLI_TOKEN"}

class CompilerService:
    def __init__(self):
        self.arduino_cli = settings.resolve_arduino_path()
        self.wokwi_cli = settings.resolve_wokwi_path()

    def lint_diagram(self, diagram_path: Path) -> Dict[str, Any]:
        """Runs `wokwi-cli lint --warnings-as-errors <diagram_path>`"""
        if not diagram_path.exists():
            return {"success": False, "error": f"diagram.json not found at {diagram_path}"}

        cmd = [self.wokwi_cli, "lint", "--warnings-as-errors", str(diagram_path)]
        try:
            env = {key: value for key, value in os.environ.items() if key not in PROVIDER_KEYS}
            res = subprocess.run(cmd, capture_output=True, encoding="utf-8", errors="replace", timeout=15, env=env)
            success = res.returncode == 0
            return {
                "success": success,
                "returncode": res.returncode,
                "stdout": res.stdout.strip(),
                "stderr": res.stderr.strip(),
                "summary": "Lint OK" if success else (res.stderr or res.stdout).strip()
            }
        except subprocess.TimeoutExpired:
            return {"success": False, "error": "Wokwi lint timed out after 15s"}
        except Exception as e:
            return {"success": False, "error": f"Failed to execute wokwi-cli: {str(e)}"}

    def compile_sketch(
        self,
        sketch_dir: Path,
        build_dir: Path,
        fqbn: str = "arduino:avr:uno"
    ) -> Dict[str, Any]:
        """Runs `arduino-cli compile --fqbn <fqbn> --output-dir <build_dir> <sketch_dir>`"""
        if not sketch_dir.exists():
            return {"success": False, "error": f"Sketch dir not found at {sketch_dir}"}

        build_dir.mkdir(parents=True, exist_ok=True)

        cmd = [
            self.arduino_cli,
            "compile",
            "--fqbn",
            fqbn,
            "--output-dir",
            str(build_dir),
            str(sketch_dir)
        ]

        try:
            env = {key: value for key, value in os.environ.items() if key not in PROVIDER_KEYS}
            res = subprocess.run(cmd, capture_output=True, encoding="utf-8", errors="replace", timeout=30, env=env)
            success = res.returncode == 0
            return {
                "success": success,
                "returncode": res.returncode,
                "stdout": res.stdout.strip(),
                "stderr": res.stderr.strip(),
                "summary": "Compilation OK" if success else res.stderr.strip()
            }
        except subprocess.TimeoutExpired:
            return {"success": False, "error": "Arduino CLI compilation timed out after 30s"}
        except Exception as e:
            return {"success": False, "error": f"Failed to execute arduino-cli: {str(e)}"}

compiler_service = CompilerService()
