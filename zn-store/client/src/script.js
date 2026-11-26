// ZN STORE - vanilla JS helpers: theme, storage, API, scroll reveal
(function () {
  const saved = localStorage.getItem("zn-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", saved || (prefersDark ? "dark" : "light"));
})();

window.ZN = {
  toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("zn-theme", next);
    return next;
  },
  load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
  },
  save(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
  async api(url, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const token = localStorage.getItem("zn-token");
    if (token) headers.Authorization = "Bearer " + token;
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 && token) { localStorage.removeItem("zn-token"); window.dispatchEvent(new Event("zn-logout")); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong");
    return data;
  },
  setToken(t) { t ? localStorage.setItem("zn-token", t) : localStorage.removeItem("zn-token"); },
  hasToken() { return !!localStorage.getItem("zn-token"); },
  date(d) { return new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); },
  // Upload one image file to Cloudinary using a server-issued signature. onProgress(0-100)
  async uploadImage(file, onProgress) {
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) throw new Error(`${file.name}: only JPG, PNG, WEBP, GIF or AVIF images.`);
    if (file.size > 10 * 1024 * 1024) throw new Error(`${file.name}: image must be under 10 MB.`);
    const sig = await this.api("/api/admin/upload-signature");
    const fd = new FormData();
    fd.append("file", file); fd.append("api_key", sig.apiKey); fd.append("timestamp", sig.timestamp);
    fd.append("folder", sig.folder); fd.append("signature", sig.signature);
    const data = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
      xhr.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(Math.round(e.loaded / e.total * 100));
      xhr.onload = () => {
        let d = {}; try { d = JSON.parse(xhr.responseText); } catch {}
        xhr.status < 300 ? resolve(d) : reject(new Error(d.error?.message || "Upload failed"));
      };
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(fd);
    });
    // auto format + quality + max width 1200 for fast pages
    return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_1200/");
  },
  productsChanged() { window.dispatchEvent(new Event("zn-products-changed")); },
  money(n) { return "$" + Number(n).toFixed(2); },
  observeReveal() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
      return;
    }
    if (!this._io) {
      this._io = new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); this._io.unobserve(e.target); } });
      }, { threshold: 0.1 });
    }
    document.querySelectorAll(".reveal:not(.visible)").forEach(el => this._io.observe(el));
  }
};
