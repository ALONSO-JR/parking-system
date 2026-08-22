import asyncio
import logging
from typing import Optional, Dict, Any
from contextlib import asynccontextmanager

from app.hardware.barrier import BarrierManager, GPIOBarrierController, MockBarrierController
from app.hardware.rfid import RFIDManager, SerialRFIDReader, MockRFIDReader, RFIDTag
from app.hardware.printer import PrinterManager, ESCPOSPrinter, MockPrinter, TicketData
from app.hardware.anpr import ANPRClient, MockANPRClient, PlateResult
from app.core.config import settings

logger = logging.getLogger(__name__)


class HardwareManager:
    def __init__(self, use_mock: bool = False):
        self.use_mock = use_mock
        self.barriers = BarrierManager()
        self.rfid = RFIDManager()
        self.printers = PrinterManager()
        self.anpr: Optional[ANPRClient] = None
        self._initialized = False
    
    async def initialize(self):
        if self._initialized:
            return
        
        if self.use_mock:
            await self._init_mock()
        else:
            await self._init_real()
        
        self._initialized = True
        logger.info("Hardware manager initialized")
    
    async def _init_mock(self):
        entry_barrier = MockBarrierController("entry")
        exit_barrier = MockBarrierController("exit")
        self.barriers.register("entry", entry_barrier)
        self.barriers.register("exit", exit_barrier)
        
        rfid_entry = MockRFIDReader("entry")
        rfid_exit = MockRFIDReader("exit")
        self.rfid.register("entry", rfid_entry)
        self.rfid.register("exit", rfid_exit)
        
        printer = MockPrinter("main")
        self.printers.register("main", printer, is_default=True)
        
        self.anpr = MockANPRClient()
        
        await self.barriers.initialize_all()
        await self.rfid.start_all()
    
    async def _init_real(self):
        entry_barrier = GPIOBarrierController(
            pin=settings.BARRIER_ENTRY_PIN,
            pulse_duration=settings.BARRIER_PULSE_DURATION
        )
        exit_barrier = GPIOBarrierController(
            pin=settings.BARRIER_EXIT_PIN,
            pulse_duration=settings.BARRIER_PULSE_DURATION
        )
        self.barriers.register("entry", entry_barrier)
        self.barriers.register("exit", exit_barrier)
        
        rfid_entry = SerialRFIDReader(
            port=settings.RFID_PORT,
            baudrate=9600,
            timeout=1.0
        )
        self.rfid.register("entry", rfid_entry)
        
        printer = ESCPOSPrinter(
            connection_type="file",
            file_path=settings.PRINTER_PORT
        )
        self.printers.register("main", printer, is_default=True)
        
        self.anpr = ANPRClient(
            base_url=settings.ANPR_URL,
            token=settings.ANPR_TOKEN,
            regions=["es", "mx", "ar", "cl", "co", "pe"]
        )
        
        await self.barriers.initialize_all()
        await self.rfid.start_all()
    
    async def cleanup(self):
        await self.barriers.cleanup_all()
        await self.rfid.stop_all()
        if self.anpr:
            await self.anpr.close()
        self._initialized = False
        logger.info("Hardware manager cleaned up")
    
    async def process_entry(
        self,
        plate: str,
        ticket_number: str,
        spot_number: Optional[str] = None,
        vehicle_type: Optional[str] = None
    ) -> bool:
        success = await self.barriers.pulse("entry")
        if success:
            ticket_data = TicketData(
                ticket_number=ticket_number,
                plate=plate,
                entry_time=asyncio.get_event_loop().time(),
                spot_number=spot_number,
                vehicle_type=vehicle_type,
                barcode_data=ticket_number
            )
            await self.printers.print_ticket(ticket_data)
        return success
    
    async def process_exit(self, barrier_name: str = "exit") -> bool:
        return await self.barriers.pulse(barrier_name)
    
    async def recognize_plate(self, image_bytes: bytes) -> list[PlateResult]:
        if not self.anpr:
            return []
        return await self.anpr.recognize_from_bytes(image_bytes)
    
    def set_rfid_callback(self, reader_name: str, callback):
        reader = self.rfid.readers.get(reader_name)
        if reader:
            reader.set_callback(callback)
    
    def set_barrier_callback(self, barrier_name: str, callback):
        self.barriers.on_state_change(barrier_name, callback)
    
    def get_status(self) -> Dict[str, Any]:
        return {
            "barriers": {
                name: {"is_open": barrier.is_open}
                for name, barrier in self.barriers.barriers.items()
            },
            "rfid_readers": list(self.rfid.readers.keys()),
            "printers": list(self.printers.printers.keys()),
            "anpr_available": self.anpr is not None,
            "initialized": self._initialized,
            "mock_mode": self.use_mock
        }


_hardware_manager: Optional[HardwareManager] = None


async def get_hardware_manager() -> HardwareManager:
    global _hardware_manager
    if _hardware_manager is None:
        _hardware_manager = HardwareManager(use_mock=True)
        await _hardware_manager.initialize()
    return _hardware_manager


@asynccontextmanager
async def hardware_lifespan():
    global _hardware_manager
    _hardware_manager = HardwareManager(use_mock=True)
    await _hardware_manager.initialize()
    try:
        yield _hardware_manager
    finally:
        await _hardware_manager.cleanup()
        _hardware_manager = None