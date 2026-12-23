import json
from pathlib import Path
from typing import Dict, Any, List, Optional
from ..config import settings

class CatalogService:
    def __init__(self, catalog_path: Optional[Path] = None):
        self.catalog_path = catalog_path or settings.CATALOG_PATH
        self.catalog_data: Dict[str, Any] = {}
        self.parts_map: Dict[str, Dict[str, Any]] = {}
        self.load()

    def load(self):
        if not self.catalog_path.exists():
            raise FileNotFoundError(f"Catalog file not found at {self.catalog_path}")
        with open(self.catalog_path, "r", encoding="utf-8") as f:
            self.catalog_data = json.load(f)

        self.parts_map = {p["type"]: p for p in self.catalog_data.get("parts", [])}
        print(f"[CatalogService] Loaded {len(self.parts_map)} components from {self.catalog_path.name}")

    def get_all_parts(self) -> List[Dict[str, Any]]:
        return list(self.parts_map.values())

    def get_part(self, part_type: str) -> Optional[Dict[str, Any]]:
        return self.parts_map.get(part_type)

    def list_parts(self, category: Optional[str] = None) -> List[Dict[str, Any]]:
        if not category or category.lower() == "all":
            return self.get_all_parts()
        cat = category.lower()
        return [p for p in self.parts_map.values() if p.get("category", "").lower() == cat]

    def validate_pin(self, part_type: str, pin_name: str) -> bool:
        part = self.get_part(part_type)
        if not part:
            return False
        pins = part.get("pinInfo", [])
        pin_names = [p["name"] for p in pins]
        if pin_name in pin_names:
            return True
        # Check normalized e.g. GND vs GND.1
        for p in pin_names:
            if p.startswith(pin_name) or pin_name.startswith(p):
                return True
        return False

    def get_valid_pin_names(self, part_type: str) -> List[str]:
        part = self.get_part(part_type)
        if not part:
            return []
        return [p["name"] for p in part.get("pinInfo", [])]

catalog_service = CatalogService()
