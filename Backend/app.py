from flask_cors import CORS
from flask import Flask, request, jsonify
from Blockchain.model import BlockchainModel
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


app = Flask(__name__)

CORS(app, resources={
    r"/*": {
        "origins": ["http://127.0.0.1:5500", "http://localhost:5500"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})


CONTRACT_ADDRESS = "0xB48F95B699b12843EA1ba13FB3A0aEBbCF6521aa"
PROVIDER_URL = "https://sepolia.infura.io/v3/4f2bfaa2b1b7441e8da0c425aa9dbfb9"


SENDER_ADDRESS = "0xcfe320B23680682B81d3e9402646F5ffB3b2945c"
SENDER_PRIVATE_KEY = "7d1d2a7a1141325091504a3013c7fae0fed1a9c4547336457488124301361a40"

blockchain = BlockchainModel(
    CONTRACT_ADDRESS,
    PROVIDER_URL,
    SENDER_ADDRESS,
    SENDER_PRIVATE_KEY
)


@app.route("/register", methods=["POST", "OPTIONS"])
def register_user():
    """
    Register a new user on-chain.
    Backend signs this because registerUser requires onlyAdmin in the contract.
    All other writes are now done directly by users via MetaMask.
    """
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        data = request.json
        user_address = data.get("address")
        role = data.get("role")

        if not user_address or not role:
            return jsonify({"success": False, "error": "Address and role are required"}), 200

        if blockchain.is_registered(user_address):
            existing_role = blockchain.get_user_role(user_address)
            return jsonify({"success": True, "role": existing_role, "already_registered": True})

        receipt = blockchain.register_user(user_address, role)
        return jsonify({"success": True, "role": role, "txHash": receipt.transactionHash.hex()})

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


@app.route("/login", methods=["POST", "OPTIONS"])
def login_user():
    """Check if address is registered and return their role."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        data = request.json
        user_address = data.get("address")

        if not blockchain.is_registered(user_address):
            return jsonify({"success": False, "error": "Address not registered. Please register first."})

        role = blockchain.get_user_role(user_address)
        return jsonify({"success": True, "role": role})

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


@app.route("/check_registration", methods=["GET", "OPTIONS"])
def check_registration():
    """Check on-chain registration status for a given address."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        address = request.args.get("address", "").strip()
        if not address:
            return jsonify({"success": False, "error": "Address is required"}), 200
        registered = blockchain.is_registered(address)
        role = blockchain.get_user_role(address) if registered else None
        return jsonify({"success": True, "registered": registered, "role": role})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 200


@app.route("/tenders", methods=["GET", "OPTIONS"])
def get_all_tenders():
    """Return all tenders from the blockchain."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        count = blockchain.get_tender_count()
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
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e), "tenders": []}), 200


@app.route("/tender/<int:tender_id>", methods=["GET", "OPTIONS"])
def get_tender(tender_id):
    """Return details and bids for a specific tender."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        details = blockchain.get_tender_details(tender_id)
        bids = blockchain.get_bids(tender_id)
        return jsonify({"success": True, "tender": details, "bids": bids})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 200


@app.route("/tender/<int:tender_id>/bids", methods=["GET", "OPTIONS"])
def get_bids(tender_id):
    """Return all bids for a specific tender."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        bids = blockchain.get_bids(tender_id)
        return jsonify({"success": True, "bids": bids})
    except Exception as e:
        return jsonify({"success": False, "error": str(e), "bids": []}), 200


@app.route("/my_bids", methods=["GET", "OPTIONS"])
def my_bids():
    """Return all bids placed by a specific address across all tenders."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        address = request.args.get("address", "").strip()
        if not address:
            return jsonify({"success": False, "error": "Address is required"}), 200

        count = blockchain.get_tender_count()
        my_bid_list = []

        for i in range(1, count + 1):
            try:
                tender = blockchain.get_tender_details(i)
                bid_raw = blockchain.contract.functions.bids(
                    i, blockchain.w3.to_checksum_address(address)
                ).call()
                amount = bid_raw[0]
                timestamp = bid_raw[1]
                exists = bid_raw[2]

                if exists:
                    votes = blockchain.contract.functions.votesForBidder(
                        i, blockchain.w3.to_checksum_address(address)
                    ).call()
                    my_bid_list.append({
                        "tender_id":     i,
                        "tender_title":  tender.get("title", f"Tender #{i}"),
                        "tender_status": tender.get("status", "unknown"),
                        "amount":        amount / 1000,
                        "votes":         votes,
                        "submitted_at":  timestamp,
                    })
            except Exception as e:
                print(f"Error checking tender {i} for bids:", e)
                continue

        return jsonify({"success": True, "bids": my_bid_list})

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e), "bids": []}), 200


@app.route("/has_voted", methods=["GET", "OPTIONS"])
def has_voted():
    """Check if a specific address has already voted on a tender."""
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        tender_id = int(request.args.get("tender_id", 0))
        address = request.args.get("address", "").strip()
        if not tender_id or not address:
            return jsonify({"success": False, "error": "tender_id and address required"}), 200
        voted = blockchain.has_voted(tender_id, address)
        return jsonify({"success": True, "has_voted": voted})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 200


@app.route("/register_backend", methods=["POST", "OPTIONS"])
def register_backend_wallet():
    """
    Register the backend wallet as admin on-chain.
    Call this once after deploying a new contract.
    """
    if request.method == "OPTIONS":
        return jsonify({}), 200
    try:
        if blockchain.is_registered(SENDER_ADDRESS):
            role = blockchain.get_user_role(SENDER_ADDRESS)
            return jsonify({"success": True, "already_registered": True, "role": role})
        receipt = blockchain.register_user(SENDER_ADDRESS, "admin")
        return jsonify({"success": True, "txHash": receipt.transactionHash.hex()})
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 200


if __name__ == "__main__":
    app.run(debug=True, port=5000)
