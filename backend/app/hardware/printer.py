import asyncio
import logging
from abc import ABC, abstractmethod
from typing import Optional, BinaryIO
from dataclasses import dataclass
from io import BytesIO

try:
    from escpos.printer import Usb, Serial, Network, File
    ESCPOS_AVAILABLE = True
except ImportError:
    ESCPOS_AVAILABLE = False

logger = logging.getLogger(__name__)


@dataclass
class TicketData:
    ticket_number: str
    plate: str
    entry_time: str
    spot_number: Optional[str] = None
    vehicle_type: Optional[str] = None
    barcode_data: Optional[str] = None


class Printer(ABC):
    @abstractmethod
    async def print_ticket(self, data: TicketData) -> bool:
        pass
    
    @abstractmethod
    async def print_receipt(self, text: str, barcode: Optional[str] = None) -> bool:
        pass
    
    @abstractmethod
    async def cut_paper(self) -> bool:
        pass
    
    @abstractmethod
    async def test_print(self) -> bool:
        pass


class ESCPOSPrinter(Printer):
    def __init__(
        self,
        connection_type: str = "usb",
        vendor_id: int = 0x04b8,
        product_id: int = 0x0e15,
        serial_port: str = "/dev/ttyUSB0",
        network_host: str = "192.168.1.100",
        network_port: int = 9100,
        file_path: str = "/dev/usb/lp0",
        profile: str = "TM-T88V"
    ):
        self.connection_type = connection_type
        self.vendor_id = vendor_id
        self.product_id = product_id
        self.serial_port = serial_port
        self.network_host = network_host
        self.network_port = network_port
        self.file_path = file_path
        self.profile = profile
        self._printer = None
    
    def _get_printer(self):
        if not ESCPOS_AVAILABLE:
            raise RuntimeError("python-escpos not installed")
        
        if self._printer is None:
            if self.connection_type == "usb":
                self._printer = Usb(self.vendor_id, self.product_id, profile=self.profile)
            elif self.connection_type == "serial":
                self._printer = Serial(self.serial_port, profile=self.profile)
            elif self.connection_type == "network":
                self._printer = Network(self.network_host, self.network_port, profile=self.profile)
            elif self.connection_type == "file":
                self._printer = File(self.file_path, profile=self.profile)
            else:
                raise ValueError(f"Unknown connection type: {self.connection_type}")
        return self._printer
    
    async def print_ticket(self, data: TicketData) -> bool:
        try:
            p = self._get_printer()
            
            p.set(align='center', font='b', width=2, height=2)
            p.text("PARKING PRIVADO\n")
            p.text("================\n\n")
            
            p.set(align='left', font='a', width=1, height=1)
            p.text(f"Ticket: {data.ticket_number}\n")
            p.text(f"Placa:  {data.plate}\n")
            p.text(f"Entrada: {data.entry_time}\n")
            if data.spot_number:
                p.text(f"Plaza:  {data.spot_number}\n")
            if data.vehicle_type:
                p.text(f"Tipo:   {data.vehicle_type}\n")
            
            p.text("\n")
            
            if data.barcode_data:
                p.set(align='center')
                p.barcode(data.barcode_data, 'CODE128', width=3, height=64)
                p.text("\n")
            
            p.text("----------------\n")
            p.text("Conserve su ticket\n")
            p.text("para la salida\n")
            p.text("\n\n\n")
            
            await self.cut_paper()
            return True
        except Exception as e:
            logger.error(f"Print ticket error: {e}")
            return False
    
    async def print_receipt(self, text: str, barcode: Optional[str] = None) -> bool:
        try:
            p = self._get_printer()
            p.set(align='left')
            p.text(text + "\n")
            if barcode:
                p.set(align='center')
                p.barcode(barcode, 'CODE128', width=3, height=64)
                p.text("\n")
            await self.cut_paper()
            return True
        except Exception as e:
            logger.error(f"Print receipt error: {e}")
            return False
    
    async def cut_paper(self) -> bool:
        try:
            p = self._get_printer()
            p.cut()
            return True
        except Exception as e:
            logger.error(f"Cut paper error: {e}")
            return False
    
    async def test_print(self) -> bool:
        try:
            p = self._get_printer()
            p.set(align='center')
            p.text("TEST PRINT\n")
            p.text("==========\n\n")
            p.text("Impresora funcionando\n")
            p.text("correctamente\n\n\n")
            await self.cut_paper()
            return True
        except Exception as e:
            logger.error(f"Test print error: {e}")
            return False


class MockPrinter(Printer):
    def __init__(self, name: str = "mock"):
        self.name = name
        self.printed_jobs = []
    
    async def print_ticket(self, data: TicketData) -> bool:
        job = f"TICKET: {data.ticket_number} | {data.plate} | {data.entry_time}"
        self.printed_jobs.append(job)
        logger.info(f"Mock printer {self.name}: {job}")
        return True
    
    async def print_receipt(self, text: str, barcode: Optional[str] = None) -> bool:
        job = f"RECEIPT: {text[:50]}"
        self.printed_jobs.append(job)
        logger.info(f"Mock printer {self.name}: {job}")
        return True
    
    async def cut_paper(self) -> bool:
        logger.info(f"Mock printer {self.name}: Paper cut")
        return True
    
    async def test_print(self) -> bool:
        logger.info(f"Mock printer {self.name}: Test print")
        return True


class PrinterManager:
    def __init__(self):
        self.printers: dict[str, Printer] = {}
        self.default_printer: Optional[str] = None
    
    def register(self, name: str, printer: Printer, is_default: bool = False):
        self.printers[name] = printer
        if is_default or self.default_printer is None:
            self.default_printer = name
    
    async def print_ticket(self, data: TicketData, printer_name: Optional[str] = None) -> bool:
        name = printer_name or self.default_printer
        printer = self.printers.get(name)
        if not printer:
            logger.error(f"Printer {name} not found")
            return False
        return await printer.print_ticket(data)
    
    async def test_all(self):
        for name, printer in self.printers.items():
            await printer.test_print()