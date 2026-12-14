"""Validate the reviewed OAS baseline, actual PHP response builders and compatibility.
Only the enumerated operations are covered; this is not a full runtime inventory.
"""
import argparse
import json
import pathlib
import re
import subprocess
from openapi_spec_validator import validate
from jsonschema import Draft202012Validator

ROOT = pathlib.Path(__file__).resolve().parents[2]
SPEC = ROOT / "docs/openapi/khatyar-v1.json"
doc = json.loads(SPEC.read_text(encoding="utf-8"))
validate(doc)
router = (ROOT / "php/app/index.php").read_text(encoding="utf-8")
routes = (ROOT / "php/lib/routes.php").read_text(encoding="utf-8")
source = router + "\n" + routes
registered = set(re.findall(r"""route\(\s*['"]([A-Z]+)['"]\s*,\s*['"](/api/[^'"]+)['"]""", source))
for path in ("/api/health", "/api/live"):
    assert path in router
    registered.add(("GET", path))
for path, methods in doc["paths"].items():
    for method, operation in methods.items():
        assert (method.upper(), path) in registered, (method, path, "missing route")
        assert "200" in operation["responses"], (method, path, "missing success schema")
        assert "application/json" in operation["responses"]["200"]["content"]
        assert operation["responses"]["200"]["content"]["application/json"]["schema"].get("$ref")

def validate_schema(name, data):
    # Resolve the same local component references as the OpenAPI document.
    Draft202012Validator({"$ref": "#/components/schemas/" + name,
                          "components": doc["components"]}).validate(data)

fixture = json.loads(subprocess.check_output(
    ["php", str(ROOT / "php/tests/openapi_contract_fixture.php")], text=True))
validate_schema("Bootstrap", fixture["bootstrap_full"])
validate_schema("Bootstrap", fixture["bootstrap_partial"])
assert "unavailable" not in fixture["bootstrap_full"]
assert fixture["bootstrap_partial"]["complete"] is False
assert fixture["bootstrap_partial"]["unavailable"] == {"profile": "temporary_unavailable"}
for error in fixture["errors"]:
    validate_schema("Error", error)
    assert not error["retryable"], "Write retry advice must be conservative"
# Reviewed wire examples for ordinary and reconciled attendance receipts.
validate_schema("CheckinReply", {"ok": True, "id": 17, "check_in": "2026-12-14 08:00:00"})
validate_schema("CheckoutReply", {"ok": True, "attendance_id": 17,
                                  "check_out": "2026-12-14 16:00:00", "already_closed": True})
# Ensure known consumers continue to accept error correlation metadata.
mobile = (ROOT / "mobile/src/api.js").read_text(encoding="utf-8")
for key in ("error_code", "request_id", "retryable"):
    assert key in mobile, f"Android decoder no longer handles {key}"

# Conservative compatibility gate for the reviewed baseline: existing
# operations/fields/types/required arrays/security/statuses must be preserved.
# Additive paths, operations, response statuses and optional fields are allowed.
# Intentional breaking changes require a separately versioned contract.
def preserve(old, new, path=()):
    if isinstance(old, dict):
        assert isinstance(new, dict), (path, "type changed")
        for key, value in old.items():
            if key in ("description", "summary", "example", "examples", "title"):
                continue
            assert key in new, (path + (key,), "removed")
            preserve(value, new[key], path + (key,))
        additive_maps = {"paths", "schemas", "properties", "responses", "securitySchemes"}
        is_path_item = len(path) == 2 and path[0] == "paths"
        for key in new.keys() - old.keys():
            if key in ("description", "summary", "example", "examples", "title"):
                continue
            assert (path and path[-1] in additive_maps) or is_path_item, (
                path + (key,), "new constraint or unreviewed contract change")
    else:
        assert old == new, (path, "existing contract changed")

parser = argparse.ArgumentParser()
parser.add_argument("--baseline", type=pathlib.Path)
args = parser.parse_args()
if args.baseline:
    baseline = json.loads(args.baseline.read_text(encoding="utf-8"))
    for field in ("paths", "security", "components"):
        preserve(baseline[field], doc[field], (field,))
print(f"PASS OpenAPI 3.1: {sum(len(v) for v in doc['paths'].values())} reviewed operations; PHP fixture schemas and compatibility gate")
