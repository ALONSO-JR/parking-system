import asyncio
import logging
import serial
from abc import ABC, abstractmethod
from typing import Optional, Callable, Awaitable
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass
class RFIDTag:
    tag_id: str
    timestamp: float
    raw_data: str


class RFIDReader(ABC):
    @abstractmethod
    async def start(self) -> None:
        pass
    
    @abstractmethod
    async def stop(self) -> None:
        pass
    
    @abstractmethod
    def set_callback(self, callback: Callable[[RFIDTag], Awaitable[None]]) -> None:
        pass


class SerialRFIDReader(RFIDReader):
    def __init__(
        self,
        port: str = "/dev/ttyUSB0",
        baudrate: int = 9600,
        timeout: float = 1.0,
        tag_prefix: str = "",
        tag_suffix: str = "\r\n"
    ):
        self.port = port
        self.baudrate = baudrate
        self.timeout = timeout
        self.tag_prefix = tag_prefix
        self.tag_suffix = tag_suffix
        self._serial: Optional[serial.Serial] = None
        self._task: Optional[asyncio.Task] = None
        self._callback: Optional[Callable[[RFIDTag], Awaitable[None]]] = None
        self._running = False
    
    async def start(self) -> None:
        try:
            self._serial = serial.Serial(
                port=self.port,
                baudrate=self.baudrate,
                timeout=self.timeout,
                bytesize=serial.EIGHTBITS,
                parity=serial.PARITY_NONE,
                stopbits=serial.STOPBITS_ONE
            )
            self._running = True
            self._task = asyncio.create_task(self._read_loop())
            logger.info(f"RFID reader started on {self.port}")
        except Exception as e:
            logger.error(f"Failed to start RFID reader on {self.port}: {e}")
            raise
    
    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        if self._serial and self._serial.is_open:
            self._serial.close()
        logger.info(f"RFID reader stopped on {self.port}")
    
    def set_callback(self, callback: Callable[[RFIDTag], Awaitable[None]]) -> None:
        self._callback = callback
    
    async def _read_loop(self) -> None:
        buffer = ""
        while self._running:
            try:
                if self._serial and self._serial.in_waiting:
                    data = self._serial.read(self._serial.in_waiting).decode('utf-8', errors='ignore')
                    buffer += data
                    
                    while self.tag_suffix in buffer:
                        tag_data, buffer = buffer.split(self.tag_suffix, 1)
                        if self.tag_prefix and not tag_data.startswith(self.tag_prefix):
                            continue
                        
                        tag_id = tag_data[len(self.tag_prefix):].strip()
                        if tag_id:
                            tag = RFIDTag(
                                tag_id=tag_id,
                                timestamp=asyncio.get_event_loop().time(),
                                raw_data=tag_data
                            )
                            if self._callback:
                                try:
                                    await self._callback(tag)
                                except Exception as e:
                                    logger.error(f"RFID callback error: {e}")
                await asyncio.sleep(0.01)
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"RFID read error: {e}")
                await asyncio.sleep(0.1)


class MockRFIDReader(RFIDReader):
    def __init__(self, name: str = "mock"):
        self.name = name
        self._task: Optional[asyncio.Task] = None
        self._callback: Optional[Callable[[RFIDTag], Awaitable[None]]] = None
        self._running = False
    
    async def start(self) -> None:
        self._running = True
        logger.info(f"Mock RFID reader {self.name} started")
    
    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
        logger.info(f"Mock RFID reader {self.name} stopped")
    
    def set_callback(self, callback: Callable[[RFIDTag], Awaitable[None]]) -> None:
        self._callback = callback
    
    async def simulate_tag(self, tag_id: str) -> None:
        if self._callback:
            tag = RFIDTag(
                tag_id=tag_id,
                timestamp=asyncio.get_event_loop().time(),
                raw_data=tag_id
            )
            await self._callback(tag)


class RFIDManager:
    def __init__(self):
        self.readers: dict[str, RFIDReader] = {}
    
    def register(self, name: str, reader: RFIDReader):
        self.readers[name] = reader
    
    async def start_all(self):
        for name, reader in self.readers.items():
            await reader.start()
    
    async def stop_all(self):
        for reader in self.readers.values():
            await reader.stop()