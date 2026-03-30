

"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth("admin")) return;
  await updateSidebarWallet();
  await loadDashboard();
  MetaMask.onAccountChange((acc) => { if (!acc) logout(); });
});


async function loadDashboard() {
  try {
    const res = await API.getTenders();
    const tenders = res.tenders || [];
    updateStats(tenders);
    renderOverviewTable(tenders.slice(0, 6));
    renderRecentActivity(tenders);
    populateAssignSelect(tenders);
  } catch (e) {
    toast("error", "Load Error", e.message);
  }
}

function updateStats(tenders) {
  document.getElementById("statTotal").textContent = tenders.length;
  document.getElementById("statActive").textContent = tenders.filter(t => t.status === "active").length;
  document.getElementById("statVoting").textContent = tenders.filter(t => t.status === "voting").length;
  document.getElementById("statAssigned").textContent = tenders.filter(t => t.status === "assigned").length;
}

function renderOverviewTable(tenders) {
  const tbody = document.getElementById("overviewTbody");
  if (!tbody) return;

  if (!tenders.length) {
    tbody.innerHTML = `<tr><td colspan="6">${emptyState("📋", "No tenders yet", "Create your first tender using the sidebar.")}</td></tr>`;
    return;
  }

  tbody.innerHTML = tenders.map(t => `
    <tr>
      <td class="font-mono text-muted">#${t.id}</td>
      <td style="font-weight:600;max-width:200px;" class="truncate">${escHtml(t.title)}</td>
      <td class="text-accent">${t.budget} ETH</td>
      <td class="text-muted text-sm">${formatDate(t.deadline)}</td>
      <td>${statusBadge(t.status)}</td>
      <td>
        <div class="action-row">
          <button class="btn btn-cyan btn-sm" onclick="openDetailsModal(${t.id})">Details</button>
          ${t.status === "voting" ? `<button class="btn btn-success btn-sm" onclick="openAssignSection(${t.id})">Assign</button>` : ""}
        </div>
      </td>
    </tr>`).join("");
}

function renderRecentActivity(tenders) {
  const list = document.getElementById("activityList");
  if (!list) return;

  const recent = [...tenders]
    .sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
    .slice(0, 6);

  if (!recent.length) {
    list.innerHTML = emptyState("📡", "No activity yet");
    return;
  }

  const colorMap = { active: "cyan", voting: "purple", assigned: "amber", completed: "green", closed: "muted" };

  list.innerHTML = recent.map(t => `
    <div class="activity-item">
      <div class="activity-dot ${colorMap[t.status] || "muted"}"></div>
      <div class="activity-body">
        <div class="activity-title">${escHtml(t.title)}</div>
        <div class="activity-time">#${t.id} · ${t.status} · ${t.budget} ETH</div>
      </div>
      ${statusBadge(t.status)}
    </div>`).join("");
}

function showSection(id) {
  $$(".admin-section").forEach(s => s.style.display = "none");
  const sec = document.getElementById("sec-" + id);
  if (sec) sec.style.display = "block";
  setActiveNav("nav-" + id);

  if (id === "overview") loadDashboard();
  if (id === "all-tenders") loadAllTenders();
  if (id === "create") initCreateForm();
  if (id === "assign") loadAssignSection();
  if (id === "results") loadResults();
}

let allTendersCache = [];

async function loadAllTenders() {
  const tbody = document.getElementById("allTendersTbody");
  if (tbody) tbody.innerHTML = loadingRow(7);
  try {
    const res = await API.getTenders();
    allTendersCache = res.tenders || [];
    renderAllTendersTable(allTendersCache);
  } catch (e) {
    if (tbody) tbody.innerHTML = errorRow(7, e.message);
  }
}

function renderAllTendersTable(tenders) {
  const tbody = document.getElementById("allTendersTbody");
  if (!tbody) return;

  if (!tenders.length) {
    tbody.innerHTML = `<tr><td colspan="7">${emptyState("📋", "No tenders found")}</td></tr>`;
    return;
  }

  tbody.innerHTML = tenders.map(t => `
    <tr>
      <td class="font-mono text-muted">#${t.id}</td>
      <td style="font-weight:600;max-width:180px;" class="truncate">${escHtml(t.title)}</td>
      <td class="text-accent">${t.budget} ETH</td>
      <td class="text-muted text-sm">${formatDate(t.deadline)}</td>
      <td style="text-align:center;">${t.bid_count ?? 0}</td>
      <td>${statusBadge(t.status)}</td>
      <td>
        <div class="action-row">
          <button class="btn btn-cyan btn-sm" onclick="openDetailsModal(${t.id})">Details</button>
          ${t.status === "voting" ? `<button class="btn btn-success btn-sm" onclick="openAssignSection(${t.id})">Assign Winner</button>` : ""}
        </div>
      </td>
    </tr>`).join("");
}

function filterAllTenders() {
  const q = (document.getElementById("searchInput")?.value || "").toLowerCase();
  const st = (document.getElementById("statusFilter")?.value || "");
  const filtered = allTendersCache.filter(t =>
    (!q || t.title.toLowerCase().includes(q) || String(t.id).includes(q)) &&
    (!st || t.status === st)
  );
  renderAllTendersTable(filtered);
}


function initCreateForm() {
  const dtInput = document.getElementById("tDeadline");
  if (dtInput) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    dtInput.min = now.toISOString().slice(0, 16);
  }

  const descEl = document.getElementById("tDesc");
  const counter = document.getElementById("descCounter");
  if (descEl && counter) {
    descEl.addEventListener("input", () => {
      counter.textContent = `${descEl.value.length}/500`;
    });
  }
}

async function createTender() {
  hideAlert("createAlert");

  const title = document.getElementById("tTitle")?.value.trim();
  const desc = document.getElementById("tDesc")?.value.trim();
  const deadline = document.getElementById("tDeadline")?.value;
  const voteDurHours = parseInt(document.getElementById("tVoteDuration")?.value || 24);

  if (!title) { showAlert("createAlert", "error", "Title is required."); return; }
  if (!desc) { showAlert("createAlert", "error", "Description is required."); return; }
  if (!deadline) { showAlert("createAlert", "error", "Deadline is required."); return; }

  const deadlineDate = new Date(deadline);
  if (deadlineDate <= new Date()) {
    showAlert("createAlert", "error", "Deadline must be in the future.");
    return;
  }

  const durationMinutes = Math.max(Math.round((deadlineDate - new Date()) / 60000), 1);
  const voteDurationMinutes = voteDurHours * 60;

  setBtnLoading("createBtn", true, "Confirm in MetaMask…");

  try {

    const tx = await Contract.createTender(title, desc, durationMinutes, voteDurationMinutes);
    showAlert("createAlert", "success", "✅ Tender published to blockchain!", tx.hash);
    toast("success", "Tender Created", `"${title}" is now live on the blockchain.`);

    ["tTitle", "tDesc", "tDeadline"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    document.getElementById("tVoteDuration").value = "24";

    await loadDashboard();

  } catch (e) {
    const msg = e.reason || e.shortMessage || e.message || "Transaction failed.";
    showAlert("createAlert", "error", msg);
  }

  setBtnLoading("createBtn", false, "⛓ Publish Tender to Blockchain");
}

let assignTenderId = null;
let assignWinnerAddr = null;

function populateAssignSelect(tenders) {
  populateSelect("assignTenderSel", tenders, "— Choose a tender —");
}

async function loadAssignSection() {
  try {
    const res = await API.getTenders();
    populateAssignSelect(res.tenders || []);
  } catch { }
}

function openAssignSection(tenderId) {
  showSection("assign");
  document.getElementById("assignTenderSel").value = tenderId;
  loadBidsForAssign();
}

async function loadBidsForAssign() {
  const id = document.getElementById("assignTenderSel").value;
  const container = document.getElementById("assignBidsList");
  assignTenderId = id || null;
  assignWinnerAddr = null;
  document.getElementById("assignWinnerDisplay").style.display = "none";
  document.getElementById("assignBtn").disabled = true;

  if (!id) { container.innerHTML = ""; return; }
  container.innerHTML = emptyState("⏳", "Loading bids…");

  try {
    const res = await API.getBids(id);
    const bids = (res.bids || []).sort((a, b) => {
      if (b.amount !== a.amount) return b.amount - a.amount;
      return (b.votes || 0) - (a.votes || 0);
    });

    if (!bids.length) {
      container.innerHTML = emptyState("💼", "No bids yet", "This tender has no bids to review.");
      return;
    }

    const maxAmount = Math.max(...bids.map(b => b.amount || 0), 1);

    container.innerHTML = bids.map((b, i) => `
      <div class="bid-card ${i === 0 ? "rank-1" : ""}" id="assignBid_${i}"
           onclick="selectAssignWinner('${b.bidder}', ${i}, ${bids.length})">
        <div class="bid-card-left">
          ${i === 0 ? '<span class="winner-crown">👑</span> ' : ""}
          <div class="bid-addr">${shortAddr(b.bidder)}</div>
          <div style="font-size:.6rem;color:var(--text-dim);font-family:monospace;margin-bottom:.25rem;">${b.bidder}</div>
          <div class="bid-amount">${parseFloat(b.amount).toFixed(3)} ETH</div>
        </div>
        <div class="bid-card-right">
          <div class="vote-num">${b.votes || 0}</div>
          <div class="vote-txt">votes</div>
          <div class="vote-bar-wrap">
            <div class="vote-bar">
              <div class="vote-bar-fill" style="width:${Math.round(((b.amount || 0) / maxAmount) * 100)}%"></div>
            </div>
          </div>
        </div>
      </div>`).join("");

    if (bids[0]) selectAssignWinner(bids[0].bidder, 0, bids.length);

  } catch (e) {
    container.innerHTML = emptyState("⚠️", "Error", e.message);
  }
}

function selectAssignWinner(bidder, idx, total) {
  for (let i = 0; i < total; i++) {
    document.getElementById(`assignBid_${i}`)?.classList.remove("selected");
  }
  document.getElementById(`assignBid_${idx}`)?.classList.add("selected");

  assignWinnerAddr = bidder;
  document.getElementById("assignWinnerAddr").textContent = bidder;
  document.getElementById("assignWinnerDisplay").style.display = "block";
  document.getElementById("assignBtn").disabled = false;
}

async function assignWinner() {
  if (!assignTenderId || !assignWinnerAddr) return;
  document.getElementById("confirmWinnerAddr").textContent = shortAddr(assignWinnerAddr);
  document.getElementById("confirmTenderId").textContent = "#" + assignTenderId;
  document.getElementById("confirmDialog").classList.add("open");
}

async function confirmAssign() {
  document.getElementById("confirmDialog").classList.remove("open");
  setBtnLoading("assignBtn", true, "Confirm in MetaMask…");
  hideAlert("assignAlert");

  try {
    const tx = await Contract.assignTender(assignTenderId);
    showAlert("assignAlert", "success", `✅ Winner assigned by contract! TX: ${tx.hash}`);
    toast("success", "Winner Assigned", `Tender #${assignTenderId} has been finalized.`);
    await loadDashboard();
  } catch (e) {
    const msg = e.reason || e.shortMessage || e.message || "Assignment failed.";
    showAlert("assignAlert", "error", msg);
  }

  setBtnLoading("assignBtn", false, "🏆 Assign Winner");
}

function cancelAssign() {
  document.getElementById("confirmDialog").classList.remove("open");
}

// ─── Results ────────────────────────────────────────
async function loadResults() {
  const tbody = document.getElementById("resultsTbody");
  if (tbody) tbody.innerHTML = loadingRow(7);

  try {
    const res = await API.getTenders();
    const completed = (res.tenders || []).filter(t => ["completed", "assigned"].includes(t.status));

    if (!tbody) return;

    if (!completed.length) {
      tbody.innerHTML = `<tr><td colspan="7">${emptyState("📜", "No completed tenders yet")}</td></tr>`;
      return;
    }

    tbody.innerHTML = completed.map(t => `
      <tr>
        <td class="font-mono text-muted">#${t.id}</td>
        <td style="font-weight:600;">${escHtml(t.title)}</td>
        <td class="font-mono text-xs text-muted">${t.winner ? shortAddr(t.winner) : "—"}</td>
        <td class="text-amber">${t.winningBid ? parseFloat(t.winningBid).toFixed(3) + " ETH" : "—"}</td>
        <td>${t.voteCount ?? "—"}</td>
        <td class="text-muted text-sm">${formatDate(t.deadline)}</td>
        <td>${statusBadge(t.status)}</td>
      </tr>`).join("");

  } catch (e) {
    if (tbody) tbody.innerHTML = errorRow(7, e.message);
  }
}


async function openDetailsModal(id) {
  document.getElementById("detailModal").classList.add("open");
  document.getElementById("detailModalTitle").textContent = "Loading…";
  document.getElementById("detailModalBody").innerHTML = emptyState("⏳", "Loading details…");

  try {
    const res = await API.getTender(id);
    const t = res.tender;
    const bids = res.bids || [];
    const sorted = [...bids].sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const maxV = Math.max(...bids.map(b => b.votes || 0), 1);

    document.getElementById("detailModalTitle").textContent = t.title;
    document.getElementById("detailModalBody").innerHTML = `
      <div style="margin-top:6px;margin-bottom:1.25rem;">${statusBadge(t.status)}</div>
      <div class="info-grid" style="margin-bottom:1.25rem;">
        <div class="info-item"><div class="info-item-label">Budget</div><div class="info-item-value text-accent">${t.budget} ETH</div></div>
        <div class="info-item"><div class="info-item-label">Deadline</div><div class="info-item-value">${formatDate(t.deadline)}</div></div>
        <div class="info-item"><div class="info-item-label">Creator</div><div class="info-item-value font-mono text-xs">${shortAddr(t.creator)}</div></div>
        <div class="info-item"><div class="info-item-label">Total Bids</div><div class="info-item-value">${bids.length}</div></div>
        ${t.winner ? `<div class="info-item" style="grid-column:span 2;border-color:var(--accent3)">
          <div class="info-item-label text-amber">👑 Winner</div>
          <div class="info-item-value font-mono text-sm text-amber">${t.winner}</div>
        </div>` : ""}
      </div>
      ${t.description ? `
      <div class="mb-4">
        <div class="info-item-label mb-2">📄 Description</div>
        <p style="font-size:.9rem;line-height:1.65;color:var(--text-dim);">${escHtml(t.description)}</p>
      </div>` : ""}
      <div class="section-title mb-3">💼 Bids (${bids.length})</div>
      ${!bids.length
        ? emptyState("💼", "No bids yet")
        : sorted.map((b, i) => `
        <div class="bid-card ${i === 0 && t.status === "assigned" ? "is-winner" : ""}">
          <div class="bid-card-left">
            ${i === 0 && t.status === "assigned" ? '<span class="winner-crown">👑</span>' : ""}
            <div class="bid-addr">${b.bidder}</div>
            <div class="bid-amount">${parseFloat(b.amount).toFixed(3)} ETH</div>
            ${b.notes ? `<div class="text-xs text-muted mt-1">${escHtml(b.notes)}</div>` : ""}
          </div>
          <div class="bid-card-right">
            <div class="vote-num">${b.votes || 0}</div>
            <div class="vote-txt">votes</div>
            <div class="vote-bar-wrap"><div class="vote-bar"><div class="vote-bar-fill" style="width:${Math.round(((b.votes || 0) / maxV) * 100)}%"></div></div></div>
          </div>
        </div>`).join("")}
    `;
  } catch (e) {
    document.getElementById("detailModalBody").innerHTML = emptyState("⚠️", "Error", e.message);
  }
}