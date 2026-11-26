import json
import math
import os
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Iterable


PORT = int(os.environ.get("API_PORT", "8000"))
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
OSRM_URL = "https://router.project-osrm.org/route/v1/driving"

REAL_DRIVERS = [
    {
        "id": 1,
        "name": "วิน มอเตอร์ไซค์ รับจ้าง",
        "address": "ซอยบางกระดี่ 19 แยก 9",
        "lat": 13.6293919,
        "lon": 100.4120262,
        "simulated": False,
        "map_url": "https://www.google.com/maps/place/%E0%B8%A7%E0%B8%B4%E0%B8%99+%E0%B8%A1%E0%B8%AD%E0%B9%80%E0%B8%95%E0%B8%AD%E0%B8%A3%E0%B9%8C%E0%B9%84%E0%B8%8B%E0%B8%84%E0%B9%8C+%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%88%E0%B9%89%E0%B8%B2%E0%B8%87",
    },
    {
        "id": 2,
        "name": "วินมอไซค์ เคหะ อ. (ปากทางเคหะธนบุรี 3)",
        "address": "ซอยพระรามที่ 2 ซอย 62 · เคหะธนบุรี",
        "lat": 13.6494521,
        "lon": 100.419118,
        "simulated": False,
        "map_url": "https://www.google.com/maps/place/%E0%B8%A7%E0%B8%B4%E0%B8%99%E0%B8%A1%E0%B8%AD%E0%B9%84%E0%B8%8B%E0%B8%84%E0%B9%8C+%E0%B9%80%E0%B8%84%E0%B8%AB%E0%B8%B0+%E0%B8%AD.",
    },
]


def build_drivers() -> list[dict]:
    areas = [
        ("แสมดำ", 13.612, 100.402),
        ("เคหะธนบุรี", 13.649, 100.419),
        ("ท่าข้าม", 13.592, 100.432),
        ("บางกระดี่", 13.629, 100.412),
        ("ถนนบางขุนเทียน", 13.565, 100.427),
    ]
    drivers = [dict(driver) for driver in REAL_DRIVERS]
    driver_id = 3
    for area_index, (name, lat, lon) in enumerate(areas):
        for index in range(4):
            offset_lat = ((area_index * 4 + index) % 5 - 2) * 0.0011
            offset_lon = ((area_index * 3 + index) % 5 - 2) * 0.0011
            drivers.append({
                "id": driver_id,
                "name": f"วินจำลอง #{str(driver_id - 2).zfill(2)}",
                "address": f"สุ่มใกล้{name}",
                "lat": round(lat + offset_lat, 6),
                "lon": round(lon + offset_lon, 6),
                "simulated": True,
                "map_url": None,
            })
            driver_id += 1
    return drivers

DRIVERS = build_drivers()


def haversine_km(origin_lat: float, origin_lon: float, lat: float, lon: float) -> float:
    rad_lat = math.radians(lat - origin_lat)
    rad_lon = math.radians(lon - origin_lon)
    a = (
        math.sin(rad_lat / 2) ** 2
        + math.cos(math.radians(origin_lat))
        * math.cos(math.radians(lat))
        * math.sin(rad_lon / 2) ** 2
    )
    return 6371 * 2 * math.atan2(math.sqrt(a), math.sqrt(max(0, 1 - a)))


def external_json(url: str, headers: dict[str, str] | None = None) -> dict:
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "RiakWin-Local-API/1.0", **(headers or {})},
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        return json.load(response)


class ApiHandler(BaseHTTPRequestHandler):
    server_version = "RiakWinAPI/1.0"

    def send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_json(204, {})

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)

        if parsed.path == "/api/health":
            self.send_json(200, {"status": "ok", "service": "riak-win-api"})
        elif parsed.path == "/api/drivers":
            self.send_json(200, {"drivers": DRIVERS, "count": len(DRIVERS)})
        elif parsed.path == "/api/drivers/nearby":
            try:
                lat = float(params["lat"][0])
                lon = float(params["lon"][0])
                radius = float(params.get("radiusKm", ["25"])[0])
            except (KeyError, ValueError, IndexError):
                self.send_json(400, {"error": "ต้องระบุ lat, lon และ radiusKm ที่ถูกต้อง"})
                return
            if not (-90 <= lat <= 90 and -180 <= lon <= 180 and radius > 0):
                self.send_json(400, {"error": "ค่าพิกัดหรือรัศมีไม่ถูกต้อง"})
                return
            nearby = []
            for driver in DRIVERS:
                distance = haversine_km(lat, lon, driver["lat"], driver["lon"])
                if distance <= radius:
                    nearby.append({**driver, "distance_km": round(distance, 3)})
            nearby.sort(key=lambda item: item["distance_km"])
            self.send_json(200, {"drivers": nearby, "count": len(nearby), "radius_km": radius})
        elif parsed.path.startswith("/api/drivers/"):
            try:
                driver_id = int(parsed.path.rsplit("/", 1)[1])
            except ValueError:
                self.send_json(404, {"error": "ไม่พบวินที่ระบุ"})
                return
            driver = next((item for item in DRIVERS if item["id"] == driver_id), None)
            self.send_json(200, driver) if driver else self.send_json(404, {"error": "ไม่พบวินที่ระบุ"})
        elif parsed.path == "/api/geocode":
            query = params.get("q", [""])[0].strip()
            if not query:
                self.send_json(400, {"error": "กรุณาส่งพารามิเตอร์ q"})
                return
            try:
                url = f"{NOMINATIM_URL}?{urllib.parse.urlencode({'format': 'jsonv2', 'limit': 1, 'countrycodes': 'th', 'q': query})}"
                results = external_json(url, {"Accept-Language": "th"})
                if not results:
                    self.send_json(404, {"error": "ไม่พบสถานที่นี้"})
                    return
                result = results[0]
                self.send_json(200, {
                    "point": [float(result["lat"]), float(result["lon"])],
                    "name": result["display_name"],
                })
            except Exception as error:
                self.send_json(502, {"error": f"ค้นหาสถานที่ไม่สำเร็จ: {error}"})
        else:
            self.send_json(404, {"error": "ไม่พบ API ที่ต้องการ"})

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/routes/estimate":
            self.send_json(404, {"error": "ไม่พบ API ที่ต้องการ"})
            return
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(content_length).decode("utf-8"))
            origin = (float(payload["origin_lat"]), float(payload["origin_lon"]))
            destination = (float(payload["destination_lat"]), float(payload["destination_lon"]))
        except (KeyError, ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "ข้อมูลจุดต้นทางและปลายทางไม่ถูกต้อง"})
            return
        if not all(-90 <= point[0] <= 90 and -180 <= point[1] <= 180 for point in (origin, destination)):
            self.send_json(400, {"error": "ค่าพิกัดไม่ถูกต้อง"})
            return
        coordinates = f"{origin[1]},{origin[0]};{destination[1]},{destination[0]}"
        url = f"{OSRM_URL}/{coordinates}?overview=full&geometries=geojson&steps=false"
        try:
            data = external_json(url)
            if data.get("code") != "Ok" or not data.get("routes"):
                self.send_json(404, {"error": "ไม่พบเส้นทางขับขี่ระหว่างจุดที่เลือก"})
                return
            route = data["routes"][0]
            distance_km = route["distance"] / 1000
            duration_minutes = max(1, round(route["duration"] / 60))
            fare = math.ceil((20 + distance_km * 10) / 5) * 5
            self.send_json(200, {
                "distance_meters": route["distance"],
                "duration_seconds": route["duration"],
                "distance_km": round(distance_km, 3),
                "duration_minutes": duration_minutes,
                "estimated_fare": fare,
                "geometry": route["geometry"],
            })
        except Exception as error:
            self.send_json(502, {"error": f"คำนวณเส้นทางไม่สำเร็จ: {error}"})

    def log_message(self, format: str, *args: Iterable[object]) -> None:
        print(f"[{self.log_date_time_string()}] {format % args}")


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), ApiHandler)
    print(f"Riak Win API พร้อมใช้งาน: http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
