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

        self.contract = self.w3.eth.contract(
            address=Web3.to_checksum_address(contract_address),
            abi=abi
        )
        self.sender = Web3.to_checksum_address(sender_address)
        self.private_key = sender_private_key

    def _get_revert_reason(self, txn):
        """Simulate the transaction via eth_call to extract the revert reason string."""
        try:
            call_txn = {k: v for k, v in txn.items(
            ) if k not in ("nonce", "chainId")}
            call_txn["from"] = self.sender
            self.w3.eth.call(call_txn)
            return "Transaction reverted (unknown reason)"
        except Exception as e:
            msg = str(e)
            import re
            match = re.search(r"execution reverted: (.+?)(?:'|\"|$)", msg)
            if match:
                return match.group(1).strip()
            match = re.search(r"message': '(.+?)'", msg)
            if match:
                return match.group(1).strip()
            return msg

    def _send_transaction(self, txn):
        txn["nonce"] = self.w3.eth.get_transaction_count(self.sender)
        txn["chainId"] = 11155111
        txn["from"] = self.sender

        latest = self.w3.eth.get_block("latest")
        base_fee = latest.get("baseFeePerGas", self.w3.to_wei("10", "gwei"))
        priority = self.w3.to_wei("2", "gwei")
        txn["maxFeePerGas"] = base_fee * 2 + priority
        txn["maxPriorityFeePerGas"] = priority

        txn.pop("gasPrice", None)

        try:
            estimated = self.w3.eth.estimate_gas(txn)
            txn["gas"] = int(estimated * 1.2)
        except Exception:
            pass

        signed = self.w3.eth.account.sign_transaction(
            txn, private_key=self.private_key)
        tx_hash = self.w3.eth.send_raw_transaction(signed.raw_transaction)
        receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash)

        if receipt.status == 0:
            reason = self._get_revert_reason(txn)
            raise Exception(f"Contract reverted: {reason}")

        return receipt

    def register_user(self, user_address, role):
        checksum = Web3.to_checksum_address(user_address)
        txn = self.contract.functions.registerUser(
            checksum, role
        ).build_transaction({
            "from":     self.sender,
            "gas":      300000,
        })
        return self._send_transaction(txn)

    def is_registered(self, user_address):
        checksum = Web3.to_checksum_address(user_address)
        return self.contract.functions.registeredUsers(checksum).call()

    def get_user_role(self, user_address):
        checksum = Web3.to_checksum_address(user_address)
        return self.contract.functions.getUserRole(checksum).call()

    def create_tender(self, title, description, duration_minutes, vote_duration_minutes):
        txn = self.contract.functions.createTender(
            title,
            description,
            int(duration_minutes),
            int(vote_duration_minutes)
        ).build_transaction({
            "from":     self.sender,
            "gas":      400000,
        })
        return self._send_transaction(txn)

    def get_tender_count(self):
        return self.contract.functions.tenderCount().call()

    def get_tender_details(self, tender_id):
        raw = self.contract.functions.getTenderDetails(tender_id).call()

        title = raw[0]
        description = raw[1]
        deadline = raw[2]
        vote_deadline = raw[3]
        creator = raw[4]
        assigned = raw[5]
        winner = raw[6]
        winning_bid = raw[7]
        vote_count = raw[8]

        bid_count = self.contract.functions.getBidderCount(tender_id).call()

        import time
        now = int(time.time())

        if assigned:
            status = "assigned"
        elif now < deadline:
            status = "active"
        elif now < vote_deadline:
            status = "voting"
        else:
            status = "completed"

        return {
            "id":           tender_id,
            "title":        title,
            "description":  description,
            "deadline":     deadline,
            "voteDeadline": vote_deadline,
            "creator":      creator,
            "assigned":     assigned,
            "winner":       winner if winner != "0x0000000000000000000000000000000000000000" else None,
            "winningBid":   winning_bid / 10**18 if winning_bid else 0,
            "voteCount":    vote_count,
            "bid_count":    bid_count,
            "status":       status,
            "budget":       str(round(winning_bid / 1000, 4)) if winning_bid else str(round(self._get_highest_bid(tender_id) / 1000, 4)),
        }

    def get_bidder_count(self, tender_id):
        return self.contract.functions.getBidderCount(tender_id).call()

    def get_bids(self, tender_id):
        try:
            count = self.get_bidder_count(tender_id)
            bidders = []
            for i in range(count):
                bidder_addr = self.contract.functions.tenderBidders(
                    tender_id, i).call()
                bid = self.contract.functions.bids(
                    tender_id, bidder_addr).call()
                votes = self.contract.functions.votesForBidder(
                    tender_id, bidder_addr).call()
                bidders.append({
                    "bidder":    bidder_addr,
                    "amount":    float(bid[0]) / 1000,
                    "timestamp": bid[1],
                    "votes":     votes,
                })
            return bidders
        except Exception as e:
            print("get_bids error:", e)
            import traceback
            traceback.print_exc()
            return []

    def place_bid(self, tender_id, amount, from_account):
        txn = self.contract.functions.placeBid(
            int(tender_id),
            int(amount),
            Web3.to_checksum_address(from_account)
        ).build_transaction({
            "from":     self.sender,
            "gas":      300000,
        })
        return self._send_transaction(txn)

    def vote(self, tender_id, bidder_id, voter_account):
        txn = self.contract.functions.voteTender(
            int(tender_id),
            Web3.to_checksum_address(bidder_id),
            Web3.to_checksum_address(voter_account)
        ).build_transaction({
            "from":     self.sender,
            "gas":      200000,
        })
        return self._send_transaction(txn)

    def assign_winner(self, tender_id):
        txn = self.contract.functions.assignTender(
            int(tender_id)
        ).build_transaction({
            "from":     self.sender,
            "gas":      300000,
        })
        return self._send_transaction(txn)

    def has_voted(self, tender_id, voter_address):
        return self.contract.functions.hasVoted(
            int(tender_id),
            Web3.to_checksum_address(voter_address)
        ).call()

    def _get_highest_bid(self, tender_id):
        try:
            count = self.contract.functions.getBidderCount(tender_id).call()
            highest = 0
            for i in range(count):
                addr = self.contract.functions.tenderBidders(
                    tender_id, i).call()
                bid = self.contract.functions.bids(tender_id, addr).call()
                if bid[0] > highest:
                    highest = bid[0]
            return highest
        except Exception:
            return 0
