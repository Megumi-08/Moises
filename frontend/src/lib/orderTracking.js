export const ORDER_TRACKING_STAGES = [
  {
    id: 'confirmed',
    label: 'Order Placed',
    shortLabel: 'Placed',
    detail: 'Your order is confirmed and queued in the Moises client ledger.',
  },
  {
    id: 'curation',
    label: 'Order Preparation',
    shortLabel: 'Preparing',
    detail: 'Garments and botanicals are inspected, finished, and signature-wrapped.',
  },
  {
    id: 'transit',
    label: 'In Transit',
    shortLabel: 'Shipped',
    detail: 'Dispatched with priority courier tracking toward your destination.',
  },
  {
    id: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    detail: 'Completed courier handover at your shipping address.',
  },
];

const STATUS_STAGE_INDEX = {
  pending: 0,
  processing: 1,
  shipped: 2,
  delivered: 3,
};

const formatDateShort = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const addDaysFormatted = (value, days) => {
  const base = value ? new Date(value) : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const target = new Date(safeBase.getTime() + days * 24 * 60 * 60 * 1000);
  return target.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
};

export function isOrderActive(order) {
  const normalized = String(order?.orderStatus || 'Pending').trim().toLowerCase();
  return normalized !== 'delivered' && normalized !== 'cancelled';
}

export function buildOrderTrackingTimeline(order) {
  const rawStatus = String(order?.orderStatus || 'Pending').trim() || 'Pending';
  const normalized = rawStatus.toLowerCase();
  const isCancelled = normalized === 'cancelled';
  const isDelivered = normalized === 'delivered';
  const activeStageIndex = isCancelled
    ? -1
    : Object.prototype.hasOwnProperty.call(STATUS_STAGE_INDEX, normalized)
      ? STATUS_STAGE_INDEX[normalized]
      : 0;

  const placedDate = formatDateShort(order?.createdAt);
  const etaWindow = isCancelled
    ? 'Fulfillment cancelled'
    : isDelivered
      ? 'Completed delivery'
      : activeStageIndex === 2
        ? `Expected ${addDaysFormatted(order?.createdAt, 2)} – ${addDaysFormatted(order?.createdAt, 3)}`
        : `Est. delivery ${addDaysFormatted(order?.createdAt, 4)} – ${addDaysFormatted(order?.createdAt, 6)}`;

  const shippingCity = String(order?.shippingAddress?.city || '').trim();
  const shippingPostal = String(order?.shippingAddress?.postalCode || '').trim();
  const destinationLabel = [shippingCity, shippingPostal].filter(Boolean).join(' · ') || 'Registered Address';

  const stages = ORDER_TRACKING_STAGES.map((stage, idx) => {
    if (isCancelled) {
      return {
        ...stage,
        state: idx === 0 ? 'completed' : 'cancelled',
        caption: idx === 0 ? (placedDate ? `Placed ${placedDate}` : 'Order logged') : 'Cancelled',
      };
    }

    let state = 'upcoming';
    if (isDelivered || idx < activeStageIndex) {
      state = 'completed';
    } else if (idx === activeStageIndex) {
      state = 'current';
    }

    let caption = 'Upcoming';
    if (idx === 0) {
      caption = placedDate ? `Placed ${placedDate}` : 'Confirmed';
    } else if (state === 'completed') {
      caption = 'Completed';
    } else if (state === 'current') {
      caption = idx === 1 ? 'Being prepared' : idx === 2 ? 'On the way' : 'In progress';
    } else if (idx === 2) {
      caption = `Est. ${addDaysFormatted(order?.createdAt, 2)}`;
    } else if (idx === 3) {
      caption = `Est. ${addDaysFormatted(order?.createdAt, 5)}`;
    }

    return {
      ...stage,
      state,
      caption,
    };
  });

  const progressPercent = isCancelled
    ? 0
    : Math.round((Math.max(0, activeStageIndex) / (ORDER_TRACKING_STAGES.length - 1)) * 100);

  return {
    orderId: String(order?._id || ''),
    shortId: String(order?._id || '').slice(-8).toUpperCase(),
    status: rawStatus,
    isActive: !isCancelled && !isDelivered,
    isCancelled,
    isDelivered,
    activeStageIndex,
    progressPercent,
    estimatedWindow: etaWindow,
    destinationLabel,
    itemCount: Array.isArray(order?.orderItems)
      ? order.orderItems.reduce((sum, item) => sum + (Number(item?.qty) || 1), 0)
      : 0,
    stages,
  };
}
