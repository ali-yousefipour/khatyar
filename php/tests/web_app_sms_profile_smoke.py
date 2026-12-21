"""Offline Playwright smoke test. Run from repository root with Chromium installed."""

import os, re
from playwright.sync_api import sync_playwright
from pathlib import Path

web = Path("php/app")
p = sync_playwright().start()
b = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
t = b.new_page(viewport={"width": 390, "height": 820}, service_workers="block")
t.set_default_timeout(3500)
errors = []
t.on("pageerror", lambda e: errors.append(str(e)))
t.on("dialog", lambda d: d.accept())
profile = dict(
    id=42,
    first_name="Test",
    email="user@example.com",
    mobile="09121234567",
    profile_edit_allowed=True,
    role_id=5,
    marital_status="مجرد",
)
fields = [
    dict(
        binding="system", key=k, label=k, type=k if k in ["email", "mobile"] else "text"
    )
    for k in ["email", "mobile", "address"]
]
fields += [
    dict(
        binding="custom",
        key="cf_3",
        custom_field_id=3,
        label="<b>3</b>",
        type="text",
        rules=[dict(action="hide", when=dict(field="address", op="empty"))],
    ),
    dict(binding="custom", key="cf_4", custom_field_id=4, label="locked", type="text"),
]
extra = [
    dict(id=3, user_editable=True, value="abcd"),
    dict(id=4, user_editable=False, value="unchanged"),
]
routes = re.findall(
    r"\['(\w+)',",
    Path("mobile/App.js").read_text().split("const screens=[")[1].split("];return")[0],
)
saved = []
sent = []
conflict = False
item = dict(
    operation_id=52,
    ok=True,
    total=51,
    queued=51,
    sent=0,
    failed=0,
    unknown=0,
    cancelled=0,
    invalid=0,
    pending=51,
    attempted=0,
    body="test",
)


def handler(r):
    path = r.request.url.split("test")[-1].split("?")[0]
    if path == "/app":
        return r.fulfill(
            content_type="text/html",
            body=(web / "app.html")
            .read_text()
            .replace(
                "</body>",
                "".join(
                    re.findall(
                        r'<script src="assets/[^>]+></script>',
                        (web / "app-shell.php").read_text(),
                    )
                )
                + "</body>",
            ),
        )
    if path.startswith("/assets/") and (web / path[1:]).is_file():
        return r.fulfill(path=str(web / path[1:]))
    if not path.startswith("/api/"):
        return r.abort()
    path = path[4:]
    result = {
        "/me/full-profile": profile,
        "/my/custom-fields": extra,
        "/my/user-profile-form": dict(
            schema=dict(sections=[dict(fields=fields)]),
            version=3,
            profile_edit_allowed=True,
        ),
        "/my/app-items": dict(items=routes),
        "/sms/config": dict(templates=[]),
        "/sms/web/lines": [dict(id=7, code="700", destination="فرودگاه")],
        "/sms/web/drivers": [dict(id=i, mobile="0912%07d" % i) for i in range(1, 52)],
        "/sms/web/operations": dict(items=[item]),
        "/sms/web/operations/52/detail": dict(item, mobiles=["09120000001"]),
    }.get(path, {})
    if path == "/me/complete-profile":
        v = r.request.post_data_json
        saved.append(v)
        if conflict:
            return r.fulfill(status=409, json={"error": "stale"})
        for k, x in v["values"].items():
            if k == "cf_3":
                extra[0]["value"] = x
            else:
                profile[k] = x
        result = dict(ok=True, version=3, saved_fields=len(v["values"]))
    if path == "/my/sms-log":
        result = [dict(to_mobile="09120000001", body="fixture", delivery_code=1)]
    if path == "/sms/web/send":
        sent.append(r.request.post_data_json)
        result = item
    if path == "/sms/web/operations/52/process":
        result = dict(item, queued=0, sent=50, unknown=1)
    if path == "/sms/web/operations/52/cancel":
        result = dict(item, queued=0, cancelled=51)
    return r.fulfill(json=result)


t.route("**/*", handler)
t.add_init_script(
    """localStorage.setItem('token','fixture');localStorage.setItem('user',JSON.stringify({id:42,name:'Tester',can_send_sms:true}));"""
)
t.goto("https://example.test/app")
t.wait_for_timeout(300)
assert t.evaluate(
    "screens.sms===appSms && screens.editprofile===editMyProfile && screens.mysms===mySmsHistory && !!window.KhatyarWebFeatures"
)
print(
    t.evaluate(
        """rs=>{let result={};for(let k of rs){let v=screens[routeAlias[k]||k.toLowerCase()];let g=!v?'absent':v.isPlaceholder?'placeholder':'handler';(result[g]||=[]).push(k)}return Object.entries(result).map(([k,v])=>[k,v.length,v.join(', ')])}""",
        routes,
    )
)
t.evaluate("nav('Profile')")
t.get_by_text("ویرایش اطلاعات من", exact=True).first.click()
f = t.locator("#myProfileForm")
f.wait_for()
assert (
    f.locator("[name=cf_4]").is_disabled() and not f.locator("[name=cf_3]").is_visible()
)
assert not f.locator("label b").count()
f.locator("[name=address]").fill("تست")
f.locator("[name=cf_3]").fill("new")
f.locator("[name=mobile]").fill("۰۹۱۲۱۲۳۴۵۶۸")
conflict = True
f.locator("button").click()
t.get_by_text("stale").wait_for()
assert f.locator("[name=address]").input_value() == "تست"
conflict = False
f.locator("button").click()
t.wait_for_function("current==='profile'")
assert saved[-1] == {
    "form_version": 3,
    "values": {"address": "تست", "cf_3": "new", "mobile": "09121234568"},
}, saved
profile["profile_edit_allowed"] = False
t.evaluate("nav('EditProfile')")
f.wait_for()
t.wait_for_timeout(100)
assert f.locator("[name=email]").is_disabled()
print("profile OK")
t.evaluate("nav('Sms')")
t.fill("#sms-query", "۷۰۰ فرودگاه")
t.check("#sms-lines input")
t.fill("#sms-msg", "test")
t.click("#sms-send")
t.wait_for_selector("#sms-progress[open]")
assert len(sent) == 1 and len(sent[0]["driver_ids"]) == 51
t.wait_for_function("document.querySelector('#sms-bar').value===100", timeout=9000)
assert "نامشخص 1" in t.inner_text("#sms-details")
t.click("#sms-progress button")
t.get_by_text("ویرایش", exact=True).click()
t.wait_for_function("document.querySelector('#sms-msg').value==='test'")
assert t.input_value("#sms-msg") == "test"
t.evaluate("nav('MySms')")
t.locator("details summary").wait_for()
assert "تحویل‌شده" in t.inner_text("details summary")
print("sms OK", errors)
assert not errors
b.close()
