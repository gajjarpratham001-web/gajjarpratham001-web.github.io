"""Run against local HTTP server or a deployed Pages release."""

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5260/"
Path("screenshots").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    errors = []
    for w in [1440, 390]:
        tab = b.new_page(viewport={"width": w, "height": 960})
        tab.on("pageerror", lambda e: errors.append(e.stack))
        tab.on(
            "console",
            lambda msg: errors.append(msg.text) if msg.type == "error" else None,
        )
        tab.goto(url)
        tab.wait_for_selector("h1", timeout=50000)
        links = tab.locator("nav a").evaluate_all("els=>els.map(el=>el.hash)")
        assert len(links) == 16
        for link in links:
            tab.evaluate("hash=>location.hash=hash", link)
            tab.wait_for_function(
                'hash=>document.querySelector("nav a[aria-current]").hash===hash',
                arg=link,
            )
            tab.wait_for_timeout(250)
            print(w, link, tab.locator("h1").inner_text(), errors, flush=True)
            if tab.evaluate("document.documentElement.scrollWidth>innerWidth"):
                errors.append((w, link, "overflow"))
            if link in [
                "#overview",
                "#forecast",
                "#plan",
                "#map",
                "#waits",
                "#models",
            ] and (w > 400 or link == "#overview"):
                tab.screenshot(
                    path="screenshots/"
                    + link[1:]
                    + ("" if w > 400 else "-mobile")
                    + ".png"
                )
            if link == "#overview":
                tab.select_option("[data-key=region]", "London")
                with tab.expect_download() as d:
                    tab.click('[data-file="0"]')
                assert "London" in d.value.path().read_text()
                tab.select_option("[data-key=region]", "England")
            if link == "#plan":
                assert tab.evaluate("simulate().every(r=>r.latestObserved>0)")
                assert tab.evaluate(
                    "simulate().every((r,i)=>Math.abs(r.remaining-D.example[i].remaining)<0.01)"
                )
                tab.locator("[data-key=budget]").press("End")
                assert tab.evaluate("S.budget") == 15000
                tab.click("#reset")
            if link == "#map":
                for measure in ["predicted", "flagged", "occupancy", "performance"]:
                    tab.select_option("[data-key=category]", measure)
                tab.select_option("[data-key=mapRegion]", "London")
                tab.fill("#find input", "Barts")
                tab.click("#find button:first-of-type")
                assert tab.locator(".leaflet-interactive").count() > 0
            if link == "#trusts":
                tab.select_option("[data-key=provider]", "R1K")
                tab.locator(".pager button").nth(1).click()
            if link == "#reports" and "complete" in sys.argv:
                for a in tab.locator("a[download]").all():
                    with tab.expect_download() as d:
                        a.click()
                    assert d.value.path().stat().st_size > 5000
        tab.close()
    assert not errors, errors
