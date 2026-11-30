from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timezone
import math, os

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///trekker_safety.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)

class Trekker(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(40), default="")
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class Incident(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    trekker_name = db.Column(db.String(100), nullable=False)
    incident_type = db.Column(db.String(40), nullable=False)
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    risk_score = db.Column(db.Integer, default=0)
    severity = db.Column(db.String(20), default="LOW")
    status = db.Column(db.String(20), default="PENDING")
    delivery = db.Column(db.String(30), default="SERVER_RECEIVED")
    details = db.Column(db.String(500), default="")
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class Checkin(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    trekker_name = db.Column(db.String(100), nullable=False)
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    checked_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

def risk_for(kind, details=""):
    if kind == "MANUAL_SOS":
        return 100, "CRITICAL"
    if kind == "FALL_SIMULATION":
        return 90, "HIGH"
    if kind == "ROUTE_DEVIATION":
        return 65, "MEDIUM"
    return 25, "LOW"

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/admin")
def admin():
    return render_template("admin.html")

@app.get("/api/incidents")
def incidents():
    rows = Incident.query.order_by(Incident.created_at.desc()).all()
    return jsonify([{
        "id": x.id, "trekker_name": x.trekker_name, "incident_type": x.incident_type,
        "latitude": x.latitude, "longitude": x.longitude, "risk_score": x.risk_score,
        "severity": x.severity, "status": x.status, "delivery": x.delivery,
        "details": x.details, "created_at": x.created_at.isoformat()
    } for x in rows])

@app.post("/api/incidents")
def create_incident():
    data = request.get_json(force=True)
    kind = data.get("incident_type", "MANUAL_SOS")
    score, severity = risk_for(kind, data.get("details", ""))
    item = Incident(
        trekker_name=data.get("trekker_name", "Demo Trekker"),
        incident_type=kind,
        latitude=data.get("latitude"),
        longitude=data.get("longitude"),
        risk_score=score,
        severity=severity,
        status="PENDING",
        delivery=data.get("delivery", "SERVER_RECEIVED"),
        details=data.get("details", "")
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"ok": True, "id": item.id, "risk_score": score, "severity": severity}), 201

@app.patch("/api/incidents/<int:incident_id>")
def update_incident(incident_id):
    item = Incident.query.get_or_404(incident_id)
    data = request.get_json(force=True)
    if data.get("status") in ["PENDING", "ASSIGNED", "RESOLVED"]:
        item.status = data["status"]
    db.session.commit()
    return jsonify({"ok": True, "status": item.status})

@app.post("/api/checkin")
def checkin():
    data = request.get_json(force=True)
    item = Checkin(trekker_name=data.get("trekker_name", "Demo Trekker"),
                   latitude=data.get("latitude"), longitude=data.get("longitude"))
    db.session.add(item)
    db.session.commit()
    return jsonify({"ok": True, "id": item.id})

@app.get("/api/stats")
def stats():
    return jsonify({
        "total": Incident.query.count(),
        "pending": Incident.query.filter_by(status="PENDING").count(),
        "assigned": Incident.query.filter_by(status="ASSIGNED").count(),
        "resolved": Incident.query.filter_by(status="RESOLVED").count()
    })

with app.app_context():
    db.create_all()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
