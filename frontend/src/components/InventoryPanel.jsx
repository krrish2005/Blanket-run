import { Loader2, MapPin, Package, PlusCircle, Warehouse } from "lucide-react";
import { useState } from "react";
import { BLANKET_TYPES, formatRelativeTime } from "../constants.js";

export function InventoryPanel({ inventory, loading, onAddInventory }) {
  const [itemId, setItemId] = useState("FLEECE");
  const [quantity, setQuantity] = useState("25");
  const [donorSource, setDonorSource] = useState("");
  const [storageHub, setStorageHub] = useState("Central Winter Hub");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onAddInventory({
        itemId,
        quantity: Number(quantity),
        donorSource: donorSource || "Community Donation",
        storageHub: storageHub || "Central Winter Hub",
        notes
      });
      if (ok) {
        setQuantity("25");
        setDonorSource("");
        setNotes("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="two-col">
      {/* Add Stock Form */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <PlusCircle size={18} color="#0284c7" />
              Log Blanket Donation
            </h2>
            <p className="card__subtitle">Add donated or procured blankets to NGO stock</p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="inv-type">Blanket Category</label>
            <select id="inv-type" value={itemId} onChange={(e) => setItemId(e.target.value)}>
              {BLANKET_TYPES.map((b) => (
                <option key={b.itemId} value={b.itemId}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="inv-qty">Quantity (Blankets)</label>
              <input
                id="inv-qty"
                type="number"
                min="1"
                max="50000"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="inv-hub">Storage Hub</label>
              <input
                id="inv-hub"
                type="text"
                placeholder="Central Winter Hub"
                value={storageHub}
                onChange={(e) => setStorageHub(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="inv-donor">Donor / Organization Source</label>
            <input
              id="inv-donor"
              type="text"
              placeholder="e.g., Northside Rotary Club"
              value={donorSource}
              onChange={(e) => setDonorSource(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="inv-notes">Intake Notes (Optional)</label>
            <textarea
              id="inv-notes"
              rows={2}
              placeholder="Condition, packaging, or pallet details..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? <Loader2 size={16} className="spin" /> : <PlusCircle size={16} />}
            {submitting ? "Adding Stock..." : "Add to Inventory"}
          </button>
        </form>
      </section>

      {/* Inventory Breakdown */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <Warehouse size={18} color="#1b4965" />
              Current Warehouse Stock
            </h2>
            <p className="card__subtitle">
              Real-time available, allocated (in transit), and delivered totals
            </p>
          </div>
        </div>

        {loading && inventory.length === 0 ? (
          <div className="inventory-grid">
            <div className="skeleton-box" />
            <div className="skeleton-box" />
          </div>
        ) : (
          <div className="inventory-grid">
            {inventory.map((item) => (
              <article key={item.itemId} className="inventory-item">
                <div className="inventory-item__head">
                  <div>
                    <h3 className="inventory-item__title">{item.blanketType}</h3>
                    <p className="inventory-item__desc">{item.description}</p>
                  </div>
                  <span className="badge badge--medium mono">{item.itemId}</span>
                </div>

                <div className="inventory-metrics">
                  <div>
                    <span className="inventory-metrics__label">Available</span>
                    <span className="inventory-metrics__num" style={{ color: "#0369a1" }}>
                      {item.quantityAvailable}
                    </span>
                  </div>
                  <div>
                    <span className="inventory-metrics__label">Allocated</span>
                    <span className="inventory-metrics__num" style={{ color: "#b45309" }}>
                      {item.quantityAllocated}
                    </span>
                  </div>
                  <div>
                    <span className="inventory-metrics__label">Delivered</span>
                    <span className="inventory-metrics__num" style={{ color: "#059669" }}>
                      {item.quantityDelivered}
                    </span>
                  </div>
                </div>

                <div className="item-card__meta">
                  <span>
                    <MapPin size={13} /> {item.storageHub || "Central Winter Hub"}
                  </span>
                  <span>
                    <Package size={13} /> Last donor: {item.lastDonor || "—"}
                  </span>
                </div>
                <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                  Updated {formatRelativeTime(item.updatedAt)}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
