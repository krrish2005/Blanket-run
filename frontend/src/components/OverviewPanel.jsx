import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Package,
  Snowflake,
  Truck
} from "lucide-react";
import { formatRelativeTime } from "../constants.js";

export function OverviewPanel({
  stats,
  inventory,
  requests,
  deliveries,
  loading,
  onNavigate,
  onReviewRequest
}) {
  if (loading && !stats) {
    return (
      <div className="list-stack">
        <div className="kpi-grid">
          <div className="skeleton-box" />
          <div className="skeleton-box" />
          <div className="skeleton-box" />
          <div className="skeleton-box" />
        </div>
        <div className="skeleton-box" style={{ height: 220 }} />
      </div>
    );
  }

  const pendingRequests = requests.filter((r) => r.status === "PENDING");
  const activeDeliveries = deliveries.filter(
    (d) => d.status === "AVAILABLE" || d.status === "ASSIGNED" || d.status === "PICKED_UP"
  );
  const maxStock = Math.max(
    1,
    ...inventory.map((i) => (i.quantityAvailable || 0) + (i.quantityAllocated || 0))
  );

  return (
    <div>
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card__top">
            <span>Available Blankets</span>
            <span className="kpi-card__icon kpi-card__icon--blue">
              <Package size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats?.inventory?.availableBlankets ?? 0}</div>
          <div className="kpi-card__meta">
            {stats?.inventory?.allocatedBlankets ?? 0} reserved for active runs
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card__top">
            <span>Pending Shelter Requests</span>
            <span className="kpi-card__icon kpi-card__icon--amber">
              <ClipboardList size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats?.requests?.pending ?? 0}</div>
          <div className="kpi-card__meta">
            {stats?.requests?.criticalPending ? (
              <span style={{ color: "#b91c1c", fontWeight: 700 }}>
                {stats.requests.criticalPending} critical tonight
              </span>
            ) : (
              `${stats?.requests?.pendingBlanketsNeeded ?? 0} blankets requested`
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card__top">
            <span>Deliveries In Progress</span>
            <span className="kpi-card__icon kpi-card__icon--navy">
              <Truck size={18} />
            </span>
          </div>
          <div className="kpi-card__value">
            {(stats?.deliveries?.availableToClaim ?? 0) + (stats?.deliveries?.activeInProgress ?? 0)}
          </div>
          <div className="kpi-card__meta">
            {stats?.deliveries?.availableToClaim ?? 0} unclaimed ·{" "}
            {stats?.deliveries?.activeInProgress ?? 0} with volunteers
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card__top">
            <span>Blankets Delivered</span>
            <span className="kpi-card__icon kpi-card__icon--emerald">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats?.inventory?.deliveredBlankets ?? 0}</div>
          <div className="kpi-card__meta">
            Across {stats?.deliveries?.delivered ?? 0} completed runs
          </div>
        </div>
      </div>

      {/* Main Overview Split */}
      <div className="equal-two-col">
        {/* Pending Urgent Requests */}
        <section className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">
                <AlertTriangle size={18} color="#d97706" />
                Pending Shelter Requests
              </h2>
              <p className="card__subtitle">Review incoming requests and dispatch stock</p>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => onNavigate("requests")}
            >
              Manage All <ArrowRight size={14} />
            </button>
          </div>

          {pendingRequests.length === 0 ? (
            <div className="empty-state">
              <Snowflake size={26} />
              <p className="empty-state__title">All caught up</p>
              <p className="empty-state__text">No pending shelter requests awaiting review.</p>
            </div>
          ) : (
            <div className="list-stack">
              {pendingRequests.slice(0, 4).map((req) => (
                <div
                  key={req.requestId}
                  className={`item-card ${req.urgency === "CRITICAL" ? "item-card--highlight" : ""}`}
                >
                  <div className="item-card__top">
                    <div>
                      <h3 className="item-card__title">{req.shelterName}</h3>
                      <div className="item-card__meta" style={{ marginTop: 4 }}>
                        <span>{req.location}</span>
                        <span>·</span>
                        <strong>
                          {req.quantityRequested} × {req.blanketType}
                        </strong>
                      </div>
                    </div>
                    <span className={`badge badge--${req.urgency.toLowerCase()}`}>
                      {req.urgency}
                    </span>
                  </div>
                  <div className="item-card__actions">
                    <span className="card__subtitle">Requested {formatRelativeTime(req.createdAt)}</span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn--danger-outline btn--sm"
                        onClick={() => onReviewRequest(req.requestId, "REJECTED")}
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="btn btn--success btn--sm"
                        onClick={() => onReviewRequest(req.requestId, "APPROVED")}
                      >
                        Approve &amp; Dispatch
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Stock + Dispatch Snapshot */}
        <div className="list-stack">
          <section className="card">
            <div className="card__header">
              <div>
                <h2 className="card__title">
                  <Package size={18} color="#0284c7" />
                  Winter Stock Breakdown
                </h2>
                <p className="card__subtitle">Available blankets by category</p>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onNavigate("inventory")}
              >
                Add Stock <ArrowRight size={14} />
              </button>
            </div>

            <div className="list-stack">
              {inventory.map((item) => {
                const pct = Math.min(100, Math.round(((item.quantityAvailable || 0) / maxStock) * 100));
                return (
                  <div key={item.itemId}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.86rem",
                        marginBottom: 5
                      }}
                    >
                      <strong>{item.blanketType}</strong>
                      <span className="mono">
                        {item.quantityAvailable} avail
                        {item.quantityAllocated > 0 ? ` · ${item.quantityAllocated} reserved` : ""}
                      </span>
                    </div>
                    <div className="stock-bar">
                      <div className="stock-bar__fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <div className="card__header">
              <div>
                <h2 className="card__title">
                  <Truck size={18} color="#1b4965" />
                  Active Volunteer Runs
                </h2>
                <p className="card__subtitle">Ready to claim or currently on the road</p>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onNavigate("deliveries")}
              >
                Delivery Panel <ArrowRight size={14} />
              </button>
            </div>

            {activeDeliveries.length === 0 ? (
              <div className="empty-state">
                <Truck size={24} />
                <p className="empty-state__title">No active runs</p>
                <p className="empty-state__text">
                  Approve a shelter request to generate a volunteer delivery run.
                </p>
              </div>
            ) : (
              <div className="list-stack">
                {activeDeliveries.slice(0, 3).map((del) => (
                  <div key={del.deliveryId} className="item-card">
                    <div className="item-card__top">
                      <div>
                        <h3 className="item-card__title">{del.shelterName}</h3>
                        <div className="item-card__meta" style={{ marginTop: 4 }}>
                          <span>
                            {del.quantity} × {del.blanketType}
                          </span>
                          <span>·</span>
                          <span>
                            {del.volunteerName ? `Volunteer: ${del.volunteerName}` : "Unclaimed"}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`badge badge--${del.status.toLowerCase().replace("_", "-")}`}
                      >
                        {del.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
