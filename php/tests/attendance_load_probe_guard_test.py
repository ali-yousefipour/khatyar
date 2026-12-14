import importlib.util
import pathlib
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

if __name__ == "__main__":
    unittest.main()
