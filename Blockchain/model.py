from web3 import Web3
import json
import os

class BlockchainModel:
    def __init__(self, contract_address, provider_url, sender_address, sender_private_key):
        self.w3 = Web3(Web3.HTTPProvider(provider_url))

        if not self.w3.is_connected():
            raise Exception("Failed to connect to blockchain provider")

        abi_path = os.path.join(os.path.dirname(__file__), "abi.json")
        with open(abi_path) as f:
            abi = json.load(f)

        self.contract    = self.w3.eth.contract(
                               address=Web3.to_checksum_address(contract_address),
                               abi=abi
                           )
        self.sender      = Web3.to_checksum_address(sender_address)
        self.private_key = sender_private_key

    # ── Internal helper ──────────────────────────────
    def _send_transaction(self, txn):
        txn["nonce"]   = self.w3.eth.get_transaction_count(self.sender)
        txn["chainId"] = 11155111
        txn["from"]    = self.sender
        signed         = self.w3.eth.account.sign_transaction(txn, private_key=self.private_key)
        tx_hash        = self.w3.eth.send_raw_transaction(signed.raw_transaction)
        receipt        = self.w3.eth.wait_for_transaction_receipt(tx_hash)
        return receipt

    # ── Register ─────────────────────────────────────
    def register_user(self, user_address, role):
        checksum = Web3.to_checksum_address(user_address)
        txn = self.contract.functions.registerUser(
            checksum, role
        ).build_transaction({
            "from":     self.sender,
            "gas":      300000,
            "gasPrice": self.w3.to_wei("20", "gwei"),
        })
        return self._send_transaction(txn)

    # ── Is registered ────────────────────────────────
    def is_registered(self, user_address):
        checksum = Web3.to_checksum_address(user_address)
        return self.contract.functions.registeredUsers(checksum).call()

    # ── Get user role ─────────────────────────────────
    def get_user_role(self, user_address):
        checksum = Web3.to_checksum_address(user_address)
        # Contract stores role as string "admin" or "bidder"
        return self.contract.functions.getUserRole(checksum).call()

    # ── Create tender ─────────────────────────────────
    # Contract expects MINUTES not seconds
    def create_tender(self, title, description, duration_minutes, vote_duration_minutes):
        txn = self.contract.functions.createTender(
            title,
            description,
            int(duration_minutes),        # ✅ minutes
            int(vote_duration_minutes)    # ✅ minutes
        ).build_transaction({
            "from":     self.sender,
            "gas":      300000,
            "gasPrice": self.w3.to_wei("10", "gwei"),
        })
        return self._send_transaction(txn)

    # ── Tender count ──────────────────────────────────
    def get_tender_count(self):
        return self.contract.functions.tenderCount().call()

    # ── Get tender details ────────────────────────────
    # Contract returns:
    # (title, description, deadline, voteDeadline, creator, assigned, winner, winningBid, voteCount)
    #    0         1           2          3            4        5        6        7            8
    def get_tender_details(self, tender_id):
        raw = self.contract.functions.getTenderDetails(tender_id).call()

        title        = raw[0]
        description  = raw[1]
        deadline     = raw[2]   # unix timestamp
        vote_deadline= raw[3]   # unix timestamp
        creator      = raw[4]
        assigned     = raw[5]   # bool
        winner       = raw[6]
        winning_bid  = raw[7]
        vote_count   = raw[8]

        bid_count    = self.contract.functions.getBidderCount(tender_id).call()

        # Determine status from timestamps and assigned flag
        import time
        now = int(time.time())

        if assigned:
            status = "assigned"
        elif now < deadline:
            status = "active"       # bidding open
        elif now < vote_deadline:
            status = "voting"       # voting open
        else:
            status = "completed"    # voting ended, not yet assigned

        return {
            "id":           tender_id,
            "title":        title,
            "description":  description,
            "deadline":     deadline,
            "voteDeadline": vote_deadline,
            "creator":      creator,
            "assigned":     assigned,
            "winner":       winner if winner != "0x0000000000000000000000000000000000000000" else None,
            "winningBid":   winning_bid,
            "voteCount":    vote_count,
            "bid_count":    bid_count,
            "status":       status,
            "budget":       str(winning_bid) if winning_bid else "0",
        }

    # ── Get bidder count ──────────────────────────────
    def get_bidder_count(self, tender_id):
        return self.contract.functions.getBidderCount(tender_id).call()

    # ── Get all bids for a tender ─────────────────────
    # Contract has no getBid() — we read bidders list + bids mapping
    def get_bids(self, tender_id):
        try:
            count   = self.get_bidder_count(tender_id)
            bidders = []

            # Get each bidder address from tenderBidders array
            for i in range(count):
                bidder_addr = self.contract.functions.tenderBidders(tender_id, i).call()
                bid         = self.contract.functions.bids(tender_id, bidder_addr).call()
                votes       = self.contract.functions.votesForBidder(tender_id, bidder_addr).call()

                # bid tuple: (amount, timestamp, exists)
                bidders.append({
                    "bidder": bidder_addr,
                    "amount": bid[0],       # raw uint — wei or your unit
                    "timestamp": bid[1],
                    "votes":  votes,
                })

            return bidders
        except Exception as e:
            print("get_bids error:", e)
            import traceback; traceback.print_exc()
            return []

    # ── Place bid ─────────────────────────────────────
    # Contract: placeBid(uint _tenderId, uint _amount)
    # The msg.sender is the bidder — no address param needed
    def place_bid(self, tender_id, bidder_address, amount):
        # We send FROM the sender (admin wallet) on behalf
        # Note: in a real dApp MetaMask would sign this directly
        txn = self.contract.functions.placeBid(
            int(tender_id),
            int(amount)             # ✅ only tenderId + amount
        ).build_transaction({
            "from":     self.sender,
            "gas":      200000,
            "gasPrice": self.w3.to_wei("10", "gwei"),
        })
        return self._send_transaction(txn)

    # ── Vote ──────────────────────────────────────────
    # Contract function is voteTender() not vote()
    def vote(self, tender_id, bidder_address, voter_address):
        txn = self.contract.functions.voteTender(    # ✅ correct name
            int(tender_id),
            Web3.to_checksum_address(bidder_address)
        ).build_transaction({
            "from":     self.sender,
            "gas":      200000,
            "gasPrice": self.w3.to_wei("10", "gwei"),
        })
        return self._send_transaction(txn)

    # ── Assign winner ─────────────────────────────────
    # Contract: assignTender(uint _tenderId) — NO winner address param
    # Contract calculates winner itself from votes
    def assign_winner(self, tender_id):
        txn = self.contract.functions.assignTender(  # ✅ no winner address
            int(tender_id)
        ).build_transaction({
            "from":     self.sender,
            "gas":      200000,
            "gasPrice": self.w3.to_wei("10", "gwei"),
        })
        return self._send_transaction(txn)