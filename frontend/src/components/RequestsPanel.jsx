import {
  Check,
  ClipboardList,
  Loader2,
  MapPin,
  Phone,
  Send,
  Snowflake,
  X
} from "lucide-react";
import { useState } from "react";
import { BLANKET_TYPES, URGENCY_OPTIONS, formatRelativeTime } from "../constants.js";

export function RequestsPanel({
  requests,
  inventory,
  loading,
  onCreateRequest,
  onReviewRequest
}) {
  const [filter, setFilter] = useState("ALL");
  const [shelterName, setShelterName] = useState("");
  const [location, setLocation] = useState("");
  const [itemId, setItemId] = useState("WOOL");
  const [quantityRequested, setQuantityRequested] = useState("20");
  const [urgency, setUrgency] = useState("HIGH");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const stockById = new Map(inventory.map((i) => [i.itemId, i.quantityAvailable || 0]));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onCreateRequest({
        shelterName,
        location,
        itemId,
        quantityRequested: Number(quantityRequested),
        urgency,
        contactName,
        contactPhone,
        notes
      });
      if (ok) {
        setShelterName("");
        setLocation("");
        setQuantityRequested("20");
        setContactName("");
        setContactPhone("");
        setNotes("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(requestId, decision) {
    setBusyId(requestId);
    try {
      await onReviewRequest(requestId, decision);
    } finally {
      setBusyId(null);
    }
  }

  const filteredRequests =
    filter === "ALL" ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="two-col">
      {/* Shelter Request Form */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <Send size={18} color="#0284c7" />
              New Shelter Request
            </h2>
            <p className="card__subtitle">Submit an emergency or planned blanket request</p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="req-shelter">Shelter / Warming Center Name</label>
            <input
              id="req-shelter"
              type="text"
              required
              placeholder="e.g., Harborview Night Shelter"
              value={shelterName}
              onChange={(e) => setShelterName(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="req-location">Delivery Address / Location</label>
            <input
              id="req-location"
              type="text"
              required
              placeholder="e.g., 412 Pier Ave, North District"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="req-type">Blanket Type</label>
              <select id="req-type" value={itemId} onChange={(e) => setItemId(e.target.value)}>
                {BLANKET_TYPES.map((b) => (
                  <option key={b.itemId} value={b.itemId}>
                    {b.label} ({stockById.get(b.itemId) ?? 0} avail)
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="req-qty">Blanket Quantity</label>
              <input
                id="req-qty"
                type="number"
                min="1"
                max="5000"
                required
                value={quantityRequested}
                onChange={(e) => setQuantityRequested(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="req-urgency">Urgency Level</label>
            <select id="req-urgency" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
              {URGENCY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="req-contact">Site Contact (Optional)</label>
              <input
                id="req-contact"
                type="text"
                placeholder="Coordinator name"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="req-phone">Contact Phone (Optional)</label>
              <input
                id="req-phone"
                type="text"
                placeholder="555-0142"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="req-notes">Situation / Drop-off Notes</label>
            <textarea
              id="req-notes"
              rows={2}
              placeholder="Heating issues, access gate code, intake count..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
            {submitting ? "Submitting Request..." : "Submit Shelter Request"}
          </button>
        </form>
      </section>

      {/* Requests Queue */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <ClipboardList size={18} color="#1b4965" />
              Shelter Requests ({filteredRequests.length})
            </h2>
            <p className="card__subtitle">
              Approving reserves stock atomically and creates a volunteer delivery run
            </p>
          </div>

          <div className="filter-pills">
            {["ALL", "PENDING", "APPROVED", "REJECTED"].map((status) => (
              <button
                key={status}
                type="button"
                className={`pill ${filter === status ? "pill--active" : ""}`}
                onClick={() => setFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {loading && requests.length === 0 ? (
          <div className="list-stack">
            <div className="skeleton-box" />
            <div className="skeleton-box" />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="empty-state">
            <Snowflake size={28} />
            <p className="empty-state__title">No requests in this view</p>
            <p className="empty-state__text">
              Submit a new shelter request on the left or switch status filters.
            </p>
          </div>
        ) : (
          <div className="list-stack">
            {filteredRequests.map((req) => {
              const available = stockById.get(req.itemId) ?? 0;
              const lowStock = req.status === "PENDING" && available < req.quantityRequested;

              return (
                <article
                  key={req.requestId}
                  className={`item-card ${
                    req.status === "PENDING" && req.urgency === "CRITICAL"
                      ? "item-card--highlight"
                      : ""
                  }`}
                >
                  <div className="item-card__top">
                    <div>
                      <h3 className="item-card__title">{req.shelterName}</h3>
                      <div className="item-card__meta" style={{ marginTop: 4 }}>
                        <span className="mono">{req.requestId}</span>
                        <span>
                          <MapPin size={13} /> {req.location}
                        </span>
                        {req.contactPhone && (
                          <span>
                            <Phone size={13} /> {req.contactName ? `${req.contactName} · ` : ""}
                            {req.contactPhone}
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span className={`badge badge--${req.urgency.toLowerCase()}`}>
                        {req.urgency}
                      </span>
                      <span className={`badge badge--${req.status.toLowerCase()}`}>
                        {req.status}
                      </span>
                    </div>
                  </div>

                  <div className="item-card__meta">
                    <strong>
                      {req.quantityRequested} × {req.blanketType}
                    </strong>
                    {req.status === "PENDING" && (
                      <span style={{ color: lowStock ? "#b91c1c" : "#0369a1", fontWeight: 600 }}>
                        ({available} available in warehouse)
                      </span>
                    )}
                    {req.deliveryId && (
                      <span className="mono" style={{ color: "#065f46" }}>
                        Delivery: {req.deliveryId}
                      </span>
                    )}
                  </div>

                  {req.notes && <p className="item-card__notes">{req.notes}</p>}

                  <div className="item-card__actions">
                    <span className="card__subtitle">
                      Created {formatRelativeTime(req.createdAt)}
                      {req.reviewedBy ? ` · Reviewed by ${req.reviewedBy}` : ""}
                    </span>

                    {req.status === "PENDING" && (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn--danger-outline btn--sm"
                          disabled={busyId === req.requestId}
                          onClick={() => handleReview(req.requestId, "REJECTED")}
                        >
                          <X size={14} /> Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn--success btn--sm"
                          disabled={busyId === req.requestId}
                          title={
                            lowStock
                              ? "Not enough blankets currently in stock — clicking will show backend validation"
                              : "Approve request and create volunteer delivery"
                          }
                          onClick={() => handleReview(req.requestId, "APPROVED")}
                        >
                          {busyId === req.requestId ? (
                            <Loader2 size={14} className="spin" />
                          ) : (
                            <Check size={14} />
                          )}
                          Approve
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
