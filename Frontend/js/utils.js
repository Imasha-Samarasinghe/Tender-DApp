/* ═══════════════════════════════════════════════════
   TenderChain — Shared Utilities & API
   js/utils.js
   Imported by all pages
═══════════════════════════════════════════════════ */

// ─── CONFIG ────────────────────────────────────────
// ⚠️  UPDATE THESE BEFORE RUNNING
const CONFIG = {
    BACKEND_URL:       "http://127.0.0.1:5000",
    CONTRACT_ADDRESS:  "0xA5074a9545bBbEC02CE9018a0ee6fc9D0E1426Bb",   // from Remix deploy
    EXPECTED_CHAIN_ID: "0xaa36a7",                     // Sepolia = 0xaa36a7 | Ganache = 0x539
    NETWORK_NAME:      "Sepolia Testnet",
  };
  
  // ─── SESSION STATE ──────────────────────────────────
  const Session = {
    account: null,
    role:    null,
  
    save(account, role) {
      this.account = account;
      this.role    = role;
      sessionStorage.setItem("tc_account", account);
      sessionStorage.setItem("tc_role",    role);
    },
  
    restore() {
      this.account = sessionStorage.getItem("tc_account");
      this.role    = sessionStorage.getItem("tc_role");
      return !!(this.account && this.role);
    },
  
    clear() {
      this.account = null;
      this.role    = null;
      sessionStorage.removeItem("tc_account");
      sessionStorage.removeItem("tc_role");
    },
  
    isAdmin()  { return this.role === "admin"; },
    isBidder() { return this.role === "bidder"; },
  };
  
  // ─── API HELPER ─────────────────────────────────────
  const API = {
    async call(endpoint, method = "GET", body = null) {
      const opts = { method, headers: { "Content-Type": "application/json" } };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch(CONFIG.BACKEND_URL + endpoint, opts);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    },
  
    get(endpoint)         { return this.call(endpoint, "GET"); },
    post(endpoint, body)  { return this.call(endpoint, "POST", body); },
  
    // Auth
    register(address, role)        { return this.post("/register",      { address, role }); },
    login(address)                  { return this.post("/login",         { address }); },
  
    // Tenders
    getTenders()                    { return this.get("/tenders"); },
    getTender(id)                   { return this.get(`/tender/${id}`); },
    createTender(payload)           { return this.post("/create_tender",  payload); },
    assignTender(tender_id, winner, address) {
      return this.post("/assign_tender", { tender_id, winner, address });
    },
    changeTenderStatus(tender_id, status, address) {
      return this.post("/change_status", { tender_id, status, address });
    },
  
    // Bids
    getBids(tender_id)              { return this.get(`/tender/${tender_id}/bids`); },
    placeBid(payload)               { return this.post("/place_bid",     payload); },
  
    // Votes
    castVote(tender_id, bidder, address) {
      return this.post("/vote", { tender_id, bidder, address });
    },
  };
  
  // ─── METAMASK ───────────────────────────────────────
  const MetaMask = {
    async connect() {
      if (!window.ethereum) throw new Error("MetaMask not installed.");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      if (!accounts.length) throw new Error("No accounts returned.");
      await this.checkNetwork();
      return accounts[0];
    },
  
    async checkNetwork() {
      const chainId = await window.ethereum.request({ method: "eth_chainId" });
      if (chainId !== CONFIG.EXPECTED_CHAIN_ID) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: CONFIG.EXPECTED_CHAIN_ID }],
          });
        } catch (e) {
          throw new Error(`Wrong network. Please switch to ${CONFIG.NETWORK_NAME}.`);
        }
      }
    },
  
    async getBalance(address) {
      if (!window.ethereum) return "0";
      try {
        const hex = await window.ethereum.request({
          method: "eth_getBalance",
          params: [address, "latest"],
        });
        return (parseInt(hex, 16) / 1e18).toFixed(4);
      } catch { return "?.???"; }
    },
  
    onAccountChange(cb) {
      window.ethereum?.on("accountsChanged", (accounts) => {
        if (!accounts.length) cb(null);
        else cb(accounts[0]);
      });
    },
  };
  
  // ─── DOM HELPERS ────────────────────────────────────
  function $(selector, root = document) { return root.querySelector(selector); }
  function $$(selector, root = document) { return [...root.querySelectorAll(selector)]; }
  
  function el(tag, attrs = {}, ...children) {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    children.forEach(c => {
      if (typeof c === "string") e.insertAdjacentHTML("beforeend", c);
      else if (c) e.appendChild(c);
    });
    return e;
  }
  
  // ─── ALERTS ─────────────────────────────────────────
  function showAlert(id, type, msg, txHash = null) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = `alert alert-${type} show`;
    el.textContent = msg;
    if (txHash) {
      const div = document.createElement("div");
      div.className = "tx-hash";
      div.textContent = "🔗 " + txHash;
      el.appendChild(div);
    }
  }
  
  function hideAlert(id) {
    const el = document.getElementById(id);
    if (el) el.className = "alert";
  }
  
  // ─── BUTTON LOADING STATE ───────────────────────────
  function setBtnLoading(btnId, loading, text) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = loading;
    btn.innerHTML = loading
      ? `<span class="spinner"></span> ${text}`
      : text;
  }
  
  // ─── TOAST ──────────────────────────────────────────
  function toast(type, title, msg, duration = 5000) {
    const icons = { success: "✅", error: "❌", info: "ℹ️" };
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const t = document.createElement("div");
    t.className = `toast t-${type}`;
    t.innerHTML = `
      <span class="toast-icon">${icons[type] || "ℹ️"}</span>
      <div>
        <div class="toast-title">${escHtml(title)}</div>
        <div class="toast-msg">${escHtml(msg)}</div>
      </div>`;
    container.appendChild(t);
    setTimeout(() => t.remove(), duration);
  }
  
  // ─── FORMAT HELPERS ─────────────────────────────────
  function shortAddr(addr) {
    if (!addr || addr.length < 10) return addr || "—";
    return addr.slice(0, 6) + "…" + addr.slice(-4);
  }
  
  function formatDate(ts) {
    if (!ts) return "—";
    const d = new Date(typeof ts === "number" ? ts * 1000 : ts);
    return d.toLocaleDateString("en-US", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  }
  
  function timeAgo(ts) {
    const diff = Date.now() - (typeof ts === "number" ? ts * 1000 : new Date(ts));
    const m = Math.floor(diff / 60000);
    if (m < 1)  return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }
  
  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  
  function statusBadge(status) {
    const map = {
      active:    ["badge-active",    "Active"],
      voting:    ["badge-voting",    "Voting"],
      completed: ["badge-completed", "Completed"],
      assigned:  ["badge-assigned",  "Assigned"],
      closed:    ["badge-closed",    "Closed"],
    };
    const [cls, label] = map[status] || ["badge-unknown", status || "Unknown"];
    return `<span class="badge ${cls}">${label}</span>`;
  }
  
  function parseStatus(raw) {
    const map = { 0: "active", 1: "voting", 2: "completed", 3: "assigned", 4: "closed" };
    if (typeof raw === "number") return map[raw] ?? "unknown";
    return String(raw).toLowerCase();
  }
  
  // ─── SELECT HELPERS ─────────────────────────────────
  function populateSelect(selectId, items, placeholder = "— Select —") {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.innerHTML = `<option value="">${placeholder}</option>` +
      items.map(t => `<option value="${t.id}">#${t.id} — ${escHtml(t.title)}</option>`).join("");
  }
  
  // ─── MODAL ──────────────────────────────────────────
  function openModal(id)  { document.getElementById(id)?.classList.add("open"); }
  function closeModal(id) { document.getElementById(id)?.classList.remove("open"); }
  
  // Close on overlay click
  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal-overlay")) {
      e.target.classList.remove("open");
    }
  });
  
  // ─── SIDEBAR ACTIVE STATE ───────────────────────────
  function setActiveNav(navId) {
    $$(".nav-item").forEach(n => n.classList.remove("active"));
    const el = document.getElementById(navId);
    if (el) el.classList.add("active");
  }
  
  // ─── UPDATE SIDEBAR WALLET ──────────────────────────
  async function updateSidebarWallet() {
    const addrEl  = document.getElementById("sidebarAddr");
    const balEl   = document.getElementById("sidebarBalance");
    const roleEl  = document.getElementById("sidebarRole");
    const netEl   = document.getElementById("sidebarNetwork");
  
    if (addrEl)  addrEl.textContent  = shortAddr(Session.account);
    if (netEl)   netEl.textContent   = CONFIG.NETWORK_NAME;
    if (roleEl) {
      roleEl.textContent = Session.isAdmin() ? "⚡ Admin" : "👤 Bidder";
      roleEl.className   = `role-badge ${Session.role}`;
    }
    if (balEl) {
      balEl.textContent = "Loading…";
      const bal = await MetaMask.getBalance(Session.account);
      balEl.textContent = bal + " ETH";
    }
  
    // Topbar address chip
    const topAddrEl = document.getElementById("topbarAddr");
    if (topAddrEl) topAddrEl.textContent = shortAddr(Session.account);
  }
  
  // ─── EMPTY STATE HTML ───────────────────────────────
  function emptyState(icon, title, sub = "") {
    return `
      <div class="empty-state">
        <div class="empty-icon">${icon}</div>
        <div class="empty-title">${title}</div>
        ${sub ? `<div class="empty-sub">${sub}</div>` : ""}
      </div>`;
  }
  
  function loadingRow(cols) {
    return `<tr><td colspan="${cols}">${emptyState("⏳", "Loading…")}</td></tr>`;
  }
  
  function errorRow(cols, msg) {
    return `<tr><td colspan="${cols}">${emptyState("⚠️", "Error", escHtml(msg))}</td></tr>`;
  }
  
  // ─── REDIRECT GUARD ─────────────────────────────────
  function requireAuth(expectedRole = null) {
    if (!Session.restore()) {
      window.location.href = "index.html";
      return false;
    }
    if (expectedRole && Session.role !== expectedRole) {
      const dest = Session.isAdmin() ? "admin.html" : "bidder.html";
      window.location.href = dest;
      return false;
    }
    return true;
  }
  
  // ─── LOGOUT ─────────────────────────────────────────
  function logout() {
    Session.clear();
    window.location.href = "index.html";
  }