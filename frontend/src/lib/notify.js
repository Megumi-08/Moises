const DEFAULT_DURATION_BY_TONE = {
  success: 3400,
  info: 3600,
  warning: 4000,
  error: 4600,
};

export const MAX_VISIBLE_TOASTS = 3;
export const TOAST_EXIT_MS = 280;

export function deriveToastEyebrow(tone = 'info', message = '', explicitEyebrow = '') {
  const cleanExplicit = String(explicitEyebrow || '').trim();
  if (cleanExplicit) return cleanExplicit;

  const text = String(message || '').toLowerCase();
  if (/(bag|cart|units available|stock)/.test(text)) return 'Shopping Bag';
  if (/(wishlist)/.test(text)) return 'Wishlist';
  if (/(order|payment|checkout|cod|delivery)/.test(text)) return 'Checkout';
  if (/(subscribed|style list)/.test(text)) return 'Style List';
  if (/(review|rating)/.test(text)) return 'Client Review';
  if (/(password|profile|address|card|welcome|log in|session|role|admin)/.test(text)) {
    return 'Account';
  }
  if (tone === 'error') return 'Attention';
  if (tone === 'warning') return 'Notice';
  if (tone === 'success') return 'Confirmed';
  return 'Moises';
}

export function createToastStore({ maxVisible = MAX_VISIBLE_TOASTS, exitMs = TOAST_EXIT_MS } = {}) {
  let items = [];
  let seq = 0;
  const listeners = new Set();
  const autoTimers = new Map();
  const exitTimers = new Map();

  const notifyListeners = () => {
    const snapshot = items;
    listeners.forEach((listener) => listener(snapshot));
  };

  const clearAutoTimer = (id) => {
    const timer = autoTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      autoTimers.delete(id);
    }
  };

  const clearExitTimer = (id) => {
    const timer = exitTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      exitTimers.delete(id);
    }
  };

  const removeNow = (id) => {
    clearAutoTimer(id);
    clearExitTimer(id);
    const next = items.filter((t) => t.id !== id);
    if (next.length !== items.length) {
      items = next;
      notifyListeners();
    }
  };

  const startExit = (id) => {
    clearAutoTimer(id);
    const target = items.find((t) => t.id === id);
    if (!target || target.exiting) return;

    items = items.map((t) => (t.id === id ? { ...t, exiting: true } : t));
    notifyListeners();

    if (exitMs <= 0) {
      removeNow(id);
      return;
    }

    const timer = setTimeout(() => {
      removeNow(id);
    }, exitMs);
    exitTimers.set(id, timer);
  };

  const scheduleAutoClose = (id, delay) => {
    clearAutoTimer(id);
    if (!Number.isFinite(delay) || delay <= 0) return;
    const timer = setTimeout(() => {
      startExit(id);
    }, delay);
    autoTimers.set(id, timer);
  };

  const push = (message, options = {}) => {
    const cleanMessage = String(message ?? '').trim();
    if (!cleanMessage) return null;

    const tone = options.tone || 'info';
    const duration =
      Number.isFinite(options.duration) && options.duration >= 0
        ? options.duration
        : DEFAULT_DURATION_BY_TONE[tone] ?? 3500;
    const eyebrow = deriveToastEyebrow(tone, cleanMessage, options.eyebrow);
    const now = Date.now();

    // Prevent rapid-fire duplicate stacking
    const existing = items.find(
      (item) =>
        !item.exiting &&
        item.tone === tone &&
        item.message === cleanMessage &&
        now - item.createdAt < 900
    );

    if (existing) {
      items = items.map((item) =>
        item.id === existing.id
          ? {
              ...item,
              createdAt: now,
              startedAt: now,
              remainingMs: duration,
              paused: false,
            }
          : item
      );
      scheduleAutoClose(existing.id, duration);
      notifyListeners();
      return existing.id;
    }

    seq += 1;
    const id = options.id || `moises-toast-${seq}`;
    const entry = {
      id,
      tone,
      eyebrow,
      title: options.title ? String(options.title).trim() : '',
      message: cleanMessage,
      duration,
      remainingMs: duration,
      startedAt: now,
      createdAt: now,
      paused: false,
      exiting: false,
    };

    const nextItems = [entry, ...items];
    if (nextItems.length > maxVisible) {
      const evicted = nextItems.slice(maxVisible);
      evicted.forEach((old) => {
        clearAutoTimer(old.id);
        clearExitTimer(old.id);
      });
    }

    items = nextItems.slice(0, maxVisible);
    scheduleAutoClose(id, duration);
    notifyListeners();
    return id;
  };

  const pause = (id) => {
    const target = items.find((t) => t.id === id);
    if (!target || target.paused || target.exiting || target.duration <= 0) return;
    clearAutoTimer(id);
    const elapsed = Math.max(0, Date.now() - target.startedAt);
    const remainingMs = Math.max(400, target.remainingMs - elapsed);
    items = items.map((t) => (t.id === id ? { ...t, paused: true, remainingMs } : t));
    notifyListeners();
  };

  const resume = (id) => {
    const target = items.find((t) => t.id === id);
    if (!target || !target.paused || target.exiting || target.duration <= 0) return;
    const now = Date.now();
    items = items.map((t) => (t.id === id ? { ...t, paused: false, startedAt: now } : t));
    scheduleAutoClose(id, target.remainingMs);
    notifyListeners();
  };

  const dismiss = (id) => {
    if (id === undefined || id === null) {
      items.forEach((t) => startExit(t.id));
      return;
    }
    startExit(id);
  };

  const clearAll = () => {
    items.forEach((t) => {
      clearAutoTimer(t.id);
      clearExitTimer(t.id);
    });
    items = [];
    notifyListeners();
  };

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const getSnapshot = () => items;

  return {
    push,
    startExit,
    dismiss,
    pause,
    resume,
    clearAll,
    subscribe,
    getSnapshot,
  };
}

export const defaultToastStore = createToastStore();

export function toast(message, options = {}) {
  return defaultToastStore.push(message, { ...options, tone: options.tone || 'info' });
}

toast.success = (message, options = {}) =>
  defaultToastStore.push(message, { ...options, tone: 'success' });

toast.error = (message, options = {}) =>
  defaultToastStore.push(message, { ...options, tone: 'error' });

toast.info = (message, options = {}) =>
  defaultToastStore.push(message, { ...options, tone: 'info' });

toast.warning = (message, options = {}) =>
  defaultToastStore.push(message, { ...options, tone: 'warning' });

toast.warn = toast.warning;

toast.dismiss = (id) => defaultToastStore.dismiss(id);

export default toast;
