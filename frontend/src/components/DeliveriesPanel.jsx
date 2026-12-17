import {
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
  UserCheck
} from "lucide-react";
import { useState } from "react";
import { DELIVERY_STEPS, formatRelativeTime } from "../constants.js";

function DeliveryStepper({ status }) {
  const order = { AVAILABLE: -1, ASSIGNED: 0, PICKED_UP: 1, DELIVERED: 2 };
  const currentIdx = order[status] ?? -1;

  return (
    <div className="stepper" aria-label={`Delivery progress: ${status}`}>
      {DELIVERY_STEPS.map((step, idx) => {
        const isDone = status === "DELIVERED" ? true : idx < currentIdx;
        const isCurrent = status !== "DELIVERED" && idx === currentIdx;
        return (
          <div
            key={step.key}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flex: idx < DELIVERY_STEPS.length - 1 ? 1 : "initial"
            }}
          >
            <div
              className={`stepper__step ${isDone ? "stepper__step--done" : ""} ${
                isCurrent ? "stepper__step--current" : ""
              }`}
            >
              <span className="stepper__dot">{isDone ? <Check size={11} /> : idx + 1}</span>
              <span>{step.label}</span>
            </div>
            {idx < DELIVERY_STEPS.length - 1 && (
              <div className={`stepper__line ${isDone ? "stepper__line--done" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function DeliveriesPanel({
  deliveries,
  loading,
  onClaimDelivery,
  onUpdateStatus
}) {
  const [filter, setFilter] = useState("ALL");
  const [volunteerName, setVolunteerName] = useState("Alex Rivera");
  const [volunteerPhone, setVolunteerPhone] = useState("555-0155");
  const [vehicleType, setVehicleType] = useState("SUV / Hatchback");
  const [busyId, setBusyId] = useState(null);

  async function handleClaim(deliveryId) {
    setBusyId(deliveryId);
    try {
      await onClaimDelivery(deliveryId, {
        volunteerName,
        volunteerPhone,
        vehicleType
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdvance(deliveryId, nextStatus) {
    setBusyId(deliveryId);
    try {
      await onUpdateStatus(deliveryId, nextStatus);
    } finally {
      setBusyId(null);
    }
  }

  const filtered =
    filter === "ALL" ? deliveries : deliveries.filter((d) => d.status === filter);

  return (
    <div>
      {/* Volunteer Identity Bar */}
      <section className="volunteer-bar" aria-label="Active volunteer profile">
        <div className="field">
          <label htmlFor="vol-name">Your Volunteer Name</label>
          <input
            id="vol-name"
            type="text"
            placeholder="Enter your name to claim runs"
            value={volunteerName}
            onChange={(e) => setVolunteerName(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="vol-phone">Contact Phone</label>
          <input
            id="vol-phone"
            type="text"
            placeholder="555-0155"
            value={volunteerPhone}
            onChange={(e) => setVolunteerPhone(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="vol-vehicle">Vehicle Type</label>
          <select
            id="vol-vehicle"
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
          >
            <option value="SUV / Hatchback">SUV / Hatchback</option>
            <option value="Cargo Van">Cargo Van</option>
            <option value="Sedan">Sedan</option>
            <option value="Pickup Truck">Pickup Truck</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#1e40af", fontSize: "0.8rem", fontWeight: 600, paddingBottom: 8 }}>
          <ShieldCheck size={16} />
          Atomic claim lock enabled
        </div>
      </section>

      {/* Delivery List */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <Truck size={18} color="#1b4965" />
              Volunteer Delivery Runs ({filtered.length})
            </h2>
            <p className="card__subtitle">
              Claim an available run and update progress: Assigned → Picked Up → Delivered
            </p>
          </div>

          <div className="filter-pills">
            {[
              { value: "ALL", label: "All" },
              { value: "AVAILABLE", label: "Available to Claim" },
              { value: "ASSIGNED", label: "Assigned" },
              { value: "PICKED_UP", label: "Picked Up" },
              { value: "DELIVERED", label: "Delivered" }
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={`pill ${filter === tab.value ? "pill--active" : ""}`}
                onClick={() => setFilter(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading && deliveries.length === 0 ? (
          <div className="list-stack">
            <div className="skeleton-box" />
            <div className="skeleton-box" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Truck size={28} />
            <p className="empty-state__title">No deliveries match this filter</p>
            <p className="empty-state__text">
              Approved shelter requests appear here automatically for volunteer pickup.
            </p>
          </div>
        ) : (
          <div className="list-stack">
            {filtered.map((del) => (
              <article key={del.deliveryId} className="item-card">
                <div className="item-card__top">
                  <div>
                    <h3 className="item-card__title">{del.shelterName}</h3>
                    <div className="item-card__meta" style={{ marginTop: 4 }}>
                      <span className="mono">{del.deliveryId}</span>
                      <span>
                        <MapPin size={13} /> {del.location}
                      </span>
                      <strong>
                        {del.quantity} × {del.blanketType}
                      </strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className={`badge badge--${(del.urgency || "MEDIUM").toLowerCase()}`}>
                      {del.urgency}
                    </span>
                    <span
                      className={`badge badge--${del.status.toLowerCase().replace("_", "-")}`}
                    >
                      {del.status === "AVAILABLE"
                        ? "Available to Claim"
                        : del.status.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <DeliveryStepper status={del.status} />

                {del.notes && <p className="item-card__notes">{del.notes}</p>}

                <div className="item-card__actions">
                  <div className="item-card__meta">
                    {del.volunteerName ? (
                      <span>
                        <UserCheck size={14} color="#059669" />
                        Claimed by <strong>{del.volunteerName}</strong>
                        {del.vehicleType ? ` (${del.vehicleType})` : ""}
                        {del.claimedAt ? ` · ${formatRelativeTime(del.claimedAt)}` : ""}
                      </span>
                    ) : (
                      <span>Awaiting volunteer assignment · Created {formatRelativeTime(del.createdAt)}</span>
                    )}
                  </div>

                  <div>
                    {del.status === "AVAILABLE" && (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={busyId === del.deliveryId}
                        onClick={() => handleClaim(del.deliveryId)}
                      >
                        {busyId === del.deliveryId ? (
                          <Loader2 size={14} className="spin" />
                        ) : (
                          <UserCheck size={14} />
                        )}
                        Claim Delivery
                      </button>
                    )}

                    {del.status === "ASSIGNED" && (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={busyId === del.deliveryId}
                        onClick={() => handleAdvance(del.deliveryId, "PICKED_UP")}
                      >
                        {busyId === del.deliveryId ? (
                          <Loader2 size={14} className="spin" />
                        ) : (
                          <PackageCheck size={14} />
                        )}
                        Mark Picked Up
                      </button>
                    )}

                    {del.status === "PICKED_UP" && (
                      <button
                        type="button"
                        className="btn btn--success btn--sm"
                        disabled={busyId === del.deliveryId}
                        onClick={() => handleAdvance(del.deliveryId, "DELIVERED")}
                      >
                        {busyId === del.deliveryId ? (
                          <Loader2 size={14} className="spin" />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        Confirm Delivered
                      </button>
                    )}

                    {del.status === "DELIVERED" && (
                      <span className="card__subtitle" style={{ color: "#059669", fontWeight: 600 }}>
                        Delivered {formatRelativeTime(del.deliveredAt)}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
