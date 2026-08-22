import asyncio
import logging
from abc import ABC, abstractmethod
from typing import Optional, Callable
from gpiozero import DigitalOutputDevice
from contextlib import asynccontextmanager

logger = logging.getLogger(__name__)


class BarrierController(ABC):
    @abstractmethod
    async def open(self) -> bool:
        pass
    
    @abstractmethod
    async def close(self) -> bool:
        pass
    
    @abstractmethod
    async def pulse(self, duration: float) -> bool:
        pass
    
    @property
    @abstractmethod
    def is_open(self) -> bool:
        pass


class GPIOBarrierController(BarrierController):
    def __init__(self, pin: int, pulse_duration: float = 0.5, active_high: bool = True):
        self.pin = pin
        self.pulse_duration = pulse_duration
        self._device: Optional[DigitalOutputDevice] = None
        self._active_high = active_high
        self._state = False
    
    async def initialize(self):
        try:
            self._device = DigitalOutputDevice(self.pin, active_high=self._active_high, initial_value=False)
            logger.info(f"Barrier initialized on GPIO pin {self.pin}")
        except Exception as e:
            logger.error(f"Failed to initialize barrier on pin {self.pin}: {e}")
            raise
    
    async def cleanup(self):
        if self._device:
            self._device.close()
            self._device = None
    
    async def open(self) -> bool:
        if not self._device:
            return False
        try:
            self._device.on()
            self._state = True
            logger.info(f"Barrier {self.pin} opened")
            return True
        except Exception as e:
            logger.error(f"Failed to open barrier {self.pin}: {e}")
            return False
    
    async def close(self) -> bool:
        if not self._device:
            return False
        try:
            self._device.off()
            self._state = False
            logger.info(f"Barrier {self.pin} closed")
            return True
        except Exception as e:
            logger.error(f"Failed to close barrier {self.pin}: {e}")
            return False
    
    async def pulse(self, duration: float = None) -> bool:
        if not self._device:
            return False
        duration = duration or self.pulse_duration
        try:
            self._device.on()
            self._state = True
            await asyncio.sleep(duration)
            self._device.off()
            self._state = False
            logger.info(f"Barrier {self.pin} pulsed for {duration}s")
            return True
        except Exception as e:
            logger.error(f"Failed to pulse barrier {self.pin}: {e}")
            try:
                self._device.off()
                self._state = False
            except:
                pass
            return False
    
    @property
    def is_open(self) -> bool:
        return self._state


class MockBarrierController(BarrierController):
    def __init__(self, name: str = "mock"):
        self.name = name
        self._state = False
    
    async def initialize(self):
        logger.info(f"Mock barrier {self.name} initialized")
    
    async def cleanup(self):
        pass
    
    async def open(self) -> bool:
        self._state = True
        logger.info(f"Mock barrier {self.name} opened")
        return True
    
    async def close(self) -> bool:
        self._state = False
        logger.info(f"Mock barrier {self.name} closed")
        return True
    
    async def pulse(self, duration: float = 0.5) -> bool:
        self._state = True
        logger.info(f"Mock barrier {self.name} pulsed for {duration}s")
        await asyncio.sleep(duration)
        self._state = False
        return True
    
    @property
    def is_open(self) -> bool:
        return self._state


class BarrierManager:
    def __init__(self):
        self.barriers: dict[str, BarrierController] = {}
        self._callbacks: dict[str, list[Callable]] = {}
    
    def register(self, name: str, barrier: BarrierController):
        self.barriers[name] = barrier
        self._callbacks[name] = []
    
    def on_state_change(self, name: str, callback: Callable):
        if name in self._callbacks:
            self._callbacks[name].append(callback)
    
    async def initialize_all(self):
        for name, barrier in self.barriers.items():
            await barrier.initialize()
    
    async def cleanup_all(self):
        for barrier in self.barriers.values():
            await barrier.cleanup()
    
    async def pulse(self, name: str, duration: float = None) -> bool:
        barrier = self.barriers.get(name)
        if not barrier:
            logger.error(f"Barrier {name} not found")
            return False
        result = await barrier.pulse(duration)
        for callback in self._callbacks.get(name, []):
            try:
                await callback(name, barrier.is_open)
            except Exception as e:
                logger.error(f"Callback error for {name}: {e}")
        return result
    
    def get_state(self, name: str) -> Optional[bool]:
        barrier = self.barriers.get(name)
        return barrier.is_open if barrier else None