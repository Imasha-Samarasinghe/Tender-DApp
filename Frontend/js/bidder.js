
"use strict";

let allTenders = [];
let voteTenderId = null;
let voteBidder = null;

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth("bidder")) return;
  await updateSidebarWallet();
  await loadBidderDashboard();
  MetaMask.onAccountChange((acc) => { if (!acc) logout(); });
});

async function loadBidderDashboard() {
  try {
    const res = await API.getTenders();
    allTenders = res.tenders || [];

    document.getElementById("statActive").textContent = allTenders.filter(t => t.status === "active").length;
    document.getElementById("statVoting").textContent = allTenders.filter(t => t.status === "voting").length;
    document.getElementById("statTotal").textContent = allTenders.length;
    document.getElementById("statMyBids").textContent = "—";

    renderTenderCards(
      allTenders.filter(t => t.status === "active" || t.status === "voting"),
      "overviewCardGrid"
    );


    API.getMyBids(Session.account).then(r => {
      document.getElementById("statMyBids").textContent = (r.bids || []).length;
    }).catch(() => {
      document.getElementById("statMyBids").textContent = "—";
    });

  } catch (e) {
    toast("error", "Load Error", e.message);
  }
}


function showSection(id) {
  $$(".bidder-section").forEach(s => s.style.display = "none");
  const sec = document.getElementById("sec-" + id);
  if (sec) sec.style.display = "block";
  setActiveNav("nav-" + id);

  if (id === "browse") loadBrowse();
  if (id === "my-bids") loadMyBids();
  if (id === "place-bid") initPlaceBid();
  if (id === "vote") initVoteSection();
  if (id === "results") loadResults();
}

let viewMode = "grid";

async function loadBrowse() {
  try {
    if (!allTenders.length) {
      const res = await API.getTenders();
      allTenders = res.tenders || [];
    }
    applyBrowseFilters();
  } catch (e) {
    toast("error", "Error", e.message);
  }
}

function applyBrowseFilters() {
  const q = (document.getElementById("browseSearch")?.value || "").toLowerCase();
  const st = (document.getElementById("browseStatus")?.value || "");
  const filtered = allTenders.filter(t =>
    (!q || t.title.toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q)) &&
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
  const tbl = document.getElementById("tenderTableWrap");
  if (grid) grid.style.display = mode === "grid" ? "grid" : "none";
  if (tbl) tbl.style.display = mode === "table" ? "block" : "none";
  applyBrowseFilters();
}

function renderTenderCards(tenders, gridId = "tenderCardGrid") {
  const grid = document.getElementById(gridId);
  if (!grid) return;

  if (!tenders.length) {
    grid.innerHTML = `<div style="grid-column:1/-1">${emptyState("📋", "No tenders found", "Try adjusting your filters.")}</div>`;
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
    tbody.innerHTML = `<tr><td colspan="7">${emptyState("📋", "No tenders found")}</td></tr>`;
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
  document.getElementById("prevBudget").textContent = t.budget + " ETH";
  document.getElementById("prevDeadline").textContent = formatDate(t.deadline);
  document.getElementById("prevDesc").textContent = t.description || "—";
  prev.classList.add("show");
}

async function placeBid() {
  hideAlert("bidAlert");

  const tenderId = document.getElementById("bidTenderSel").value;
  const amount = document.getElementById("bidAmount").value;
  const notes = document.getElementById("bidNotes").value.trim();

  if (!tenderId) { showAlert("bidAlert", "error", "Please select a tender."); return; }
  if (!amount || parseFloat(amount) <= 0) { showAlert("bidAlert", "error", "Enter a valid bid amount."); return; }

  setBtnLoading("placeBidBtn", true, "Confirm in MetaMask…");

  try {

    const tx = await Contract.placeBid(tenderId, amount);
    showAlert("bidAlert", "success", "✅ Bid submitted on blockchain!", tx.hash);
    toast("success", "Bid Placed", `${amount} ETH bid submitted on Tender #${tenderId}`);
    document.getElementById("bidAmount").value = "";
    document.getElementById("bidNotes").value = "";
    document.getElementById("bidTenderPreview").classList.remove("show");


    allTenders = [];
    await loadBidderDashboard();

  } catch (e) {

    const msg = e.reason || e.shortMessage || e.message || "Bid failed.";
    showAlert("bidAlert", "error", msg);
  }

  setBtnLoading("placeBidBtn", false, "📤 Submit Bid on Chain");
}


async function initVoteSection() {
  try {
    if (!allTenders.length) {
      const res = await API.getTenders();
      allTenders = res.tenders || [];
    }

    const votingTenders = allTenders.filter(t => t.status === "voting");
    const activeTenders = allTenders.filter(t => t.status === "active");

    const sel = document.getElementById("voteTenderSel");
    sel.innerHTML = "<option value=''>— Choose a tender —</option>";

    if (votingTenders.length > 0) {
      sel.innerHTML += "<optgroup label='🗳️ Voting Phase'>";
      votingTenders.forEach(t => {
        sel.innerHTML += `<option value="${t.id}">#${t.id} — ${escHtml(t.title)}</option>`;
      });
      sel.innerHTML += "</optgroup>";
    }

    if (activeTenders.length > 0) {
      sel.innerHTML += "<optgroup label='🔥 Active (bidding open)'>";
      activeTenders.forEach(t => {
        sel.innerHTML += `<option value="${t.id}">#${t.id} — ${escHtml(t.title)}</option>`;
      });
      sel.innerHTML += "</optgroup>";
    }

    if (!votingTenders.length && !activeTenders.length) {
      sel.innerHTML += "<option disabled>No open tenders available</option>";
    }

    const list = document.getElementById("voteablesList");
    if (!votingTenders.length && activeTenders.length > 0) {
      list.innerHTML = "<div class='vote-instruction' style='background:rgba(234,179,8,.08);border-color:#eab308;'>" +
        "<span class='vote-instruction-icon'>⏳</span>" +
        "<div><b>No tenders in voting phase yet.</b><br>" +
        "Voting opens after the bidding deadline passes. " +
        "Active tenders are shown above so you can preview bids, but voting is not yet allowed.</div></div>";
    } else {
      list.innerHTML = emptyState("🗳️", "Select a tender", "Choose a voting-phase tender from the dropdown above.");
    }

  } catch (e) {
    toast("error", "Load Error", e.message);
  }

  document.getElementById("voteConfirmBox").classList.remove("show");
  const castBtn = document.getElementById("castVoteBtn");
  castBtn.disabled = true;
  castBtn.innerHTML = "🗳️ Cast Vote";
  voteBidder = null;
  voteTenderId = null;
}

async function onVoteTenderChange() {
  const id = document.getElementById("voteTenderSel").value;
  const container = document.getElementById("voteablesList");

  voteTenderId = id || null;
  voteBidder = null;
  document.getElementById("voteConfirmBox").classList.remove("show");
  const castBtn = document.getElementById("castVoteBtn");
  castBtn.disabled = true;
  castBtn.innerHTML = "🗳️ Cast Vote";

  if (!id) {
    container.innerHTML = emptyState("🗳️", "Select a tender");
    return;
  }

  container.innerHTML = emptyState("⏳", "Loading bids…");

  try {
    const [bidsRes, votedRes] = await Promise.all([
      API.getBids(id),
      API.hasVoted(id, Session.account).catch(() => ({ has_voted: false }))
    ]);

    const bids = (bidsRes.bids || []).sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const alreadyVoted = votedRes.has_voted === true;
    const tender = allTenders.find(t => t.id == id);
    const isVoting = tender && tender.status === "voting";
    const maxV = Math.max(...bids.map(b => b.votes || 0), 1);

    let html = "";
    if (!isVoting) {
      html = "<div class='vote-instruction' style='background:rgba(234,179,8,.08);border-color:#eab308;'>" +
        "<span class='vote-instruction-icon'>⏳</span>" +
        "<b>Bidding phase is still active.</b> Voting opens after the deadline: " +
        "<b>" + (tender ? formatDate(tender.deadline) : "—") + "</b></div>";
      castBtn.disabled = true;
      castBtn.innerHTML = "⏳ Voting Not Open Yet";
    } else if (alreadyVoted) {
      html = "<div class='vote-instruction' style='background:rgba(16,185,129,.12);border-color:#10b981;'>" +
        "<span class='vote-instruction-icon'>✅</span> You have already voted on this tender.</div>";
    } else {
      html = "<div class='vote-instruction'><span class='vote-instruction-icon'>ℹ️</span> " +
        "Click a bid to select it, then click Cast Vote. One vote per tender.</div>";
    }

    if (!bids.length) {
      container.innerHTML = emptyState("💼", "No bids yet", "No bids have been placed on this tender yet.");
      return;
    }

    const canVote = isVoting && !alreadyVoted;
    bids.forEach(function (b, i) {
      const amountETH = parseFloat(b.amount).toFixed(3);
      const barWidth = Math.round(((b.votes || 0) / maxV) * 100);
      const dimStyle = canVote ? "cursor:pointer;" : "cursor:default;opacity:.85;";

      html += "<div class='bid-card' id='voteBid_" + i + "'"
        + " data-bidder='" + b.bidder + "' data-idx='" + i + "'"
        + " data-count='" + bids.length + "'"
        + (canVote ? " data-clickable='1'" : "")
        + " style='" + dimStyle + "'>";
      html += "  <div class='bid-card-left'>";
      html += "    <div class='bid-addr'><b title='" + b.bidder + "'>" + shortAddr(b.bidder) + "</b></div>";
      html += "    <div style='font-size:.6rem;color:var(--text-dim);font-family:monospace;word-break:break-all;'>" + b.bidder + "</div>";
      html += "    <div class='bid-amount'><b>" + amountETH + " ETH</b></div>";
      html += "  </div>";
      html += "  <div class='bid-card-right'>";
      html += "    <div class='vote-num'><b>" + (b.votes || 0) + "</b></div>";
      html += "    <div class='vote-txt'>votes</div>";
      html += "    <div class='vote-bar-wrap'><div class='vote-bar'><div class='vote-bar-fill' style='width:" + barWidth + "%'></div></div></div>";
      html += "  </div>";
      html += "</div>";
    });

    container.innerHTML = html;

    container.querySelectorAll(".bid-card[data-clickable]").forEach(function (card) {
      card.addEventListener("click", function () {
        selectVoteBid(card.dataset.bidder, parseInt(card.dataset.idx), parseInt(card.dataset.count));
      });
    });

    if (alreadyVoted) {
      castBtn.disabled = true;
      castBtn.innerHTML = "✅ Already Voted";
    }

  } catch (e) {
    console.error("Vote section error:", e);
    container.innerHTML = emptyState("⚠️", "Error loading bids", e.message);
  }
}

function selectVoteBid(bidder, idx, count) {
  for (let i = 0; i < count; i++) {
    const card = document.getElementById("voteBid_" + i);
    if (card) card.classList.remove("selected");
  }
  const selected = document.getElementById("voteBid_" + idx);
  if (selected) selected.classList.add("selected");

  voteBidder = bidder;
  document.getElementById("vcbAddr").textContent = bidder;
  document.getElementById("voteConfirmBox").classList.add("show");
  document.getElementById("castVoteBtn").disabled = false;
  document.getElementById("castVoteBtn").innerHTML = "🗳️ Cast Vote";
}

async function castVote() {
  if (!voteTenderId || !voteBidder) return;

  setBtnLoading("castVoteBtn", true, "Confirm in MetaMask…");
  hideAlert("voteAlert");

  try {

    const tx = await Contract.vote(voteTenderId, voteBidder);
    showAlert("voteAlert", "success", "✅ Vote recorded on the blockchain!", tx.hash);
    toast("success", "Vote Cast", "Your vote has been recorded.");
    await onVoteTenderChange();
  } catch (e) {
    const msg = e.reason || e.shortMessage || e.message || "Vote failed.";
    showAlert("voteAlert", "error", msg);
  }

  setBtnLoading("castVoteBtn", false, "🗳️ Cast Vote");
}

async function loadMyBids() {
  const container = document.getElementById("myBidsList");
  if (container) container.innerHTML = emptyState("⏳", "Loading your bids…");

  try {
    const res = await API.getMyBids(Session.account);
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
          <div class="my-bid-amount">${parseFloat(b.amount).toFixed(3)} ETH</div>
          <div class="my-bid-date">${formatDate(b.submitted_at)}</div>
          ${statusBadge(b.tender_status || "unknown")}
        </div>
      </div>`).join("");

  } catch (e) {
    if (container) container.innerHTML = emptyState("⚠️", "Error", e.message);
  }
}


async function loadResults() {
  const tbody = document.getElementById("resultsTbody");
  if (tbody) tbody.innerHTML = loadingRow(6);

  try {
    const res = await API.getTenders();
    const done = (res.tenders || []).filter(t => ["completed", "assigned"].includes(t.status));

    if (!tbody) return;

    if (!done.length) {
      tbody.innerHTML = `<tr><td colspan="6">${emptyState("📜", "No results yet", "Completed tenders will appear here.")}</td></tr>`;
      return;
    }

    tbody.innerHTML = done.map(t => `
      <tr>
        <td class="font-mono text-muted">#${t.id}</td>
        <td style="font-weight:600;">${escHtml(t.title)}</td>
        <td class="font-mono text-xs">${t.winner ? shortAddr(t.winner) : "—"}</td>
        <td class="text-amber">${t.winningBid ? parseFloat(t.winningBid).toFixed(3) + " ETH" : "—"}</td>
        <td>${t.voteCount ?? "—"}</td>
        <td>${statusBadge(t.status)}</td>
      </tr>`).join("");

  } catch (e) {
    if (tbody) tbody.innerHTML = errorRow(6, e.message);
  }
}


async function openTenderModal(id) {
  document.getElementById("tenderModal").classList.add("open");
  document.getElementById("tenderModalTitle").textContent = "Loading…";
  document.getElementById("tenderModalBody").innerHTML = emptyState("⏳", "Loading…");

  try {
    const res = await API.getTender(id);
    const t = res.tender;
    const bids = (res.bids || []).sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const maxV = Math.max(...bids.map(b => b.votes || 0), 1);

    document.getElementById("tenderModalTitle").textContent = t.title;
    document.getElementById("tenderModalBody").innerHTML = `
      <div style="margin-bottom:1.25rem;">${statusBadge(t.status)}</div>
      <div class="info-grid mb-4">
        <div class="info-item"><div class="info-item-label">Budget</div><div class="info-item-value text-accent">${t.budget} ETH</div></div>
        <div class="info-item"><div class="info-item-label">Deadline</div><div class="info-item-value">${formatDate(t.deadline)}</div></div>
        <div class="info-item"><div class="info-item-label">Total Bids</div><div class="info-item-value">${bids.length}</div></div>
        <div class="info-item"><div class="info-item-label">Status</div><div class="info-item-value">${statusBadge(t.status)}</div></div>
      </div>
      ${t.description ? `
      <div class="mb-4">
        <div class="info-item-label mb-2">📄 Description</div>
        <p style="font-size:.875rem;line-height:1.65;color:var(--text-dim);">${escHtml(t.description)}</p>
      </div>` : ""}
      <div class="section-title mb-3">💼 Bids (${bids.length})</div>
      ${!bids.length
        ? emptyState("💼", "No bids yet")
        : bids.map((b, i) => `
        <div class="bid-card ${i === 0 && t.status === "assigned" ? "is-winner" : ""}">
          <div class="bid-card-left">
            ${i === 0 && t.status === "assigned" ? '<span class="winner-crown">👑</span> ' : ""}
            <div class="bid-addr">${b.bidder}</div>
            <div class="bid-amount">${parseFloat(b.amount).toFixed(3)} ETH</div>
          </div>
          <div class="bid-card-right">
            <div class="vote-num">${b.votes || 0}</div>
            <div class="vote-txt">votes</div>
            <div class="vote-bar-wrap"><div class="vote-bar"><div class="vote-bar-fill" style="width:${Math.round(((b.votes || 0) / maxV) * 100)}%"></div></div></div>
          </div>
        </div>`).join("")}
      ${t.status === "active" ? `
      <div style="margin-top:1.5rem;">
        <button class="btn btn-primary btn-primary-full" onclick="closeModal('tenderModal');quickBid(${t.id})">
          💰 Place Bid on This Tender
        </button>
      </div>` : ""}`;

  } catch (e) {
    document.getElementById("tenderModalBody").innerHTML = emptyState("⚠️", "Error", e.message);
  }
}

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