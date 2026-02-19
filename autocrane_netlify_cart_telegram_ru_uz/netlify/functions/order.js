export default async (req, context) => {
  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
    }

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

    if (!BOT_TOKEN || !CHAT_ID) {
      return new Response(JSON.stringify({ error: "Server is not configured (missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID)" }), { status: 500 });
    }

    const body = await req.json();
    const lang = (body.lang === "uz" ? "uz" : "ru");

    const name = (body.name || "").toString().trim();
    const phone = (body.phone || "").toString().trim();
    const region = (body.region || "").toString().trim();
    const district = (body.district || "").toString().trim();
    const model = (body.model || "").toString().trim();
    const message = (body.message || "").toString().trim();
    const items = Array.isArray(body.items) ? body.items : [];

    const now = new Date().toISOString().replace("T"," ").slice(0,19) + " UTC";

    const lines = items.map((it) => {
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const sku = (it.sku || "").toString();
      const n = (lang === "uz" ? (it.name_uz || it.name_ru || "") : (it.name_ru || it.name_uz || "")).toString();
      return `• ${n} (SKU: ${sku}) × ${qty}`;
    });

    const header = lang === "uz" ? "🆕 Yangi buyurtma" : "🆕 Новый заказ";
    const text =
`${header}
⏱ ${now}

👤 ${name || "-"}
📞 ${phone || "-"}

📍 ${region || "-"} / ${district || "-"}

🛠 ${lang === "uz" ? "Model/parametr" : "Модель/параметры"}: ${model || "-"}

🧺 ${lang === "uz" ? "Savat" : "Корзина"}:
${lines.length ? lines.join("\n") : "-"}

💬 ${lang === "uz" ? "Izoh" : "Комментарий"}: ${message || "-"}`;

    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text,
        disable_web_page_preview: true
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return new Response(JSON.stringify({ error: "Telegram send failed", details: data }), { status: 502 });
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), { status: 500 });
  }
};