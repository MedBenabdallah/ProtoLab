from abc import ABC, abstractmethod
from typing import Dict, Any, Optional

class SimulatorAdapter(ABC):
    """
    Abstract Simulator Adapter isolating the simulation engine.
    Allows seamlessly switching between Wokwi CLI MCP, avr8js, or local hardware in V2.
    """

    @abstractmethod
    async def start(self) -> Dict[str, Any]:
        """Starts the hardware simulation session."""
        pass

    @abstractmethod
    async def stop(self) -> Dict[str, Any]:
        """Stops the active simulation session and frees resources."""
        pass

    @abstractmethod
    async def set_control(self, part_id: str, control: str, value: Any) -> Dict[str, Any]:
        """Sets a virtual control attribute on a component (e.g. ultrasonic distance)."""
        pass

    @abstractmethod
    async def read_serial(self, timeout_ms: int = 500) -> str:
        """Reads recent serial output from the simulated MCU."""
        pass

    @abstractmethod
    async def write_serial(self, data: str) -> None:
        """Writes text or command to simulated MCU serial input."""
        pass

    @abstractmethod
    async def read_pin(self, pin: str) -> Optional[int]:
        """Reads digital logic level (0 or 1) of a specific pin."""
        pass

    @abstractmethod
    async def take_screenshot(self) -> Optional[str]:
        """Returns base64 screenshot of any display in the simulation."""
        pass

    @abstractmethod
    def is_running(self) -> bool:
        """Returns True if simulation is currently active."""
        pass
