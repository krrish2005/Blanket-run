import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CloudOff,
  LayoutDashboard,
  Package,
  RefreshCw,
  RotateCcw,
  Server,
  Snowflake,
  Truck,
  X
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DeliveriesPanel } from "./components/DeliveriesPanel.jsx";
import { InventoryPanel } from "./components/InventoryPanel.jsx";
import { OverviewPanel } from "./components/OverviewPanel.jsx";
import { RequestsPanel } from "./components/RequestsPanel.jsx";
import {
  apiClient,
  getConfiguredApiUrl,
  isBrowserDemoMode
} from "./services/apiClient.js";

export function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [health, setHealth] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const browserDemo = isBrowserDemoMode();
  const configuredUrl = getConfiguredApiUrl();

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 4500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, statsRes, invRes, reqRes, delRes] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getDashboardStats(),
        apiClient.getInventory(),
        apiClient.listRequests(),
        apiClient.listDeliveries()
      ]);
      setHealth(healthRes);
      setStats(statsRes);
      setInventory(invRes.items || []);
      setRequests(reqRes.items || []);
      setDeliveries(delRes.items || []);
    } catch (err) {
      setError(err.message || "Failed to load Blanket Run data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleAddInventory(payload) {
    setError(null);
    try {
      const res = await apiClient.addInventory(payload);
      await loadAll();
      showToast(
        `Added ${payload.quantity} ${res.item.blanketType} blankets (${res.item.quantityAvailable} available).`
      );
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleCreateRequest(payload) {
    setError(null);
    try {
      const res = await apiClient.createRequest(payload);
      await loadAll();
      showToast(`Shelter request created for ${res.item.shelterName}.`);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleReviewRequest(requestId, decision) {
    setError(null);
    try {
      const res = await apiClient.reviewRequest(requestId, {
        decision,
        reviewedBy: "NGO Coordinator"
      });
      await loadAll();
      if (decision === "APPROVED") {
        showToast(
          `Request approved. Delivery ${res.delivery.deliveryId} is now available for volunteers.`
        );
      } else {
        showToast("Request marked as rejected.");
      }
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleClaimDelivery(deliveryId, payload) {
    setError(null);
    try {
      const res = await apiClient.claimDelivery(deliveryId, payload);
      await loadAll();
      showToast(
        `Run ${deliveryId} claimed by ${res.item.volunteerName}. Ready for warehouse pickup!`
      );
      return true;
    } catch (err) {
      setError(err.message);
      await loadAll();
      return false;
    }
  }

  async function handleUpdateDeliveryStatus(deliveryId, nextStatus) {
    setError(null);
    try {
      await apiClient.updateDeliveryStatus(deliveryId, { status: nextStatus });
      await loadAll();
      showToast(
        nextStatus === "PICKED_UP"
          ? `Delivery ${deliveryId} marked Picked Up.`
          : `Delivery ${deliveryId} confirmed Delivered!`
      );
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleResetDemo() {
    if (!browserDemo || !apiClient.reset) return;
    apiClient.reset();
    await loadAll();
    showToast("Local browser demo data reset to initial state.");
  }

  function renderModeBanner() {
    if (browserDemo) {
      return (
        <div className="mode-banner mode-banner--demo">
          <div className="mode-banner__left">
            <CloudOff size={16} />
            <span>
              LOCAL DEMO MODE (Browser In-Memory) — No API URL configured. Data stays in your
              browser and is NOT connected to AWS.
            </span>
          </div>
          <button type="button" className="btn btn--secondary btn--sm" onClick={handleResetDemo}>
            <RotateCcw size={13} /> Reset Demo Data
          </button>
        </div>
      );
    }

    if (error && !health) {
      return (
        <div className="mode-banner mode-banner--error">
          <div className="mode-banner__left">
            <AlertCircle size={16} />
            <span>
              API DISCONNECTED — Configured endpoint ({configuredUrl}) is unreachable. Not
              substituting demo data.
            </span>
          </div>
          <button type="button" className="btn btn--secondary btn--sm" onClick={loadAll}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      );
    }

    if (health?.storageMode === "dynamodb" && health?.isAwsConnected) {
      return (
        <div className="mode-banner mode-banner--aws">
          <div className="mode-banner__left">
            <Server size={16} />
            <span>LIVE AWS MODE — Connected to API Gateway &amp; Amazon DynamoDB ({configuredUrl})</span>
          </div>
        </div>
      );
    }

    return (
      <div className="mode-banner mode-banner--local-api">
        <div className="mode-banner__left">
          <Server size={16} />
          <span>
            LOCAL API MODE — Connected to local Lambda server ({configuredUrl}) using in-memory
            simulation (NOT AWS DynamoDB)
          </span>
        </div>
      </div>
    );
  }

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;
  const availableDeliveriesCount = deliveries.filter((d) => d.status === "AVAILABLE").length;

  return (
    <div className="app-shell">
      {renderModeBanner()}

      <header className="topbar">
        <div className="topbar__inner">
          <div className="topbar__row">
            <div className="brand">
              <div className="brand__icon">
                <Snowflake size={24} />
              </div>
              <div>
                <h1 className="brand__title">Blanket Run</h1>
                <p className="brand__subtitle">
                  Winter Relief NGO Coordination · Donations, Shelters &amp; Volunteer Runs
                </p>
              </div>
            </div>

            <div className="topbar__actions">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={loadAll}
                disabled={loading}
              >
                <RefreshCw size={14} className={loading ? "spin" : ""} />
                Refresh
              </button>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Dashboard sections">
            <button
              type="button"
              className={`nav-tab ${activeTab === "overview" ? "nav-tab--active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              <LayoutDashboard size={16} /> Overview
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "inventory" ? "nav-tab--active" : ""}`}
              onClick={() => setActiveTab("inventory")}
            >
              <Package size={16} /> Inventory
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "requests" ? "nav-tab--active" : ""}`}
              onClick={() => setActiveTab("requests")}
            >
              <ClipboardList size={16} /> Shelter Requests
              {pendingCount > 0 && <span className="nav-tab__badge">{pendingCount}</span>}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "deliveries" ? "nav-tab--active" : ""}`}
              onClick={() => setActiveTab("deliveries")}
            >
              <Truck size={16} /> Volunteer Deliveries
              {availableDeliveriesCount > 0 && (
                <span className="nav-tab__badge">{availableDeliveriesCount} open</span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="alert alert--error" role="alert">
            <div className="alert__left">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {toast && (
          <div className="alert alert--success" role="status">
            <div className="alert__left">
              <CheckCircle2 size={18} />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewPanel
            stats={stats}
            inventory={inventory}
            requests={requests}
            deliveries={deliveries}
            loading={loading}
            onNavigate={setActiveTab}
            onReviewRequest={handleReviewRequest}
          />
        )}

        {activeTab === "inventory" && (
          <InventoryPanel
            inventory={inventory}
            loading={loading}
            onAddInventory={handleAddInventory}
          />
        )}

        {activeTab === "requests" && (
          <RequestsPanel
            requests={requests}
            inventory={inventory}
            loading={loading}
            onCreateRequest={handleCreateRequest}
            onReviewRequest={handleReviewRequest}
          />
        )}

        {activeTab === "deliveries" && (
          <DeliveriesPanel
            deliveries={deliveries}
            loading={loading}
            onClaimDelivery={handleClaimDelivery}
            onUpdateStatus={handleUpdateDeliveryStatus}
          />
        )}
      </main>
    </div>
  );
}

export default App;
