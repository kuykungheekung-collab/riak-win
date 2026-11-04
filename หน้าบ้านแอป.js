const http = require("node:http");

const port = Number(process.env.PORT) || 3000;

const page = String.raw`<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f5f7f2">
  <title>วินใกล้ฉัน | บางขุนเทียน</title>
  <link rel="preconnect" href="https://unpkg.com">
  <link rel="preconnect" href="https://tile.openstreetmap.org">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <style>
    :root {
      color-scheme: light;
      --ink: #202b25;
      --muted: #748078;
      --green: #1c704c;
      --green-dark: #15583b;
      --lime: #d7f16b;
      --paper: #fff;
      --line: #e8ede8;
      --soft: #f5f7f2;
      --shadow: 0 16px 48px #293a3014;
      font-family: "Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif;
      font-synthesis: none;
      text-rendering: optimizeLegibility;
    }
    * { box-sizing: border-box; }
    body { margin: 0; color: var(--ink); background: var(--soft); }
    button, input { font: inherit; }
    button { cursor: pointer; }
    .shell { max-width: 1500px; min-height: 100vh; margin: auto; padding: 22px 28px 28px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 20px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-mark { display: grid; width: 46px; height: 46px; place-items: center; border-radius: 15px; background: var(--green); color: white; font-size: 24px; }
    .brand-name { font-size: 20px; font-weight: 800; letter-spacing: -.5px; }
    .brand-note { margin-top: 2px; color: var(--muted); font-size: 12px; }
    .zone-chip { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border: 1px solid #e3e9df; border-radius: 999px; background: white; color: #435249; font-size: 13px; font-weight: 700; }
    .zone-dot { width: 8px; height: 8px; border-radius: 50%; background: #4aa66f; box-shadow: 0 0 0 4px #4aa66f20; }
    .layout { display: grid; grid-template-columns: minmax(355px, 430px) minmax(0, 1fr); gap: 18px; min-height: calc(100vh - 112px); }
    .panel, .map-card { overflow: hidden; border: 1px solid #e8ece6; border-radius: 23px; background: var(--paper); box-shadow: var(--shadow); }
    .panel { display: flex; flex-direction: column; }
    .panel-top { padding: 23px 23px 15px; }
    .eyebrow { color: var(--green); font-size: 11px; font-weight: 800; letter-spacing: 1.4px; }
    h1 { margin: 7px 0 5px; font-size: 25px; letter-spacing: -.5px; }
    .intro { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.65; }
    .form { display: grid; gap: 10px; padding: 8px 23px 19px; }
    .field { display: flex; align-items: center; gap: 11px; min-height: 52px; padding: 0 13px; border: 1px solid var(--line); border-radius: 13px; background: #fff; }
    .field:focus-within { border-color: #83b69a; box-shadow: 0 0 0 3px #1c704c12; }
    .field-symbol { display: grid; width: 22px; color: var(--green); font-size: 17px; place-items: center; }
    .field input { width: 100%; min-width: 0; border: 0; outline: 0; color: var(--ink); background: transparent; font-size: 13px; }
    .field input::placeholder { color: #9aa49c; }
    .icon-button { flex: 0 0 auto; display: grid; width: 34px; height: 34px; border: 0; border-radius: 10px; background: #f0f5ef; color: var(--green); place-items: center; }
    .icon-button:hover { background: #e3efdf; }
    .main-button { display: flex; align-items: center; justify-content: center; gap: 9px; min-height: 49px; border: 0; border-radius: 13px; background: var(--green); color: white; font-size: 14px; font-weight: 800; transition: background .15s, transform .15s; }
    .main-button:hover { background: var(--green-dark); transform: translateY(-1px); }
    .main-button:disabled { cursor: wait; opacity: .7; transform: none; }
    .message { display: none; margin: 0 23px 12px; padding: 10px 12px; border-radius: 11px; color: #785316; background: #fff7dd; font-size: 12px; line-height: 1.5; }
    .message.show { display: block; }
    .section-head { display: flex; justify-content: space-between; align-items: center; padding: 0 23px 11px; }
    .section-head strong { font-size: 14px; }
    .count { color: var(--muted); font-size: 12px; }
    .drivers { display: grid; gap: 8px; padding: 0 15px 14px; overflow-y: auto; max-height: 37vh; }
    .driver { display: flex; align-items: center; gap: 11px; width: 100%; padding: 11px 12px; border: 1px solid transparent; border-radius: 14px; background: #f8faf7; text-align: left; transition: .15s; }
    .driver:hover { border-color: #dce8dd; background: #f3f8f2; }
    .driver.selected { border-color: #8db99a; background: #f0f7ed; box-shadow: inset 0 0 0 1px #8db99a35; }
    .driver-icon { display: grid; flex: 0 0 auto; width: 42px; height: 42px; border-radius: 13px; background: #e8f2e5; place-items: center; font-size: 21px; }
    .driver-info { min-width: 0; flex: 1; }
    .driver-name { overflow: hidden; font-size: 13px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; }
    .driver-sub { margin-top: 3px; color: var(--muted); font-size: 11px; }
    .driver-distance { flex: 0 0 auto; color: var(--green); font-size: 12px; font-weight: 800; }
    .empty { padding: 16px 10px; color: var(--muted); font-size: 13px; line-height: 1.6; text-align: center; }
    .estimate { margin: auto 15px 15px; padding: 15px; border: 1px solid #e7ece3; border-radius: 16px; background: #fbfcf9; }
    .estimate-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
    .estimate-head strong { font-size: 13px; }
    .estimate-badge { padding: 4px 8px; border-radius: 999px; background: #eef4e8; color: #537348; font-size: 10px; font-weight: 800; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
    .stat { min-width: 0; padding: 9px 7px; border-radius: 11px; background: white; text-align: center; }
    .stat-value { overflow: hidden; font-size: 16px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; }
    .stat-label { margin-top: 2px; color: var(--muted); font-size: 10px; }
    .fare-note { margin: 10px 0 0; color: var(--muted); font-size: 10px; line-height: 1.5; }
    .estimate-actions { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: 12px; }
    .maps-button { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 39px; border: 1px solid #dfe8df; border-radius: 11px; background: white; color: var(--green); font-size: 12px; font-weight: 800; text-decoration: none; }
    .maps-button:hover { background: #f3f8f1; }
    .maps-button.disabled { pointer-events: none; color: #a0aaa2; }
    .map-card { position: relative; min-height: 650px; }
    #map { position: absolute; inset: 0; background: #e8eee8; }
    .map-overlay { position: absolute; z-index: 500; top: 16px; left: 16px; display: flex; align-items: center; gap: 8px; padding: 10px 13px; border: 1px solid #e8ece6; border-radius: 12px; background: #fffffff0; box-shadow: 0 3px 14px #26362b16; font-size: 12px; font-weight: 800; backdrop-filter: blur(8px); }
    .map-overlay span { color: var(--muted); font-weight: 500; }
    .legend { position: absolute; z-index: 500; right: 16px; bottom: 17px; display: flex; gap: 12px; padding: 10px 13px; border: 1px solid #e8ece6; border-radius: 12px; background: #fffffff2; box-shadow: 0 3px 14px #26362b16; font-size: 11px; backdrop-filter: blur(8px); }
    .legend-item { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
    .legend-dot { width: 9px; height: 9px; border-radius: 50%; background: #208451; }
    .legend-dot.you { background: #3469d4; }
    .legend-dot.dest { background: #e45b43; }
    .demo-note { padding: 11px 15px; border-top: 1px solid var(--line); color: var(--muted); font-size: 10px; line-height: 1.55; }
    .leaflet-popup-content-wrapper { border-radius: 12px; }
    .leaflet-popup-content { margin: 10px 13px; font-family: inherit; font-size: 12px; }
    @media (max-width: 860px) {
      .shell { padding: 15px; }
      .layout { grid-template-columns: 1fr; }
      .map-card { min-height: 52vh; min-height: 430px; order: -1; }
      .drivers { max-height: 260px; }
      .estimate { margin-top: 0; }
    }
    @media (max-width: 500px) {
      .shell { padding: 11px; }
      header { margin-bottom: 12px; }
      .brand-name { font-size: 17px; }
      .brand-note { font-size: 11px; }
      .zone-chip { padding: 8px 10px; font-size: 11px; }
      .panel-top { padding: 19px 18px 12px; }
      h1 { font-size: 22px; }
      .form { padding: 8px 18px 16px; }
      .message { margin-right: 18px; margin-left: 18px; }
      .section-head { padding-right: 18px; padding-left: 18px; }
      .map-card { min-height: 390px; }
      .legend { left: 12px; right: auto; gap: 8px; padding: 9px; font-size: 10px; }
      .map-overlay { top: 12px; left: 12px; font-size: 11px; }
    }
  </style>
</head>
<body>
  <main class="shell">
    <header>
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">🏍</div>
        <div><div class="brand-name">วินใกล้ฉัน</div><div class="brand-note">เรียกวินง่าย ๆ ในพื้นที่ของคุณ</div></div>
      </div>
      <div class="zone-chip"><i class="zone-dot"></i> พื้นที่ให้บริการ · บางขุนเทียน</div>
    </header>
    <div class="layout">
      <section class="panel" aria-label="ค้นหาวินและคำนวณค่าโดยสาร">
        <div class="panel-top">
          <div class="eyebrow">MOTORCYCLE TAXI · BANGKHUNTHIAN</div>
          <h1>ไปไหน ให้พี่วินไปส่ง 🛵</h1>
          <p class="intro">เลือกปลายทาง แล้วลองเลือกวินจำลองที่อยู่ใกล้จุดรับของคุณ</p>
        </div>
        <div class="form">
          <label class="field">
            <span class="field-symbol" aria-hidden="true">●</span>
            <input id="origin" type="text" value="กดปุ่มเพื่อระบุตำแหน่งปัจจุบัน" readonly aria-label="จุดรับ">
            <button id="locate" class="icon-button" type="button" aria-label="ใช้ตำแหน่งปัจจุบัน" title="ใช้ตำแหน่งปัจจุบัน">⌖</button>
          </label>
          <label class="field">
            <span class="field-symbol" aria-hidden="true">◎</span>
            <input id="destination" type="text" placeholder="พิมพ์สถานที่ปลายทาง" autocomplete="off" aria-label="ปลายทาง">
          </label>
          <button id="search" class="main-button" type="button"><span>⌕</span> ค้นหาปลายทาง</button>
        </div>
        <div id="message" class="message" role="status" aria-live="polite"></div>
        <div class="section-head"><strong>วินใกล้คุณ</strong><span id="driver-count" class="count">กำลังค้นหา...</span></div>
        <div id="drivers" class="drivers"><div class="empty">กำลังสร้างจุดวินจำลอง...</div></div>
        <section class="estimate" aria-label="ประมาณการเดินทาง">
          <div class="estimate-head"><strong>สรุปการเดินทาง</strong><span class="estimate-badge">ราคาโดยประมาณ</span></div>
          <div class="stats">
            <div class="stat"><div id="distance" class="stat-value">—</div><div class="stat-label">ระยะทาง</div></div>
            <div class="stat"><div id="duration" class="stat-value">—</div><div class="stat-label">เวลาเดินทาง</div></div>
            <div class="stat"><div id="fare" class="stat-value">—</div><div class="stat-label">ค่าโดยสาร</div></div>
          </div>
          <p class="fare-note">คิดตัวอย่าง 20 บาทแรก + 10 บาท/กม. ปัดขึ้นทีละ 5 บาท · ราคาจริงให้ตกลงกับวินก่อนเดินทาง</p>
          <div class="estimate-actions"><a id="google-maps" class="maps-button disabled" href="#" target="_blank" rel="noopener noreferrer">↗ เปิดเส้นทางใน Google Maps</a></div>
        </section>
        <div class="demo-note"><strong>โหมดทดลอง:</strong> หมุด “วินจำลอง” เป็นตำแหน่งสุ่มสำหรับทดสอบ ไม่ใช่จุดวินจริงหรือตำแหน่งเรียลไทม์ ส่วนจุดที่พบใน Google Maps อาจมีข้อมูลไม่ครบหรือเปลี่ยนแปลง · <a href="https://www.google.com/maps/search/%E0%B8%A7%E0%B8%B4%E0%B8%99%E0%B8%A1%E0%B8%AD%E0%B9%84%E0%B8%8B%E0%B8%84%E0%B9%8C+%E0%B8%9A%E0%B8%B2%E0%B8%87%E0%B8%82%E0%B8%B8%E0%B8%99%E0%B9%80%E0%B8%97%E0%B8%B5%E0%B8%A2%E0%B8%99" target="_blank" rel="noopener noreferrer">ค้นหาวินจริงใน Google Maps</a></div>
      </section>
      <section class="map-card" aria-label="แผนที่เขตบางขุนเทียน">
        <div id="map" role="application" aria-label="แผนที่แสดงวินและเส้นทาง"></div>
        <div class="map-overlay">📍 บางขุนเทียน <span>กรุงเทพมหานคร</span></div>
        <div class="legend">
          <div class="legend-item"><i class="legend-dot"></i> จุดวินที่พบ</div>
          <div class="legend-item"><i class="legend-dot" style="background:#d9a51c"></i> วินจำลอง · จุดสุ่ม</div>
          <div class="legend-item"><i class="legend-dot you"></i> จุดรับ</div>
          <div class="legend-item"><i class="legend-dot dest"></i> ปลายทาง</div>
        </div>
      </section>
    </div>
  </main>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (() => {
      const center = [13.5927, 100.4268];
      const drivers = [
        {
          id: 1,
          name: "วิน มอเตอร์ไซค์ รับจ้าง",
          address: "ซอยบางกระดี่ 19 แยก 9",
          lat: 13.6293919,
          lon: 100.4120262,
          mapUrl: "https://www.google.com/maps/place/%E0%B8%A7%E0%B8%B4%E0%B8%99+%E0%B8%A1%E0%B8%AD%E0%B9%80%E0%B8%95%E0%B8%AD%E0%B8%A3%E0%B9%8C%E0%B9%84%E0%B8%8B%E0%B8%84%E0%B9%8C+%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%88%E0%B9%89%E0%B8%B2%E0%B8%87/data=!4m7!3m6!1s0x30e2bceb8c3b8da9:0xa8002981deaf6742!8m2!3d13.6293919!4d100.4120262"
        },
        {
          id: 2,
          name: "วินมอไซค์ เคหะ อ. (ปากทางเคหะธนบุรี 3)",
          address: "ซอยพระรามที่ 2 ซอย 62 · เคหะธนบุรี",
          lat: 13.6494521,
          lon: 100.419118,
          mapUrl: "https://www.google.com/maps/place/%E0%B8%A7%E0%B8%B4%E0%B8%99%E0%B8%A1%E0%B8%AD%E0%B9%84%E0%B8%8B%E0%B8%84%E0%B9%8C+%E0%B9%80%E0%B8%84%E0%B8%AB%E0%B8%B0+%E0%B8%AD.+%28%E0%B8%9B%E0%B8%B2%E0%B8%81%E0%B8%97%E0%B8%B2%E0%B8%87%E0%B9%80%E0%B8%84%E0%B8%AB%E0%B8%B0%E0%B8%98%E0%B8%99%E0%B8%9A%E0%B8%B8%E0%B8%A3%E0%B8%B5+3%29/data=!4m7!3m6!1s0x30e2bd99e7455669:0xdc0c176a795f85e1!8m2!3d13.6494521!4d100.419118"
        }
      ];
      const driverAreas = [
        { name: "แสมดำ", lat: 13.612, lon: 100.402 },
        { name: "เคหะธนบุรี", lat: 13.649, lon: 100.419 },
        { name: "ท่าข้าม", lat: 13.592, lon: 100.432 },
        { name: "บางกระดี่", lat: 13.629, lon: 100.412 },
        { name: "ถนนบางขุนเทียน", lat: 13.565, lon: 100.427 }
      ];
      drivers.push(...driverAreas.flatMap((area, areaIndex) =>
        Array.from({ length: 4 }, (_, index) => {
          const id = areaIndex * 4 + index + 3;
          return {
            id,
            name: "วินจำลอง #" + String(id - 2).padStart(2, "0"),
            address: "สุ่มใกล้" + area.name,
            lat: area.lat + (Math.random() - 0.5) * 0.006,
            lon: area.lon + (Math.random() - 0.5) * 0.006,
            simulated: true
          };
        })
      ));
      const $ = (id) => document.getElementById(id);
      const state = { origin: null, accuracy: null, destination: null, destinationName: "", selected: null, routeLayer: null, driverRouteLayer: null, markers: new Map(), locationWatchId: null, routeOrigin: null, hasLiveLocation: false };
      const message = (text) => {
        $("message").textContent = text;
        $("message").classList.toggle("show", Boolean(text));
      };
      const map = window.L ? L.map("map", { zoomControl: false }).setView(center, 12) : null;
      if (map) {
        L.control.zoom({ position: "bottomright" }).addTo(map);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(map);
      } else {
        message("โหลดแผนที่ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วรีเฟรชหน้า");
      }

      const icon = (emoji, color) => window.L ? L.divIcon({
        className: "",
        html: '<div style="width:36px;height:36px;border:3px solid white;border-radius:13px;background:' + color + ';box-shadow:0 3px 12px #20352b45;display:grid;place-items:center;font-size:18px">' + emoji + '</div>',
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      }) : null;
      const driverIcon = icon("🏍", "#218250");
      const simulatedDriverIcon = icon("🏍", "#d9a51c");
      const selectedIcon = icon("🏍", "#15583b");
      const userIcon = icon("●", "#3469d4");
      const destinationIcon = icon("◎", "#e45b43");
      if (map) {
        drivers.forEach((driver) => {
          const marker = L.marker([driver.lat, driver.lon], { icon: driver.simulated ? simulatedDriverIcon : driverIcon }).addTo(map);
          const popup = document.createElement("div");
          const name = document.createElement("strong");
          name.textContent = driver.name;
          const address = document.createElement("div");
          address.textContent = driver.simulated ? driver.address + " · ตำแหน่งสุ่มสำหรับทดลอง" : driver.address;
          popup.append(name, address);
          if (driver.mapUrl) {
            const source = document.createElement("a");
            source.href = driver.mapUrl;
            source.target = "_blank";
            source.rel = "noopener noreferrer";
            source.textContent = "ดูข้อมูลใน Google Maps";
            popup.append(source);
          }
          marker.bindPopup(popup);
          state.markers.set(driver.id, marker);
        });
      }
      const distanceKm = (a, b) => {
        const rad = (value) => value * Math.PI / 180;
        const dLat = rad(b[0] - a[0]);
        const dLon = rad(b[1] - a[1]);
        const value = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
      };
      const formatKm = (km) => km < 1 ? Math.round(km * 1000) + " ม." : km.toFixed(1) + " กม.";
      const updateDrivers = () => {
        const nearby = state.origin ? drivers.map((driver) => ({ ...driver, distance: distanceKm(state.origin, [driver.lat, driver.lon]) }))
          .filter((driver) => driver.distance <= 25)
          .sort((a, b) => a.distance - b.distance) : [];
        const list = $("drivers");
        list.replaceChildren();
        $("driver-count").textContent = !state.origin
          ? drivers.length + " จุดรวม · รอตำแหน่ง"
          : nearby.length
            ? nearby.length + " จุด · มีตำแหน่งจำลอง"
            : "ไม่พบจุดใกล้จุดรับ";
        if (!nearby.length) {
          const empty = document.createElement("div");
          empty.className = "empty";
          empty.textContent = state.origin ? "ไม่พบจุดวินที่บันทึกไว้ใกล้ตำแหน่งนี้ · ดูผลค้นหาเพิ่มเติมใน Google Maps ได้ด้านล่าง" : "กดปุ่มเป้าหมายข้างช่องจุดรับ แล้วอนุญาตให้ใช้ตำแหน่ง เพื่อค้นหาวินใกล้คุณ";
          list.append(empty);
        }
        nearby.forEach((driver) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "driver" + (state.selected === driver.id ? " selected" : "");
          button.setAttribute("aria-pressed", String(state.selected === driver.id));
          const badge = document.createElement("span");
          badge.className = "driver-icon";
          badge.textContent = "🏍";
          const info = document.createElement("span");
          info.className = "driver-info";
          const name = document.createElement("span");
          name.className = "driver-name";
          name.textContent = driver.name;
          const sub = document.createElement("span");
          sub.className = "driver-sub";
          sub.textContent = driver.simulated ? driver.address + " · จุดสุ่ม" : driver.address;
          info.append(name, sub);
          const distance = document.createElement("span");
          distance.className = "driver-distance";
          distance.textContent = formatKm(driver.distance);
          button.append(badge, info, distance);
          button.addEventListener("click", () => selectDriver(driver.id));
          list.append(button);
        });
        if (state.selected && !nearby.some((driver) => driver.id === state.selected)) {
          state.selected = null;
          updateSelectedMarker();
        }
      };
      const updateSelectedMarker = () => {
        drivers.forEach((driver) => {
          const marker = state.markers.get(driver.id);
          if (marker) marker.setIcon(driver.id === state.selected ? selectedIcon : driver.simulated ? simulatedDriverIcon : driverIcon);
        });
        if (state.selected) {
          const driver = drivers.find((item) => item.id === state.selected);
          const button = Array.from(document.querySelectorAll(".driver")).find((item) => item.getAttribute("aria-pressed") === "true");
          if (button) button.scrollIntoView({ block: "nearest", behavior: "smooth" });
          if (driver && map) state.markers.get(driver.id).openPopup();
          if (driver && state.origin && map) {
            if (state.driverRouteLayer) map.removeLayer(state.driverRouteLayer);
            state.driverRouteLayer = L.polyline([[driver.lat, driver.lon], state.origin], { color: "#238352", weight: 4, opacity: .55, dashArray: "7 8" }).addTo(map);
          }
        } else if (state.driverRouteLayer && map) {
          map.removeLayer(state.driverRouteLayer);
          state.driverRouteLayer = null;
        }
      };
      const selectDriver = (id) => {
        state.selected = id;
        updateDrivers();
        updateSelectedMarker();
        updateFare();
      };
      const updateFare = () => {
        if (!state.destination || !state.origin) return;
        const route = state.routeResult;
        if (!route) return;
        const km = route.distance / 1000;
        $("distance").textContent = formatKm(km);
        $("duration").textContent = Math.max(1, Math.round(route.duration / 60)) + " นาที";
        $("fare").textContent = (Math.ceil((20 + km * 10) / 5) * 5).toLocaleString("th-TH") + " ฿";
        const params = new URLSearchParams({
          api: "1",
          origin: state.origin[0] + "," + state.origin[1],
          destination: state.destination[0] + "," + state.destination[1],
          travelmode: "driving"
        });
        $("google-maps").href = "https://www.google.com/maps/dir/?" + params.toString();
        $("google-maps").classList.remove("disabled");
      };
      const geocode = async (query) => {
        const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=th&q=" + encodeURIComponent(query);
        const response = await fetch(url, { headers: { "Accept-Language": "th" } });
        if (!response.ok) throw new Error("ค้นหาสถานที่ไม่สำเร็จ (" + response.status + ")");
        const results = await response.json();
        if (!results.length) throw new Error("ไม่พบสถานที่นี้ ลองใส่ชื่อสถานที่หรือที่อยู่ให้ละเอียดขึ้น");
        return { point: [Number(results[0].lat), Number(results[0].lon)], name: results[0].display_name };
      };
      const getRoute = async (points) => {
        const coordinates = points.map((point) => point[1] + "," + point[0]).join(";");
        const response = await fetch("https://router.project-osrm.org/route/v1/driving/" + coordinates + "?overview=full&geometries=geojson&steps=false");
        if (!response.ok) throw new Error("คำนวณเส้นทางไม่สำเร็จ (" + response.status + ")");
        const data = await response.json();
        if (data.code !== "Ok" || !data.routes || !data.routes[0]) throw new Error("ไม่พบเส้นทางขับขี่ระหว่างจุดที่เลือก");
        return data.routes[0];
      };
      const searchDestination = async () => {
        if (!state.origin) {
          message("กรุณากดปุ่มตำแหน่งปัจจุบันและอนุญาตการเข้าถึงตำแหน่งก่อนค้นหาเส้นทาง");
          return;
        }
        const query = $("destination").value.trim();
        if (!query) {
          message("พิมพ์ชื่อสถานที่ปลายทางก่อนค้นหา");
          $("destination").focus();
          return;
        }
        const button = $("search");
        button.disabled = true;
        button.textContent = "กำลังค้นหาเส้นทาง...";
        message("");
        try {
          const result = await geocode(query);
          const route = await getRoute([state.origin, result.point]);
          state.destination = result.point;
          state.destinationName = result.name;
          state.routeResult = route;
          state.routeOrigin = state.origin;
          if (state.routeLayer && map) map.removeLayer(state.routeLayer);
          if (map) {
            state.destinationMarker?.remove();
            state.destinationMarker = L.marker(result.point, { icon: destinationIcon }).addTo(map);
            const popup = document.createElement("span");
            popup.textContent = "ปลายทาง: " + query;
            state.destinationMarker.bindPopup(popup);
            state.routeLayer = L.geoJSON(route.geometry, { style: { color: "#258456", weight: 5, opacity: .85 } }).addTo(map);
            map.fitBounds(state.routeLayer.getBounds(), { padding: [55, 55], maxZoom: 15 });
          }
          updateFare();
          $("destination").value = query;
          message("เส้นทางไป " + query + " พร้อมแล้ว · " + formatKm(route.distance / 1000));
        } catch (error) {
          message(error.message || "เกิดข้อผิดพลาดในการค้นหาเส้นทาง");
        } finally {
          button.disabled = false;
          button.innerHTML = "<span>⌕</span> ค้นหาปลายทาง";
        }
      };
      const updateOrigin = async (point, accuracy) => {
        state.origin = point;
        state.accuracy = accuracy;
        if (map) {
          if (state.originMarker) state.originMarker.remove();
          if (state.accuracyCircle) state.accuracyCircle.remove();
          state.originMarker = L.marker(point, { icon: userIcon }).addTo(map).bindPopup("ตำแหน่งจากอุปกรณ์ · ±" + Math.round(accuracy) + " ม.");
          state.accuracyCircle = L.circle(point, { radius: accuracy, color: "#3469d4", weight: 1, fillColor: "#3469d4", fillOpacity: 0.12 }).addTo(map);
        }
        updateDrivers();
        updateSelectedMarker();
        if (state.destination && (!state.routeOrigin || distanceKm(state.routeOrigin, point) >= 0.1)) {
          const route = await getRoute([state.origin, state.destination]);
          state.routeResult = route;
          state.routeOrigin = point;
          if (state.routeLayer && map) map.removeLayer(state.routeLayer);
          if (map) {
            state.routeLayer = L.geoJSON(route.geometry, { style: { color: "#258456", weight: 5, opacity: .85 } }).addTo(map);
          }
          updateFare();
        }
        if (map) map.panTo(point);
      };
      $("search").addEventListener("click", searchDestination);
      $("destination").addEventListener("keydown", (event) => {
        if (event.key === "Enter") searchDestination();
      });
      const locationError = (error) => {
        const reasons = {
          1: "ยังไม่ได้รับอนุญาตให้ใช้ตำแหน่ง กรุณาอนุญาตในเบราว์เซอร์",
          2: "ระบุตำแหน่งไม่สำเร็จ กรุณาลองอีกครั้ง",
          3: "การระบุตำแหน่งใช้เวลานานเกินไป กรุณาลองอีกครั้ง"
        };
        message(reasons[error.code] || "ไม่สามารถเข้าถึงตำแหน่งได้");
        if (error.code === 1 && state.locationWatchId !== null) {
          navigator.geolocation.clearWatch(state.locationWatchId);
          state.locationWatchId = null;
          state.hasLiveLocation = false;
          $("locate").textContent = "⌖";
          $("locate").title = "ใช้ตำแหน่งปัจจุบัน";
          $("locate").setAttribute("aria-label", "ใช้ตำแหน่งปัจจุบัน");
        }
      };
      $("locate").addEventListener("click", () => {
        if (!navigator.geolocation) {
          message("เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง");
          return;
        }
        if (state.locationWatchId !== null) {
          navigator.geolocation.clearWatch(state.locationWatchId);
          state.locationWatchId = null;
          state.hasLiveLocation = false;
          $("locate").textContent = "⌖";
          $("locate").title = "ใช้ตำแหน่งปัจจุบัน";
          $("locate").setAttribute("aria-label", "ใช้ตำแหน่งปัจจุบัน");
          $("origin").value = "ตำแหน่งล่าสุด · หยุดติดตามแล้ว";
          message("หยุดติดตามตำแหน่งแล้ว");
          return;
        }
        message("กำลังขอตำแหน่งจากอุปกรณ์...");
        state.hasLiveLocation = false;
        $("locate").textContent = "■";
        $("locate").title = "หยุดติดตามตำแหน่ง";
        $("locate").setAttribute("aria-label", "หยุดติดตามตำแหน่ง");
        state.locationWatchId = navigator.geolocation.watchPosition(async (position) => {
          const point = [position.coords.latitude, position.coords.longitude];
          const accuracy = position.coords.accuracy;
          if (!Number.isFinite(point[0]) || !Number.isFinite(point[1]) || Math.abs(point[0]) > 90 || Math.abs(point[1]) > 180 || !Number.isFinite(accuracy)) {
            message("อุปกรณ์ส่งค่าตำแหน่งไม่ถูกต้อง กรุณาลองเปิดตำแหน่งอีกครั้ง");
            return;
          }
          $("origin").value = point[0].toFixed(6) + ", " + point[1].toFixed(6) + " · ±" + Math.round(accuracy) + " ม.";
          try {
            await updateOrigin(point, accuracy);
            if (!state.hasLiveLocation && map) map.setView(point, 16);
            state.hasLiveLocation = true;
            message(accuracy > 100
              ? "ตำแหน่งจากอุปกรณ์คลาดเคลื่อนได้ประมาณ ±" + Math.round(accuracy) + " เมตร · ลองเปิด GPS/บริการตำแหน่งเพื่อความแม่นยำขึ้น"
              : "กำลังติดตามตำแหน่งจากอุปกรณ์ · คลาดเคลื่อนประมาณ ±" + Math.round(accuracy) + " เมตร");
          } catch (error) {
            message("อัปเดตจุดรับแล้ว แต่คำนวณเส้นทางใหม่ไม่สำเร็จ: " + error.message);
          }
        }, locationError, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
      });
      updateDrivers();
      if (map) {
        map.fitBounds(L.latLngBounds(drivers.map((driver) => [driver.lat, driver.lon])).pad(.2));
      }
    })();
  </script>
</body>
</html>`;

http.createServer((request, response) => {
  if (request.url === "/" || request.url === "/index.html") {
    response.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(page);
    return;
  }
  response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("ไม่พบหน้าที่ต้องการ");
}).listen(port, "127.0.0.1", () => {
  console.log("แอปพร้อมใช้งาน: http://localhost:" + port);
});