import importlib.util
import pathlib
import json
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import unittest
import urllib.error
import urllib.request

spec = importlib.util.spec_from_file_location("probe", pathlib.Path(__file__).resolve().parents[1] / "tools" / "attendance_load_probe.py")
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)

class ProbeGuardTest(unittest.TestCase):
    def test_production_domains(self):
        for host in ("khat-yar.ir", "www.khat-yar.ir", "KHAT-YAR.IR.", "khatyar.ir", "app.yousefipour.ir"):
            with self.subTest(host=host), self.assertRaises(ValueError):
                probe.validate_staging_url("https://" + host, host)
    def test_isolated_origin(self):
        self.assertEqual(probe.validate_staging_url("http://127.0.0.1:8000/"), "http://127.0.0.1:8000")
        self.assertEqual(probe.validate_staging_url("https://staging.example.com", "staging.example.com"), "https://staging.example.com")
        for url in ("http://staging.example.com", "https://user:secret@staging.example.com", "https://staging.example.com/api", "https://staging.example.com?x=1"):
            with self.subTest(url=url), self.assertRaises(ValueError):
                probe.validate_staging_url(url, "staging.example.com")
    def test_no_redirect(self):
        handler = probe.NoRedirect()
        request = urllib.request.Request("https://staging.example.com", headers={"Authorization":"Bearer fixture"})
        self.assertIsNone(handler.redirect_request(request, None, 302, "Found", {}, "https://khat-yar.ir"))

    def test_local_concurrency_acceptance_and_redirect_failure(self):
        class Handler(BaseHTTPRequestHandler):
            mode = 200
            def log_message(self, *args):
                pass
            def do_GET(self):
                self.send_response(self.mode)
                if self.mode == 302:
                    self.send_header("Location", "https://khat-yar.ir/api/health")
                self.end_headers()
                self.wfile.write(b'{}')
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            for status in (200, 503, 302):
                Handler.mode = status
                run = subprocess.run([sys.executable, probe.__file__, "--url", "http://127.0.0.1:"+str(server.server_port), "--users", "5", "--max-p95-ms", "5000"], capture_output=True, text=True, timeout=20)
                report = json.loads(run.stdout)
                self.assertEqual(report["status_counts"], {str(status): 5})
                self.assertEqual(report["passed"], status == 200)
                self.assertEqual(run.returncode, 0 if status == 200 else 1)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)

if __name__ == "__main__":
    unittest.main()
