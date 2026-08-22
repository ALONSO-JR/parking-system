import asyncio
import base64
import logging
import httpx
from typing import Optional
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

logger = logging.getLogger(__name__)


@dataclass
class PlateResult:
    plate: str
    confidence: float
    region: Optional[str] = None
    image_path: Optional[str] = None
    timestamp: datetime = None
    
    def __post_init__(self):
        if self.timestamp is None:
            self.timestamp = datetime.now()


class ANPRClient:
    def __init__(
        self,
        base_url: str = "http://localhost:8080",
        token: Optional[str] = None,
        regions: list[str] = None,
        timeout: float = 10.0
    ):
        self.base_url = base_url.rstrip('/')
        self.token = token
        self.regions = regions or ["es", "mx", "ar", "cl", "co", "pe"]
        self.timeout = timeout
        self._client: Optional[httpx.AsyncClient] = None
    
    async def _get_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            headers = {}
            if self.token:
                headers["Authorization"] = f"Token {self.token}"
            self._client = httpx.AsyncClient(
                base_url=self.base_url,
                headers=headers,
                timeout=self.timeout
            )
        return self._client
    
    async def close(self):
        if self._client and not self._client.is_closed:
            await self._client.aclose()
    
    async def recognize_from_file(self, image_path: str) -> list[PlateResult]:
        client = await self._get_client()
        path = Path(image_path)
        if not path.exists():
            raise FileNotFoundError(f"Image not found: {image_path}")
        
        with open(path, "rb") as f:
            files = {"upload": (path.name, f, "image/jpeg")}
            data = {"regions": ",".join(self.regions)}
            response = await client.post("/api/v1/plate-reader/", files=files, data=data)
        
        response.raise_for_status()
        return self._parse_results(response.json())
    
    async def recognize_from_bytes(self, image_bytes: bytes, filename: str = "image.jpg") -> list[PlateResult]:
        client = await self._get_client()
        files = {"upload": (filename, image_bytes, "image/jpeg")}
        data = {"regions": ",".join(self.regions)}
        response = await client.post("/api/v1/plate-reader/", files=files, data=data)
        response.raise_for_status()
        return self._parse_results(response.json())
    
    async def recognize_from_base64(self, base64_image: str) -> list[PlateResult]:
        image_bytes = base64.b64decode(base64_image)
        return await self.recognize_from_bytes(image_bytes)
    
    def _parse_results(self, data: dict) -> list[PlateResult]:
        results = []
        for result in data.get("results", []):
            plate = result.get("plate", "").upper().replace(" ", "")
            confidence = result.get("confidence", 0.0)
            region = result.get("region", {}).get("code") if result.get("region") else None
            
            if plate and confidence > 0.5:
                results.append(PlateResult(
                    plate=plate,
                    confidence=confidence,
                    region=region
                ))
        return results
    
    async def health_check(self) -> bool:
        try:
            client = await self._get_client()
            response = await client.get("/health")
            return response.status_code == 200
        except Exception:
            return False


class MockANPRClient(ANPRClient):
    def __init__(self):
        super().__init__("http://mock")
        self.mock_plates = ["1234ABC", "5678DEF", "9012GHI", "3456JKL"]
        self.call_count = 0
    
    async def recognize_from_file(self, image_path: str) -> list[PlateResult]:
        self.call_count += 1
        plate = self.mock_plates[self.call_count % len(self.mock_plates)]
        return [PlateResult(plate=plate, confidence=0.95, region="es")]
    
    async def recognize_from_bytes(self, image_bytes: bytes, filename: str = "image.jpg") -> list[PlateResult]:
        return await self.recognize_from_file(filename)
    
    async def health_check(self) -> bool:
        return True