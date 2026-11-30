# TrekkerSafe – Online MVP

A hardware-free, browser-based prototype for the AI-Powered Offline Trekker Safety & Emergency Response System.

## Run on Replit
1. Create a new Python Replit project.
2. Upload this ZIP's files, preserving the `templates/` and `static/` folders.
3. Replit should install packages from `requirements.txt`; if not, run `pip install -r requirements.txt`.
4. Run `python app.py`.
5. Open the web preview.

## Demo
1. Open the Trekker portal and click **Use demo coordinates**.
2. Start trek.
3. Trigger **SOS**, **Simulate fall event**, or **Simulate route deviation**.
4. Open **Rescue dashboard** and refresh to see the incident.
5. Assign or resolve the incident.
6. To test offline queuing, load the page, use browser DevTools > Network > Offline, trigger an incident, then restore network and press synchronization.

## Important scope and limitations
- This is a software prototype, not a certified emergency-response product.
- Fall detection and route deviation are manually triggered demonstration events in this MVP; they are not trained AI or real sensor detection.
- Offline incident queue uses browser localStorage in this starter version. For stronger production reliability, migrate it to IndexedDB and add service-worker caching.
- Server synchronization requires connectivity to this Flask server.
- Bluetooth, LoRa, satellite and physical radio transmissions are not implemented. Their relay is a future integration; this project does not claim real wireless SOS delivery.
- GPS requires browser permission and usually a secure HTTPS context. Demo coordinates are provided for testing.
- OpenStreetMap tiles require internet; offline map tiles are not included.
- Risk scores are deterministic demonstration rules, not clinically validated or field-validated risk predictions.
