"""Run with Playwright for Python and Chromium, against the Vite dev or preview URL."""
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = os.getenv("KIGYOKO_URL", "http://127.0.0.1:4173/kigyoko.html")
CHROMIUM = os.getenv("CHROMIUM_PATH", "/usr/bin/chromium")
OUTPUT = ROOT / "docs" / "screenshots"
STORAGE = "kaosz.kigyoko.v1"
COSTS = [10, 25, 30, 20, 35, 15, 15, 15, 20, 50, 15, 10, 25, 30, 30, 5, 20, 15, 3]


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def formula(page, name):
    return page.locator(".spell-item").filter(has=page.get_by_text(name, exact=True))


def start(page, command=None, physical=20):
    button(page, "Elvarázsol").click()
    panel = page.get_by_role("dialog")
    panel.get_by_label("A komponensek és a használati feltételek teljesülnek").check()
    if command:
        panel.get_by_label("Parancs", exact=True).fill(command)
    if physical is not None:
        panel.get_by_label("Dobás módja").select_option("manual")
        panel.get_by_label("Fizikai dobás eredménye").fill(str(physical))
    return panel


def cast(panel):
    button(panel, "Varázslás indítása").click()
    button(panel, "Elbírálás").click()


def resource(page, label):
    return int(page.locator(".resources div").filter(
        has=page.get_by_text(label, exact=True)
    ).locator("dd").inner_text())


def screenshot(page, filename, scroll_y=None):
    if scroll_y is not None:
        page.evaluate("(y) => window.scrollTo(0, y)", scroll_y)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=OUTPUT / filename)


def visuals(browser, size, width, height):
    context = browser.new_context(viewport={"width": width, "height": height})
    page = context.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(URL).netloc else route.abort())
    page.goto(URL, wait_until="networkidle")
    assert page.locator(".spell-item").count() == 19
    assert page.locator(".spell-item img").evaluate_all("(images) => images.every(i => i.complete && i.naturalWidth > 0)")
    screenshot(page, f"{size}-01-full.png", 0)
    search = page.get_by_role("textbox", name="Keresés a varázslatok között")
    search.fill("tudat")
    assert page.locator(".spell-item").count() == 2
    search.clear()
    page.get_by_label("Varázslat típusa").select_option("önmagára ható")
    assert page.locator(".spell-item").count() == 3
    page.get_by_label("Varázslat típusa").select_option("")
    page.get_by_label("Elsajátított", exact=True).check()
    assert page.locator(".spell-item").count() == 10
    page.get_by_label("Elsajátított", exact=True).uncheck()
    page.locator(".catalog").evaluate("node => node.scrollIntoView()")
    screenshot(page, f"{size}-02-list.png")
    formula(page, "Parancsvarázs").click()
    page.locator("#spell-detail").evaluate("node => node.scrollIntoView()")
    screenshot(page, f"{size}-03-detail.png")
    panel = start(page, "Állj meg")
    panel.get_by_label("Erő fokozása").select_option("2")
    assert panel.locator(".quote").get_by_text("30 Ep", exact=True).is_visible()
    panel.get_by_text("Célpontok és mágikus ellenállás", exact=True).click()
    panel.get_by_label("Név", exact=True).fill("Őrszem")
    panel.get_by_label("Elbírálás").select_option("shield")
    panel.get_by_label("Aktuális esszenciapajzs").fill("40")
    panel.get_by_label("Ellenállás dobása").fill("20")
    panel.get_by_text("Célpontok és mágikus ellenállás", exact=True).click()
    panel.evaluate("node => node.scrollTop = 0")
    assert panel.bounding_box()["y"] >= 0
    screenshot(page, f"{size}-04-casting.png")
    cast(panel)
    result = page.get_by_role("region", name="Varázslási eredmény")
    assert result.get_by_text("Sikeres varázslás!").is_visible()
    assert result.get_by_text(re.compile(r"A célpont ellenállt.*16")).is_visible()
    assert resource(page, "Aktív Ep") == 90, resource(page, "Aktív Ep")
    result.evaluate("node => node.scrollIntoView({block:'center'})")
    screenshot(page, f"{size}-05-success.png")
    button(page, "Mentés").click()
    panel = start(page, "Állj meg", 99)
    panel.get_by_label("Erő fokozása").select_option("2")
    cast(panel)
    assert result.get_by_text("Sikertelen varázslás!").is_visible()
    assert resource(page, "Aktív Ep") == 60
    result.evaluate("node => node.scrollIntoView({block:'center'})")
    screenshot(page, f"{size}-06-failure.png")
    button(page, "Varázskönyv").click()
    assert page.get_by_text("Varázslási napló · 2").is_visible()
    screenshot(page, f"{size}-07-grimoire.png", 0)
    button(page, "KM-panel").click()
    page.get_by_label("Helyi KM-mód").check()
    screenshot(page, f"{size}-08-km.png", 0)
    page.get_by_role("combobox", name=re.compile("^Varázslás")).select_option(index=1)
    page.get_by_label("Elbírálás és következmény").fill("Próba felülbírálva")
    button(page, "Felülbírálás rögzítése").click()
    assert resource(page, "Aktív Ep") == 60
    button(page, "Varázskönyv").click()
    assert page.get_by_text(re.compile("Próba felülbírálva")).is_visible()
    button(page, "Visszatöltés").click()
    assert resource(page, "Aktív Ep") == 90, resource(page, "Aktív Ep")
    page.reload(wait_until="networkidle")
    assert resource(page, "Aktív Ep") == 90, resource(page, "Aktív Ep")
    assert not errors, errors
    context.close()
    print(f"{size}: keresés, szűrés, ellenállás, kudarc, KM, mentés és 8 PNG rendben")


def formula_coverage(browser):
    context = browser.new_context()
    page = context.new_page()
    page.set_default_timeout(6000)
    page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(URL).netloc else route.abort())
    page.goto(URL, wait_until="networkidle")
    names = page.locator(".spell-item strong").all_inner_texts()
    assert len(names) == len(COSTS)
    for index, (name, ep) in enumerate(zip(names, COSTS)):
        page.evaluate("""key => {
          const saved = JSON.parse(localStorage.getItem(key));
          saved.state.ep = 120;
          saved.state.prayers = [];
          saved.state.log = [];
          localStorage.setItem(key, JSON.stringify(saved));
        }""", STORAGE)
        page.reload(wait_until="networkidle")
        page.locator(".spell-item").nth(index).click()
        assert page.locator(".detail h2").inner_text() == name
        assert page.locator(".detail .stats div").count() == 9
        page.get_by_label("Mágiaforma").select_option("sacred")
        command = "Állj meg" if name in ["Parancsvarázs", "Parancsoló szem"] else None
        panel = start(page, command, 20)
        assert panel.locator(".quote").get_by_text(f"{ep} Ep", exact=True).is_visible()
        button(panel, "Ima rögzítése").click()
        assert resource(page, "Aktív Ep") == 120
        assert resource(page, "Szabad Ep") == 120 - ep
        cast(panel)
        assert resource(page, "Aktív Ep") == 120 - ep
        assert resource(page, "Szabad Ep") == 120 - ep
        assert page.locator(".latest").get_by_text(name, exact=True).is_visible()
        print(f"{name}: adatlap, {ep} Ep, ima, létrehozás és napló rendben")
    context.close()


def branches(browser):
    page = browser.new_page()
    page.set_default_timeout(6000)
    page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(URL).netloc else route.abort())
    page.goto(URL, wait_until="networkidle")
    formula(page, "Körkörös Látás").click()
    panel = start(page, physical="00")
    cast(panel)
    assert page.get_by_text("Fatális rontás!").is_visible()
    assert page.get_by_text(re.compile("Sorsdobás szükséges")).is_visible()
    panel = start(page, physical=1)
    cast(panel)
    assert page.get_by_text("Abszolút siker!").is_visible()
    panel = start(page, physical=None)
    button(panel, "Varázslás indítása").click()
    button(panel, "Megszakítom").click()
    assert page.get_by_text("Megszakított varázslás").is_visible()
    assert resource(page, "Aktív Ep") == 30
    panel = start(page, physical=None)
    button(panel, "Mégsem").click()
    assert resource(page, "Aktív Ep") == 30
    panel = start(page, physical=None)
    cast(panel)
    assert resource(page, "Aktív Ep") == 0
    panel = start(page, physical=None)
    assert button(panel, "Varázslás indítása").is_disabled()
    assert panel.get_by_text(re.compile("Kevés a szabad")).is_visible()
    button(panel, "Mégsem").click()
    button(page, "KM-panel").click()
    page.get_by_label("Helyi KM-mód").check()
    button(page, "Tesztkarakter Ep-keretének visszaállítása").click()
    button(page, "Varázslatok").click()
    panel = start(page, physical=None)
    panel.get_by_label("Dobás módja").select_option("decision")
    panel.get_by_label("Indoklás").fill("Helyi teszt")
    cast(panel)
    assert page.get_by_text("Sikeres varázslás!").is_visible()
    assert resource(page, "Aktív Ep") == 90, resource(page, "Aktív Ep")
    page.close()
    print("Kritikus eredmények, megszakítás, automatikus és dobás nélküli mód, kevés Ep rendben")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=CHROMIUM, args=["--no-sandbox"])
    print("Chromium " + browser.version)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    visuals(browser, "desktop", 1440, 900)
    visuals(browser, "mobile", 390, 844)
    formula_coverage(browser)
    branches(browser)
    browser.close()
