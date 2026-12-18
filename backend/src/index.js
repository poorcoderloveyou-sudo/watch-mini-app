const CATALOG = {
  1: { name: "Classic Minimalist Silver", price: 45, stock: 10 },
  2: { name: "Chronograph Black Leather", price: 65, stock: 5 },
  3: { name: "Sport Dive Steel Blue", price: 80, stock: 3 },
  4: { name: "Gold Noir Minimal", price: 95, stock: 4 },
  5: { name: "Rose Gold White Dial", price: 55, stock: 8 },
};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};
const json = (o, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { ...cors, "Content-Type": "application/json" },
  });
async function tg(env, m, b) {
  return fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${m}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
}
async function verify(initData, token) {
  if (!initData) return null;
  const p = new URLSearchParams(initData),
    hash = p.get("hash");
  p.delete("hash");
  const check = [...p.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const enc = new TextEncoder();
  const secret = await crypto.subtle.importKey(
    "raw",
    enc.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const keyBytes = await crypto.subtle.sign("HMAC", secret, enc.encode(token));
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(check));
  const hex = [...new Uint8Array(sig)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  return hex === hash ? JSON.parse(p.get("user") || "{}") : null;
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (u.pathname === "/api/watches") return json(CATALOG);
    if (u.pathname === "/api/order" && req.method === "POST") {
      const { initData, items, customer, paymentMethod } = await req.json();
      const user = await verify(initData, env.BOT_TOKEN);
      if (!user) return json({ error: "Open inside Telegram" }, 401);
      let subtotal = 0,
        lines = [];
      for (const it of items) {
        const w = CATALOG[it.id];
        if (!w || it.qty < 1 || it.qty > w.stock)
          return json({ error: "Item unavailable" }, 400);
        subtotal += w.price * it.qty;
        lines.push(`${w.name} (${it.size || ""}) x${it.qty} ($${w.price * it.qty})`);
      }
      const fee = customer.city === "Phnom Penh" ? 1.5 : 2.5,
        total = subtotal + fee,
        orderId = "ORD-" + Date.now().toString().slice(-6);
      const order = {
        orderId,
        userId: user.id,
        rawItems: items,
        total,
        customer,
        paymentMethod,
        status: "PENDING",
      };
      await env.ORDERS.put(orderId, JSON.stringify(order));
      await Promise.all([
        tg(env, "sendMessage", {
          chat_id: env.ADMIN_CHAT_ID,
          text: `⌚ NEW ORDER ${orderId}\n${customer.name} ${customer.phone}\n${customer.address} (${customer.city})\n${paymentMethod}\n${lines.join("\n")}\nTotal $${total.toFixed(2)}`,
          reply_markup: {
            inline_keyboard: [
              [
                { text: "✅ Confirm", callback_data: `confirm_${orderId}` },
                { text: "❌ Cancel", callback_data: `cancel_${orderId}` },
              ],
            ],
          },
        }),
        tg(env, "sendMessage", {
          chat_id: user.id,
          text: `Order ${orderId} received ($${total.toFixed(2)}). ${paymentMethod === "KHQR" ? "Send KHQR receipt photo here." : "We contact you for delivery."}`,
        }),
      ]);
      return json({ success: true, orderId, total });
    }
    if (u.pathname === "/webhook" && req.method === "POST") {
      const up = await req.json();
      if (up.callback_query) {
        const q = up.callback_query;
        if (String(q.message.chat.id) !== String(env.ADMIN_CHAT_ID))
          return json({ ok: true });
        const [action, orderId] = q.data.split("_");
        const raw = await env.ORDERS.get(orderId);
        if (!raw) {
          await tg(env, "answerCallbackQuery", {
            callback_query_id: q.id,
            text: "Order not found",
          });
          return json({ ok: true });
        }
        const o = JSON.parse(raw);
        if (o.status !== "PENDING") {
          await tg(env, "answerCallbackQuery", {
            callback_query_id: q.id,
            text: "Already " + o.status,
          });
          return json({ ok: true });
        }
        o.status = action === "confirm" ? "CONFIRMED" : "CANCELLED";
        await env.ORDERS.put(orderId, JSON.stringify(o));
        await tg(env, "answerCallbackQuery", {
          callback_query_id: q.id,
          text: o.status,
        });
        await tg(env, "editMessageText", {
          chat_id: q.message.chat.id,
          message_id: q.message.message_id,
          text:
            q.message.text +
            `\n\n${o.status === "CONFIRMED" ? "✅" : "❌"} STATUS: ${o.status}`,
        });
        await tg(env, "sendMessage", {
          chat_id: o.userId,
          text:
            o.status === "CONFIRMED"
              ? `🎉 Order ${orderId} confirmed. Preparing delivery.`
              : `❌ Order ${orderId} cancelled.`,
        });
      }
      if (up.message?.text === "/myid") {
        await tg(env, "sendMessage", {
          chat_id: up.message.chat.id,
          text: "Your Telegram ID: " + up.message.from.id,
        });
      }
      if (up.message?.text === "/start") {
        await tg(env, "sendMessage", {
          chat_id: up.message.chat.id,
          text: "⌚ Poor Watch KH\nTap Open Shop below 👇",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "🛒 Open Shop",
                  web_app: { url: env.SHOP_URL || "https://example.com" },
                },
              ],
            ],
          },
        });
      }
      if (
        up.message?.photo &&
        String(up.message.chat.id) !== String(env.ADMIN_CHAT_ID)
      ) {
        const ph = up.message.photo.at(-1);
        await tg(env, "sendPhoto", {
          chat_id: env.ADMIN_CHAT_ID,
          photo: ph.file_id,
          caption: `🧾 Receipt from ${up.message.from.first_name} @${up.message.from.username || ""}`,
        });
      }
      return json({ ok: true });
    }
    return json({ ok: true, service: "watch-mini-app" });
  },
};
