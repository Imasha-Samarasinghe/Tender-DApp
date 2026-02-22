import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from Blockchain.model import BlockchainModel
from flask import Flask, request, jsonify
from flask_cors import CORS

# ── Create app ONCE ──────────────────────────────────
app = Flask(__name__)

# ── CORS setup ONCE, right after app creation ────────
CORS(app, resources={
    r"/*": {
        "origins": ["http://127.0.0.1:5500", "http://localhost:5500"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

# ── Config ───────────────────────────────────────────
CONTRACT_ADDRESS    = "0xA5074a9545bBbEC02CE9018a0ee6fc9D0E1426Bb"
PROVIDER_URL        = "https://sepolia.infura.io/v3/4f2bfaa2b1b7441e8da0c425aa9dbfb9"
SENDER_ADDRESS      = "0xcfe320B23680682B81d3e9402646F5ffB3b2945c"
SENDER_PRIVATE_KEY  = "7d1d2a7a1141325091504a3013c7fae0fed1a9c4547336457488124301361a40"

# ── Init blockchain model ────────────────────────────
blockchain = BlockchainModel(
    CONTRACT_ADDRESS,
    PROVIDER_URL,
    SENDER_ADDRESS,
    SENDER_PRIVATE_KEY
)

# ── CORS headers on every response ───────────────────
@app.after_request
def after_request(response):
    response.headers.add("Access-Control-Allow-Origin",  "http://127.0.0.1:5500")
    response.headers.add("Access-Control-Allow-Headers", "Content-Type")
    response.headers.add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    return response

# ══════════════════════════════════════════════════════
#  ROUTES
# ══════════════════════════════════════════════════════

# ── Register ─────────────────────────────────────────
@app.route("/register", methods=["POST", "OPTIONS"])
def register_user():
    if request.method == "OPTIONS":
        return jsonify({}), 200             # handle preflight

    try:
        data         = request.json
        user_address = data.get("address")
        role         = data.get("role")

        if not user_address or not role:
            return jsonify({"success": False, "error": "Address and role are required"}), 200

        receipt = blockchain.register_user(user_address, role)
        return jsonify({"success": True, "txHash": receipt.transactionHash.hex()})

    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200  # 200 not 500


# ── Login ─────────────────────────────────────────────
@app.route("/login", methods=["POST", "OPTIONS"])
def login_user():
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        data         = request.json
        user_address = data.get("address")

        registered = blockchain.is_registered(user_address)
        if not registered:
            return jsonify({"success": False, "error": "Address not registered. Please register first."})

        role = blockchain.get_user_role(user_address)
        return jsonify({"success": True, "role": role})

    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


# ── Get ALL tenders (frontend calls /tenders) ─────────
@app.route("/tenders", methods=["GET", "OPTIONS"])
def get_all_tenders():
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        count = blockchain.get_tender_count()
        print(f"Tender count from contract: {count}")  # ← check terminal
        tenders = []
        for i in range(1, count + 1):
            try:
                details = blockchain.get_tender_details(i)
                tenders.append(details)
            except Exception as e:
                print(f"Error fetching tender {i}:", e)
                continue
        return jsonify({"success": True, "tenders": tenders})
    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e), "tenders": []}), 200


# ── Get single tender ─────────────────────────────────
@app.route("/tender/<int:tender_id>", methods=["GET", "OPTIONS"])
def get_tender(tender_id):
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        details = blockchain.get_tender_details(tender_id)
        bids    = blockchain.get_bids(tender_id) if hasattr(blockchain, "get_bids") else []
        return jsonify({"success": True, "tender": details, "bids": bids})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 200


# ── Create tender ─────────────────────────────────────
@app.route("/create_tender", methods=["POST", "OPTIONS"])
def create_tender():
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        data        = request.json
        title       = data.get("title")
        description = data.get("description")
        deadline    = data.get("deadline")
        vote_hours  = int(data.get("voteDuration", 24))  # hours from frontend

        if not title:
            return jsonify({"success": False, "error": "Title is required"}), 200
        if not description:
            return jsonify({"success": False, "error": "Description is required"}), 200
        if not deadline:
            return jsonify({"success": False, "error": "Deadline is required"}), 200

        # Convert deadline datetime → duration in MINUTES
        from datetime import datetime
        deadline_dt      = datetime.fromisoformat(deadline)
        now              = datetime.now()
        diff             = deadline_dt - now
        duration_minutes = max(int(diff.total_seconds() / 60), 1)  # ✅ minutes
        vote_minutes     = vote_hours * 60                          # ✅ minutes

        receipt = blockchain.create_tender(
            title,
            description,
            duration_minutes,
            vote_minutes
        )
        return jsonify({"success": True, "txHash": receipt.transactionHash.hex()})

    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200

# ── Place bid ─────────────────────────────────────────
@app.route("/place_bid", methods=["POST", "OPTIONS"])
def place_bid():
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        data    = request.json
        receipt = blockchain.place_bid(
            int(data["tender_id"]),
            data["address"],
            float(data["amount"])
        )
        return jsonify({"success": True, "txHash": receipt.transactionHash.hex()})
    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


# ── Vote ──────────────────────────────────────────────
@app.route("/vote", methods=["POST", "OPTIONS"])
def vote():
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        data    = request.json
        receipt = blockchain.vote(
            int(data["tender_id"]),
            data["bidder"],
            data["address"]
        )
        return jsonify({"success": True, "txHash": receipt.transactionHash.hex()})
    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


# ── Assign winner ─────────────────────────────────────
@app.route("/assign_tender", methods=["POST", "OPTIONS"])
def assign_tender():
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        data      = request.json
        tender_id = int(data["tender_id"])
        receipt   = blockchain.assign_winner(tender_id)  # ✅ no winner address
        return jsonify({"success": True, "txHash": receipt.transactionHash.hex()})
    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


# ── Get bids for a tender ─────────────────────────────
@app.route("/tender/<int:tender_id>/bids", methods=["GET", "OPTIONS"])
def get_bids(tender_id):
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        bids = blockchain.get_bids(tender_id)
        return jsonify({"success": True, "bids": bids})
    except Exception as e:
        return jsonify({"success": False, "error": str(e), "bids": []}), 200


# ── Run ───────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)