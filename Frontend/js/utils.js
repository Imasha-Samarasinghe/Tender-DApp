
const CONFIG = {
  BACKEND_URL: "http://127.0.0.1:5000",
  CONTRACT_ADDRESS: "0xB48F95B699b12843EA1ba13FB3A0aEBbCF6521aa",
  EXPECTED_CHAIN_ID: "0xaa36a7",
  NETWORK_NAME: "Sepolia Testnet",
  ABI: [
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }], "name": "assignTender", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [], "stateMutability": "nonpayable", "type": "constructor" },
    { "anonymous": false, "inputs": [{ "indexed": false, "internalType": "uint256", "name": "tenderId", "type": "uint256" }, { "indexed": false, "internalType": "address", "name": "bidder", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256" }], "name": "BidPlaced", "type": "event" },
    { "anonymous": false, "inputs": [{ "indexed": false, "internalType": "uint256", "name": "tenderId", "type": "uint256" }, { "indexed": false, "internalType": "address", "name": "bidder", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "oldAmount", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "newAmount", "type": "uint256" }], "name": "BidRevised", "type": "event" },
    { "inputs": [{ "internalType": "string", "name": "_title", "type": "string" }, { "internalType": "string", "name": "_description", "type": "string" }, { "internalType": "uint256", "name": "_durationMinutes", "type": "uint256" }, { "internalType": "uint256", "name": "_voteDurationMinutes", "type": "uint256" }], "name": "createTender", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }, { "internalType": "uint256", "name": "_amount", "type": "uint256" }], "name": "placeBid", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_user", "type": "address" }, { "internalType": "string", "name": "_role", "type": "string" }], "name": "registerUser", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "anonymous": false, "inputs": [{ "indexed": false, "internalType": "uint256", "name": "tenderId", "type": "uint256" }, { "indexed": false, "internalType": "address", "name": "winner", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256" }], "name": "TenderAssigned", "type": "event" },
    { "anonymous": false, "inputs": [{ "indexed": false, "internalType": "uint256", "name": "tenderId", "type": "uint256" }, { "indexed": false, "internalType": "string", "name": "title", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "deadline", "type": "uint256" }], "name": "TenderCreated", "type": "event" },
    { "anonymous": false, "inputs": [{ "indexed": false, "internalType": "address", "name": "user", "type": "address" }, { "indexed": false, "internalType": "string", "name": "role", "type": "string" }], "name": "UserRegistered", "type": "event" },
    { "anonymous": false, "inputs": [{ "indexed": false, "internalType": "uint256", "name": "tenderId", "type": "uint256" }, { "indexed": false, "internalType": "address", "name": "voter", "type": "address" }, { "indexed": false, "internalType": "address", "name": "bidder", "type": "address" }], "name": "VoteCast", "type": "event" },
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }, { "internalType": "address", "name": "_bidder", "type": "address" }], "name": "voteTender", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [], "name": "admin", "outputs": [{ "internalType": "address", "name": "", "type": "address" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "address", "name": "", "type": "address" }], "name": "bids", "outputs": [{ "internalType": "uint256", "name": "amount", "type": "uint256" }, { "internalType": "uint256", "name": "timestamp", "type": "uint256" }, { "internalType": "bool", "name": "exists", "type": "bool" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }], "name": "getBidderCount", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }], "name": "getMyBid", "outputs": [{ "internalType": "uint256", "name": "amount", "type": "uint256" }, { "internalType": "uint256", "name": "timestamp", "type": "uint256" }, { "internalType": "bool", "name": "exists", "type": "bool" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }], "name": "getTenderBidders", "outputs": [{ "internalType": "address[]", "name": "", "type": "address[]" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "_tenderId", "type": "uint256" }], "name": "getTenderDetails", "outputs": [{ "internalType": "string", "name": "", "type": "string" }, { "internalType": "string", "name": "", "type": "string" }, { "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "address", "name": "", "type": "address" }, { "internalType": "bool", "name": "", "type": "bool" }, { "internalType": "address", "name": "", "type": "address" }, { "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_user", "type": "address" }], "name": "getUserRole", "outputs": [{ "internalType": "string", "name": "", "type": "string" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "address", "name": "", "type": "address" }], "name": "hasVoted", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_user", "type": "address" }], "name": "isRegistered", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "", "type": "address" }], "name": "registeredUsers", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "uint256", "name": "", "type": "uint256" }], "name": "tenderBidders", "outputs": [{ "internalType": "address", "name": "", "type": "address" }], "stateMutability": "view", "type": "function" },
    { "inputs": [], "name": "tenderCount", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "name": "tenders", "outputs": [{ "internalType": "uint256", "name": "id", "type": "uint256" }, { "internalType": "string", "name": "title", "type": "string" }, { "internalType": "string", "name": "description", "type": "string" }, { "internalType": "uint256", "name": "deadline", "type": "uint256" }, { "internalType": "uint256", "name": "voteDeadline", "type": "uint256" }, { "internalType": "address", "name": "creator", "type": "address" }, { "internalType": "bool", "name": "assigned", "type": "bool" }, { "internalType": "address", "name": "winner", "type": "address" }, { "internalType": "uint256", "name": "winningBid", "type": "uint256" }, { "internalType": "uint256", "name": "voteCount", "type": "uint256" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "", "type": "address" }], "name": "userRoles", "outputs": [{ "internalType": "string", "name": "", "type": "string" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }, { "internalType": "address", "name": "", "type": "address" }], "name": "votesForBidder", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function" }
  ]
};


const Session = {
  account: null,
  role: null,

  save(account, role) {
    this.account = account;
    this.role = role;
    sessionStorage.setItem("tc_account", account);
    sessionStorage.setItem("tc_role", role);
  },

  restore() {
    this.account = sessionStorage.getItem("tc_account");
    this.role = sessionStorage.getItem("tc_role");
    return !!(this.account && this.role);
  },

  clear() {
    this.account = null;
    this.role = null;
    sessionStorage.removeItem("tc_account");
    sessionStorage.removeItem("tc_role");
  },

  isAdmin() { return this.role === "admin"; },
  isBidder() { return this.role === "bidder"; },
};

const Contract = {
  _instance: null,

  async get() {
    if (!window.ethers) throw new Error("ethers.js not loaded.");
    if (this._instance) return this._instance;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    this._instance = new ethers.Contract(CONFIG.CONTRACT_ADDRESS, CONFIG.ABI, signer);
    return this._instance;
  },

  reset() { this._instance = null; },



  async createTender(title, description, durationMinutes, voteDurationMinutes) {
    const c = await this.get();
    const tx = await c.createTender(title, description, durationMinutes, voteDurationMinutes);
    await tx.wait();
    return tx;
  },

  async placeBid(tenderId, amountETH) {
    const c = await this.get();

    const amount = Math.round(parseFloat(amountETH) * 1000);

    const tx = await c.placeBid(tenderId, amount);
    await tx.wait();
    return tx;
  },

  async vote(tenderId, bidderAddress) {
    const c = await this.get();

    const tx = await c.voteTender(tenderId, bidderAddress);
    await tx.wait();
    return tx;
  },

  async assignTender(tenderId) {
    const c = await this.get();
    const tx = await c.assignTender(tenderId);
    await tx.wait();
    return tx;
  },

  async registerUser(userAddress, role) {
    const c = await this.get();
    const tx = await c.registerUser(userAddress, role);
    await tx.wait();
    return tx;
  },
};

const API = {
  async call(endpoint, method = "GET", body = null) {
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(CONFIG.BACKEND_URL + endpoint, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  get(endpoint) { return this.call(endpoint, "GET"); },
  post(endpoint, body) { return this.call(endpoint, "POST", body); },

  register(address, role) { return this.post("/register", { address, role }); },
  login(address) { return this.post("/login", { address }); },


  getTenders() { return this.get("/tenders"); },
  getTender(id) { return this.get(`/tender/${id}`); },

  getBids(tender_id) { return this.get(`/tender/${tender_id}/bids`); },
  getMyBids(address) { return this.get(`/my_bids?address=${address}`); },

  hasVoted(tender_id, address) {
    return this.get(`/has_voted?tender_id=${tender_id}&address=${address}`);
  },
};

const MetaMask = {
  async connect() {
    if (!window.ethereum) throw new Error("MetaMask not installed.");
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    if (!accounts.length) throw new Error("No accounts returned.");
    await this.checkNetwork();
    Contract.reset();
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
      Contract.reset();
      if (!accounts.length) cb(null);
      else cb(accounts[0]);
    });
  },
};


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


function setBtnLoading(btnId, loading, text) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.innerHTML = loading ? `<span class="spinner"></span> ${text}` : text;
}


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
  if (m < 1) return "just now";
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
    active: ["badge-active", "Active"],
    voting: ["badge-voting", "Voting"],
    completed: ["badge-completed", "Completed"],
    assigned: ["badge-assigned", "Assigned"],
    closed: ["badge-closed", "Closed"],
  };
  const [cls, label] = map[status] || ["badge-unknown", status || "Unknown"];
  return `<span class="badge ${cls}">${label}</span>`;
}

function parseStatus(raw) {
  const map = { 0: "active", 1: "voting", 2: "completed", 3: "assigned", 4: "closed" };
  if (typeof raw === "number") return map[raw] ?? "unknown";
  return String(raw).toLowerCase();
}

function populateSelect(selectId, items, placeholder = "— Select —") {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = `<option value="">${placeholder}</option>` +
    items.map(t => `<option value="${t.id}">#${t.id} — ${escHtml(t.title)}</option>`).join("");
}


function openModal(id) { document.getElementById(id)?.classList.add("open"); }
function closeModal(id) { document.getElementById(id)?.classList.remove("open"); }

document.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal-overlay")) {
    e.target.classList.remove("open");
  }
});


function setActiveNav(navId) {
  $$(".nav-item").forEach(n => n.classList.remove("active"));
  const el = document.getElementById(navId);
  if (el) el.classList.add("active");
}

async function updateSidebarWallet() {
  const addrEl = document.getElementById("sidebarAddr");
  const balEl = document.getElementById("sidebarBalance");
  const roleEl = document.getElementById("sidebarRole");
  const netEl = document.getElementById("sidebarNetwork");

  if (addrEl) addrEl.textContent = shortAddr(Session.account);
  if (netEl) netEl.textContent = CONFIG.NETWORK_NAME;
  if (roleEl) {
    roleEl.textContent = Session.isAdmin() ? "⚡ Admin" : "👤 Bidder";
    roleEl.className = `role-badge ${Session.role}`;
  }
  if (balEl) {
    balEl.textContent = "Loading…";
    const bal = await MetaMask.getBalance(Session.account);
    balEl.textContent = bal + " ETH";
  }

  const topAddrEl = document.getElementById("topbarAddr");
  if (topAddrEl) topAddrEl.textContent = shortAddr(Session.account);
}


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


function logout() {
  Session.clear();
  Contract.reset();
  window.location.href = "index.html";
}