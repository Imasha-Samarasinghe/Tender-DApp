/* ═══════════════════════════════════════════════════
   TenderChain — Bidder Dashboard Logic
   js/bidder.js
═══════════════════════════════════════════════════ */

"use strict";

// ─── State ─────────────────────────────────────────
let allTenders    = [];
let voteTenderId  = null;
let voteBidder    = null;

// ─── Init ───────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth("bidder")) return;
  await updateSidebarWallet();
  await loadBidderDashboard();

  MetaMask.onAccountChange((acc) => { if (!acc) logout(); });
});

// ─── Dashboard ──────────────────────────────────────
async function loadBidderDashboard() {
  try {
    const res = await API.getTenders();
    allTenders = res.tenders || [];
    updateBidderStats(allTenders);
    // ✅ Pass overviewCardGrid for the overview section
    renderTenderCards(
      allTenders.filter(t => t.status === "active" || t.status === "voting"),
      "overviewCardGrid"
    );
  } catch (e) {
    toast("error", "Load Error", e.message);
  }
}

function updateBidderStats(tenders) {
  document.getElementById("statActive").textContent  = tenders.filter(t => t.status === "active").length;
  document.getElementById("statVoting").textContent  = tenders.filter(t => t.status === "voting").length;
  document.getElementById("statTotal").textContent   = tenders.length;
  // My bids count - would come from backend in real app
  document.getElementById("statMyBids").textContent = "—";
}

// ─── Sections ───────────────────────────────────────
function showSection(id) {
  $$(".bidder-section").forEach(s => s.style.display = "none");
  const sec = document.getElementById("sec-" + id);
  if (sec) sec.style.display = "block";
  setActiveNav("nav-" + id);

  if (id === "browse")    loadBrowse();
  if (id === "my-bids")   loadMyBids();
  if (id === "place-bid") initPlaceBid();
  if (id === "vote")      initVoteSection();
  if (id === "results")   loadResults();
}

// ─── Browse Tenders (card grid) ──────────────────────
let viewMode = "grid"; // "grid" or "table"

async function loadBrowse() {
  try {
    const res = await API.getTenders();
    allTenders = res.tenders || [];
    applyBrowseFilters();
  } catch (e) {
    toast("error", "Error", e.message);
  }
}

function applyBrowseFilters() {
  const q   = (document.getElementById("browseSearch")?.value || "").toLowerCase();
  const st  = (document.getElementById("browseStatus")?.value || "");
  const filtered = allTenders.filter(t =>
    (!q  || t.title.toLowerCase().includes(q) || (t.description||"").toLowerCase().includes(q)) &&
    (!st || t.status === st)
  );
  if (viewMode === "grid") renderTenderCards(filtered);
  else renderTenderTable(filtered);
}

function setViewMode(mode) {
  viewMode = mode;
  $$(".view-toggle-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(`view-${mode}`)?.classList.add("active");
  const grid = document.getElementById("tenderCardGrid");
  const tbl  = document.getElementById("tenderTableWrap");
  if (grid) grid.style.display = mode === "grid" ? "grid" : "none";
  if (tbl)  tbl.style.display  = mode === "table" ? "block" : "none";
  applyBrowseFilters();
}

// Replace renderTenderCards to accept a target element ID
function renderTenderCards(tenders, gridId = "tenderCardGrid") {
  const grid = document.getElementById(gridId);
  if (!grid) return;

  if (!tenders.length) {
    grid.innerHTML = `<div style="grid-column:1/-1">${emptyState("📋","No tenders found","Try adjusting your filters.")}</div>`;
    return;
  }

  grid.innerHTML = tenders.map(t => `
    <div class="tender-card status-${t.status}" onclick="openTenderModal(${t.id})">
      <div class="tc-header">
        <div class="tc-title">${escHtml(t.title)}</div>
        ${statusBadge(t.status)}
      </div>
      <div class="tc-meta">
        <div class="tc-meta-item">
          <div class="tc-meta-label">Budget</div>
          <div class="tc-meta-val text-accent">${t.budget} ETH</div>
        </div>
        <div class="tc-meta-item">
          <div class="tc-meta-label">Bids</div>
          <div class="tc-meta-val">${t.bid_count ?? 0}</div>
        </div>
        <div class="tc-meta-item">
          <div class="tc-meta-label">Deadline</div>
          <div class="tc-meta-val text-sm">${formatDate(t.deadline)}</div>
        </div>
      </div>
      <div class="tc-desc">${escHtml(t.description || "No description provided.")}</div>
      <div class="tc-footer">
        <span class="text-xs text-muted font-mono">#${t.id}</span>
        <div style="display:flex;gap:0.5rem;">
          ${t.status === "active"
            ? `<button class="btn btn-cyan btn-sm" onclick="event.stopPropagation();quickBid(${t.id})">💰 Bid</button>`
            : ""}
          ${t.status === "voting"
            ? `<button class="btn btn-amber btn-sm" onclick="event.stopPropagation();quickVote(${t.id})">🗳️ Vote</button>`
            : ""}
        </div>
      </div>
    </div>`).join("");
}

function renderTenderTable(tenders) {
  const tbody = document.getElementById("browseTbody");
  if (!tbody) return;

  if (!tenders.length) {
    tbody.innerHTML = `<tr><td colspan="7">${emptyState("📋","No tenders found")}</td></tr>`;
    return;
  }

  tbody.innerHTML = tenders.map(t => `
    <tr>
      <td class="font-mono text-muted">#${t.id}</td>
      <td style="font-weight:600;">${escHtml(t.title)}</td>
      <td class="text-accent">${t.budget} ETH</td>
      <td class="text-muted text-sm">${formatDate(t.deadline)}</td>
      <td style="text-align:center;">${t.bid_count ?? 0}</td>
      <td>${statusBadge(t.status)}</td>
      <td>
        <div style="display:flex;gap:.4rem;">
          <button class="btn btn-cyan btn-sm" onclick="openTenderModal(${t.id})">Details</button>
          ${t.status === "active" ? `<button class="btn btn-success btn-sm" onclick="quickBid(${t.id})">Bid</button>` : ""}
          ${t.status === "voting" ? `<button class="btn btn-amber btn-sm" onclick="quickVote(${t.id})">Vote</button>` : ""}
        </div>
      </td>
    </tr>`).join("");
}

// ─── Place Bid ──────────────────────────────────────
function initPlaceBid() {
  populateSelect("bidTenderSel",
    allTenders.filter(t => t.status === "active"),
    "— Active tenders —"
  );
  document.getElementById("bidTenderPreview").classList.remove("show");
}

function onBidTenderChange() {
  const id = document.getElementById("bidTenderSel").value;
  const prev = document.getElementById("bidTenderPreview");
  if (!id) { prev.classList.remove("show"); return; }
  const t = allTenders.find(t => t.id == id);
  if (!t) return;
  document.getElementById("prevBudget").textContent   = t.budget + " ETH";
  document.getElementById("prevDeadline").textContent = formatDate(t.deadline);
  document.getElementById("prevDesc").textContent     = t.description || "—";
  prev.classList.add("show");
}

async function placeBid() {
  hideAlert("bidAlert");

  const tenderId = document.getElementById("bidTenderSel").value;
  const amount   = document.getElementById("bidAmount").value;
  const notes    = document.getElementById("bidNotes").value.trim();

  if (!tenderId) { showAlert("bidAlert", "error", "Please select a tender."); return; }
  if (!amount || parseFloat(amount) <= 0) { showAlert("bidAlert", "error", "Enter a valid bid amount."); return; }

  setBtnLoading("placeBidBtn", true, "Submitting bid…");

  try {
    const res = await API.placeBid({
      address: Session.account,
      tender_id: tenderId,
      amount, notes,
    });

    if (res.success) {
      showAlert("bidAlert", "success", "✅ Bid submitted successfully!", res.tx_hash);
      toast("success", "Bid Placed", `${amount} ETH bid submitted on Tender #${tenderId}`);
      document.getElementById("bidAmount").value = "";
      document.getElementById("bidNotes").value  = "";
      document.getElementById("bidTenderPreview").classList.remove("show");
      await loadBidderDashboard();
    } else {
      showAlert("bidAlert", "error", res.error || "Bid failed.");
    }
  } catch (e) {
    showAlert("bidAlert", "error", e.message);
  }

  setBtnLoading("placeBidBtn", false, "📤 Submit Bid on Chain");
}

// ─── Vote ───────────────────────────────────────────
function initVoteSection() {
  const votingTenders = allTenders.filter(t => t.status === "voting");
  populateSelect("voteTenderSel", votingTenders, "— Voting phase tenders —");
  document.getElementById("voteablesList").innerHTML =
    emptyState("🗳️", "Select a tender", "Choose a tender in the voting phase above.");
  document.getElementById("voteConfirmBox").classList.remove("show");
  document.getElementById("castVoteBtn").disabled = true;
  voteBidder  = null;
  voteTenderId = null;
}

async function onVoteTenderChange() {
  const id = document.getElementById("voteTenderSel").value;
  const container = document.getElementById("voteablesList");
  voteTenderId = id || null;
  voteBidder   = null;

  document.getElementById("voteConfirmBox").classList.remove("show");
  document.getElementById("castVoteBtn").disabled = true;

  if (!id) {
    container.innerHTML = emptyState("🗳️", "Select a tender");
    return;
  }

  container.innerHTML = emptyState("⏳", "Loading bids…");

  try {
    const res  = await API.getBids(id);
    const bids = (res.bids || []).sort((a,b) => (b.votes||0) - (a.votes||0));

    if (!bids.length) {
      container.innerHTML = emptyState("💼", "No bids", "This tender has no bids to vote on yet.");
      return;
    }

    const maxV = Math.max(...bids.map(b => b.votes||0), 1);

    container.innerHTML = `
      <div class="vote-instruction">
        <span class="vote-instruction-icon">ℹ️</span>
        Click on a bid to select it, then click Cast Vote. You can only vote once per tender.
      </div>` +
      bids.map((b, i) => `
        <div class="bid-card" id="voteBid_${i}"
             onclick="selectVoteBid('${b.bidder}', ${i}, ${bids.length})">
          <div class="bid-card-left">
            <div class="bid-addr">${b.bidder}</div>
            <div class="bid-amount">${b.amount} ETH</div>
          </div>
          <div class="bid-card-right">
            <div class="vote-num">${b.votes||0}</div>
            <div class="vote-txt">votes</div>
            <div class="vote-bar-wrap"><div class="vote-bar"><div class="vote-bar-fill" style="width:${Math.round(((b.votes||0)/maxV)*100)}%"></div></div></div>
          </div>
        </div>`).join("");

  } catch (e) {
    container.innerHTML = emptyState("⚠️", "Error", e.message);
  }
}

function selectVoteBid(bidder, idx, count) {
  for (let i = 0; i < count; i++) {
    document.getElementById(`voteBid_${i}`)?.classList.remove("selected");
  }
  document.getElementById(`voteBid_${idx}`)?.classList.add("selected");

  voteBidder = bidder;
  document.getElementById("vcbAddr").textContent = bidder;
  document.getElementById("voteConfirmBox").classList.add("show");
  document.getElementById("castVoteBtn").disabled = false;
}

async function castVote() {
  if (!voteTenderId || !voteBidder) return;

  setBtnLoading("castVoteBtn", true, "Casting vote on chain…");
  hideAlert("voteAlert");

  try {
    const res = await API.castVote(voteTenderId, voteBidder, Session.account);
    if (res.success) {
      showAlert("voteAlert", "success", "✅ Vote recorded on the blockchain!", res.tx_hash);
      toast("success", "Vote Cast", "Your vote has been recorded.");
      await onVoteTenderChange(); // refresh bids list
    } else {
      showAlert("voteAlert", "error", res.error || "Vote failed.");
    }
  } catch (e) {
    showAlert("voteAlert", "error", e.message);
  }

  setBtnLoading("castVoteBtn", false, "🗳️ Cast Vote");
}

// ─── My Bids ────────────────────────────────────────
async function loadMyBids() {
  const container = document.getElementById("myBidsList");
  if (container) container.innerHTML = emptyState("⏳", "Loading your bids…");

  try {
    const res = await API.get(`/my_bids?address=${Session.account}`);
    const bids = res.bids || [];
    if (!container) return;

    if (!bids.length) {
      container.innerHTML = emptyState("💼", "No bids yet", "Place bids on active tenders from the Place Bid section.");
      return;
    }

    container.innerHTML = bids.map(b => `
      <div class="my-bid-card">
        <div>
          <div class="my-bid-tender">${escHtml(b.tender_title || "Tender #" + b.tender_id)}</div>
          <div class="my-bid-id">Tender #${b.tender_id}</div>
        </div>
        <div>
          <div class="my-bid-amount">${b.amount} ETH</div>
          <div class="my-bid-date">${formatDate(b.submitted_at)}</div>
          ${statusBadge(b.tender_status || "unknown")}
        </div>
      </div>`).join("");

  } catch (e) {
    if (container) container.innerHTML = emptyState("⚠️", "Error", e.message);
  }
}

// ─── Results ────────────────────────────────────────
async function loadResults() {
  const tbody = document.getElementById("resultsTbody");
  if (tbody) tbody.innerHTML = loadingRow(6);

  try {
    const res = await API.getTenders();
    const done = (res.tenders || []).filter(t => ["completed","assigned"].includes(t.status));

    if (!tbody) return;

    if (!done.length) {
      tbody.innerHTML = `<tr><td colspan="6">${emptyState("📜","No results yet","Completed tenders will appear here.")}</td></tr>`;
      return;
    }

    tbody.innerHTML = done.map(t => `
      <tr>
        <td class="font-mono text-muted">#${t.id}</td>
        <td style="font-weight:600;">${escHtml(t.title)}</td>
        <td class="font-mono text-xs">${t.winner ? shortAddr(t.winner) : "—"}</td>
        <td class="text-amber">${t.winning_bid ? t.winning_bid + " ETH" : "—"}</td>
        <td>${t.total_votes ?? "—"}</td>
        <td>${statusBadge(t.status)}</td>
      </tr>`).join("");
  } catch (e) {
    if (tbody) tbody.innerHTML = errorRow(6, e.message);
  }
}

// ─── Tender Detail Modal ─────────────────────────────
async function openTenderModal(id) {
  document.getElementById("tenderModal").classList.add("open");
  document.getElementById("tenderModalTitle").textContent = "Loading…";
  document.getElementById("tenderModalBody").innerHTML    = emptyState("⏳","Loading…");

  try {
    const res  = await API.getTender(id);
    const t    = res.tender;
    const bids = (res.bids || []).sort((a,b) => (b.votes||0)-(a.votes||0));
    const maxV = Math.max(...bids.map(b=>b.votes||0),1);

    document.getElementById("tenderModalTitle").textContent = t.title;
    document.getElementById("tenderModalBody").innerHTML = `
      <div style="margin-bottom:1.25rem;">${statusBadge(t.status)}</div>
      <div class="info-grid mb-4">
        <div class="info-item"><div class="info-item-label">Budget</div><div class="info-item-value text-accent">${t.budget} ETH</div></div>
        <div class="info-item"><div class="info-item-label">Deadline</div><div class="info-item-value">${formatDate(t.deadline)}</div></div>
        <div class="info-item"><div class="info-item-label">Category</div><div class="info-item-value">${t.category||"—"}</div></div>
        <div class="info-item"><div class="info-item-label">Total Bids</div><div class="info-item-value">${bids.length}</div></div>
      </div>
      ${t.description ? `
      <div class="mb-4">
        <div class="info-item-label mb-2">📄 Description</div>
        <p style="font-size:.875rem;line-height:1.65;color:var(--text-dim);">${escHtml(t.description)}</p>
      </div>` : ""}
      <div class="section-title mb-3">💼 Bids (${bids.length})</div>
      ${!bids.length
        ? emptyState("💼","No bids yet")
        : bids.map((b,i) => `
        <div class="bid-card ${i===0&&t.status==="assigned"?"is-winner":""}">
          <div class="bid-card-left">
            ${i===0&&t.status==="assigned"?'<span class="winner-crown">👑</span> ':""}
            <div class="bid-addr">${b.bidder}</div>
            <div class="bid-amount">${b.amount} ETH</div>
          </div>
          <div class="bid-card-right">
            <div class="vote-num">${b.votes||0}</div>
            <div class="vote-txt">votes</div>
            <div class="vote-bar-wrap"><div class="vote-bar"><div class="vote-bar-fill" style="width:${Math.round(((b.votes||0)/maxV)*100)}%"></div></div></div>
          </div>
        </div>`).join("")}
      ${t.status==="active" ? `
      <div style="margin-top:1.5rem;">
        <button class="btn btn-primary btn-primary-full" onclick="closeModal('tenderModal');quickBid(${t.id})">
          💰 Place Bid on This Tender
        </button>
      </div>` : ""}`;
  } catch (e) {
    document.getElementById("tenderModalBody").innerHTML = emptyState("⚠️","Error",e.message);
  }
}

// ─── Quick Actions ───────────────────────────────────
function quickBid(tenderId) {
  showSection("place-bid");
  const sel = document.getElementById("bidTenderSel");
  if (sel) { sel.value = tenderId; onBidTenderChange(); }
}

function quickVote(tenderId) {
  showSection("vote");
  const sel = document.getElementById("voteTenderSel");
  if (sel) { sel.value = tenderId; onVoteTenderChange(); }
}