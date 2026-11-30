const $ = id => document.getElementById(id);
let current = { lat: null, lon: null }, trekActive = false, map, marker;
const QUEUE_KEY = "trekkersafe_pending_incidents_v1";
function queue() { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]") } catch { return [] } }
function saveQueue(q) { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); refreshQueue() }
function refreshQueue() { const n = queue().length; $("queueCount").textContent = n; $("pendingCount").textContent = n }
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2600) }
function log(msg) { const box = $("activity"); if (box.querySelector(".muted")) box.innerHTML = ""; const p = document.createElement("p"); p.className = "activity-item"; p.textContent = msg; box.prepend(p) }
function network() { const on = navigator.onLine; $("networkPill").textContent = on ? "ONLINE" : "OFFLINE"; $("networkPill").style.color = on ? "#6ee7a2" : "#ffb5b5"; $("internetState").textContent = on ? "Connected" : "Disconnected" }
function initMap() {
    map = L.map("map").setView([23.25, 77.4], 13);

    L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
            maxZoom: 19,
            attribution: "Tiles © Esri"
        }
    ).addTo(map);
}
function setLocation(lat, lon) { current = { lat, lon }; $("coords").textContent = `${lat.toFixed(5)}, ${lon.toFixed(5)}`; if (marker) marker.setLatLng([lat, lon]); else marker = L.marker([lat, lon]).addTo(map); map.setView([lat, lon], 15) }

function getGPS() {
    if (!navigator.geolocation) {
        toast("GPS is not available in this browser");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            setLocation(lat, lon);
            toast("GPS location updated successfully");
        },
        (error) => {
            toast("Unable to get GPS: " + error.message);
        },
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}

async function submitIncident(type, details) {
    const item = { client_id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), trekker_name: $("trekkerName").value || "Demo Trekker", incident_type: type, latitude: current.lat, longitude: current.lon, details, created_at: new Date().toISOString(), delivery: "PENDING_SYNC" };
    const q = queue(); q.push(item); saveQueue(q); log(`${type.replaceAll("_", " ")} created · saved locally`);
    toast("Emergency saved locally");
    if (navigator.onLine) await syncQueue();
}

async function syncQueue() {
    if (!navigator.onLine) { toast("Offline: incident remains safely queued"); return }
    let q = queue(), remaining = [];
    for (const item of q) { try { const res = await fetch("/api/incidents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...item, delivery: "SERVER_RECEIVED" }) }); if (!res.ok) throw new Error("server error"); const data = await res.json(); log(`Incident #${data.id} synchronized · ${data.severity}`) } catch (e) { remaining.push(item) } }
    saveQueue(remaining); toast(remaining.length ? "Some messages remain queued" : "Synchronization complete");
}
window.addEventListener("online", () => { network(); syncQueue() }); window.addEventListener("offline", network);

let gpsWatchId = null;
let routeHistory = [];

$("startTrek").onclick = () => {
    if (trekActive) {
        toast("Trek is already active");
        return;
    }

    trekActive = true;
    routeHistory = [];

    $("trekStatus").textContent = "Trek active";
    $("trekDot").classList.add("on");

    log("Trek started");

    if (!navigator.geolocation) {
        toast("GPS is not supported by this browser");
        return;
    }

    gpsWatchId = navigator.geolocation.watchPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            setLocation(lat, lon);

            routeHistory.push({
                latitude: lat,
                longitude: lon,
                timestamp: new Date().toISOString()
            });

            log("GPS updated: " + lat.toFixed(5) + ", " + lon.toFixed(5));
        },
        (error) => {
            toast("GPS tracking error: " + error.message);
        },
        {
            enableHighAccuracy: true,
            maximumAge: 5000,
            timeout: 15000
        }
    );
};

$("endTrek").onclick = () => {
    trekActive = false;

    if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
        gpsWatchId = null;
    }

    $("trekStatus").textContent = "Trek ended";
    $("trekDot").classList.remove("on");

    log("Trek ended. Recorded GPS points: " + routeHistory.length);
};

$("sosBtn").onclick = () => submitIncident("MANUAL_SOS", "Manual emergency SOS activated by trekker");
$("fallBtn").onclick = () => submitIncident("FALL_SIMULATION", "Demonstration event: simulated fall detection; no physical sensor connected");
$("deviationBtn").onclick = () => submitIncident("ROUTE_DEVIATION", "Demonstration event: simulated route deviation");
$("locateBtn").onclick = getGPS;
$("demoLocation").onclick = () => { setLocation(23.25, 77.4); toast("Demo coordinates loaded") };
$("syncBtn").onclick = syncQueue;
initMap(); network(); refreshQueue();
