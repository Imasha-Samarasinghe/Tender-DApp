"use strict";

let connectedAccount = null;

document.addEventListener("DOMContentLoaded", () => {
  if (Session.restore()) {
    redirectToDashboard();
    return;
  }

  MetaMask.onAccountChange((account) => {
    if (!account) {
      connectedAccount = null;
      document.getElementById("connectedWallet").classList.remove("show");
    } else {
      connectedAccount = account;
      document.getElementById("cwAddress").textContent = account;
      document.getElementById("connectedWallet").classList.add("show");
    }
  });
});

function switchTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("tabLogin").classList.toggle("active", isLogin);
  document.getElementById("tabRegister").classList.toggle("active", !isLogin);
  document.getElementById("loginPanel").classList.toggle("active", isLogin);
  document.getElementById("registerPanel").classList.toggle("active", !isLogin);
  hideAlert("authAlert");
}

async function connectWallet() {
  hideAlert("authAlert");
  setBtnLoading("connectBtn", true, "Connecting…");
  try {
    connectedAccount = await MetaMask.connect();
    document.getElementById("cwAddress").textContent = connectedAccount;
    document.getElementById("connectedWallet").classList.add("show");
    showAlert("authAlert", "success", `✅ Wallet connected: ${shortAddr(connectedAccount)}`);
  } catch (e) {
    showAlert("authAlert", "error", e.message);
  }
  setBtnLoading("connectBtn", false, "Connect MetaMask Wallet");
}

async function handleLogin() {
  hideAlert("authAlert");
  if (!connectedAccount) {
    showAlert("authAlert", "error", "Connect your MetaMask wallet first.");
    return;
  }
  setBtnLoading("loginBtn", true, "Verifying on-chain…");
  try {
    const res = await API.login(connectedAccount);
    if (res.success) {
      Session.save(connectedAccount, res.role);
      showAlert("authAlert", "success", "✅ Welcome back! Redirecting…");
      setTimeout(redirectToDashboard, 800);
    } else {
      showAlert("authAlert", "error", res.error || "Not registered. Please register first.");
    }
  } catch (e) {
    showAlert("authAlert", "error", "Error: " + e.message);
  }
  setBtnLoading("loginBtn", false, "Verify & Sign In");
}

async function handleRegister() {
  hideAlert("authAlert");
  if (!connectedAccount) {
    showAlert("authAlert", "error", "Connect your MetaMask wallet first.");
    return;
  }
  const role = document.getElementById("roleSelect").value;
  setBtnLoading("registerBtn", true, "Registering on blockchain…");
  try {
    const res = await API.register(connectedAccount, role);
    if (res.success) {
      Session.save(connectedAccount, res.role || role);
      showAlert("authAlert", "success", "✅ Registered! Entering dashboard…");
      setTimeout(redirectToDashboard, 900);
    } else {
      showAlert("authAlert", "error", res.error || "Registration failed.");
    }
  } catch (e) {
    showAlert("authAlert", "error", "Error: " + e.message);
  }
  setBtnLoading("registerBtn", false, "Register on Blockchain");
}

function redirectToDashboard() {
  // All pages are in the same pages/ folder
  if (Session.isAdmin()) {
    window.location.href = "./admin.html";   // ✅ same folder
  } else {
    window.location.href = "./bidder.html";  // ✅ same folder
  }
}