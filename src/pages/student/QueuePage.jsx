// src/pages/student/QueuePage.jsx
import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import QRCode from '../../components/QRCode';

const STATUSES = ['ordered', 'preparing', 'ready', 'completed'];
const STATUS_LABELS = {
  ordered: 'Ordered',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Done'
};

export default function QueuePage({ order, onBack }) {
  const { loadStudentOrders, orders } = useApp();
  const [currentOrder, setCurrentOrder] = useState(order);

  // 🔁 Refresh from backend every 5 seconds
  useEffect(() => {
    if (!order?.studentId) return;

    const fetchOrders = async () => {
      const result = await loadStudentOrders(order.studentId);

      if (result?.orders) {
        const updated = result.orders.find(o => o.id === order.id);
        if (updated) setCurrentOrder(updated);
      }
    };

    fetchOrders();

    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [order?.id]);

  if (!currentOrder) {
    return (
      <div>
        <div className="page-header">
          <h2>Queue</h2>
          <p>No active order selected</p>
        </div>
        <button className="btn btn-ghost" onClick={onBack}>← Back</button>
      </div>
    );
  }

  const statusIdx = STATUSES.indexOf(currentOrder.status);

  // 🔥 REAL PEOPLE AHEAD CALCULATION
  const sameCafeOrders = orders.filter(o => o.cafeId === currentOrder.cafeId);

  const peopleAhead = sameCafeOrders.filter(o =>
    o.token < currentOrder.token &&
    o.status !== 'completed'
  ).length;

  const waitMins = peopleAhead * 3; // you can refine later
  const progressPct = Math.min(100, (statusIdx / 3) * 100);

  return (
    <div className="queue-page">

      <div className="live-indicator" style={{ marginBottom: 18 }}>
        <div className="pulse-dot" /> Live Queue Update
      </div>

      {/* Token */}
      <div className="token-card">
        <div className="token-label">Your Token</div>
        <div className="token-number">#{currentOrder.token}</div>
        <div className="token-shop">{currentOrder.cafeName}</div>

        <span className={`status-badge status-${currentOrder.status}`}>
          {STATUS_LABELS[currentOrder.status]}
        </span>
      </div>

      {/* Steps */}
      <div className="status-steps">
        {STATUSES.map((s, i) => (
          <div key={s} className="status-step">
            <div className="step-wrapper">
              <div className={`step-dot ${
                i < statusIdx ? 'done' :
                i === statusIdx ? 'active' : 'pending'
              }`}>
                {i < statusIdx ? '✓' : i + 1}
              </div>
              <div className="step-label">{STATUS_LABELS[s]}</div>
            </div>
            {i < 3 && <div className={`step-line ${i < statusIdx ? 'done' : ''}`} />}
          </div>
        ))}
      </div>

      {/* Progress */}
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Stats */}
      <div className="queue-stats">
        <div className="queue-stat">
          <div className="qs-val">{peopleAhead}</div>
          <div className="qs-label">People Ahead</div>
        </div>

        <div className="queue-stat">
          <div className="qs-val">{waitMins}</div>
          <div className="qs-label">Est. Wait (min)</div>
        </div>

        <div className="queue-stat">
          <div className="qs-val">₹{currentOrder.total}</div>
          <div className="qs-label">Order Total</div>
        </div>
      </div>

      {/* QR */}
      {currentOrder.status === 'ready' && (
        <div className="qr-container">
          <div style={{ fontWeight: 700, marginBottom: 12 }}>
            🎉 Order Ready! Show this QR
          </div>

          <QRCode value={currentOrder.id} />

          <div style={{ marginTop: 10 }}>
            Order ID: {currentOrder.id.slice(-6)}
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="order-summary-mini">
        <div style={{ fontWeight: 700 }}>📋 Order Summary</div>

        {Array.isArray(currentOrder.items) &&
          currentOrder.items.map((item, idx) => (
            <div key={idx} className="osm-row">
              <span>{item.emoji} {item.name} × {item.qty}</span>
              <span>₹{item.price * item.qty}</span>
            </div>
          ))
        }

        <div className="osm-total">
          <span>Total</span>
          <span>₹{currentOrder.total}</span>
        </div>
      </div>

      <button className="btn btn-ghost" onClick={onBack}>
        ← All Orders
      </button>
    </div>
  );
}