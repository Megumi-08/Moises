import { useMemo, useState } from 'react';
import { Check, Clock, MapPin, PackageCheck, Truck, Sparkles, XCircle } from 'lucide-react';
import { buildOrderTrackingTimeline, isOrderActive } from '../lib/orderTracking';

const STAGE_ICONS = {
  confirmed: PackageCheck,
  curation: Sparkles,
  transit: Truck,
  delivered: Check,
};

function getOrderStatusVariant(status = '') {
  const normalized = String(status).toLowerCase();
  if (normalized === 'delivered') return 'is-success';
  if (normalized === 'shipped') return 'is-info';
  if (normalized === 'cancelled') return 'is-danger';
  return 'is-warn';
}

function OrderTrackingTimeline({
  orders = [],
  selectedOrderId = '',
  onSelectOrder,
}) {
  const activeOrders = useMemo(() => orders.filter(isOrderActive), [orders]);

  const trackedOrder = useMemo(() => {
    if (selectedOrderId) {
      const explicit = orders.find((o) => String(o._id) === String(selectedOrderId));
      if (explicit) return explicit;
    }
    return activeOrders[0] || null;
  }, [orders, activeOrders, selectedOrderId]);

  const timeline = useMemo(
    () => (trackedOrder ? buildOrderTrackingTimeline(trackedOrder) : null),
    [trackedOrder]
  );

  // Remember user-inspected stage per order ID so switching orders defaults cleanly
  const [inspectedStagesByOrder, setInspectedStagesByOrder] = useState({});

  if (!trackedOrder || !timeline) {
    return null;
  }

  const defaultStageIdx = timeline.isCancelled
    ? 0
    : Math.max(0, timeline.activeStageIndex);
  const storedIdx = inspectedStagesByOrder[timeline.orderId];
  const activeDetailIdx =
    Number.isInteger(storedIdx) && storedIdx >= 0 && storedIdx < timeline.stages.length
      ? storedIdx
      : defaultStageIdx;
  const activeStage = timeline.stages[activeDetailIdx] || timeline.stages[0];

  const handleSelectStage = (idx) => {
    setInspectedStagesByOrder((prev) => ({
      ...prev,
      [timeline.orderId]: idx,
    }));
  };

  const switcherList = activeOrders.length > 0 ? activeOrders : [trackedOrder];
  const showSwitcher = switcherList.length > 1 || (!timeline.isActive && activeOrders.length > 0);

  return (
    <section
      className="moises-order-tracker"
      aria-label={`Live tracking for order #${timeline.shortId}`}
    >
      <div className="moises-order-tracker__top">
        <div className="moises-order-tracker__headline">
          <span className="moises-order-tracker__eyebrow">
            {timeline.isActive ? 'Active Shipment Timeline' : 'Order Fulfillment Timeline'}
          </span>
          <div className="moises-order-tracker__title-row">
            <h3 className="moises-order-tracker__title">
              Order <span className="slashed-zero">#{timeline.shortId}</span>
            </h3>
            <span className={`moises-account-status-badge ${getOrderStatusVariant(timeline.status)}`}>
              <span className="moises-account-status-dot" aria-hidden="true" />
              <span>{timeline.status}</span>
            </span>
          </div>
        </div>

        <div className="moises-order-tracker__meta">
          <span className="moises-order-tracker__meta-item">
            <MapPin size={14} aria-hidden="true" />
            <span>{timeline.destinationLabel}</span>
          </span>
          <span className="moises-order-tracker__meta-item">
            <Clock size={14} aria-hidden="true" />
            <span>{timeline.estimatedWindow}</span>
          </span>
        </div>
      </div>

      {showSwitcher && (
        <div className="moises-order-tracker__switcher" role="tablist" aria-label="Tracked active orders">
          {switcherList.map((ord) => {
            const ordShort = String(ord._id || '').slice(-8).toUpperCase();
            const isSelected = String(ord._id) === timeline.orderId;
            return (
              <button
                key={ord._id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectOrder?.(String(ord._id))}
                className={`moises-order-tracker__switch-btn ${isSelected ? 'is-active' : ''}`}
              >
                <span className="slashed-zero">#{ordShort}</span>
                <span>{ord.orderStatus || 'Pending'}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive 4-stage Milestone Stepper */}
      <div className="moises-order-tracker__track-wrap">
        <div className="moises-order-tracker__rail" aria-hidden="true">
          <div
            className="moises-order-tracker__rail-fill"
            style={{ width: `${timeline.progressPercent}%` }}
          />
        </div>

        <ol className="moises-order-tracker__steps">
          {timeline.stages.map((stage, idx) => {
            const StageIcon = stage.state === 'cancelled'
              ? XCircle
              : STAGE_ICONS[stage.id] || PackageCheck;
            const isSelected = idx === activeDetailIdx;

            return (
              <li
                key={stage.id}
                className={`moises-order-tracker__step is-${stage.state} ${isSelected ? 'is-inspected' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectStage(idx)}
                  aria-pressed={isSelected}
                  className="moises-order-tracker__step-btn"
                >
                  <span className="moises-order-tracker__node" aria-hidden="true">
                    <StageIcon size={15} strokeWidth={1.9} />
                  </span>
                  <span className="moises-order-tracker__step-copy">
                    <strong className="moises-order-tracker__step-label">{stage.label}</strong>
                    <span className="moises-order-tracker__step-caption">{stage.caption}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Interactive Selected Stage Detail Card */}
      {activeStage && (
        <div className="moises-order-tracker__inspector" role="region" aria-live="polite">
          <div className="moises-order-tracker__inspector-head">
            <div className="moises-order-tracker__inspector-title">
              <strong>{activeStage.label}</strong>
              <span aria-hidden="true">·</span>
              <span>{activeStage.caption}</span>
            </div>
            <span className="moises-order-tracker__inspector-count tabular-nums">
              {timeline.itemCount} {timeline.itemCount === 1 ? 'piece' : 'pieces'} · ₹
              {Number(trackedOrder.totalPrice || 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
          <p className="moises-order-tracker__inspector-detail">{activeStage.detail}</p>
        </div>
      )}
    </section>
  );
}

export default OrderTrackingTimeline;
