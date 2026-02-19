const year = new Date().getFullYear();
const CART_KEY = "autocrane_cart_v1";

const burger = document.querySelector(".burger");
const nav = document.querySelector(".nav");
if (burger && nav) {
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    });
  });
}

function el(id){ return document.getElementById(id); }
function safeText(node, value){ if (node) node.textContent = (value ?? "").toString(); }
function escapeHtml(str){
  return String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
}
function buildHighlights(container, highlights){
  if (!container) return;
  container.innerHTML = "";
  (highlights || []).forEach((h) => {
    const div = document.createElement("div");
    div.className = "stat";
    div.innerHTML = `<strong>${escapeHtml(h.title || "")}</strong><span>${escapeHtml(h.text || "")}</span>`;
    container.appendChild(div);
  });
}
function buildCards(container, cards){
  if (!container) return;
  container.innerHTML = "";
  (cards || []).forEach((c) => {
    const div = document.createElement("div");
    div.className = "feature";
    div.innerHTML = `<h3>${escapeHtml(c.title || "")}</h3><p>${escapeHtml(c.text || "")}</p>`;
    container.appendChild(div);
  });
}
function buildGallery(container, images, lang){
  if (!container) return;
  container.innerHTML = "";
  (images || []).forEach((img) => {
    const im = document.createElement("img");
    im.src = img.src || "";
    const alt = lang === "uz" ? (img.alt_uz || img.alt_ru || "Фото") : (img.alt_ru || img.alt_uz || "Фото");
    im.alt = alt;
    container.appendChild(im);
  });
}

async function loadContent(){
  const res = await fetch("content/site.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Не удалось загрузить content/site.json");
  return res.json();
}
function getLangFromUrl(){
  const p = new URLSearchParams(window.location.search);
  const l = (p.get("lang") || "").toLowerCase();
  return (l === "uz" || l === "ru") ? l : null;
}
function setLang(lang){
  localStorage.setItem("lang", lang);
  el("btnRu")?.classList.toggle("active", lang === "ru");
  el("btnUz")?.classList.toggle("active", lang === "uz");
  document.documentElement.lang = lang;
}

function formatUzPhone(value){
  const digits = value.replace(/[^\d+]/g, "");
  let d = digits;
  if (d.startsWith("998")) d = "+" + d;
  if (d.startsWith("0")) d = "+998" + d.slice(1);
  if (!d.startsWith("+")) d = d.startsWith("998") ? ("+" + d) : ("+998" + d.replace(/^\+?998?/, ""));
  return d;
}
function wirePhoneInput(){
  const inp = el("fPhone");
  if (!inp) return;
  inp.addEventListener("input", () => { inp.value = formatUzPhone(inp.value); });
}

/* CART */
function readCart(){
  try{ return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); }catch{ return []; }
}
function writeCart(items){
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartBadge(items);
}
function updateCartBadge(items){
  const cnt = (items || []).reduce((a,i)=>a + (i.qty||0), 0);
  const badge = el("cartCount");
  if (badge) badge.textContent = String(cnt);
}
function addToCart(product, qty=1){
  const cart = readCart();
  const existing = cart.find(i => i.id === product.id);
  const addQty = Math.max(1, parseInt(qty, 10) || 1);
  if (existing){
    existing.qty = Math.min(999, (existing.qty||0) + addQty);
  }else{
    cart.push({ id: product.id, sku: product.sku, name_ru: product.name_ru, name_uz: product.name_uz, qty: addQty });
  }
  writeCart(cart);
  renderCartUI(window.__site, window.__lang);
}
function setCartQty(pid, qty){
  const cart = readCart();
  const it = cart.find(i => i.id === pid);
  if (!it) return;
  const q = Math.max(1, parseInt(qty,10) || 1);
  it.qty = Math.min(999, q);
  writeCart(cart);
  renderCartUI(window.__site, window.__lang);
}
function removeFromCart(pid){
  let cart = readCart();
  cart = cart.filter(i => i.id !== pid);
  writeCart(cart);
  renderCartUI(window.__site, window.__lang);
}
function cartToTelegramLines(cart, lang){
  return (cart || []).map(i => {
    const name = lang === "uz" ? (i.name_uz || i.name_ru || "") : (i.name_ru || i.name_uz || "");
    return `• ${name} (SKU: ${i.sku || ""}) × ${i.qty || 1}`;
  }).join("\n");
}

function renderCartUI(site, lang){
  const t = site[lang] || site[site.default_lang || "ru"];
  const cart = readCart();

  const empty = el("cartEmpty");
  const wrap = el("cartWrap");
  const tbody = el("cartTable");

  safeText(el("cartTitle"), t.cart_title);
  safeText(el("thItem"), t.cart_item);
  safeText(el("thQty"), t.cart_qty);
  safeText(el("cartTotalLabel"), t.cart_total);
  safeText(el("cartCheckoutBtn"), t.cart_checkout);

  if (!cart.length){
    if (empty) empty.textContent = t.cart_empty;
    if (wrap) wrap.style.display = "none";
    return;
  }
  if (empty) empty.textContent = "";
  if (wrap) wrap.style.display = "block";
  if (!tbody) return;

  tbody.innerHTML = "";
  cart.forEach(i => {
    const tr = document.createElement("tr");
    const name = lang === "uz" ? (i.name_uz || i.name_ru || "") : (i.name_ru || i.name_uz || "");
    tr.innerHTML = `
      <td>${escapeHtml(name)}</td>
      <td>${escapeHtml(i.sku || "")}</td>
      <td>
        <input class="qtyInput" type="number" min="1" max="999" value="${escapeHtml(String(i.qty || 1))}" aria-label="qty"/>
      </td>
      <td>
        <button class="btn btn--small btn--danger" type="button">${escapeHtml(t.cart_remove)}</button>
      </td>
    `;
    tr.querySelector("input")?.addEventListener("change", (e)=>setCartQty(i.id, e.target.value));
    tr.querySelector("button")?.addEventListener("click", ()=>removeFromCart(i.id));
    tbody.appendChild(tr);
  });

  safeText(el("cartTotal"), String(cart.length));
  updateCartBadge(cart);

  // also update hidden items json on order form
  const itemsJson = el("itemsJson");
  if (itemsJson) itemsJson.value = JSON.stringify(cart);
}

function buildProducts(site, lang){
  const grid = el("productsGrid");
  if (!grid) return;

  grid.innerHTML = "";
  const products = site.products || [];
  products.forEach((p, idx) => {
    const card = document.createElement("div");
    card.className = "pcard";
    card.dataset.pid = p.id;

    const name = lang === "uz" ? (p.name_uz || p.name_ru || "") : (p.name_ru || p.name_uz || "");
    const price = lang === "uz" ? (p.price_text_uz || "") : (p.price_text_ru || "");
    const stock = p.stock_count ?? 0;

    card.innerHTML = `
      <div class="pt">${escapeHtml(name)}</div>
      <div class="ps"><span>SKU: ${escapeHtml(p.sku || "")}</span><span>${escapeHtml(price)}</span></div>
      <div class="ps"><span>${escapeHtml(site[lang].stock_label)}: <b>${escapeHtml(String(stock))}</b></span></div>
      <div class="actions">
        <button class="btn btn--small" type="button">${lang === "uz" ? "Savatga" : "В корзину"}</button>
        <span class="badgeSmall">${lang === "uz" ? "Tanlash" : "Выбрать"}</span>
      </div>
    `;

    // select product to show its gallery
    card.addEventListener("click", (e) => {
      // don't steal click from "add" button
      if (e.target && e.target.tagName === "BUTTON") return;
      selectProduct(site, p.id, lang);
    });
    card.querySelector("button")?.addEventListener("click", () => {
      addToCart(p, 1);
    });

    grid.appendChild(card);
    if (idx === 0){
      // default selection later
    }
  });
}

function selectProduct(site, pid, lang){
  const products = site.products || [];
  const p = products.find(x => x.id === pid) || products[0];
  if (!p) return;

  document.querySelectorAll(".pcard").forEach(c => c.classList.toggle("active", c.dataset.pid === p.id));
  buildGallery(el("galleryImages"), p.gallery_images || [], lang);
}

function fillDistricts(site, region, lang){
  const sel = el("fDistrict");
  if (!sel) return;
  sel.innerHTML = "";

  const list = (site.districts && site.districts[region]) ? site.districts[region] : [];
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = lang === "uz" ? "Tumanni tanlang..." : "Выберите район...";
  placeholder.disabled = true;
  placeholder.selected = true;
  sel.appendChild(placeholder);

  list.forEach(d => {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    sel.appendChild(opt);
  });

  const optOther = document.createElement("option");
  optOther.value = "__other__";
  optOther.textContent = lang === "uz" ? "Boshqa (yozing)" : "Другое (вручную)";
  sel.appendChild(optOther);
}

function wireDistrictOther(lang){
  const sel = el("fDistrict");
  if (!sel) return;
  let manual = document.getElementById("districtManual");
  if (!manual){
    manual = document.createElement("input");
    manual.id = "districtManual";
    manual.name = "district_manual";
    manual.style.display = "none";
    manual.style.marginTop = "10px";
    manual.style.width = "100%";
    manual.style.padding = "12px";
    manual.style.borderRadius = "14px";
    manual.style.border = "1px solid rgba(255,255,255,.10)";
    manual.style.background = "rgba(0,0,0,.18)";
    manual.style.color = "var(--text)";
    sel.parentElement.appendChild(manual);
  }
  manual.placeholder = lang === "uz" ? "Tumanni yozing..." : "Напишите район...";

  sel.addEventListener("change", () => {
    if (sel.value === "__other__"){
      manual.style.display = "block";
      manual.required = true;
    }else{
      manual.style.display = "none";
      manual.required = false;
      manual.value = "";
    }
  });
}

function wireMap(site, lang){
  const map = document.querySelectorAll("#uzMap .uzr");
  const out = el("selectedRegionValue");
  const label = el("selectedRegionLabel");
  const regionInput = el("fRegion");
  if (!map.length || !out || !regionInput) return;

  label.textContent = lang === "uz" ? "Tanlangan hudud:" : "Выбранный регион:";

  function selectRegion(rect, region){
    map.forEach(r => r.classList.remove("selected"));
    rect.classList.add("selected");
    out.textContent = region;
    regionInput.value = region;
    fillDistricts(site, region, lang);
    const manual = document.getElementById("districtManual");
    if (manual){ manual.style.display = "none"; manual.required = false; manual.value = ""; }
  }

  map.forEach((r) => {
    r.addEventListener("click", () => {
      const region = r.getAttribute("data-region") || "";
      selectRegion(r, region);
      document.getElementById("fDistrict")?.scrollIntoView({ behavior:"smooth", block:"center" });
    });
  });

  const def = Array.from(map).find(r => (r.getAttribute("data-region")||"").startsWith("Samarqand")) || map[0];
  selectRegion(def, def.getAttribute("data-region") || "");
}

async function submitOrderToFunction(payload){
  const res = await fetch("/.netlify/functions/order", {
    method: "POST",
    headers: { "Content-Type":"application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(()=> ({}));
  if (!res.ok) {
    throw new Error(data.error || "Ошибка отправки");
  }
  return data;
}

function wireOrderForm(site, lang){
  const t = site[lang] || site[site.default_lang || "ru"];
  const form = el("orderForm");
  const notice = el("formNotice");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (notice){ notice.className = "notice"; notice.textContent = ""; }

    const cart = readCart();
    if (!cart.length){
      if (notice){ notice.className = "notice err"; notice.textContent = (lang==="uz" ? "Savat bo‘sh." : "Корзина пустая."); }
      document.getElementById("product")?.scrollIntoView({behavior:"smooth"});
      return;
    }

    const districtSel = el("fDistrict");
    let district = districtSel?.value || "";
    if (district === "__other__"){
      district = (document.getElementById("districtManual")?.value || "").trim();
    }

    const payload = {
      lang,
      name: el("fName")?.value?.trim() || "",
      phone: el("fPhone")?.value?.trim() || "",
      region: el("fRegion")?.value?.trim() || "",
      district,
      model: el("fModel")?.value?.trim() || "",
      message: el("fMsg")?.value?.trim() || "",
      items: cart
    };

    try{
      await submitOrderToFunction(payload);
      if (notice){ notice.className = "notice ok"; notice.textContent = t.form.sent; }
      // optional: clear cart
      writeCart([]);
      renderCartUI(site, lang);
      form.reset();
      // keep region selection in input (map will reset after language apply)
    }catch(err){
      if (notice){ notice.className = "notice err"; notice.textContent = err.message || "Ошибка"; }
    }
  });
}

function applyContent(site, lang){
  const t = site[lang] || site[site.default_lang || "ru"];

  safeText(el("brandTop"), site.brand);

  safeText(el("navProduct"), t.nav.product);
  safeText(el("navCart"), t.nav.cart);
  safeText(el("navGallery"), t.nav.gallery);
  safeText(el("navOrder"), t.nav.order);
  safeText(el("navEdit"), t.nav.edit);

  safeText(el("badge"), t.badge);
  safeText(el("headline"), t.headline);
  safeText(el("subheadline"), t.subheadline);
  safeText(el("ctaPrimary"), t.cta_primary);
  safeText(el("ctaSecondary"), t.cta_secondary);

  buildHighlights(el("highlights"), t.highlights);

  safeText(el("phoneText"), site.contacts.phone_display);
  safeText(el("tgText"), site.contacts.telegram_display);
  const phoneBtn = el("phoneBtn");
  if (phoneBtn) phoneBtn.href = `tel:${site.contacts.phone_href || ""}`;
  const tgBtn = el("tgBtn");
  if (tgBtn) tgBtn.href = site.contacts.telegram_href || "#";

  safeText(el("productsTitle"), t.products_title);
  safeText(el("productsHint"), t.products_hint);
  buildProducts(site, lang);

  // cart labels
  safeText(el("cartTitle"), t.cart_title);
  safeText(el("cartTotalLabel"), t.cart_total);
  safeText(el("cartCheckoutBtn"), t.cart_checkout);
  safeText(el("cartEmpty"), t.cart_empty);

  safeText(el("galleryTitle"), t.gallery_title);
  safeText(el("galleryLead"), t.gallery_lead);

  safeText(el("orderTitle"), t.order_title);
  safeText(el("orderLead"), t.order_lead);
  safeText(el("regionTitle"), t.order_region_title);
  safeText(el("regionHint"), t.order_region_hint);

  safeText(el("fNameLabel"), t.form.name);
  safeText(el("fPhoneLabel"), t.form.phone);
  safeText(el("fRegionLabel"), t.form.region);
  safeText(el("fDistrictLabel"), t.form.district);
  safeText(el("fModelLabel"), t.form.model);
  safeText(el("fMsgLabel"), t.form.message);
  safeText(el("fSubmit"), t.form.submit);
  safeText(el("districtHint"), t.district_hint);

  // wire UI
  wirePhoneInput();
  wireDistrictOther(lang);
  wireMap(site, lang);
  wireOrderForm(site, lang);

  // default selected product gallery
  if ((site.products || []).length){
    selectProduct(site, site.products[0].id, lang);
  }

  // cart render
  renderCartUI(site, lang);

  const ft = (t.footer_text || "© {year}").replace("{year}", String(year));
  safeText(el("footerText"), ft);
}

(async () => {
  try{
    const site = await loadContent();
    window.__site = site;
    const stored = (localStorage.getItem("lang") || "").toLowerCase();
    const urlLang = getLangFromUrl();
    const lang = urlLang || (stored === "uz" || stored === "ru" ? stored : (site.default_lang || "ru"));
    window.__lang = lang;

    el("btnRu")?.addEventListener("click", () => { setLang("ru"); window.__lang="ru"; applyContent(site, "ru"); });
    el("btnUz")?.addEventListener("click", () => { setLang("uz"); window.__lang="uz"; applyContent(site, "uz"); });

    setLang(lang);
    applyContent(site, lang);

    // init badge from existing cart
    updateCartBadge(readCart());
  }catch(err){
    console.error(err);
    const sub = el("subheadline");
    if (sub) sub.textContent = "Ошибка загрузки контента. Проверьте файл content/site.json";
  }
})();