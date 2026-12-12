const subscribersByOrder = new Map();

/**
 * Registers an SSE response stream for a given orderId with a 25s heartbeat.
 */
export function subscribeToEvent(orderId, req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let subscribers = subscribersByOrder.get(orderId);
  if (!subscribers) {
    subscribers = new Set();
    subscribersByOrder.set(orderId, subscribers);
  }
  subscribers.add(res);

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      subscribers.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    subscribers.delete(res);
    if (subscribers.size === 0) {
      subscribersByOrder.delete(orderId);
    }
  });
}

/**
 * Pushes a named SSE event payload to every connected listener for orderId.
 */
export function broadcastEvent(orderId, eventName, payload) {
  const subscribers = subscribersByOrder.get(orderId);
  if (!subscribers || subscribers.size === 0) return;

  const message = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of subscribers) {
    try {
      res.write(message);
    } catch {
      subscribers.delete(res);
    }
  }
}

const ADMIN_CHANNEL = '__admin__';

/**
 * Registers an SSE stream for the global admin dashboard.
 */
export function subscribeAdmin(req, res) {
  subscribeToEvent(ADMIN_CHANNEL, req, res);
}

/**
 * Pushes a named SSE event to all connected admin dashboard tabs.
 */
export function broadcastAdmin(eventName, payload = {}) {
  broadcastEvent(ADMIN_CHANNEL, eventName, payload);
}
