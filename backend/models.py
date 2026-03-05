from datetime import datetime

from sqlalchemy import JSON, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from db import Base


class Zone(Base):
    __tablename__ = "zones"

    id = Column(String, primary_key=True)  # e.g. "canteen"
    name = Column(String, nullable=False)
    capacity = Column(Integer, nullable=False, default=120)

    snapshots = relationship("ZoneSnapshot", back_populates="zone", lazy="selectin")


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    zone_id = Column(String, ForeignKey("zones.id"), index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    wifi = Column(Integer)
    bt = Column(Integer)
    gps_acc = Column(Float)
    accel_var = Column(Float)

    raw = Column(JSON)


class ZoneSnapshot(Base):
    __tablename__ = "zone_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    zone_id = Column(String, ForeignKey("zones.id"), index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    count = Column(Integer)
    density = Column(Float)
    status = Column(String)

    zone = relationship("Zone", back_populates="snapshots", lazy="joined")

