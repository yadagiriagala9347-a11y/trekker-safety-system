let map, markers=[];


function init() {
    map = L.map("adminMap").setView([23.25, 77.4], 5);

    L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
            maxZoom: 19,
            attribution: "Tiles © Esri"
        }
    ).addTo(map);
}


function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function refresh(){
 const [ir,sr]=await Promise.all([fetch("/api/incidents"),fetch("/api/stats")]);const incidents=await ir.json(),stats=await sr.json();
 for(const k of ["total","pending","assigned","resolved"])document.getElementById(k).textContent=stats[k];
 const box=document.getElementById("incidents");box.innerHTML=incidents.length?"":"<p class='muted'>No incidents reported yet. Trigger an SOS from the trekker portal.</p>";
 incidents.forEach(x=>{
  const div=document.createElement("div");div.className="activity-item";
  div.innerHTML=`<strong>${esc(x.trekker_name)} · #${x.id}</strong><span class="tag ${esc(x.severity)}">${esc(x.severity)}</span><small>${esc(x.incident_type)} · Risk ${x.risk_score}/100<br>${new Date(x.created_at).toLocaleString()}<br>Location: ${x.latitude??"N/A"}, ${x.longitude??"N/A"}</small><p><small>Status: ${esc(x.status)}</small></p><div class="actions"><button class="small secondary" data-id="${x.id}" data-status="ASSIGNED">Assign</button><button class="small secondary" data-id="${x.id}" data-status="RESOLVED">Resolve</button></div>`;
  box.appendChild(div);
  if(x.latitude!=null&&x.longitude!=null)L.marker([x.latitude,x.longitude]).addTo(map).bindPopup(`${esc(x.trekker_name)}: ${esc(x.severity)}`);
 });
 box.querySelectorAll("button[data-id]").forEach(b=>b.onclick=async()=>{await fetch(`/api/incidents/${b.dataset.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:b.dataset.status})});refresh()});
}
document.getElementById("refresh").onclick=refresh;init();refresh();setInterval(refresh,10000);
