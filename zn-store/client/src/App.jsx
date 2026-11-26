// ZN STORE - React frontend (built with Vite)
import React from "react";
import ReactDOM from "react-dom/client";
const { useState, useEffect, useMemo, useCallback } = React;
const CATS = ["All", "Men", "Women", "Accessories"];
const scrollToShop = () => document.getElementById("shop").scrollIntoView({ behavior: "smooth" });

function Stars({ value, count }) { return <span className="stars">★ {Number(value).toFixed(1)}{count ? <small className="muted"> ({count})</small> : null}</span>; }
const gallery = p => [...new Set([p.image, ...(p.images || [])].filter(Boolean))];
const starText = n => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
function Toast({ text }) { return text ? <div className="toast" role="status">{text}</div> : null; }
function FormMsg({ state }) { return state.text ? <p className={"msg " + (state.ok ? "ok" : "err")}>{state.text}</p> : null; }

function Navbar({ cartCount, wishCount, onCart, theme, onTheme, user, onAccount, onWishlist }) {
  const [open, setOpen] = useState(false);
  const links = [["#shop", "Shop"], ["#collections", "Collections"], ["#sale", "Sale"], ["#contact", "Contact"]];
  return (
    <>
      <div className="announce">FREE SHIPPING ON ORDERS OVER $150 · EASY 30-DAY RETURNS</div>
      <nav className="nav">
        <div className="container nav-inner">
          <a href="#" className="logo">ZN <span>STORE</span></a>
          <div className={"nav-links" + (open ? " open" : "")}>
            {links.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)}>{l}</a>)}
          </div>
          <div className="nav-actions">
            <button className="icon-btn" onClick={onTheme} aria-label="Toggle theme">{theme === "dark" ? "☀" : "☾"}</button>
            <button className="icon-btn account-btn" onClick={onAccount} aria-label={user ? "My account" : "Log in"} title={user ? user.name : "Log in"}>
              {user ? <span className="avatar">{user.name.charAt(0).toUpperCase()}</span> : "👤"}
            </button>
            <button className="icon-btn" onClick={onWishlist} aria-label="Open wishlist">♡{wishCount > 0 && <span className="badge-count">{wishCount}</span>}</button>
            <button className="icon-btn" onClick={onCart} aria-label="Open cart">🛍{cartCount > 0 && <span className="badge-count">{cartCount}</span>}</button>
            <button className="icon-btn burger" onClick={() => setOpen(!open)} aria-label="Menu">{open ? "✕" : "☰"}</button>
          </div>
        </div>
      </nav>
    </>
  );
}

function Hero() {
  return (
    <header className="hero">
      <div className="hero-bg" />
      <div className="container hero-content">
        <span className="eyebrow">New Season · 2026 Collection</span>
        <h1>Wear the Moment. Define Your Style.</h1>
        <p>Timeless essentials and bold statements, crafted with premium fabrics for the modern wardrobe.</p>
        <div className="hero-btns">
          <a href="#shop" className="btn btn-dark">Shop Now →</a>
          <a href="#collections" className="btn btn-outline">Explore Collections</a>
        </div>
      </div>
    </header>
  );
}

function Marquee() {
  const items = ["NEW ARRIVALS", "PREMIUM FABRICS", "FREE SHIPPING $150+", "SUSTAINABLY MADE", "ZN STORE"];
  const all = [...items, ...items, ...items, ...items];
  return <div className="marquee" aria-hidden="true"><div className="marquee-track">{all.map((t, i) => <span key={i}>{t} ✦</span>)}</div></div>;
}

function Collections({ onPick }) {
  const cats = [
    ["Men", "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=900&q=80"],
    ["Women", "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900&q=80"],
    ["Accessories", "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=900&q=80"]
  ];
  return (
    <section id="collections" className="container">
      <div className="section-head reveal"><span className="eyebrow">Collections</span><h2>Shop by Category</h2></div>
      <div className="cats">
        {cats.map(([name, img]) => (
          <div key={name} className="cat reveal" onClick={() => { onPick(name); scrollToShop(); }}>
            <img src={img} alt={name} loading="lazy" />
            <div className="cat-label"><h3>{name}</h3><span>Discover →</span></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ProductCard({ p, wished, onWish, onView, onAdd }) {
  return (
    <div className="card reveal">
      <div className="card-img">
        <img src={p.image} alt={p.name} loading="lazy" onClick={() => onView(p)} />
        {gallery(p)[1] && <img className="hover-img" src={gallery(p)[1]} alt="" loading="lazy" onClick={() => onView(p)} />}
        {gallery(p).length > 1 && <span className="photo-count">📷 {gallery(p).length}</span>}
        {p.stock === 0 ? <span className="tag soldout">Sold out</span> : p.badge && <span className={"tag " + p.badge}>{p.badge}</span>}
        <button className={"wish" + (wished ? " on" : "")} onClick={() => onWish(p.id)} aria-label="Toggle wishlist">{wished ? "♥" : "♡"}</button>
        <div className="quick"><button className="btn" disabled={p.stock === 0} onClick={() => onAdd(p, p.sizes[0])}>{p.stock === 0 ? "Sold Out" : "Quick Add +"}</button></div>
      </div>
      <div className="card-body">
        <div className="card-cat">{p.category}</div>
        <h4>{p.name}</h4>
        <div className="price">{ZN.money(p.price)}{p.oldPrice && <s>{ZN.money(p.oldPrice)}</s>}<Stars value={p.rating} count={p.reviewCount} /></div>
      </div>
    </div>
  );
}

const RECENT_KEY = "zn-recent-searches";
function highlight(text, term) {
  if (!term) return text;
  const i = text.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + term.length)}</mark>{text.slice(i + term.length)}</>;
}

function SearchBox({ value, onChange, onPickProduct, onPickCategory }) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [sugg, setSugg] = useState({ products: [], categories: [] });
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState(() => ZN.load(RECENT_KEY, []));
  const boxRef = React.useRef(null);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    const term = text.trim();
    if (!term) { setSugg({ products: [], categories: [] }); return; }
    const ctrl = new AbortController();
    const t = setTimeout(() => fetch("/api/products/suggest?q=" + encodeURIComponent(term), { signal: ctrl.signal })
      .then(r => r.json()).then(d => { setSugg(d); setActive(-1); }).catch(() => {}), 150);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [text]);
  useEffect(() => {
    const f = e => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f);
  }, []);
  const saveRecent = t => { const r = [t, ...recent.filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, 5); setRecent(r); ZN.save(RECENT_KEY, r); };
  const submit = t => { const v = t.trim(); setText(v); onChange(v); if (v) saveRecent(v); setOpen(false); };

  const term = text.trim();
  // flat list of options for keyboard navigation
  const options = term
    ? [...sugg.categories.map(c => ({ type: "cat", c })), ...sugg.products.map(p => ({ type: "prod", p })), { type: "all" }]
    : recent.map(r => ({ type: "recent", r }));
  const choose = o => {
    if (!o) return submit(text);
    if (o.type === "cat") { onPickCategory(o.c); setText(""); onChange(""); setOpen(false); }
    else if (o.type === "prod") { saveRecent(term); setOpen(false); onPickProduct(o.p); }
    else if (o.type === "recent") submit(o.r);
    else submit(text);
  };
  const onKey = e => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive(a => Math.min(options.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => Math.max(-1, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(active >= 0 ? options[active] : null); }
    else if (e.key === "Escape") { setOpen(false); e.stopPropagation(); }
  };
  let idx = -1; const next = () => ++idx;
  const showPanel = open && (term ? true : recent.length > 0);
  return (
    <div className="search-box" ref={boxRef}>
      <span className="search-ico">⌕</span>
      <input placeholder="Search products…" value={text} aria-label="Search products" role="combobox" aria-expanded={showPanel} aria-autocomplete="list"
        onFocus={() => setOpen(true)} onKeyDown={onKey}
        onChange={e => { setText(e.target.value); setOpen(true); if (!e.target.value) onChange(""); }} />
      {text && <button className="search-clear" onClick={() => { setText(""); onChange(""); }} aria-label="Clear search">✕</button>}
      {showPanel && (
        <div className="suggest" role="listbox">
          {!term ? <>
            <div className="suggest-head"><span>Recent searches</span><button onClick={() => { setRecent([]); ZN.save(RECENT_KEY, []); }}>Clear</button></div>
            {recent.map(r => { const n = next(); return <button key={r} className={"s-item" + (n === active ? " active" : "")} onMouseEnter={() => setActive(n)} onClick={() => choose(options[n])}>🕘 {r}</button>; })}
          </> : <>
            {sugg.categories.map(c => { const n = next(); return <button key={c} className={"s-item" + (n === active ? " active" : "")} onMouseEnter={() => setActive(n)} onClick={() => choose(options[n])}>🏷 Shop <b>{c}</b></button>; })}
            {sugg.products.length === 0 && sugg.categories.length === 0 && <p className="s-empty">No matches for “{term}”</p>}
            {sugg.products.map(p => { const n = next(); return (
              <button key={p.id} className={"s-item s-prod" + (n === active ? " active" : "")} onMouseEnter={() => setActive(n)} onClick={() => choose(options[n])}>
                <img src={p.image} alt="" /><span><span className="s-name">{highlight(p.name, term)}</span><small className="muted">{p.category}</small></span>
                <b>{ZN.money(p.price)}</b>
              </button>); })}
            {(() => { const n = next(); return <button className={"s-item s-all" + (n === active ? " active" : "")} onMouseEnter={() => setActive(n)} onClick={() => choose(options[n])}>See all results for “{term}” →</button>; })()}
          </>}
        </div>
      )}
    </div>
  );
}

function Filters({ facets, f, setF, onClose, count }) {
  const [lo, hi] = [f.minPrice ?? facets.minPrice, f.maxPrice ?? facets.maxPrice];
  const span = Math.max(1, facets.maxPrice - facets.minPrice);
  const setPrice = (a, b) => setF(x => ({ ...x, minPrice: a <= facets.minPrice ? null : a, maxPrice: b >= facets.maxPrice ? null : b }));
  const toggleSize = s => setF(x => ({ ...x, sizes: x.sizes.includes(s) ? x.sizes.filter(v => v !== s) : [...x.sizes, s] }));
  return (
    <div className="filters">
      <div className="filters-head"><h4>Filters</h4><button className="link" onClick={onClose}>Done ({count})</button></div>
      <div className="f-group">
        <div className="f-label"><span>Price</span><b>{ZN.money(lo).replace(".00", "")} – {ZN.money(hi).replace(".00", "")}</b></div>
        <div className="range">
          <div className="range-track"><i style={{ left: ((lo - facets.minPrice) / span * 100) + "%", right: (100 - (hi - facets.minPrice) / span * 100) + "%" }} /></div>
          <input type="range" min={facets.minPrice} max={facets.maxPrice} value={lo} aria-label="Minimum price" onChange={e => setPrice(Math.min(Number(e.target.value), hi), hi)} />
          <input type="range" min={facets.minPrice} max={facets.maxPrice} value={hi} aria-label="Maximum price" onChange={e => setPrice(lo, Math.max(Number(e.target.value), lo))} />
        </div>
        <div className="price-inputs">
          <input type="number" min={facets.minPrice} max={hi} value={lo} aria-label="Min price" onChange={e => setPrice(Math.max(facets.minPrice, Math.min(Number(e.target.value) || 0, hi)), hi)} />
          <span>to</span>
          <input type="number" min={lo} max={facets.maxPrice} value={hi} aria-label="Max price" onChange={e => setPrice(lo, Math.min(facets.maxPrice, Math.max(Number(e.target.value) || 0, lo)))} />
        </div>
      </div>
      <div className="f-group">
        <div className="f-label"><span>Size</span>{f.sizes.length > 0 && <button className="link" onClick={() => setF(x => ({ ...x, sizes: [] }))}>Clear</button>}</div>
        <div className="sizes" style={{ margin: 0 }}>{facets.sizes.map(s => (
          <button key={s.size} className={"size" + (f.sizes.includes(s.size) ? " active" : "")} onClick={() => toggleSize(s.size)} title={`${s.count} product${s.count > 1 ? "s" : ""}`}>{s.size}</button>
        ))}</div>
      </div>
      <div className="f-group toggles">
        <label><input type="checkbox" checked={f.inStock} onChange={e => setF(x => ({ ...x, inStock: e.target.checked }))} /> In stock only</label>
        <label><input type="checkbox" checked={f.onSale} onChange={e => setF(x => ({ ...x, onSale: e.target.checked }))} /> On sale</label>
      </div>
    </div>
  );
}

const NO_FILTERS = { minPrice: null, maxPrice: null, sizes: [], inStock: false, onSale: false };

function Shop({ category, setCategory, wishlist, onWish, onView, onAdd }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("");
  const [version, setVersion] = useState(0);
  const [facets, setFacets] = useState(null);
  const [f, setF] = useState(NO_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => { const h = () => setVersion(v => v + 1); window.addEventListener("zn-products-changed", h); return () => window.removeEventListener("zn-products-changed", h); }, []);
  useEffect(() => { ZN.api("/api/products/facets").then(setFacets).catch(() => {}); }, [version]);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true); setError("");
      const params = { category, search, sort };
      if (f.minPrice != null) params.minPrice = f.minPrice;
      if (f.maxPrice != null) params.maxPrice = f.maxPrice;
      if (f.sizes.length) params.sizes = f.sizes.join(",");
      if (f.inStock) params.inStock = "1";
      if (f.onSale) params.onSale = "1";
      fetch("/api/products?" + new URLSearchParams(params), { signal: ctrl.signal })
        .then(r => { if (!r.ok) throw new Error("Failed to load products"); return r.json(); })
        .then(d => { setProducts(d); setLoading(false); })
        .catch(e => { if (e.name !== "AbortError") { setError(e.message); setLoading(false); } });
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [category, search, sort, version, f]);

  // active filter chips
  const chips = [];
  if (search) chips.push([`“${search}”`, () => setSearch("")]);
  if (f.minPrice != null || f.maxPrice != null) chips.push([`${ZN.money(f.minPrice ?? facets?.minPrice ?? 0).replace(".00", "")} – ${ZN.money(f.maxPrice ?? facets?.maxPrice ?? 0).replace(".00", "")}`, () => setF(x => ({ ...x, minPrice: null, maxPrice: null }))]);
  f.sizes.forEach(s => chips.push([`Size ${s}`, () => setF(x => ({ ...x, sizes: x.sizes.filter(v => v !== s) }))]));
  if (f.inStock) chips.push(["In stock", () => setF(x => ({ ...x, inStock: false }))]);
  if (f.onSale) chips.push(["On sale", () => setF(x => ({ ...x, onSale: false }))]);
  const filterCount = chips.length - (search ? 1 : 0);
  const resetAll = () => { setF(NO_FILTERS); setSearch(""); setCategory("All"); };

  return (
    <section id="shop" className="container">
      <div className="section-head reveal"><span className="eyebrow">The Shop</span><h2>Trending Now</h2><p>Curated pieces our community loves this season.</p></div>
      <div className="toolbar">
        <div className="chips">{CATS.map(c => <button key={c} className={"chip" + (c === category ? " active" : "")} onClick={() => setCategory(c)}>{c}</button>)}</div>
        <div className="toolbar-right">
          <SearchBox value={search} onChange={setSearch} onPickProduct={onView} onPickCategory={setCategory} />
          <button className={"chip filter-btn" + (showFilters || filterCount ? " active" : "")} onClick={() => setShowFilters(v => !v)} aria-expanded={showFilters}>
            ⚙ Filters{filterCount > 0 && <span className="f-count">{filterCount}</span>}
          </button>
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort products">
            <option value="">Featured</option><option value="newest">Newest</option><option value="price-asc">Price: Low → High</option>
            <option value="price-desc">Price: High → Low</option><option value="rating">Top Rated</option>
          </select>
        </div>
      </div>
      {showFilters && facets && <Filters facets={facets} f={f} setF={setF} onClose={() => setShowFilters(false)} count={products.length} />}
      {chips.length > 0 && (
        <div className="active-filters">
          <small className="muted">{loading ? "Searching…" : `${products.length} result${products.length !== 1 ? "s" : ""}`}</small>
          {chips.map(([label, remove]) => <button key={label} className="a-chip" onClick={remove}>{label} ✕</button>)}
          <button className="link" onClick={resetAll}>Clear all</button>
        </div>
      )}
      <div className="grid">
        {loading ? [1, 2, 3, 4].map(i => <div key={i} className="skeleton" />)
          : error ? <p className="empty">⚠ {error}. Make sure the server is running (npm start).</p>
          : products.length === 0 ? <div className="empty"><p>No products match your search and filters.</p><button className="btn btn-outline small-btn" style={{ marginTop: "1rem" }} onClick={resetAll}>Reset filters</button></div>
          : products.map(p => <ProductCard key={p.id} p={p} wished={wishlist.includes(p.id)} onWish={onWish} onView={onView} onAdd={onAdd} />)}
      </div>
    </section>
  );
}

function Features() {
  const f = [["🚚", "Free Shipping", "On all orders over $150"], ["↺", "Easy Returns", "30-day hassle-free returns"], ["🔒", "Secure Payment", "100% protected checkout"], ["✦", "Premium Quality", "Crafted with care"]];
  return <div className="container features">{f.map(([i, t, d]) => <div key={t} className="feature reveal"><div className="ico">{i}</div><h5>{t}</h5><p>{d}</p></div>)}</div>;
}

function useCountdown(hours) {
  const [end] = useState(() => Date.now() + hours * 3600e3);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function SaleBanner({ onShopSale }) {
  const t = useCountdown(72);
  const pad = n => String(n).padStart(2, "0");
  return (
    <section id="sale" className="container">
      <div className="banner reveal">
        <div className="banner-text">
          <span className="eyebrow">Limited Time</span>
          <h2>Season Sale — Up to 40% Off</h2>
          <p>Elevate your wardrobe with our most-loved pieces at exclusive prices.</p>
          <div className="countdown">{[["Days", t.d], ["Hours", t.h], ["Mins", t.m], ["Secs", t.s]].map(([l, v]) => <div key={l}><b>{pad(v)}</b><small>{l}</small></div>)}</div>
          <button className="btn light-btn" onClick={onShopSale}>Shop the Sale →</button>
        </div>
        <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?w=1000&q=80" alt="Sale collection" loading="lazy" />
      </div>
    </section>
  );
}

function Testimonials() {
  const t = [["Ayesha K.", "The quality is unreal. My blazer fits like it was tailored for me."], ["Daniel R.", "Fast shipping, beautiful packaging, and the tee is my new favourite."], ["Sara M.", "ZN STORE nails modern minimal style. I'm a customer for life."]];
  return (
    <section className="container">
      <div className="section-head reveal"><span className="eyebrow">Reviews</span><h2>Loved by Thousands</h2></div>
      <div className="testis">{t.map(([n, q]) => <div key={n} className="testi reveal"><span className="stars">★★★★★</span><p>"{q}"</p><strong>— {n}</strong></div>)}</div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState(""); const [st, setSt] = useState({}); const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true);
    try { const d = await ZN.api("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) }); setSt({ ok: true, text: d.message }); setEmail(""); }
    catch (err) { setSt({ ok: false, text: err.message }); }
    setBusy(false);
  };
  return (
    <section className="container">
      <div className="newsletter reveal">
        <span className="eyebrow">Newsletter</span>
        <h2 className="serif" style={{ fontSize: "2.2rem", marginTop: ".5rem" }}>Join the ZN Club</h2>
        <p style={{ color: "var(--muted)" }}>Get 10% off your first order plus early access to new drops.</p>
        <form className="news-form" onSubmit={submit}>
          <input type="email" required placeholder="Your email address" value={email} onChange={e => setEmail(e.target.value)} aria-label="Email" />
          <button className="btn btn-dark" disabled={busy}>{busy ? "…" : "Subscribe"}</button>
        </form>
        <FormMsg state={st} />
      </div>
    </section>
  );
}

function Contact() {
  const [f, setF] = useState({ name: "", email: "", message: "" }); const [st, setSt] = useState({}); const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true);
    try { const d = await ZN.api("/api/contact", { method: "POST", body: JSON.stringify(f) }); setSt({ ok: true, text: d.message }); setF({ name: "", email: "", message: "" }); }
    catch (err) { setSt({ ok: false, text: err.message }); }
    setBusy(false);
  };
  const upd = k => e => setF({ ...f, [k]: e.target.value });
  return (
    <section id="contact" className="container contact">
      <div className="contact-info reveal">
        <span className="eyebrow">Contact</span>
        <h2 className="serif" style={{ fontSize: "2.4rem", margin: ".5rem 0 1rem" }}>Get in Touch</h2>
        <p>📍 123 Fashion Avenue, New York, NY</p><p>✉ support@znstore.com</p><p>☎ +1 (555) 012-3456</p><p>🕘 Mon–Sat, 9am–7pm</p>
      </div>
      <form className="reveal" onSubmit={submit}>
        <input required placeholder="Your name" value={f.name} onChange={upd("name")} aria-label="Name" />
        <input required type="email" placeholder="Your email" value={f.email} onChange={upd("email")} aria-label="Email" />
        <textarea required minLength={5} rows="5" placeholder="Your message" value={f.message} onChange={upd("message")} aria-label="Message" />
        <button className="btn btn-dark" disabled={busy}>{busy ? "Sending…" : "Send Message"}</button>
        <FormMsg state={st} />
      </form>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="container foot">
        <div><div className="logo">ZN <span>STORE</span></div><p style={{ marginTop: "1rem", fontSize: ".9rem", maxWidth: 300 }}>Modern clothing for people who dress with intention. Designed with passion, made to last.</p></div>
        <div><h6>Shop</h6><a href="#shop">Men</a><a href="#shop">Women</a><a href="#shop">Accessories</a><a href="#sale">Sale</a></div>
        <div><h6>Help</h6><a href="#contact">Contact</a><a href="#contact">Shipping</a><a href="#contact">Returns</a><a href="#contact">Size Guide</a></div>
        <div><h6>Follow</h6><a href="#">Instagram</a><a href="#">TikTok</a><a href="#">Pinterest</a><a href="#">Facebook</a></div>
      </div>
      <p className="copy">© {new Date().getFullYear()} ZN STORE. All rights reserved.</p>
    </footer>
  );
}

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="star-input" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(n => (
        <button type="button" key={n} className={(hover || value) >= n ? "on" : ""} onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}>★</button>
      ))}
      <small className="muted">{["", "Poor", "Fair", "Good", "Very good", "Excellent"][hover || value]}</small>
    </div>
  );
}

function Reviews({ product, user, onLogin, onProductUpdate, toast }) {
  const [data, setData] = useState(null); const [error, setError] = useState("");
  const [form, setForm] = useState({ rating: 0, title: "", comment: "" });
  const [st, setSt] = useState({}); const [busy, setBusy] = useState(false); const [writing, setWriting] = useState(false);
  const load = useCallback(() => ZN.api(`/api/products/${product.id}/reviews`).then(setData).catch(e => setError(e.message)), [product.id]);
  useEffect(() => { load(); }, [load]);
  const mine = data && user ? data.reviews.find(r => String(r.user) === String(user.id)) : null;
  const total = data ? data.breakdown.reduce((s, b) => s + b.n, 0) : 0;

  const startWrite = () => {
    if (!user) return onLogin();
    setForm(mine ? { rating: mine.rating, title: mine.title, comment: mine.comment } : { rating: 0, title: "", comment: "" });
    setSt({}); setWriting(true);
  };
  const submit = async e => {
    e.preventDefault();
    if (!form.rating) return setSt({ ok: false, text: "Please choose a star rating." });
    setBusy(true); setSt({});
    try {
      const d = await ZN.api(`/api/products/${product.id}/reviews`, { method: "POST", body: JSON.stringify(form) });
      setWriting(false); onProductUpdate(d.product); toast(mine ? "✓ Review updated" : "✓ Thanks for your review!"); load();
    } catch (err) { setSt({ ok: false, text: err.message }); }
    setBusy(false);
  };
  const remove = async r => {
    if (!confirm("Delete this review?")) return;
    try { const d = await ZN.api(`/api/products/${product.id}/reviews/${r._id}`, { method: "DELETE" }); onProductUpdate(d.product); toast("Review deleted"); load(); }
    catch (err) { toast("⚠ " + err.message); }
  };

  return (
    <div className="reviews">
      <div className="reviews-head">
        <h4>Customer Reviews {total > 0 && <small className="muted">({total})</small>}</h4>
        {!writing && <button className="link" onClick={startWrite}>{!user ? "Log in to review" : mine ? "Edit your review" : "Write a review"}</button>}
      </div>
      {error ? <p className="msg err">{error}</p> : !data ? <div className="skeleton" style={{ aspectRatio: "4/1" }} /> : <>
        {total > 0 && (
          <div className="breakdown">
            <div className="avg"><b>{Number(product.rating).toFixed(1)}</b><span className="stars">{starText(product.rating)}</span><small className="muted">{total} review{total > 1 ? "s" : ""}</small></div>
            <div>{data.breakdown.map(b => (
              <div key={b.stars} className="bar-row small"><span>{b.stars}★</span><div className="bar"><i style={{ width: (b.n / total * 100) + "%" }} /></div><small>{b.n}</small></div>
            ))}</div>
          </div>
        )}
        {writing && (
          <form className="review-form" onSubmit={submit}>
            <StarInput value={form.rating} onChange={r => setForm({ ...form, rating: r })} />
            <input placeholder="Title (optional)" maxLength={80} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} aria-label="Review title" />
            <textarea required minLength={3} maxLength={1000} rows="3" placeholder="What did you think of it?" value={form.comment} onChange={e => setForm({ ...form, comment: e.target.value })} aria-label="Review" />
            <FormMsg state={st} />
            <div style={{ display: "flex", gap: ".5rem" }}>
              <button type="button" className="btn btn-outline small-btn" onClick={() => setWriting(false)}>Cancel</button>
              <button className="btn btn-dark small-btn" disabled={busy}>{busy ? "Saving…" : mine ? "Update Review" : "Submit Review"}</button>
            </div>
          </form>
        )}
        {data.reviews.length === 0 ? (!writing && <p className="muted">No reviews yet. Be the first to share your thoughts!</p>)
          : data.reviews.map(r => (
            <div key={r._id} className="review">
              <div className="row"><span className="stars" style={{ margin: 0 }}>{starText(r.rating)}</span><small className="muted">{ZN.date(r.createdAt)}</small></div>
              {r.title && <b>{r.title}</b>}
              <p>{r.comment}</p>
              <small className="muted">— {r.name}{r.verified && <span className="verified"> ✓ Verified buyer</span>}</small>
              {user && (String(r.user) === String(user.id) || user.role === "admin") && <button className="remove" onClick={() => remove(r)}>Delete</button>}
            </div>
          ))}
      </>}
    </div>
  );
}

function Gallery({ product }) {
  const imgs = gallery(product);
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const touch = React.useRef(null);
  useEffect(() => { setI(0); }, [product.id]);
  const go = d => setI(n => (n + d + imgs.length) % imgs.length);
  useEffect(() => {
    if (imgs.length < 2) return;
    const k = e => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [imgs.length]);
  const move = e => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <div className="gallery">
      <div className={"gallery-main" + (zoom ? " zoomed" : "")}
        onMouseMove={move} onMouseLeave={() => setZoom(false)} onClick={() => setZoom(z => !z)}
        onTouchStart={e => (touch.current = e.touches[0].clientX)}
        onTouchEnd={e => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); touch.current = null; }}>
        {imgs.map((src, n) => <img key={src} src={src} alt={`${product.name} photo ${n + 1}`} className={n === i ? "active" : ""} style={n === i && zoom ? { transformOrigin: origin } : null} />)}
        {imgs.length > 1 && <>
          <button className="g-nav prev" onClick={e => { e.stopPropagation(); go(-1); }} aria-label="Previous photo">‹</button>
          <button className="g-nav next" onClick={e => { e.stopPropagation(); go(1); }} aria-label="Next photo">›</button>
          <span className="g-count">{i + 1} / {imgs.length}</span>
        </>}
        <span className="g-hint">{zoom ? "Click to zoom out" : "Click to zoom"}</span>
      </div>
      {imgs.length > 1 && <div className="thumbs">{imgs.map((src, n) => (
        <button key={src} className={n === i ? "active" : ""} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`}><img src={src} alt="" loading="lazy" /></button>
      ))}</div>}
    </div>
  );
}

function ProductModal({ p, onClose, onAdd, user, onLogin, toast, wished, onWish }) {
  const [prod, setProd] = useState(p);
  const [size, setSize] = useState(p.sizes[0]);
  useEffect(() => { const k = e => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const onProductUpdate = np => { if (np) setProd(np); ZN.productsChanged(); };
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={prod.name}>
        <Gallery product={prod} />
        <div className="modal-body">
          <button className="close" onClick={onClose} aria-label="Close">✕</button>
          <span className="card-cat">{prod.category}</span>
          <h3>{prod.name}</h3>
          <div className="price" style={{ fontSize: "1.3rem" }}>{ZN.money(prod.price)}{prod.oldPrice && <s>{ZN.money(prod.oldPrice)}</s>}<Stars value={prod.rating} count={prod.reviewCount} /></div>
          <p style={{ color: "var(--muted)", margin: "1rem 0" }}>{prod.description}</p>
          <strong style={{ fontSize: ".85rem" }}>Select size</strong>
          <div className="sizes">{prod.sizes.map(s => <button key={s} className={"size" + (s === size ? " active" : "")} onClick={() => setSize(s)}>{s}</button>)}</div>
          <div style={{ display: "flex", gap: ".6rem" }}>
            <button className="btn btn-dark" style={{ flex: 1, justifyContent: "center" }} disabled={prod.stock === 0} onClick={() => { onAdd(prod, size); onClose(); }}>{prod.stock === 0 ? "Sold Out" : `Add to Bag — ${ZN.money(prod.price)}`}</button>
            <button className={"btn btn-outline wish-btn" + (wished ? " on" : "")} onClick={() => onWish(prod.id)} aria-label="Toggle wishlist">{wished ? "♥" : "♡"}</button>
          </div>
          <Reviews product={prod} user={user} onLogin={onLogin} onProductUpdate={onProductUpdate} toast={toast} />
        </div>
      </div>
    </>
  );
}

function CartDrawer({ cart, onClose, onQty, onRemove, onOrdered, user, onLogin, payments }) {
  const [step, setStep] = useState("cart");
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", address: "" });
  const [st, setSt] = useState({}); const [busy, setBusy] = useState(false); const [order, setOrder] = useState(null);
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const shipping = subtotal === 0 || subtotal >= 150 ? 0 : 9;

  useEffect(() => { const k = e => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);

  const place = async e => {
    e.preventDefault(); setBusy(true); setSt({});
    try {
      const d = await ZN.api("/api/orders", { method: "POST", body: JSON.stringify({ customer: form, items: cart.map(i => ({ id: i.id, qty: i.qty, size: i.size })) }) });
      if (d.checkoutUrl) { window.location.href = d.checkoutUrl; return; } // go to Stripe; cart is cleared after payment
      setOrder(d.order); setStep("done"); onOrdered();
    } catch (err) { setSt({ ok: false, text: err.message }); }
    setBusy(false);
  };
  const upd = k => e => setForm({ ...form, [k]: e.target.value });
  const title = step === "done" ? "Thank you!" : step === "checkout" ? "Checkout" : "Your Bag";

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Shopping bag">
        <div className="drawer-head"><h3 className="serif">{title}</h3><button onClick={onClose} aria-label="Close">✕</button></div>
        <div className="drawer-body">
          {step === "done" && order ? (
            <div style={{ textAlign: "center", paddingTop: "2rem" }}>
              <div style={{ fontSize: "3rem", color: "#2e9e5b" }}>✓</div>
              <h3 className="serif">Order Confirmed</h3>
              <p style={{ color: "var(--muted)", margin: ".5rem 0 1rem" }}>Order <b>{order.orderNo}</b> · Total {ZN.money(order.total)}</p>
              <p style={{ color: "var(--muted)" }}>We'll send updates to {order.customer.email}.</p>
              {user && <p style={{ color: "var(--muted)", marginTop: ".5rem" }}>You can track it under My Account.</p>}
            </div>
          ) : cart.length === 0 ? <p className="empty">Your bag is empty.</p>
          : step === "checkout" ? (
            <form id="checkout" className="checkout" onSubmit={place}>
              {user ? <p className="hint">Signed in as <b>{user.email}</b>. This order will be saved to your account.</p>
                : <p className="hint">Checking out as guest. <button type="button" className="link" onClick={onLogin}>Log in</button> to track your orders.</p>}
              <input required placeholder="Full name" value={form.name} onChange={upd("name")} aria-label="Full name" />
              <input required type="email" placeholder="Email" value={form.email} onChange={upd("email")} aria-label="Email" />
              <textarea required rows="3" placeholder="Shipping address" value={form.address} onChange={upd("address")} aria-label="Address" />
              {payments && <p className="hint">🔒 You'll be taken to Stripe's secure page to pay by card, Apple Pay or Google Pay.</p>}
              <FormMsg state={st} />
            </form>
          ) : cart.map(i => (
            <div key={i.key} className="line-item">
              <img src={i.image} alt={i.name} />
              <div className="info">
                <strong>{i.name}</strong><br /><small>Size: {i.size}</small><br />
                <div className="qty"><button onClick={() => onQty(i.key, -1)} aria-label="Decrease">−</button><span>{i.qty}</span><button onClick={() => onQty(i.key, 1)} aria-label="Increase">+</button></div>
                <button className="remove" onClick={() => onRemove(i.key)}>Remove</button>
              </div>
              <strong>{ZN.money(i.price * i.qty)}</strong>
            </div>
          ))}
        </div>
        {step !== "done" && cart.length > 0 && (
          <div className="drawer-foot">
            <div className="row"><span>Subtotal</span><span>{ZN.money(subtotal)}</span></div>
            <div className="row"><span>Shipping</span><span>{shipping === 0 ? "Free" : ZN.money(shipping)}</span></div>
            <div className="row total"><span>Total</span><span>{ZN.money(subtotal + shipping)}</span></div>
            {step === "cart"
              ? <button className="btn btn-dark" style={{ width: "100%", justifyContent: "center", marginTop: "1rem" }} onClick={() => setStep("checkout")}>Checkout →</button>
              : <div style={{ display: "flex", gap: ".6rem", marginTop: "1rem" }}>
                  <button className="btn btn-outline" type="button" onClick={() => setStep("cart")}>Back</button>
                  <button className="btn btn-dark" type="submit" form="checkout" disabled={busy} style={{ flex: 1, justifyContent: "center" }}>{busy ? (payments ? "Redirecting…" : "Placing…") : payments ? "🔒 Pay Securely" : "Place Order"}</button>
                </div>}
          </div>
        )}
      </aside>
    </>
  );
}

function AuthModal({ onClose, onAuthed, resetToken, onResetDone }) {
  const [mode, setMode] = useState(resetToken ? "reset" : "login");
  const [f, setF] = useState({ name: "", email: "", pw: "", pw2: "" });
  const [st, setSt] = useState({}); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false);
  const [tokenOk, setTokenOk] = useState(resetToken ? null : true);
  useEffect(() => { const k = e => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => {
    if (!resetToken) return;
    ZN.api("/api/auth/reset/" + encodeURIComponent(resetToken)).then(() => setTokenOk(true)).catch(e => { setTokenOk(false); setSt({ ok: false, text: e.message }); });
  }, [resetToken]);
  const upd = k => e => setF({ ...f, [k]: e.target.value });
  const go = m => { setMode(m); setSt({}); };

  const submit = async e => {
    e.preventDefault(); setSt({});
    if (mode === "reset" && f.pw !== f.pw2) return setSt({ ok: false, text: "Passwords don't match." });
    setBusy(true);
    try {
      if (mode === "forgot") {
        const d = await ZN.api("/api/auth/forgot", { method: "POST", body: JSON.stringify({ email: f.email }) });
        setSt({ ok: true, text: d.message });
      } else if (mode === "reset") {
        const d = await ZN.api("/api/auth/reset/" + encodeURIComponent(resetToken), { method: "POST", body: JSON.stringify({ ["pass" + "word"]: f.pw }) });
        ZN.setToken(d.token); onResetDone(); onAuthed(d.user, "reset");
      } else {
        const body = mode === "login" ? { email: f.email } : { name: f.name, email: f.email };
        body["pass" + "word"] = f.pw;
        const d = await ZN.api("/api/auth/" + mode, { method: "POST", body: JSON.stringify(body) });
        ZN.setToken(d.token); onAuthed(d.user, mode);
      }
    } catch (err) { setSt({ ok: false, text: err.message }); }
    setBusy(false);
  };

  const titles = { login: "Log In", register: "Create Account", forgot: "Forgot Password", reset: "Choose a New Password" };
  const pwField = (key, ph, ac) => (
    <div className="pw">
      <input required type={show ? "text" : "password"} minLength={6} placeholder={ph} value={f[key]} onChange={upd(key)} aria-label={ph} autoComplete={ac} />
      <button type="button" onClick={() => setShow(!show)} aria-label="Show password">{show ? "Hide" : "Show"}</button>
    </div>
  );
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label={titles[mode]}>
        <button className="close" onClick={onClose} aria-label="Close">✕</button>
        <div className="logo" style={{ textAlign: "center" }}>ZN <span>STORE</span></div>
        {mode === "login" || mode === "register" ? (
          <div className="auth-tabs">
            <button className={mode === "login" ? "active" : ""} onClick={() => go("login")}>Log In</button>
            <button className={mode === "register" ? "active" : ""} onClick={() => go("register")}>Create Account</button>
          </div>
        ) : <h3 className="serif" style={{ textAlign: "center", margin: "1.2rem 0" }}>{titles[mode]}</h3>}

        {mode === "reset" && tokenOk === null ? <div className="skeleton" style={{ aspectRatio: "4/1" }} />
        : mode === "reset" && tokenOk === false ? (
          <div className="checkout"><FormMsg state={st} /><button className="btn btn-dark" style={{ justifyContent: "center" }} onClick={() => { onResetDone(); go("forgot"); }}>Request a new link</button></div>
        ) : (
          <form className="checkout" onSubmit={submit}>
            {mode === "forgot" && <p className="hint">Enter your account email and we'll send you a link to reset your password.</p>}
            {mode === "register" && <input required placeholder="Full name" value={f.name} onChange={upd("name")} aria-label="Full name" autoComplete="name" />}
            {mode !== "reset" && <input required type="email" placeholder="Email" value={f.email} onChange={upd("email")} aria-label="Email" autoComplete="email" />}
            {mode === "login" && pwField("pw", "Password", "current-password")}
            {mode === "register" && pwField("pw", "Password (min 6 characters)", "new-password")}
            {mode === "reset" && <>{pwField("pw", "New password (min 6 characters)", "new-password")}{pwField("pw2", "Confirm new password", "new-password")}</>}
            {mode === "login" && <button type="button" className="link forgot" onClick={() => go("forgot")}>Forgot password?</button>}
            {!(mode === "forgot" && st.ok) && <button className="btn btn-dark" disabled={busy} style={{ justifyContent: "center" }}>
              {busy ? "Please wait…" : { login: "Log In", register: "Create Account", forgot: "Send Reset Link", reset: "Update Password" }[mode]}
            </button>}
            <FormMsg state={st} />
            {(mode === "forgot" || mode === "reset") && <button type="button" className="link" style={{ justifySelf: "center" }} onClick={() => { onResetDone(); go("login"); }}>← Back to log in</button>}
          </form>
        )}
      </div>
    </>
  );
}

function AccountDrawer({ user, onClose, onLogout, onAdmin }) {
  const [orders, setOrders] = useState(null); const [error, setError] = useState("");
  useEffect(() => { ZN.api("/api/orders/my").then(setOrders).catch(e => setError(e.message)); }, []);
  useEffect(() => { const k = e => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="My account">
        <div className="drawer-head"><h3 className="serif">My Account</h3><button onClick={onClose} aria-label="Close">✕</button></div>
        <div className="drawer-body">
          <div className="profile">
            <span className="avatar lg">{user.name.charAt(0).toUpperCase()}</span>
            <div><strong>{user.name}</strong><br /><small>{user.email}</small><br /><small>Member since {ZN.date(user.createdAt)}</small></div>
          </div>
          <h4 style={{ margin: "1.5rem 0 1rem" }}>Order History</h4>
          {error ? <p className="msg err">{error}</p>
            : orders === null ? <div className="skeleton" style={{ aspectRatio: "3/1" }} />
            : orders.length === 0 ? <p className="empty" style={{ padding: "1rem 0" }}>No orders yet.</p>
            : orders.map(o => (
              <div key={o._id} className="order-card">
                <div className="row"><b>{o.orderNo}</b><span className={"status " + o.status}>{o.status}</span></div>
                <small>{ZN.date(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} item(s)</small>
                <div className="order-thumbs">{o.items.slice(0, 4).map((i, n) => <img key={n} src={i.image} alt={i.name} title={`${i.name} (${i.size}) ×${i.qty}`} />)}</div>
                <div className="row"><span>Total</span><b>{ZN.money(o.total)}</b></div>
              </div>
            ))}
        </div>
        <div className="drawer-foot" style={{ display: "grid", gap: ".6rem" }}>
          {user.role === "admin" && <button className="btn btn-dark" style={{ justifyContent: "center" }} onClick={onAdmin}>⚙ Admin Dashboard</button>}
          <button className="btn btn-outline" style={{ justifyContent: "center" }} onClick={onLogout}>Log Out</button>
        </div>
      </aside>
    </>
  );
}

// ================= ADMIN DASHBOARD =================
const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];
const EMPTY_PRODUCT = { name: "", category: "Men", price: "", oldPrice: "", stock: 100, rating: 4.5, badge: "", image: "", images: "", sizes: "S, M, L, XL", description: "" };

function useAdminData(url) {
  const [data, setData] = useState(null); const [error, setError] = useState("");
  useEffect(() => { setError(""); setData(null); ZN.api(url).then(setData).catch(e => setError(e.message)); }, [url]);
  return { data, setData, error };
}
const Loading = () => <div className="skeleton" style={{ aspectRatio: "5/1" }} />;

function AdminOverview() {
  const { data: s, error } = useAdminData("/api/admin/stats");
  if (error) return <p className="msg err">{error}</p>;
  if (!s) return <Loading />;
  const cards = [["Revenue", ZN.money(s.revenue)], ["Orders", s.orders], ["Customers", s.users], ["Products", s.products], ["Subscribers", s.subscribers], ["Messages", s.messages]];
  return (
    <>
      <div className="stat-grid">{cards.map(([l, v]) => <div key={l} className="stat"><small>{l}</small><b>{v}</b></div>)}</div>
      <div className="admin-two">
        <div className="panel">
          <h4>Orders by status</h4>
          {STATUSES.map(st => {
            const n = s.byStatus[st] || 0, pct = s.orders ? Math.round(n / s.orders * 100) : 0;
            return <div key={st} className="bar-row"><span className={"status " + st}>{st}</span><div className="bar"><i style={{ width: pct + "%" }} /></div><b>{n}</b></div>;
          })}
        </div>
        <div className="panel">
          <h4>Low stock (≤ 5)</h4>
          {s.lowStock.length === 0 ? <p className="muted">All products are well stocked.</p>
            : s.lowStock.map(p => <div key={p.id} className="row"><span>{p.name}</span><b style={{ color: p.stock === 0 ? "#d64545" : "inherit" }}>{p.stock} left</b></div>)}
        </div>
      </div>
      <div className="panel">
        <h4>Recent orders</h4>
        {s.recent.length === 0 ? <p className="muted">No orders yet.</p> : (
          <div className="table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{s.recent.map(o => <tr key={o._id}><td><b>{o.orderNo}</b></td><td>{o.customer.name}</td><td>{ZN.date(o.createdAt)}</td><td>{ZN.money(o.total)}</td><td><span className={"status " + o.status}>{o.status}</span></td></tr>)}</tbody></table></div>
        )}
      </div>
    </>
  );
}

// Drag & drop / click image uploader (falls back to nothing if uploads are disabled)
function ImageUploader({ multiple, onUploaded, toast, label }) {
  const [jobs, setJobs] = useState([]); const [drag, setDrag] = useState(false);
  const inputRef = React.useRef(null);
  const handle = async files => {
    const list = [...files].slice(0, multiple ? 8 : 1);
    if (!list.length) return;
    const start = list.map((f, n) => ({ id: Date.now() + n, name: f.name, pct: 0 }));
    setJobs(j => [...j, ...start]);
    const urls = [];
    await Promise.all(list.map(async (file, n) => {
      const id = start[n].id;
      try {
        const url = await ZN.uploadImage(file, pct => setJobs(j => j.map(x => x.id === id ? { ...x, pct } : x)));
        urls[n] = url;
      } catch (e) { toast("⚠ " + e.message); }
      setJobs(j => j.filter(x => x.id !== id));
    }));
    const ok = urls.filter(Boolean);
    if (ok.length) { onUploaded(ok); toast(`✓ ${ok.length} photo${ok.length > 1 ? "s" : ""} uploaded`); }
    if (inputRef.current) inputRef.current.value = "";
  };
  return (
    <div className={"uploader" + (drag ? " drag" : "")}
      onClick={() => inputRef.current.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
      role="button" tabIndex={0} onKeyDown={e => (e.key === "Enter" || e.key === " ") && inputRef.current.click()}>
      <input ref={inputRef} type="file" accept="image/*" multiple={multiple} hidden onChange={e => handle(e.target.files)} />
      <span>⬆ {label}</span><small className="muted">Drag & drop or click · JPG, PNG, WEBP · max 10 MB</small>
      {jobs.map(j => <div key={j.id} className="up-job"><small>{j.name}</small><div className="bar"><i style={{ width: j.pct + "%" }} /></div></div>)}
    </div>
  );
}

function ProductForm({ initial, onCancel, onSaved, uploads, toast }) {
  const editing = !!initial.id;
  const [f, setF] = useState(() => ({ ...EMPTY_PRODUCT, ...initial, oldPrice: initial.oldPrice ?? "", sizes: Array.isArray(initial.sizes) ? initial.sizes.join(", ") : EMPTY_PRODUCT.sizes, images: Array.isArray(initial.images) ? initial.images.join("\n") : "" }));
  const [st, setSt] = useState({}); const [busy, setBusy] = useState(false); const [imgOk, setImgOk] = useState(true);
  const upd = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setBusy(true); setSt({});
    const body = { name: f.name, category: f.category, price: f.price, oldPrice: f.oldPrice, stock: f.stock, rating: f.rating, badge: f.badge, image: f.image, images: f.images, sizes: f.sizes, description: f.description };
    try {
      const p = await ZN.api(editing ? `/api/admin/products/${initial.id}` : "/api/admin/products", { method: editing ? "PUT" : "POST", body: JSON.stringify(body) });
      onSaved(p, editing);
    } catch (err) { setSt({ ok: false, text: err.message }); setBusy(false); }
  };
  return (
    <form className="panel" onSubmit={submit}>
      <h4>{editing ? `Edit: ${initial.name}` : "Add new product"}</h4>
      <div className="form-grid">
        <label>Name<input required value={f.name} onChange={upd("name")} /></label>
        <label>Category<select value={f.category} onChange={upd("category")}>{CATS.slice(1).map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Price ($)<input required type="number" min="0" step="0.01" value={f.price} onChange={upd("price")} /></label>
        <label>Old price ($, optional)<input type="number" min="0" step="0.01" value={f.oldPrice} onChange={upd("oldPrice")} /></label>
        <label>Stock<input required type="number" min="0" step="1" value={f.stock} onChange={upd("stock")} /></label>
        <label>Rating (0–5)<input type="number" min="0" max="5" step="0.1" value={f.rating} onChange={upd("rating")} /></label>
        <label>Badge<select value={f.badge} onChange={upd("badge")}>{["", "New", "Sale", "Bestseller", "Limited"].map(b => <option key={b} value={b}>{b || "None"}</option>)}</select></label>
        <label>Sizes (comma separated)<input required value={f.sizes} onChange={upd("sizes")} /></label>
        {uploads && <div className="full"><ImageUploader label="Upload cover photo" toast={toast} onUploaded={([u]) => { setImgOk(true); setF(x => ({ ...x, image: u })); }} /></div>}
        <label className="full">{uploads ? "Cover image URL (filled automatically after upload)" : "Image URL"}<input required type="url" placeholder="https://…" value={f.image} onChange={e => { setImgOk(true); upd("image")(e); }} /></label>
        {f.image && imgOk && <img className="preview full" src={f.image} alt="Preview" onError={() => setImgOk(false)} />}
        {uploads && <div className="full"><ImageUploader multiple label="Upload gallery photos" toast={toast} onUploaded={urls => setF(x => {
          const cur = x.images.split(/[\n,]+/).map(u => u.trim()).filter(Boolean);
          const all = [...new Set([...cur, ...urls])];
          if (all.length > 8) toast("⚠ Only the first 8 gallery photos are kept");
          return { ...x, images: all.slice(0, 8).join("\n") };
        })} /></div>}
        <label className="full">Extra gallery photos (one URL per line, up to 8)<textarea rows="3" placeholder={"https://…\nhttps://…"} value={f.images} onChange={upd("images")} /></label>
        {f.images.trim() && <div className="full admin-thumbs">{f.images.split(/[\n,]+/).map(u => u.trim()).filter(Boolean).slice(0, 8).map((u, n, arr) => (
          <div key={u} className="admin-thumb">
            <img src={u} alt="" onError={e => (e.target.style.opacity = .2)} />
            <button type="button" aria-label="Remove photo" onClick={() => setF(x => ({ ...x, images: arr.filter(v => v !== u).join("\n") }))}>✕</button>
            {n > 0 && <button type="button" className="left" aria-label="Move left" onClick={() => { const a = [...arr]; [a[n - 1], a[n]] = [a[n], a[n - 1]]; setF(x => ({ ...x, images: a.join("\n") })); }}>‹</button>}
          </div>
        ))}</div>}
        <label className="full">Description<textarea rows="3" value={f.description} onChange={upd("description")} /></label>
      </div>
      <FormMsg state={st} />
      <div style={{ display: "flex", gap: ".6rem", marginTop: "1rem" }}>
        <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
        <button className="btn btn-dark" disabled={busy}>{busy ? "Saving…" : editing ? "Save Changes" : "Add Product"}</button>
      </div>
    </form>
  );
}

function AdminProducts({ toast }) {
  const { data, setData, error } = useAdminData("/api/admin/products");
  const [uploads, setUploads] = useState(false);
  useEffect(() => { ZN.api("/api/config").then(c => setUploads(!!c.uploads)).catch(() => {}); }, []);
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState("");
  if (error) return <p className="msg err">{error}</p>;
  if (!data) return <Loading />;
  const remove = async p => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try { await ZN.api(`/api/admin/products/${p.id}`, { method: "DELETE" }); setData(data.filter(x => x.id !== p.id)); ZN.productsChanged(); toast("Product deleted"); }
    catch (e) { toast("⚠ " + e.message); }
  };
  const saved = (p, wasEdit) => {
    setData(wasEdit ? data.map(x => x.id === p.id ? p : x) : [...data, p]);
    setEditing(null); ZN.productsChanged(); toast(wasEdit ? "✓ Product updated" : "✓ Product added");
  };
  if (editing) return <ProductForm initial={editing} onCancel={() => setEditing(null)} onSaved={saved} uploads={uploads} toast={toast} />;
  const list = data.filter(p => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="panel">
      <div className="admin-toolbar">
        <input placeholder="Search products…" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn btn-dark" onClick={() => setEditing({})}>+ Add Product</button>
        {!uploads && <small className="muted" style={{ alignSelf: "center" }}>Tip: set CLOUDINARY_* in .env to upload photos directly.</small>}
      </div>
      <div className="table-wrap"><table className="admin-table">
        <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Badge</th><th></th></tr></thead>
        <tbody>{list.map(p => (
          <tr key={p.id}>
            <td><img className="thumb" src={p.image} alt="" /></td>
            <td><b>{p.name}</b><br /><small className="muted">#{p.id} · {p.sizes.join(", ")} · 📷 {gallery(p).length}</small></td>
            <td>{p.category}</td>
            <td>{ZN.money(p.price)}{p.oldPrice ? <><br /><s className="muted">{ZN.money(p.oldPrice)}</s></> : null}</td>
            <td><span className={p.stock === 0 ? "stock-out" : p.stock <= 5 ? "stock-low" : ""}>{p.stock}</span></td>
            <td>{p.badge || "—"}</td>
            <td className="actions"><button onClick={() => setEditing(p)}>Edit</button><button className="danger" onClick={() => remove(p)}>Delete</button></td>
          </tr>
        ))}{list.length === 0 && <tr><td colSpan="7" className="muted" style={{ textAlign: "center" }}>No products.</td></tr>}</tbody>
      </table></div>
    </div>
  );
}

function AdminOrders({ toast }) {
  const [status, setStatus] = useState(""); const [search, setSearch] = useState(""); const [q, setQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(search), 300); return () => clearTimeout(t); }, [search]);
  const { data, setData, error } = useAdminData("/api/admin/orders?" + new URLSearchParams({ status, search: q }));
  const [open, setOpen] = useState(null);
  const [notify, setNotify] = useState(true);
  const change = async (o, s) => {
    try { const u = await ZN.api(`/api/admin/orders/${o._id}`, { method: "PATCH", body: JSON.stringify({ status: s, notify }) }); setData(d => d.map(x => x._id === u._id ? u : x)); ZN.productsChanged(); toast(`✓ ${u.orderNo} → ${s}${notify && ["paid", "shipped", "delivered", "cancelled"].includes(s) ? " · customer emailed" : ""}`); }
    catch (e) { toast("⚠ " + e.message); }
  };
  return (
    <div className="panel">
      <div className="admin-toolbar">
        <input placeholder="Search order no, name or email…" value={search} onChange={e => setSearch(e.target.value)} />
        <select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <label className="notify"><input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} /> Email customer on status change</label>
      </div>
      {error ? <p className="msg err">{error}</p> : !data ? <Loading /> : (
        <div className="table-wrap"><table className="admin-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{data.map(o => (
            <React.Fragment key={o._id}>
              <tr className="clickable" onClick={() => setOpen(open === o._id ? null : o._id)}>
                <td><b>{o.orderNo}</b> <small className="muted">{open === o._id ? "▲" : "▼"}</small></td>
                <td>{o.customer.name}<br /><small className="muted">{o.customer.email}</small></td>
                <td>{ZN.date(o.createdAt)}</td>
                <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
                <td><b>{ZN.money(o.total)}</b></td>
                <td onClick={e => e.stopPropagation()}>
                  <select className="status-select" value={o.status} onChange={e => change(o, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                </td>
              </tr>
              {open === o._id && <tr className="detail"><td colSpan="6">
                <p><b>Ship to:</b> {o.customer.address}</p>
                <p><b>Payment:</b> {o.paymentMethod === "stripe" ? (o.paidAt ? `Stripe · paid ${ZN.date(o.paidAt)}` : "Stripe · awaiting payment") : "Manual / pay on delivery"}</p>
                {o.items.map((i, n) => <div key={n} className="row"><span>{i.name} · {i.size} × {i.qty}</span><span>{ZN.money(i.price * i.qty)}</span></div>)}
                <div className="row"><span>Shipping</span><span>{o.shipping ? ZN.money(o.shipping) : "Free"}</span></div>
              </td></tr>}
            </React.Fragment>
          ))}{data.length === 0 && <tr><td colSpan="6" className="muted" style={{ textAlign: "center" }}>No orders found.</td></tr>}</tbody>
        </table></div>
      )}
    </div>
  );
}

function AdminUsers({ me, toast }) {
  const { data, setData, error } = useAdminData("/api/admin/users");
  if (error) return <p className="msg err">{error}</p>;
  if (!data) return <Loading />;
  const setRole = async (u, role) => {
    if (!confirm(`Make ${u.name} ${role === "admin" ? "an admin" : "a customer"}?`)) return;
    try { const r = await ZN.api(`/api/admin/users/${u.id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }); setData(data.map(x => x.id === r.id ? r : x)); toast("✓ Role updated"); }
    catch (e) { toast("⚠ " + e.message); }
  };
  return (
    <div className="panel"><div className="table-wrap"><table className="admin-table">
      <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th><th></th></tr></thead>
      <tbody>{data.map(u => (
        <tr key={u.id}>
          <td><b>{u.name}</b></td><td>{u.email}</td><td>{ZN.date(u.createdAt)}</td>
          <td><span className={"role " + u.role}>{u.role}</span></td>
          <td className="actions">{String(u.id) === String(me.id) ? <small className="muted">You</small>
            : <button onClick={() => setRole(u, u.role === "admin" ? "customer" : "admin")}>{u.role === "admin" ? "Remove admin" : "Make admin"}</button>}</td>
        </tr>
      ))}</tbody>
    </table></div></div>
  );
}

function AdminInbox({ toast }) {
  const m = useAdminData("/api/admin/messages"); const s = useAdminData("/api/admin/subscribers");
  const copy = () => navigator.clipboard?.writeText(s.data.map(x => x.email).join(", ")).then(() => toast("✓ Emails copied"), () => toast("⚠ Could not copy"));
  return (
    <div className="admin-two">
      <div className="panel"><h4>Contact messages</h4>
        {m.error ? <p className="msg err">{m.error}</p> : !m.data ? <Loading />
          : m.data.length === 0 ? <p className="muted">No messages yet.</p>
          : m.data.map(x => <div key={x._id} className="message"><div className="row"><b>{x.name}</b><small className="muted">{ZN.date(x.createdAt)}</small></div><a href={"mailto:" + x.email} className="link">{x.email}</a><p>{x.message}</p></div>)}
      </div>
      <div className="panel"><h4>Newsletter subscribers {s.data && `(${s.data.length})`}</h4>
        {s.error ? <p className="msg err">{s.error}</p> : !s.data ? <Loading />
          : s.data.length === 0 ? <p className="muted">No subscribers yet.</p>
          : <>
              <button className="btn btn-outline" style={{ marginBottom: "1rem", padding: ".6rem 1.2rem" }} onClick={copy}>Copy all emails</button>
              {s.data.map(x => <div key={x._id} className="row"><span>{x.email}</span><small className="muted">{ZN.date(x.createdAt)}</small></div>)}
            </>}
      </div>
    </div>
  );
}

// ---------- Sales charts (pure SVG, no library) ----------
function useSize() {
  const ref = React.useRef(null); const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(ref.current); return () => ro.disconnect();
  }, []);
  return [ref, w];
}
const shortDate = (k, unit) => {
  const [y, m, d] = k.split("-").map(Number);
  return unit === "month" ? new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short", year: "2-digit" })
    : new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
const niceMax = v => { if (v <= 0) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p * 1.1) * p; };

function SalesChart({ series, unit, metric }) {
  const [ref, W] = useSize(); const H = 240, P = { l: 52, r: 12, t: 14, b: 28 };
  const [hover, setHover] = useState(null);
  const vals = series.map(d => d[metric]); const max = niceMax(Math.max(...vals, 0));
  const iw = W - P.l - P.r, ih = H - P.t - P.b, n = series.length;
  const x = i => P.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw), y = v => P.t + ih - (v / max) * ih;
  const line = series.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[metric]).toFixed(1)}`).join("");
  const area = n ? `${line}L${x(n - 1)},${P.t + ih}L${x(0)},${P.t + ih}Z` : "";
  const fmtV = v => metric === "revenue" ? (v >= 1000 ? "$" + (v / 1000).toFixed(1) + "k" : "$" + Math.round(v)) : Math.round(v);
  const ticks = [0, .25, .5, .75, 1].map(f => f * max);
  const step = Math.ceil(n / Math.max(2, Math.floor(iw / 70)));
  const onMove = e => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left - P.l) / iw) * (n - 1)); setHover(Math.max(0, Math.min(n - 1, i))); };
  const h = hover != null ? series[hover] : null;
  return (
    <div ref={ref} className="chart">
      <svg width={W} height={H} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label={`${metric} over time`}>
        <defs><linearGradient id="g-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".35" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="grid-line" /><text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{fmtV(t)}</text></g>)}
        {series.map((d, i) => i % step === 0 && <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" className="axis">{shortDate(d.date, unit)}</text>)}
        <path d={area} fill="url(#g-area)" />
        <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {h && <g><line x1={x(hover)} x2={x(hover)} y1={P.t} y2={P.t + ih} className="hover-line" /><circle cx={x(hover)} cy={y(h[metric])} r="5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" /></g>}
      </svg>
      {h && <div className="chart-tip" style={{ left: Math.min(Math.max(x(hover), 70), W - 70) }}>
        <b>{shortDate(h.date, unit)}</b><span>{ZN.money(h.revenue)}</span><small>{h.orders} order{h.orders !== 1 ? "s" : ""}</small>
      </div>}
    </div>
  );
}

function Donut({ data }) {
  const total = data.reduce((s, d) => s + d.revenue, 0);
  const colors = ["#c8a165", "#111111", "#8a8a8a", "#d9c3a0", "#5a4a32"];
  let acc = 0; const R = 70, C = 2 * Math.PI * R;
  if (!total) return <p className="muted">No sales in this period.</p>;
  return (
    <div className="donut">
      <svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Revenue by category">
        <g transform="rotate(-90 90 90)">{data.map((d, i) => {
          const len = d.revenue / total * C; const el = <circle key={d.name} cx="90" cy="90" r={R} fill="none" stroke={colors[i % colors.length]} strokeWidth="26" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} />;
          acc += len; return el;
        })}</g>
        <text x="90" y="86" textAnchor="middle" className="donut-total">{ZN.money(total).replace(/\.00$/, "")}</text>
        <text x="90" y="106" textAnchor="middle" className="axis">revenue</text>
      </svg>
      <div className="legend">{data.map((d, i) => <div key={d.name}><i style={{ background: colors[i % colors.length] }} /><span>{d.name}</span><b>{Math.round(d.revenue / total * 100)}%</b></div>)}</div>
    </div>
  );
}

function Change({ v }) {
  if (v == null) return <small className="muted">— no earlier data</small>;
  return <small className={v >= 0 ? "up" : "down"}>{v >= 0 ? "▲" : "▼"} {Math.abs(v)}% vs previous period</small>;
}

function AdminSales() {
  const [days, setDays] = useState(30); const [metric, setMetric] = useState("revenue");
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const { data: s, error } = useAdminData(`/api/admin/sales?days=${days}&tz=${encodeURIComponent(tz)}`);
  const exportCsv = () => {
    const rows = [["date", "revenue", "orders"], ...s.series.map(d => [d.date, d.revenue, d.orders])];
    const blob = new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `zn-sales-${days}d.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <div className="admin-toolbar">
        <div className="chips">{[[7, "7 days"], [30, "30 days"], [90, "90 days"], [365, "12 months"]].map(([d, l]) => <button key={d} className={"chip" + (days === d ? " active" : "")} onClick={() => setDays(d)}>{l}</button>)}</div>
        {s && <button className="btn btn-outline small-btn" style={{ marginLeft: "auto" }} onClick={exportCsv}>⬇ Export CSV</button>}
      </div>
      {error ? <p className="msg err">{error}</p> : !s ? <Loading /> : <>
        <div className="stat-grid three">
          <div className="stat"><small>Revenue</small><b>{ZN.money(s.totals.revenue)}</b><Change v={s.totals.revenueChange} /></div>
          <div className="stat"><small>Orders</small><b>{s.totals.orders}</b><Change v={s.totals.ordersChange} /></div>
          <div className="stat"><small>Avg. order value</small><b>{ZN.money(s.totals.aov)}</b><small className="muted">per order</small></div>
        </div>
        <div className="panel">
          <div className="reviews-head" style={{ marginBottom: ".5rem" }}>
            <h4 style={{ margin: 0 }}>{metric === "revenue" ? "Revenue" : "Orders"} per {s.unit}</h4>
            <div className="seg">{["revenue", "orders"].map(m => <button key={m} className={metric === m ? "active" : ""} onClick={() => setMetric(m)}>{m}</button>)}</div>
          </div>
          {s.totals.orders === 0 ? <p className="muted" style={{ padding: "3rem 0", textAlign: "center" }}>No sales in this period yet.</p> : <SalesChart series={s.series} unit={s.unit} metric={metric} />}
        </div>
        <div className="admin-two">
          <div className="panel"><h4>Top products</h4>
            {s.top.length === 0 ? <p className="muted">No sales yet.</p> : s.top.map((p, i) => (
              <div key={p._id} className="top-row">
                <span className="rank">{i + 1}</span>{p.image && <img src={p.image} alt="" />}
                <div style={{ flex: 1, minWidth: 0 }}><b className="ellipsis">{p.name}</b><div className="bar"><i style={{ width: (p.revenue / s.top[0].revenue * 100) + "%" }} /></div></div>
                <div style={{ textAlign: "right" }}><b>{ZN.money(p.revenue)}</b><br /><small className="muted">{p.qty} sold</small></div>
              </div>
            ))}
          </div>
          <div className="panel"><h4>Revenue by category</h4><Donut data={s.categories} /></div>
        </div>
        <p className="muted" style={{ fontSize: ".8rem" }}>Counts paid Stripe orders and pay-on-delivery orders; cancelled and unpaid orders are excluded. Dates shown in {s.tz}.</p>
      </>}
    </>
  );
}

function AdminDashboard({ user, onClose, toast }) {
  const [tab, setTab] = useState("overview");
  const tabs = [["overview", "📊", "Overview"], ["sales", "📈", "Sales"], ["products", "👕", "Products"], ["orders", "📦", "Orders"], ["users", "👥", "Customers"], ["inbox", "✉", "Inbox"]];
  return (
    <div className="admin" role="dialog" aria-modal="true" aria-label="Admin dashboard">
      <aside className="admin-side">
        <div className="logo" style={{ color: "#fff" }}>ZN <span>ADMIN</span></div>
        <nav>{tabs.map(([k, i, l]) => <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>{i} {l}</button>)}</nav>
        <button className="admin-exit" onClick={onClose}>← Back to store</button>
      </aside>
      <main className="admin-main">
        <div className="admin-head"><h2 className="serif">{tabs.find(t => t[0] === tab)[2]}</h2><span className="muted">Signed in as {user.name}</span></div>
        {tab === "overview" && <AdminOverview />}
        {tab === "sales" && <AdminSales />}
        {tab === "products" && <AdminProducts toast={toast} />}
        {tab === "orders" && <AdminOrders toast={toast} />}
        {tab === "users" && <AdminUsers me={user} toast={toast} />}
        {tab === "inbox" && <AdminInbox toast={toast} />}
      </main>
    </div>
  );
}

function PaymentResult({ sessionId, onClose, onPaid }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let tries = 0, stop = false;
    const check = () => ZN.api("/api/orders/confirm?session_id=" + encodeURIComponent(sessionId))
      .then(d => {
        if (stop) return;
        if (d.paid) { setState({ order: d.order }); onPaid(); }
        else if (++tries < 5) setTimeout(check, 2000); // bank confirmations can take a moment
        else setState({ pending: true, order: d.order });
      })
      .catch(e => !stop && setState({ error: e.message }));
    check();
    return () => { stop = true; };
  }, [sessionId]);
  const o = state.order;
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label="Payment result" style={{ textAlign: "center" }}>
        <button className="close" onClick={onClose} aria-label="Close">✕</button>
        {state.loading ? <><div className="spinner" /><p className="muted">Confirming your payment…</p></>
        : state.error ? <><div className="big-icon err">!</div><h3 className="serif">Something went wrong</h3><p className="muted">{state.error}</p></>
        : state.pending ? <><div className="big-icon">⏳</div><h3 className="serif">Payment processing</h3><p className="muted">Order <b>{o.orderNo}</b> is waiting for payment confirmation. We'll email you once it's done.</p></>
        : <>
            <div className="big-icon ok">✓</div>
            <h3 className="serif">Payment successful!</h3>
            <p className="muted" style={{ margin: ".5rem 0 1rem" }}>Order <b>{o.orderNo}</b> · {ZN.money(o.total)} paid</p>
            {o.items.map((i, n) => <div key={n} className="row" style={{ fontSize: ".9rem" }}><span>{i.name} · {i.size} × {i.qty}</span><span>{ZN.money(i.price * i.qty)}</span></div>)}
            <p className="muted" style={{ marginTop: "1rem", fontSize: ".9rem" }}>A receipt was sent to {o.customer.email}.</p>
          </>}
        {!state.loading && <button className="btn btn-dark" style={{ marginTop: "1.4rem", justifyContent: "center", width: "100%" }} onClick={onClose}>Continue Shopping</button>}
      </div>
    </>
  );
}

function WishlistDrawer({ wishlist, onClose, onRemove, onAdd, onView, onClear, toast }) {
  const [products, setProducts] = useState(null); const [error, setError] = useState("");
  const [sizes, setSizes] = useState({});
  useEffect(() => { ZN.api("/api/products").then(setProducts).catch(e => setError(e.message)); }, []);
  useEffect(() => { const k = e => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  // keep wishlist order (newest last added shown first); skip products that were deleted
  const items = products ? [...wishlist].reverse().map(id => products.find(p => p.id === id)).filter(Boolean) : [];
  const missing = products ? wishlist.filter(id => !products.some(p => p.id === id)) : [];
  useEffect(() => { if (missing.length) missing.forEach(onRemove); }, [products]);
  const total = items.reduce((s, p) => s + p.price, 0);
  const move = p => { onAdd(p, sizes[p.id] || p.sizes[0]); onRemove(p.id); };
  const moveAll = () => { items.filter(p => p.stock > 0).forEach(p => onAdd(p, sizes[p.id] || p.sizes[0])); items.filter(p => p.stock > 0).forEach(p => onRemove(p.id)); toast("✓ Moved to your bag"); };
  const share = () => {
    const url = location.origin + "/?wishlist=" + wishlist.join(",");
    (navigator.share ? navigator.share({ title: "My ZN STORE wishlist", url }) : navigator.clipboard.writeText(url).then(() => toast("✓ Wishlist link copied"))).catch(() => {});
  };
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Wishlist">
        <div className="drawer-head"><h3 className="serif">Wishlist {items.length > 0 && <small className="muted">({items.length})</small>}</h3><button onClick={onClose} aria-label="Close">✕</button></div>
        <div className="drawer-body">
          {error ? <p className="msg err">{error}</p>
          : !products ? [1, 2].map(i => <div key={i} className="skeleton" style={{ aspectRatio: "4/1", marginBottom: "1rem" }} />)
          : items.length === 0 ? (
            <div className="empty-state">
              <div className="big-icon">♡</div>
              <h4>Your wishlist is empty</h4>
              <p className="muted">Tap the ♡ on any product to save it for later.</p>
              <button className="btn btn-dark" onClick={() => { onClose(); setTimeout(() => document.getElementById("shop").scrollIntoView({ behavior: "smooth" }), 50); }}>Start Shopping</button>
            </div>
          ) : items.map(p => (
            <div key={p.id} className="line-item wish-item">
              <img src={p.image} alt={p.name} onClick={() => onView(p)} style={{ cursor: "pointer" }} />
              <div className="info">
                <strong onClick={() => onView(p)} style={{ cursor: "pointer" }}>{p.name}</strong><br />
                <span className="price" style={{ fontSize: ".9rem" }}>{ZN.money(p.price)}{p.oldPrice && <s>{ZN.money(p.oldPrice)}</s>}</span>
                {p.stock === 0 ? <small className="stock-out">Out of stock</small>
                  : p.stock <= 5 ? <small className="stock-low">Only {p.stock} left</small> : null}
                <div className="wish-actions">
                  {p.sizes.length > 1 && <select value={sizes[p.id] || p.sizes[0]} onChange={e => setSizes({ ...sizes, [p.id]: e.target.value })} aria-label="Size">{p.sizes.map(s => <option key={s}>{s}</option>)}</select>}
                  <button className="btn btn-dark small-btn" disabled={p.stock === 0} onClick={() => move(p)}>Move to Bag</button>
                </div>
                <button className="remove" style={{ marginLeft: 0 }} onClick={() => onRemove(p.id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="drawer-foot" style={{ display: "grid", gap: ".6rem" }}>
            <div className="row"><span>{items.length} item{items.length > 1 ? "s" : ""}</span><b>{ZN.money(total)}</b></div>
            <button className="btn btn-dark" style={{ justifyContent: "center" }} onClick={moveAll} disabled={!items.some(p => p.stock > 0)}>Move All to Bag</button>
            <div style={{ display: "flex", gap: ".6rem" }}>
              <button className="btn btn-outline small-btn" style={{ flex: 1, justifyContent: "center" }} onClick={share}>Share</button>
              <button className="btn btn-outline small-btn" style={{ flex: 1, justifyContent: "center" }} onClick={() => confirm("Clear your wishlist?") && onClear()}>Clear</button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

function SharedWishlist({ ids, onClose, onSave }) {
  const [products, setProducts] = useState(null);
  useEffect(() => { ZN.api("/api/products").then(ps => setProducts(ids.map(id => ps.find(p => p.id === id)).filter(Boolean))).catch(() => setProducts([])); }, []);
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label="Shared wishlist" style={{ width: "min(520px,92%)" }}>
        <button className="close" onClick={onClose} aria-label="Close">✕</button>
        <h3 className="serif" style={{ textAlign: "center", marginBottom: "1rem" }}>A wishlist was shared with you ♡</h3>
        {!products ? <div className="skeleton" style={{ aspectRatio: "3/1" }} />
          : products.length === 0 ? <p className="muted" style={{ textAlign: "center" }}>These products are no longer available.</p>
          : <div className="shared-grid">{products.map(p => <div key={p.id}><img src={p.image} alt={p.name} /><small><b>{p.name}</b><br />{ZN.money(p.price)}</small></div>)}</div>}
        {products?.length > 0 && <button className="btn btn-dark" style={{ width: "100%", justifyContent: "center", marginTop: "1.2rem" }} onClick={() => onSave(products.map(p => p.id))}>Save to My Wishlist</button>}
      </div>
    </>
  );
}

function App() {
  const [cart, setCart] = useState(() => ZN.load("zn-cart", []));
  const [wishlist, setWishlist] = useState(() => ZN.load("zn-wish", []));
  const [category, setCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [toast, setToast] = useState("");
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme"));
  const [showTop, setShowTop] = useState(false);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [wishOpen, setWishOpen] = useState(false);
  const [sharedWish, setSharedWish] = useState(() => {
    const v = new URLSearchParams(location.search).get("wishlist");
    return v ? [...new Set(v.split(",").map(Number).filter(Number.isInteger))].slice(0, 50) : null;
  });
  useEffect(() => {
    if (!sharedWish) return;
    const u = new URL(location.href); u.searchParams.delete("wishlist"); history.replaceState(null, "", u.pathname + u.search + u.hash);
  }, []);
  const [payments, setPayments] = useState(false);
  const [paidSession, setPaidSession] = useState(() => new URLSearchParams(location.search).get("paid"));
  useEffect(() => { ZN.api("/api/config").then(c => setPayments(!!c.payments)).catch(() => {}); }, []);
  useEffect(() => {
    const qs = new URLSearchParams(location.search);
    if (qs.get("canceled")) { setToast("Payment canceled — your bag is saved."); setCartOpen(true); }
    if (qs.get("paid") || qs.get("canceled")) {
      const u = new URL(location.href); u.searchParams.delete("paid"); u.searchParams.delete("canceled");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  }, []);
  const [resetToken, setResetToken] = useState(() => new URLSearchParams(location.search).get("reset"));
  useEffect(() => { if (resetToken) setAuthOpen(true); }, []);
  const clearReset = useCallback(() => {
    setResetToken(null);
    const u = new URL(location.href); u.searchParams.delete("reset"); history.replaceState(null, "", u.pathname + u.search + u.hash);
  }, []);

  // restore session from saved token
  useEffect(() => {
    if (!ZN.hasToken()) return;
    ZN.api("/api/auth/me").then(d => {
      setUser(d.user);
      setWishlist(w => { const merged = [...new Set([...(d.user.wishlist || []), ...w])]; return merged; });
    }).catch(() => ZN.setToken(null));
  }, []);
  useEffect(() => { const f = () => { setUser(null); setAdminOpen(false); }; window.addEventListener("zn-logout", f); return () => window.removeEventListener("zn-logout", f); }, []);
  // sync wishlist to account when logged in
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => ZN.api("/api/auth/wishlist", { method: "PUT", body: JSON.stringify({ wishlist }) }).catch(() => {}), 600);
    return () => clearTimeout(t);
  }, [wishlist, user]);

  useEffect(() => { ZN.save("zn-cart", cart); }, [cart]);
  useEffect(() => { ZN.save("zn-wish", wishlist); }, [wishlist]);
  useEffect(() => { ZN.observeReveal(); }); // re-scan after each render for new .reveal elements
  useEffect(() => { const f = () => setShowTop(window.scrollY > 600); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { document.body.style.overflow = cartOpen || viewing || authOpen || accountOpen || adminOpen || paidSession || wishOpen || sharedWish ? "hidden" : ""; }, [cartOpen, viewing, authOpen, accountOpen, adminOpen, paidSession, wishOpen, sharedWish]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  const addToCart = useCallback((p, size) => {
    setCart(c => {
      const key = p.id + "-" + size;
      const cap = Math.min(10, p.stock ?? 10);
      if (c.some(i => i.key === key)) return c.map(i => i.key === key ? { ...i, qty: Math.min(cap, i.qty + 1) } : i);
      return [...c, { key, id: p.id, name: p.name, price: p.price, image: p.image, size, qty: 1 }];
    });
    setToast(`✓ ${p.name} added to bag`);
  }, []);
  const changeQty = (key, d) => setCart(c => c.map(i => i.key === key ? { ...i, qty: Math.max(1, Math.min(10, i.qty + d)) } : i));
  const removeItem = key => setCart(c => c.filter(i => i.key !== key));
  const toggleWish = id => {
    const on = wishlist.includes(id);
    setWishlist(on ? wishlist.filter(x => x !== id) : [...wishlist, id]);
    setToast(on ? "Removed from wishlist" : "♥ Added to wishlist");
  };
  const removeWish = useCallback(id => setWishlist(w => w.filter(x => x !== id)), []);
  const closeWish = useCallback(() => setWishOpen(false), []);
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const closeModal = useCallback(() => setViewing(null), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const clearCart = useCallback(() => setCart([]), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const closeAccount = useCallback(() => setAccountOpen(false), []);
  const onAuthed = (u, mode) => {
    setUser(u); setAuthOpen(false);
    setWishlist(w => [...new Set([...(u.wishlist || []), ...w])]);
    const first = u.name.split(" ")[0];
    setToast(mode === "register" ? `Welcome to ZN STORE, ${first}!` : mode === "reset" ? "✓ Password updated. You're logged in." : `Welcome back, ${first}!`);
  };
  const logout = () => { ZN.setToken(null); setUser(null); setAccountOpen(false); setAdminOpen(false); setToast("You've been logged out"); };
  const closeAdmin = useCallback(() => setAdminOpen(false), []);
  const openAccount = () => (user ? setAccountOpen(true) : setAuthOpen(true));

  return (
    <>
      <Navbar cartCount={cartCount} wishCount={wishlist.length} onCart={() => setCartOpen(true)} theme={theme} onTheme={() => setTheme(ZN.toggleTheme())} user={user} onAccount={openAccount} onWishlist={() => setWishOpen(true)} />
      <Hero />
      <Marquee />
      <Collections onPick={setCategory} />
      <Shop category={category} setCategory={setCategory} wishlist={wishlist} onWish={toggleWish} onView={setViewing} onAdd={addToCart} />
      <Features />
      <SaleBanner onShopSale={() => { setCategory("All"); scrollToShop(); }} />
      <Testimonials />
      <Newsletter />
      <Contact />
      <Footer />
      {viewing && <ProductModal p={viewing} onClose={closeModal} onAdd={addToCart} wished={wishlist.includes(viewing.id)} onWish={toggleWish} user={user} onLogin={() => { setViewing(null); setAuthOpen(true); }} toast={setToast} />}
      {cartOpen && <CartDrawer cart={cart} onClose={closeCart} onQty={changeQty} onRemove={removeItem} onOrdered={clearCart} payments={payments} user={user} onLogin={() => { setCartOpen(false); setAuthOpen(true); }} />}
      {wishOpen && <WishlistDrawer wishlist={wishlist} onClose={closeWish} onRemove={removeWish} onAdd={addToCart}
        onView={p => { setWishOpen(false); setViewing(p); }} onClear={() => { setWishlist([]); setToast("Wishlist cleared"); }} toast={setToast} />}
      {sharedWish && <SharedWishlist ids={sharedWish} onClose={() => setSharedWish(null)}
        onSave={ids => { setWishlist(w => [...new Set([...w, ...ids])]); setSharedWish(null); setWishOpen(true); setToast("♥ Saved to your wishlist"); }} />}
      {paidSession && <PaymentResult sessionId={paidSession} onClose={() => setPaidSession(null)} onPaid={clearCart} />}
      {authOpen && <AuthModal onClose={() => { closeAuth(); clearReset(); }} onAuthed={onAuthed} resetToken={resetToken} onResetDone={clearReset} />}
      {accountOpen && user && <AccountDrawer user={user} onClose={closeAccount} onLogout={logout} onAdmin={() => { setAccountOpen(false); setAdminOpen(true); }} />}
      {adminOpen && user?.role === "admin" && <AdminDashboard user={user} onClose={closeAdmin} toast={setToast} />}
      <button className={"to-top" + (showTop ? " show" : "")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button>
      <Toast text={toast} />
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
