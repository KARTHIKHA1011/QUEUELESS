import { useState } from "react";
import { useApp } from "../../context/AppContext";

export default function QRScannerPage({ order, onBack }) {
  const { verifyOrderPickup, showToast } = useApp();
  const [loading, setLoading] = useState(false);

  async function handleComplete() {
    if (!order?.id || !order?.cafeId) {
      showToast("Error", "Order details missing", "error");
      return;
    }

    setLoading(true);
    const result = await verifyOrderPickup(order.id, order.cafeId);
    setLoading(false);

    if (result?.error) {
      showToast("Verification Failed", result.error, "error");
      return;
    }

    showToast("Completed", "Order pickup verified manually");
    onBack();
  }

  return (
    <div className="queue-page">
      <div className="page-header">
        <h2>Manual Pickup Verification</h2>
        <p>Temporary mode: complete the ready order manually</p>
      </div>

      <div className="token-card">
        <div className="token-label">Token</div>
        <div className="token-number">#{order?.token}</div>
        <div className="token-shop">{order?.studentName}</div>
        <span className={`status-badge status-${order?.status}`}>
          {order?.status}
        </span>
      </div>

      <button
        className="btn btn-primary btn-block"
        onClick={handleComplete}
        disabled={loading}
      >
        {loading ? "Completing..." : "✅ Complete Order"}
      </button>

      <button className="btn btn-ghost" style={{ marginTop: 16 }} onClick={onBack}>
        ← Back to Dashboard
      </button>
    </div>
  );
}