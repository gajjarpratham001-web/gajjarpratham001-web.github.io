"""Run against an API-backed build or the static site. Optional screenshot path."""

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

url = sys.argv[1]
captures = Path(sys.argv[2]) if len(sys.argv) > 2 else None
with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/usr/bin/chromium"
        if Path("/usr/bin/chromium").exists()
        else None,
        args=["--no-sandbox"],
    )
    page = browser.new_page(viewport=dict(width=1440, height=1060))
    errors = []
    page.on("pageerror", lambda err: errors.append(err.stack or str(err)))
    page.goto(url)
    page.set_default_timeout(9000)
    page.locator("h1").wait_for()
    links = page.locator("nav a").evaluate_all("els=>els.map(e=>[e.hash,e.title])")
    assert len(links) == 15

    def snap(name):
        if captures:
            page.wait_for_timeout(500)
            page.screenshot(path=captures / (name + ".png"))

    for size in [1440, 390]:
        page.set_viewport_size(dict(width=size, height=1060 if size > 400 else 844))
        for link, title in links:
            page.goto(url + link)
            page.get_by_role("heading", name=title, exact=True).first.wait_for()
            if link in [
                "#overview",
                "#demand",
                "#peaks",
                "#cycles",
                "#forecast",
                "#simulator",
                "#models",
            ]:
                page.locator(".js-plotly-plot").first.wait_for()
            if link in ["#map", "#network", "#redistribution"]:
                page.locator(".leaflet-marker-icon").first.wait_for()
            if size > 400 and link in [
                "#overview",
                "#forecast",
                "#peaks",
                "#redistribution",
                "#map",
            ]:
                snap(link[1:])
            if link == "#overview":
                if size < 400:
                    snap("mobile")
                    page.get_by_label("Open menu").click()
                    page.get_by_label("Close menu").click()
                page.get_by_label("Date range").select_option("Last 7 days")
                page.get_by_role("button", name="Weekly").click()
                with page.expect_download() as dl:
                    page.get_by_role("button", name="Export CSV").click()
                assert len(dl.value.path().read_text().splitlines()) == 8
                page.get_by_label("Date range").select_option("Custom")
                page.get_by_label("Start date", exact=True).fill("2026-12-27")
                page.get_by_text("Choose matching", exact=False).wait_for()
            if link == "#map":
                page.get_by_label("Search locations").fill("Brixton Underground")
                page.locator(".pin").first.click()
                page.locator(".leaflet-popup-content").wait_for()
                page.get_by_label("Search locations").fill("xyzunavailable")
                page.get_by_text("No matching", exact=False).wait_for()
                page.get_by_label("Search locations").fill("")
                page.get_by_label("Map layer").select_option("Entry intensity")
            if link == "#demand":
                page.get_by_label("Search stations").fill("waterloo")
                page.get_by_label("Mode", exact=True).select_option("Tube")
            if link == "#forecast":
                page.get_by_label("Forecast series").select_option("Cycles")
                page.get_by_text("Ridge", exact=True).first.wait_for()
            if link == "#redistribution":
                assert "341" in page.locator(".kpis").inner_text()
                page.get_by_label("Transfer limit").press("Home")
                assert page.get_by_role("button", name="Export CSV").is_disabled()
            if link == "#simulator":
                page.get_by_role("button", name="Reset scenario").click()
                assert "0 extra units" in page.locator(".note").inner_text()
            if link == "#reports":
                with page.expect_download() as dl:
                    page.get_by_text("Parquet", exact=True).first.click()
                assert dl.value.path().read_bytes().startswith(b"PAR1")
            if link == "#models":
                page.get_by_role("button", name="Validation").click()
                page.get_by_label("Toggle theme").click()
                page.wait_for_timeout(250)
                if size > 400:
                    snap("dark")
                page.get_by_label("Toggle theme").click()
            assert page.evaluate(
                "document.documentElement.scrollWidth<=innerWidth+1"
            ), (link, size)
            print(link, size, "OK", flush=True)
            assert not errors, errors
    browser.close()
