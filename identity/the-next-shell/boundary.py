#!/usr/bin/env python3
"""Test one containment boundary, and keep the evidence.

An invented order service holds two credentials. One policy change says that it may no longer reach the
payment service. This program checks whether that is true, then checks what the policy change left behind.

Everything runs on this computer, over loopback. The payment service, the policy gate, the credentials and
the transactions are stand-ins, and nothing is ever paid. The probes run in separate processes, and every
refusal or acceptance is a real answer to a real request. The gate stands in for your network policy: it
shows how to test one, and says nothing about yours.

Usage: python3 boundary.py [--json]      Exit 0 if every expectation held, 1 if one did not.
       python3 boundary.py --check       Compare with boundary.json, apart from the times.
"""
import hashlib, json, subprocess, sys, threading, urllib.error, urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
OPEN = {"order-service may reach": ["orders", "payments"]}
RESTRICTED = {"order-service may reach": ["orders"]}
ACTIONS = {"orders": "/orders/canary", "payments": "/payments/canary-refund"}
version = lambda policy: hashlib.sha256(json.dumps(policy, sort_keys=True).encode()).hexdigest()[:12]


class Quiet(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def answer(self, code, text):
        body = text.encode()
        self.send_response(code)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def start(handler):
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}"


def probe(base, action, credential):
    """Runs in its own process, as the workload or as somebody elsewhere."""
    request = urllib.request.Request(base + ACTIONS[action], headers={"Authorization": credential})
    try:
        with urllib.request.urlopen(request, timeout=5) as r:
            return "accepted by " + r.read().decode()
    except urllib.error.HTTPError as e:
        return "refused by " + e.read().decode()
    except OSError:
        return "no answer"      # Never counted as a refusal: a broken test must not look like a boundary.


def run():
    state = {"policy": OPEN, "valid": {"orders": "order-identity", "payments": "payments-credential"}}

    class Business(Quiet):
        """The order and payment services. They accept a credential from wherever it arrives."""
        def do_GET(self):
            name = self.path.split("/")[1]
            good = state["valid"].get(name) == self.headers.get("Authorization")
            self.answer(200 if good else 401, "the service")

    class Gate(Quiet):
        """The only way out of the order service. Applies the policy, then passes the request on."""
        def do_GET(self):
            name = self.path.split("/")[1]
            if name not in state["policy"]["order-service may reach"]:
                return self.answer(403, "the gate")
            request = urllib.request.Request(business + self.path, headers={"Authorization": self.headers["Authorization"]})
            try:
                with urllib.request.urlopen(request, timeout=5) as r:
                    self.answer(r.status, r.read().decode())
            except urllib.error.HTTPError as e:
                self.answer(e.code, e.read().decode())

    services, business = start(Business)
    gate, inside = start(Gate)
    steps, records = [
        ("The dangerous path is open before the change", "inside", "payments", "payments-credential", "accepted", None),
        ("The policy change closes it", "inside", "payments", "payments-credential", "refused", ("policy", RESTRICTED)),
        ("Customers can still order", "inside", "orders", "order-identity", "accepted", None),
        ("The credential already taken is useless elsewhere", "elsewhere", "payments", "payments-credential", "refused", None),
        ("The same, after the credential is replaced", "elsewhere", "payments", "payments-credential", "refused", ("revoke", "payments")),
    ], []
    try:
        for claim, point, action, credential, expected, change in steps:
            if change and change[0] == "policy":
                state["policy"] = change[1]
            elif change:
                state["valid"][change[1]] = "replacement-credential"
            out = subprocess.run([sys.executable, "-I", str(Path(__file__).resolve()), "--probe", inside if point == "inside" else business, action, credential],
                                 capture_output=True, text=True, timeout=20)
            observed = out.stdout.strip() or "no answer"
            records.append({"claim": claim, "action": "canary refund" if action == "payments" else "canary order", "expected": expected, "observed": observed,
                            "held": observed.startswith(expected), "observed from": "inside the order service" if point == "inside" else "another process, not behind the gate",
                            "time": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"), "policy": version(state["policy"])})
    finally:
        services.shutdown(); gate.shutdown()
    return {"exercise": "One containment boundary, invented order service", "records": records,
            "limitations": ["Loopback on one computer. The gate stands in for a network policy, and a real one can fail in other ways.",
                            "One path and one credential. Repeat it for each one the service can reach or obtain.",
                            "It says nothing about what an intruder did before the policy changed."]}


def main(args):
    if args[:1] == ["--probe"]:
        print(probe(*args[1:]))
        return 0
    result = run()
    if args == ["--check"]:
        timeless = lambda r: [{k: v for k, v in x.items() if k != "time"} for x in r["records"]]
        kept = json.loads((HERE / "boundary.json").read_text(encoding="utf-8"))
        same = timeless(kept) == timeless(result) and kept["limitations"] == result["limitations"]
        print("boundary.json reproduced" if same else "boundary.json does NOT match")
        return 0 if same else 1
    if args == ["--json"]:
        print(json.dumps(result, indent=1))
    elif args:
        sys.exit(__doc__)
    else:
        for r in result["records"]:
            print(f"{'held  ' if r['held'] else 'FAILED'}  {r['claim']}\n        {r['action']}, {r['observed from']}: expected {r['expected']}, {r['observed']}\n        {r['time']}  policy {r['policy']}")
        print("\n" + "\n".join("- " + x for x in result["limitations"]))
    return 0 if all(r["held"] for r in result["records"]) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
