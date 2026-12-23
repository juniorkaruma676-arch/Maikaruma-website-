/* ============================================================
   === THRIFT WITH MAI KARUMA — CLOUDFLARE PAGES API ===
   File: functions/api/[[path]].js
   Storage: Workers KV (bind as STORE_KV)
   ============================================================ */

const DEFAULT_ADMIN_USER = "LetwinM";
const DEFAULT_ADMIN_PASS = "@Mjk#2the";
const PEPPER = "TMK-CHINHOYI-MHANGURA-2026";
const CACHE_IMG = "public, max-age=31536000, immutable";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
    }
  });

const b64Encode = (buf) => {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
};

const b64Decode = (str) => {
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

const toHex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(buf);
}

async function hashPassword(password, saltHex) {
  const salt = saltHex || toHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await sha256Hex(`${PEPPER}:${salt}:${password}`);
  return { salt, hash };
}

async function verifyPassword(password, salt, hash) {
  const res = await hashPassword(password, salt);
  return res.hash === hash;
}

async function hmacSign(data, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return toHex(sig);
}

async function getSecret(env) {
  let secret = await env.STORE_KV.get("meta:secret");
  if (!secret) {
    secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
    await env.STORE_KV.put("meta:secret", secret);
  }
  return secret;
}

async function getAdminCred(env) {
  let raw = await env.STORE_KV.get("meta:admin");
  if (raw) return JSON.parse(raw);
  const { salt, hash } = await hashPassword(DEFAULT_ADMIN_PASS);
  const cred = { username: DEFAULT_ADMIN_USER, salt, hash };
  await env.STORE_KV.put("meta:admin", JSON.stringify(cred));
  return cred;
}

async function createAdminToken(env, username) {
  const secret = await getSecret(env);
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = btoa(JSON.stringify({ role: "admin", username, exp }));
  const sig = await hmacSign(payload, secret);
  return `${payload}.${sig}`;
}

async function verifyAdminToken(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const secret = await getSecret(env);
  const expected = await hmacSign(payload, secret);
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(atob(payload));
    if (data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

const DEFAULT_SETTINGS = {
  announce: "Fresh 1-of-1 thrift drops live — Chinhoyi, Mhangura & Nationwide",
  ecoCashNumber: "0781057061",
  ecoCashName: "Mai Karuma",
  supportCall: "0717461888",
  whatsappNumber: "263781057061",
  usdToZiG: 26.5,
  delivery: {
    pickup: { name: "Chinhoyi CBD Pickup", desc: "Collect in person — Mai Karuma confirms the slot.", fee: 0 },
    mhangura: { name: "Chinhoyi ↔ Mhangura Local Courier", desc: "Fast local delivery between Chinhoyi and Mhangura.", fee: 3 },
    heloise: { name: "Heloise Courier Corridor", desc: "Chinhoyi ↔ Harare / Banket / Karoi / Kariba.", fee: 5 },
    swift: { name: "Swift Transport Depot-to-Depot", desc: "Nationwide depot-to-depot (Chinhoyi 94 Josiah Tongogara Ave).", fee: 6 },
    ems: { name: "Zimpost / Courier Connect EMS", desc: "Nationwide door delivery.", fee: 7 }
  },
  hero: {
    eyebrow: "Live 1-of-1 Thrift Drops",
    headline: "Curated Thrift.",
    accentWord: "Verified Drops.",
    sub: "Hand-picked pre-loved clothes, shoes & bags by Mai Karuma — every piece 1-of-1 and quality-checked. Chinhoyi & Mhangura pickup plus nationwide delivery across Zimbabwe.",
    ctaPrimary: "Explore Drops",
    ctaSecondary: "Pay with EcoCash Only",
    layout: "center",
    image: ""
  },
  theme: { preset: "default", customRed: "#DC062B", customDark: "#B30422", customAccent: "#242729", particles: "orbit" },
  promo: { active: false, text: "🎄 Christmas Offer: Free Chinhoyi & Mhangura delivery on 2+ pieces!", code: "XMAS24", expires: "" }
};

const SEED_PRODUCTS = [
  { id:"TMK-001", title:"Vintage Levi's 501 Denim Jacket", brand:"Levi's", category:"Vintage Denim", line:"denim", size:"M", condition:9, measurements:"Chest 42\" · Length 26\" · Shoulder 18\"", flaws:"Faint fade on left cuff, authentic vintage wear.", price:28, status:"available", views:342, createdAt:"2026-01-12", desc:"Classic 501 trucker jacket in medium-wash. Structured shoulders, copper shank buttons, and that unmistakable Levi's fade.", visual:"jacket", images:[] },
  { id:"TMK-002", title:"Nike Air Max 90 Sneakers", brand:"Nike", category:"Sneakers", line:"sneakers", size:"UK 9", condition:8, measurements:"UK 9 · EU 44 · US 10", flaws:"Light midsole creasing, outsole 85% tread remaining.", price:45, status:"available", views:518, createdAt:"2026-01-10", desc:"Iconic Air Max 90 in classic white/grey. Visible Air unit intact, no separation.", visual:"shoe", images:[] },
  { id:"TMK-003", title:"Zara Satin Slip Midi Dress", brand:"Zara", category:"Evening Dresses", line:"dresses", size:"S", condition:10, measurements:"Bust 34\" · Waist 27\" · Length 44\"", flaws:"None — mint condition, no visible wear.", price:22, status:"available", views:287, createdAt:"2026-01-09", desc:"Champagne satin slip dress with adjustable straps. Flowy, elegant, perfect for evening plans.", visual:"dress", images:[] },
  { id:"TMK-004", title:"Ralph Lauren Oxford Shirt", brand:"Ralph Lauren", category:"Streetwear & Tops", line:"streetwear", size:"L", condition:9, measurements:"Chest 44\" · Length 30\" · Sleeve 25\"", flaws:"Minor collar softness — typical of vintage.", price:18, status:"available", views:401, createdAt:"2026-01-08", desc:"Classic white oxford with embroidered pony logo. Crisp cotton, structured collar.", visual:"shirt", images:[] },
  { id:"TMK-005", title:"Coach Leather Shoulder Bag", brand:"Coach", category:"Bags & Accessories", line:"bags", size:"One Size", condition:9, measurements:"11\" W × 8\" H × 4\" D · Strap 20\"", flaws:"Very slight scuff on bottom corner.", price:55, status:"available", views:623, createdAt:"2026-01-07", desc:"Signature Coach brown leather shoulder bag. Interior clean, all hardware functional.", visual:"bag", images:[] },
  { id:"TMK-006", title:"Adidas Track Jacket", brand:"Adidas", category:"Vintage Denim", line:"denim", size:"M", condition:9, measurements:"Chest 40\" · Length 25\" · Sleeve 24\"", flaws:"Minor pilling near left pocket.", price:24, status:"available", views:356, createdAt:"2026-01-06", desc:"Three-stripe Adidas track jacket in navy. Full zip, ribbed cuffs.", visual:"jacket", images:[] },
  { id:"TMK-007", title:"H&M Floral Midi Dress", brand:"H&M", category:"Evening Dresses", line:"dresses", size:"M", condition:8, measurements:"Bust 36\" · Waist 30\" · Length 46\"", flaws:"Small stain near hem — treatable.", price:16, status:"sold", views:198, createdAt:"2026-01-05", desc:"Ditsy floral print midi dress with waist tie. Breezy and feminine.", visual:"dress", images:[] },
  { id:"TMK-008", title:"Burberry Trench Coat", brand:"Burberry", category:"Workwear & Blazers", line:"workwear", size:"L", condition:9, measurements:"Chest 46\" · Length 42\" · Sleeve 26\"", flaws:"Missing one belt loop on left side.", price:85, status:"available", views:842, createdAt:"2026-01-04", desc:"Authentic Burberry trench in classic honey beige. Double-breasted, belt included.", visual:"blazer", images:[] },
  { id:"TMK-009", title:"New Balance 574 Sneakers", brand:"New Balance", category:"Sneakers", line:"sneakers", size:"UK 8", condition:9, measurements:"UK 8 · EU 42 · US 9", flaws:"Minimal outsole wear, excellent overall.", price:38, status:"available", views:467, createdAt:"2026-01-03", desc:"Classic NB 574 in grey/navy. Encap midsole intact.", visual:"shoe", images:[] },
  { id:"TMK-010", title:"Tommy Hilfiger Polo Shirt", brand:"Tommy Hilfiger", category:"Streetwear & Tops", line:"streetwear", size:"M", condition:9, measurements:"Chest 40\" · Length 28\"", flaws:"Slight color fade from washing.", price:14, status:"available", views:312, createdAt:"2026-01-02", desc:"Navy piqué polo with embroidered flag logo. Breathable cotton.", visual:"shirt", images:[] },
  { id:"TMK-011", title:"Guess Denim Mini Skirt", brand:"Guess", category:"Vintage Denim", line:"denim", size:"S", condition:8, measurements:"Waist 26\" · Length 16\"", flaws:"Distressed hem — factory-intended.", price:20, status:"available", views:223, createdAt:"2026-01-01", desc:"Vintage Guess mini skirt in medium wash. High waist, button front.", visual:"pants", images:[] },
  { id:"TMK-012", title:"Michael Kors Crossbody Bag", brand:"Michael Kors", category:"Bags & Accessories", line:"bags", size:"One Size", condition:9, measurements:"8\" W × 6\" H × 2.5\" D · Strap 24\"", flaws:"Light hardware tarnish, barely visible.", price:48, status:"available", views:534, createdAt:"2025-12-30", desc:"Saffiano leather crossbody in blush pink. MK monogram hardware.", visual:"bag", images:[] },
  { id:"TMK-013", title:"Converse Chuck Taylor High Tops", brand:"Converse", category:"Sneakers", line:"sneakers", size:"UK 7", condition:8, measurements:"UK 7 · EU 40 · US 8", flaws:"Light canvas yellowing at toe cap.", price:30, status:"available", views:398, createdAt:"2025-12-28", desc:"Classic black high-top Chuck Taylors. Rubber toe cap intact.", visual:"shoe", images:[] },
  { id:"TMK-014", title:"Uniqlo Cashmere Sweater", brand:"Uniqlo", category:"Streetwear & Tops", line:"streetwear", size:"M", condition:10, measurements:"Chest 42\" · Length 27\"", flaws:"None — pristine, no pilling.", price:26, status:"available", views:287, createdAt:"2025-12-27", desc:"Grey cashmere-blend crewneck. Soft, warm, elevated.", visual:"shirt", images:[] },
  { id:"TMK-015", title:"Diesel Straight Jeans", brand:"Diesel", category:"Vintage Denim", line:"denim", size:"32", condition:8, measurements:"Waist 32\" · Inseam 30\" · Rise 10\"", flaws:"Small worn patch at right knee.", price:22, status:"sold", views:176, createdAt:"2025-12-26", desc:"Diesel straight-leg jeans in dark indigo. Real vintage fade.", visual:"pants", images:[] },
  { id:"TMK-016", title:"Forever 21 Pleated Skirt", brand:"Forever 21", category:"Evening Dresses", line:"dresses", size:"S", condition:9, measurements:"Waist 26\" · Length 18\"", flaws:"None — excellent condition.", price:12, status:"available", views:145, createdAt:"2025-12-24", desc:"Black pleated mini skirt. Elastic waistband, flattering movement.", visual:"pants", images:[] },
  { id:"TMK-017", title:"Vans Old Skool Sneakers", brand:"Vans", category:"Sneakers", line:"sneakers", size:"UK 10", condition:9, measurements:"UK 10 · EU 44.5 · US 11", flaws:"Light outsole wear, otherwise excellent.", price:34, status:"available", views:389, createdAt:"2025-12-22", desc:"Classic black/white Old Skool Vans with side stripe.", visual:"shoe", images:[] },
  { id:"TMK-018", title:"Calvin Klein Structured Blazer", brand:"Calvin Klein", category:"Workwear & Blazers", line:"workwear", size:"M", condition:10, measurements:"Chest 40\" · Length 28\" · Sleeve 24\"", flaws:"None — pristine, professional.", price:42, status:"available", views:612, createdAt:"2025-12-20", desc:"Navy structured blazer with slim lapel. Office-ready tailoring.", visual:"blazer", images:[] }
];

const SEED_QA = [
  { id:"QA-001", name:"Tendai M.", sku:"TMK-004", question:"Does the Ralph Lauren oxford fit true to size L?", answer:"Yes — fits true to size. Chest 44\" is generous but not oversized.", published:true, createdAt:"2026-01-15" },
  { id:"QA-002", name:"Chipo Z.", sku:"", question:"Do you do bale drops in Chinhoyi and Mhangura?", answer:"Yes! Fresh bales drop weekly in Chinhoyi and Mhangura.", published:true, createdAt:"2026-01-14" },
  { id:"QA-003", name:"Farai N.", sku:"", question:"How much is courier to Harare or Bulawayo?", answer:"Heloise Corridor to Harare is $5 flat. Chinhoyi ↔ Mhangura is $3. Nationwide Swift $6 / EMS $7.", published:true, createdAt:"2026-01-13" }
];

const SEED_POSTS = [
  { id:"POST-001", title:"Fresh Bale Just Landed in Chinhoyi", body:"18 new 1-of-1 pieces added — sneakers, denim, blazers and evening dresses. Pickup available in Chinhoyi CBD or local courier to Mhangura.", image:"", published:true, tag:"New Drop", createdAt:"2026-01-16" },
  { id:"POST-002", title:"Nationwide Delivery Now Live", body:"We deliver across Zimbabwe via Heloise Courier Corridor, Swift Transport Depot, and Zimpost/EMS. Message us on WhatsApp to confirm your corridor and fee.", image:"", published:true, tag:"Delivery", createdAt:"2026-01-14" }
];

const SEED_USERS = [
  { id:"USR-001", fullName:"Tendai Moyo", phone:"0771234567", ecoCash:"0771234567", city:"Chinhoyi", created:"2026-01-05", status:"Active", notes:"", orders:1, spent:28, flags:0, salt:"demo", hash:"demo" },
  { id:"USR-002", fullName:"Chipo Zvobgo", phone:"0782345678", ecoCash:"0782345678", city:"Mhangura", created:"2026-01-08", status:"Active", notes:"", orders:0, spent:0, flags:0, salt:"demo", hash:"demo" }
];

const SEED_ORDERS = [
  { id:"TMK-2026-1041", userId:"USR-001", items:["TMK-007"], subtotal:16, delivery:5, deliveryKey:"heloise", total:21, status:"paid", ecoSender:"0771234567", ecoRef:"ABC123", proof:"", createdAt:"2026-01-11T10:30:00", name:"Tendai Moyo", phone:"0771234567", city:"Chinhoyi", address:"Chinhoyi CBD", notes:"", verifiedAt:"2026-01-11T11:15:00" },
  { id:"TMK-2026-1042", userId:"USR-002", items:["TMK-005"], subtotal:55, delivery:5, deliveryKey:"heloise", total:60, status:"pending", ecoSender:"0782345678", ecoRef:"XYZ789", proof:"", createdAt:"2026-01-15T14:20:00", name:"Chipo Zvobgo", phone:"0782345678", city:"Mhangura", address:"Mhangura Centre", notes:"Call before delivery", verifiedAt:null }
];

async function ensureSeeded(env) {
  const flag = await env.STORE_KV.get("meta:seeded");
  if (flag) return;
  await env.STORE_KV.put("state:products", JSON.stringify(SEED_PRODUCTS));
  await env.STORE_KV.put("state:qa", JSON.stringify(SEED_QA));
  await env.STORE_KV.put("state:posts", JSON.stringify(SEED_POSTS));
  await env.STORE_KV.put("state:media", JSON.stringify([]));
  await env.STORE_KV.put("state:users", JSON.stringify(SEED_USERS));
  await env.STORE_KV.put("state:orders", JSON.stringify(SEED_ORDERS));
  await env.STORE_KV.put("state:settings", JSON.stringify(DEFAULT_SETTINGS));
  await env.STORE_KV.put("meta:seeded", "1");
}

async function saveImage(env, dataUrl) {
  if (!dataUrl || !dataUrl.startsWith("data:image/")) return "";
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return "";
  const mime = match[1];
  const base64 = match[2];
  const id = "img-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
  await env.STORE_KV.put(`img:${id}`, JSON.stringify({ mime, base64 }));
  return `/api/img/${id}`;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
      }
    });
  }

  if (!env.STORE_KV) {
    return json({
      ok: false,
      error: "KV_NOT_BOUND",
      message: "Bind a KV namespace as STORE_KV in Cloudflare Pages Settings → Bindings."
    }, 500);
  }

  try {
    await ensureSeeded(env);
    await getAdminCred(env);

    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/?/, "");
    const method = request.method;

    /* --- SERVING UPLOADED IMAGES --- */
    if (path.startsWith("img/") && method === "GET") {
      const id = path.slice(4);
      const raw = await env.STORE_KV.get(`img:${id}`);
      if (!raw) return json({ ok: false, error: "IMAGE_NOT_FOUND" }, 404);
      const { mime, base64 } = JSON.parse(raw);
      const bytes = b64Decode(base64);
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": mime || "image/jpeg",
          "Cache-Control": CACHE_IMG,
          "Access-Control-Allow-Origin": "*"
        }
      });
    }

    /* --- GET PUBLIC OR ADMIN STATE --- */
    if (path === "state" && method === "GET") {
      const isAdminParam = url.searchParams.get("admin") === "1";
      const adminUser = isAdminParam ? await verifyAdminToken(request, env) : null;
      const isAdmin = Boolean(adminUser);

      const [products, posts, media, qa, settings, orders, users] = await Promise.all([
        env.STORE_KV.get("state:products", "json"),
        env.STORE_KV.get("state:posts", "json"),
        env.STORE_KV.get("state:media", "json"),
        env.STORE_KV.get("state:qa", "json"),
        env.STORE_KV.get("state:settings", "json"),
        isAdmin ? env.STORE_KV.get("state:orders", "json") : Promise.resolve(null),
        isAdmin ? env.STORE_KV.get("state:users", "json") : Promise.resolve(null)
      ]);

      const allProducts = products || SEED_PRODUCTS;
      const allPosts = posts || SEED_POSTS;
      const allMedia = media || [];
      const allQA = qa || SEED_QA;
      const allSettings = settings || DEFAULT_SETTINGS;

      return json({
        ok: true,
        admin: isAdmin,
        state: {
          products: allProducts,
          posts: isAdmin ? allPosts : allPosts.filter((p) => p.published !== false),
          media: allMedia,
          qa: isAdmin ? allQA : allQA.filter((q) => q.published),
          settings: allSettings,
          orders: isAdmin ? (orders || SEED_ORDERS) : undefined,
          users: isAdmin ? (users || SEED_USERS) : undefined
        }
      });
    }

    /* --- ADMIN LOGIN --- */
    if (path === "admin/login" && method === "POST") {
      const body = await request.json();
      const cred = await getAdminCred(env);
      if ((body.username || "").trim().toLowerCase() !== cred.username.toLowerCase()) {
        return json({ ok: false, error: "INVALID_CREDENTIALS" }, 401);
      }
      const valid = await verifyPassword(body.password || "", cred.salt, cred.hash);
      if (!valid) return json({ ok: false, error: "INVALID_CREDENTIALS" }, 401);
      const token = await createAdminToken(env, cred.username);
      return json({ ok: true, token, username: cred.username });
    }

    /* --- ADMIN SAVE FULL/PARTIAL STATE --- */
    if (path === "admin/save" && method === "POST") {
      const adminUser = await verifyAdminToken(request, env);
      if (!adminUser) return json({ ok: false, error: "UNAUTHORIZED" }, 401);
      const body = await request.json();

      if (Array.isArray(body.products)) {
        await env.STORE_KV.put("state:products", JSON.stringify(body.products));
      }
      if (Array.isArray(body.posts)) {
        await env.STORE_KV.put("state:posts", JSON.stringify(body.posts));
      }
      if (Array.isArray(body.media)) {
        await env.STORE_KV.put("state:media", JSON.stringify(body.media));
      }
      if (Array.isArray(body.qa)) {
        await env.STORE_KV.put("state:qa", JSON.stringify(body.qa));
      }
      if (body.settings && typeof body.settings === "object") {
        await env.STORE_KV.put("state:settings", JSON.stringify(body.settings));
      }
      if (Array.isArray(body.orders)) {
        await env.STORE_KV.put("state:orders", JSON.stringify(body.orders));
      }
      if (Array.isArray(body.users)) {
        await env.STORE_KV.put("state:users", JSON.stringify(body.users));
      }
      if (body.adminCred && body.adminCred.username && body.adminCred.salt && body.adminCred.hash) {
        await env.STORE_KV.put("meta:admin", JSON.stringify(body.adminCred));
      }
      return json({ ok: true, savedAt: new Date().toISOString() });
    }

    /* --- ADMIN IMAGE UPLOAD --- */
    if (path === "upload" && method === "POST") {
      const adminUser = await verifyAdminToken(request, env);
      if (!adminUser) return json({ ok: false, error: "UNAUTHORIZED" }, 401);
      const body = await request.json();
      const imageUrl = await saveImage(env, body.dataUrl);
      if (!imageUrl) return json({ ok: false, error: "INVALID_IMAGE" }, 400);
      return json({ ok: true, url: imageUrl });
    }

    /* --- PUBLIC: CUSTOMER ORDER --- */
    if (path === "order" && method === "POST") {
      const body = await request.json();
      const orders = (await env.STORE_KV.get("state:orders", "json")) || SEED_ORDERS;
      const products = (await env.STORE_KV.get("state:products", "json")) || SEED_PRODUCTS;
      const users = (await env.STORE_KV.get("state:users", "json")) || SEED_USERS;

      const order = body.order;
      if (!order || !Array.isArray(order.items) || !order.items.length) {
        return json({ ok: false, error: "INVALID_ORDER" }, 400);
      }
      // Check items still available or held by same order
      const now = Date.now();
      for (const id of order.items) {
        const p = products.find((x) => x.id === id);
        if (!p) return json({ ok: false, error: "ITEM_NOT_FOUND", itemId: id }, 409);
        if (p.status === "sold") return json({ ok: false, error: "ITEM_SOLD", itemId: id, title: p.title }, 409);
        if (p.status === "reserved" && p.holdUntil && p.holdUntil > now) {
          return json({ ok: false, error: "ITEM_RESERVED", itemId: id, title: p.title }, 409);
        }
      }

      if (order.proofDataUrl) {
        const proofUrl = await saveImage(env, order.proofDataUrl);
        if (proofUrl) order.proof = proofUrl;
        delete order.proofDataUrl;
      }

      const holdUntil = now + 120 * 60 * 1000;
      order.createdAt = order.createdAt || new Date().toISOString();
      order.status = "pending";
      orders.push(order);

      order.items.forEach((id) => {
        const p = products.find((x) => x.id === id);
        if (p) {
          p.status = "reserved";
          p.holdUntil = holdUntil;
          p.holdOrder = order.id;
        }
      });

      const u = users.find((x) => x.id === order.userId);
      if (u) {
        u.orders = (u.orders || 0) + 1;
        u.ecoCash = order.ecoSender || u.ecoCash;
      }

      await Promise.all([
        env.STORE_KV.put("state:orders", JSON.stringify(orders)),
        env.STORE_KV.put("state:products", JSON.stringify(products)),
        env.STORE_KV.put("state:users", JSON.stringify(users))
      ]);
      return json({ ok: true, order });
    }

    /* --- PUBLIC: SUBMIT Q&A --- */
    if (path === "qa" && method === "POST") {
      const body = await request.json();
      const qa = (await env.STORE_KV.get("state:qa", "json")) || SEED_QA;
      const item = {
        id: "QA-" + String(qa.length + 1).padStart(3, "0"),
        name: (body.name || "Customer").slice(0, 50),
        sku: (body.sku || "").toUpperCase().slice(0, 20),
        question: (body.question || "").slice(0, 400),
        answer: "",
        published: false,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      if (!item.question || item.question.length < 3) return json({ ok: false, error: "QUESTION_TOO_SHORT" }, 400);
      qa.unshift(item);
      await env.STORE_KV.put("state:qa", JSON.stringify(qa));
      return json({ ok: true, item });
    }

    /* --- PUBLIC: USER REGISTER --- */
    if (path === "user/register" && method === "POST") {
      const body = await request.json();
      const users = (await env.STORE_KV.get("state:users", "json")) || SEED_USERS;
      if (users.some((u) => u.phone === body.phone)) {
        return json({ ok: false, error: "PHONE_EXISTS" }, 409);
      }
      const { salt, hash } = await hashPassword(body.password);
      const user = {
        id: "USR-" + String(users.length + 1).padStart(3, "0"),
        fullName: body.fullName,
        phone: body.phone,
        ecoCash: body.ecoCash || body.phone,
        city: body.city,
        created: new Date().toISOString().slice(0, 10),
        status: "Active",
        notes: "",
        orders: 0,
        spent: 0,
        flags: 0,
        salt,
        hash
      };
      users.push(user);
      await env.STORE_KV.put("state:users", JSON.stringify(users));
      return json({ ok: true, session: { userId: user.id, name: user.fullName, phone: user.phone } });
    }

    /* --- PUBLIC: USER LOGIN --- */
    if (path === "user/login" && method === "POST") {
      const body = await request.json();
      const users = (await env.STORE_KV.get("state:users", "json")) || SEED_USERS;
      const user = users.find((u) => u.phone === body.phone);
      if (!user || !user.salt || !user.hash) return json({ ok: false, error: "INVALID_CREDENTIALS" }, 401);
      if (user.status === "Suspended") return json({ ok: false, error: "ACCOUNT_SUSPENDED" }, 403);
      const valid = await verifyPassword(body.password || "", user.salt, user.hash);
      if (!valid) return json({ ok: false, error: "INVALID_CREDENTIALS" }, 401);
      return json({ ok: true, session: { userId: user.id, name: user.fullName, phone: user.phone } });
    }

    return json({ ok: false, error: "NOT_FOUND", path }, 404);
  } catch (err) {
    return json({ ok: false, error: "SERVER_ERROR", message: String(err && err.message || err) }, 500);
  }
}
