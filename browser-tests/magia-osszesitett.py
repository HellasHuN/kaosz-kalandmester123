"""Run with Playwright for Python and an installed Chromium executable."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("MAGIA_URL", "http://127.0.0.1:5173/?magia")
OUTPUT = Path(os.environ.get("MAGIA_SCREENSHOTS", "docs/screenshots/magia-osszesitett"))
OUTPUT.mkdir(parents=True, exist_ok=True)


def scroll_with_touch(page, strip):
    box = strip.bounding_box()
    x, y = int(box["x"] + box["width"] - 36), int(box["y"] + 25)
    cdp = page.context.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for delta in range(20, 271, 25):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x - delta, "y": y}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def verify(browser, width, height):
    mobile = width == 390
    kind = "mobil" if mobile else "asztali"
    context = browser.new_context(viewport={"width": width, "height": height}, is_mobile=mobile, has_touch=mobile)
    page = context.new_page()
    page.set_default_timeout(7000)
    errors = []
    external = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: external.append(request.url)
            if urlparse(request.url).scheme in ("http", "https") and urlparse(request.url).netloc != urlparse(URL).netloc
            else None)
    page.route("**/*", lambda route: route.abort()
               if urlparse(route.request.url).scheme in ("http", "https")
               and urlparse(route.request.url).netloc != urlparse(URL).netloc else route.continue_())
    page.goto(URL)
    expect(page.get_by_role("heading", name="Mágia", exact=True)).to_be_visible()
    search = page.get_by_role("searchbox", name="Varázslat keresése")
    strip = page.get_by_role("navigation", name="Kódexek")
    rows = page.locator(".mw-row")
    casting = page.get_by_role("region", name="Varázslási panel")

    def shot(name):
        page.locator("img").first.evaluate("(img) => img.decode()")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=OUTPUT / f"{kind}-{name}.png", animations="disabled")

    def no_overflow():
        assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")

    def active_ep():
        return int(page.locator(".mw-resources dd").first.inner_text())

    expect(strip.get_by_role("button")).to_have_count(11)
    expect(strip.get_by_role("button", name="Összesített kódex")).to_have_attribute("aria-pressed", "true")
    expect(rows.first).to_be_visible()
    assert rows.count() > 100
    for image in rows.locator("img").all()[:6]:
        assert image.evaluate("(img) => img.decode().then(() => img.naturalWidth > 0)")
    no_overflow()
    shot("osszesitett")
    strip.screenshot(path=OUTPUT / f"{kind}-kodexvalaszto.png", animations="disabled")
    if mobile:
        scroll_with_touch(page, strip)
    else:
        strip.hover()
        page.mouse.wheel(0, 290)
    page.wait_for_function("document.querySelector('.mw-codices').scrollLeft > 0")
    expect(strip.get_by_role("button", name="Összesített kódex")).to_have_attribute("aria-pressed", "true")
    shot("kodexvalaszto-elgorgetve")
    strip.get_by_role("button", name="Skarlát").click()
    strip.evaluate("(node) => { node.scrollLeft = 0; }")
    expect(strip.get_by_role("button", name="Skarlát")).to_have_attribute("aria-pressed", "true")
    assert all("Skarlát" in row for row in rows.all_inner_texts())
    shot("skarlat")

    page.get_by_role("button", name="Ismert", exact=False).filter(has_text="Ismert ★").click()
    assert all("Elsajátításra vár" not in row for row in rows.all_inner_texts())
    search.fill("tuzgolyo")
    expect(rows).to_have_count(1)
    rows.first.click()
    expect(page.get_by_role("heading", name="Tűzgolyó")).to_be_visible()
    for section in ("Dobás és sikeresély", "Komponensek", "Feltételek", "Hatás", "Részletes leírás"):
        expect(page.get_by_text(section, exact=True)).to_be_visible()
    page.get_by_text("Komponensek", exact=True).click()
    expect(page.get_by_text("tűzgőte pikkelye", exact=False)).to_be_visible()
    no_overflow()
    shot("adatlap")
    page.get_by_role("button", name="Varázslás", exact=False).click()
    expect(casting).to_be_visible()
    casting.get_by_label("Befektetett Ep").fill("31")
    casting.get_by_role("checkbox").check()
    expect(casting.get_by_role("button", name="Automatikus k100")).to_be_disabled()
    casting.get_by_label("Befektetett Ep").fill("30")
    expect(casting.get_by_role("button", name="Automatikus k100")).to_be_enabled()
    casting.get_by_label("Kézi k100").fill("1")
    casting.scroll_into_view_if_needed()
    shot("varazslasi-panel")
    casting.get_by_role("button", name="Kézi dobás rögzítése").click()
    expect(casting.get_by_role("status")).to_contain_text("Sikeres varázslás")
    assert active_ep() == 70
    expect(casting.get_by_role("button", name="Kézi dobás rögzítése")).to_be_disabled()
    shot("siker")
    casting.get_by_role("button", name="Új próba").click()
    page.evaluate("Math.random = () => .98")
    casting.get_by_role("button", name="Automatikus k100").click()
    expect(casting.get_by_role("status")).to_contain_text("Sikertelen varázslás")
    assert active_ep() == 40
    no_overflow()
    shot("kudarc")

    page.get_by_role("navigation", name="Karakterlap").get_by_role("link", name="Felszerelés").click()
    expect(page.get_by_role("heading", name="Felszerelés", level=1)).to_be_visible()
    page.get_by_role("navigation", name="Karakterlap").get_by_role("link", name="Mágia").click()
    expect(page.get_by_role("heading", name="Mágia", exact=True)).to_be_visible()
    assert active_ep() == 40
    strip.get_by_role("button", name="Azúr").click()
    page.get_by_role("button", name="Ismert ★", exact=True).click()
    expect(rows).to_have_count(0)
    page.get_by_role("button", name="Mind", exact=True).click()
    search.fill("vizpermet")
    rows.first.click()
    expect(page.get_by_text("Elsajátítás szükséges", exact=True)).to_be_visible()
    expect(page.get_by_role("button", name="Varázslás", exact=False)).to_have_count(0)
    page.get_by_role("button", name="Szűrő").click()
    page.get_by_label("Varázslattípus").select_option("speciális")
    expect(rows).to_have_count(1)
    page.get_by_label("Mágiaút").select_option("sacred")
    expect(rows).to_have_count(0)
    strip.get_by_role("button", name="Skarlát").click()
    search.fill("langhivas")
    rows.first.click()
    page.get_by_role("button", name="Varázslás", exact=False).click()
    casting.get_by_role("checkbox").check()
    casting.get_by_role("button", name="Kikérés rögzítése").click()
    assert active_ep() == 40
    assert page.locator(".mw-resources dd").last.inner_text() == "39"
    page.evaluate("Math.random = () => 0")
    casting.get_by_role("button", name="Automatikus k100").click()
    expect(casting.get_by_role("status")).to_contain_text("Sikeres varázslás")
    assert active_ep() == 39

    page.get_by_label("Mágiaút").select_option("academic")
    rows.first.click()
    page.get_by_role("button", name="Varázslás", exact=False).click()
    casting.get_by_role("checkbox").check()
    casting.get_by_label("Kézi k100").fill("100")
    casting.get_by_role("button", name="Kézi dobás rögzítése").click()
    expect(casting.get_by_role("status")).to_contain_text("KM elbírálására vár")
    assert active_ep() == 39
    page.locator(".mw-history summary").click()
    expect(page.get_by_role("button", name="KM elbírálás rögzítése")).to_have_count(0)
    page.get_by_text("Helyi tesztbeállítások", exact=True).click()
    page.get_by_role("checkbox", name="KM-szerep a helyi tesztben").check()
    page.get_by_label("KM Ep-veszteség").fill("2")
    page.get_by_label("Következmény").fill("A láng kialudt.")
    page.get_by_role("button", name="KM elbírálás rögzítése").click()
    assert active_ep() == 37
    page.reload()
    expect(page.get_by_role("heading", name="Mágia", exact=True)).to_be_visible()
    assert active_ep() == 37
    expect(strip.get_by_role("button", name="Összesített kódex")).to_have_attribute("aria-pressed", "true")
    no_overflow()
    assert not errors, errors
    assert not external, external
    context.close()
    print(f"{width} × {height}: passed", flush=True)


def verify_missing_catalog(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)

    def remove_demo_module(route):
        response = route.fetch()
        source = response.text()
        predicate = "codexOrder.includes(spell.codex)"
        assert predicate in source
        route.fulfill(response=response, body=source.replace(predicate,
                      predicate + ' && spell.codex !== "Arany"', 1))

    page.route("**/src/magic/workshop.js*", remove_demo_module)
    page.goto(URL)
    page.get_by_role("navigation", name="Kódexek").get_by_role("button", name="Arany").click()
    expect(page.get_by_text("A kódexhez még nincs ellenőrzött adatmodul.")).to_be_visible()
    expect(page.locator(".mw-row")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    page.close()
    print("Missing catalog fallback: passed", flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
                                        args=["--no-sandbox"])
    if os.environ.get("MAGIA_TEST_MISSING") == "1":
        verify_missing_catalog(browser)
    else:
        verify(browser, 390, 844)
        verify(browser, 1440, 900)
    browser.close()
