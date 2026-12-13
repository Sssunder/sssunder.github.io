"""CPU-only integration tests with an ephemeral loopback port and temp marker."""
import contextlib
import io
import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import build_opener, ProxyHandler, Request

from app import service


class Contract(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.marker = Path(tmp.name) / "ready"
        self.server = service("127.0.0.1", 0, self.marker)
        self.addCleanup(self.server.server_close)
        self.logs = io.StringIO()
        redirect = contextlib.redirect_stdout(self.logs)
        redirect.__enter__()
        self.addCleanup(redirect.__exit__, None, None, None)
        self.runner = threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": .025})
        self.runner.start()
        self.addCleanup(self.runner.join)
        self.addCleanup(self.server.shutdown)

    def get(self, route, rid="r42"):
        req = Request(f"http://127.0.0.1:{self.server.server_port}{route}", headers={"X-Request-ID": rid})
        try:
            response = build_opener(ProxyHandler({})).open(req, timeout=3)
        except HTTPError as exc:
            response = exc
        with response:
            data = json.load(response)
            self.assertEqual(data["request_id"], response.headers["X-Request-ID"])
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            return response.status, data

    def test_live_stays_up_during_readiness_change(self):
        self.assertEqual(self.get("/live")[0], 200)
        self.assertEqual(self.get("/ready")[0], 503)
        self.marker.touch()
        self.assertEqual(self.get("/ready")[0], 200)
        self.assertEqual(self.get("/live")[0], 200)

    def test_report_and_recovery(self):
        self.assertEqual(self.get("/report")[0], 503)
        self.marker.touch()
        self.assertEqual(self.get("/report")[1]["state"], "report_ok")
        self.marker.unlink()
        self.assertEqual(self.get("/report")[0], 503)

    def test_logs_do_not_contain_query_or_unknown_path(self):
        self.assertEqual(self.get("/unused_details?private=DEMO")[0], 404)
        self.server.shutdown()
        self.server.server_close()
        log = json.loads(self.logs.getvalue())
        self.assertEqual((log["route"], log["request_id"], log["status"]), ("/unknown", "r42", 404))
        self.assertNotIn("DEMO", self.logs.getvalue())

    def test_untrusted_id_replaced(self):
        self.assertRegex(self.get("/live", "not a valid id")[1]["request_id"], "^[a-f0-9]{32}$")


if __name__ == "__main__":
    unittest.main(verbosity=2)
