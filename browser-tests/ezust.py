"""Run with Playwright for Python and Chromium while npm run dev:ezust is active."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("EZUST_URL", "http://127.0.0.1:5173/ezust.html")
CHROMIUM = os.environ.get("CHROMIUM", "/usr/bin/chromium")
SHOTS = Path(__file__).resolve().parents[1] / "docs" / "screenshots"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=CHROMIUM, args=["--no-sandbox"])
    for width, height in [(1440, 900), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def shot(name):
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
            page.screenshot(path=SHOTS / f"ezust-{width}-{name}.png", animations="disabled")

        def manual(roll):
            page.get_by_text("Igen, kézi", exact=True).click()
            page.get_by_label("Kézi d100 eredmény").fill(roll)
            page.get_by_text("A helyzeti feltételek és komponensek teljesülnek.").click()
            page.get_by_role("button", name="Varázslás indítása").click()

        page.goto(BASE, wait_until="networkidle")
        page.get_by_role("heading", name="Ezüst kódex").wait_for()
        assert page.locator(".spell-row").count() == 14
        assert page.locator(".spell-row img").evaluate_all("(images) => images.every(img=>img.complete && img.naturalWidth)")
        shot("01-kodex")
        if width < 600:
            page.get_by_role("button", name="Lista", exact=True).click()
        else:
            page.locator(".grimoire").hover()
        shot("02-lista")
        page.get_by_role("textbox", name="Varázslat keresése").fill("kesleltetes")
        assert page.locator(".spell-row").count() == 1
        page.locator(".spell-row").click()
        page.get_by_role("heading", name="Késleltetés", exact=True).wait_for()
        shot("03-adatlap")
        page.get_by_role("button", name="Elvarázsol").click()
        shot("04-varazslas")
        page.get_by_role("button", name="Mégsem").click()
        page.get_by_role("textbox", name="Varázslat keresése").fill("levitalas")
        page.get_by_role("button", name="Elvarázsol").click()
        manual("12")
        page.get_by_role("heading", name="Sikeres varázslás!").wait_for()
        shot("05-siker")
        page.get_by_role("button", name="Vissza a kódexhez").click()
        page.get_by_role("button", name="Elvarázsol").click()
        manual("00")
        page.get_by_role("heading", name="Fatális rontás!").wait_for()
        shot("06-kudarc")
        page.get_by_role("button", name="Vissza a kódexhez").click()
        page.get_by_role("button", name="Varázskönyv", exact=True).click()
        assert page.locator(".journal li").count() == 2
        shot("07-varazskonyv")
        page.get_by_role("button", name="KM-panel").click()
        shot("08-km")
        page.get_by_text("KM-szerep a helyi tesztben").click()
        page.get_by_label("Varázslás", exact=True).select_option(index=1)
        page.get_by_label("Következmény és Sorspróba, ha szükséges").fill("Semleges zóna: visszahatás és kiégés.")
        page.get_by_role("button", name="Elbírálás mentése").click()
        page.get_by_text("Nincs függőben lévő elbírálás.").wait_for()
        page.reload(wait_until="networkidle")
        page.get_by_role("button", name="Varázskönyv", exact=True).click()
        assert page.locator(".journal li").count() == 2
        assert not errors, errors
        print(f"{width} × {height}: search, list, detail, cast, success, critical failure, KM ruling, reload, no overflow")
        page.close()

    names_and_costs = [
        ("A messzeség kapui", 55), ("Állat teremtése", 30), ("Étel-ital teremtése", 20),
        ("Fürkészés", 20), ("Fürkészés érzékelése", 2), ("Késleltetés", 1),
        ("Kicsinyítés", 10), ("Kotta nélkül", 15), ("Levitálás", 15), ("Menedék", 30),
        ("Nagyítás", 10), ("Tükörgömb", 100), ("Üvegfal", 1), ("Zhar Dakk kapunyitó varázslata", 35),
    ]
    for name, cost in names_and_costs:
        page = browser.new_page()
        page.goto(BASE, wait_until="networkidle")
        page.get_by_role("textbox", name="Varázslat keresése").fill(name)
        page.locator(".spell-row").filter(has=page.get_by_text(name, exact=True)).click()
        page.get_by_role("heading", name=name, exact=True).wait_for()
        assert page.locator(".stats div").count() == 8
        page.get_by_role("button", name="Elvarázsol").click()
        assert page.locator(".cost strong").inner_text() == f"{cost} Ep"
        page.get_by_text("Igen, kézi", exact=True).click()
        page.get_by_label("Kézi d100 eredmény").fill("02")
        page.get_by_text("A helyzeti feltételek és komponensek teljesülnek.").click()
        page.get_by_role("button", name="Varázslás indítása").click()
        page.get_by_role("heading", name="Sikeres varázslás!").wait_for()
        print(f"{name}: data sheet, {cost} Ep, manual setup and successful cast")
        page.close()

    page = browser.new_page()
    page.goto(BASE, wait_until="networkidle")
    page.get_by_label("Mágikus terület").select_option("Időmágia")
    assert page.locator(".spell-row").count() == 1
    page.get_by_label("Mágikus terület").select_option("Térmágia")
    assert page.locator(".spell-row").count() == 6
    page.get_by_label("Mágiaforma").select_option("sacred")
    page.get_by_role("button", name="Varázslat kikérése").click()
    page.get_by_text("A helyzeti feltételek és komponensek teljesülnek.").click()
    page.get_by_role("button", name="Kikérés rögzítése").click()
    page.get_by_role("button", name="Elvarázsol").click()
    page.get_by_text("Igen, kézi", exact=True).click()
    page.get_by_label("Kézi d100 eredmény").fill("20")
    page.get_by_text("A helyzeti feltételek és komponensek teljesülnek.").click()
    page.get_by_role("button", name="Varázslás indítása").click()
    page.get_by_role("heading", name="Sikeres varázslás!").wait_for()
    page.get_by_role("button", name="Vissza a kódexhez").click()
    page.get_by_role("button", name="Varázslat kikérése").wait_for()
    print("Típus szerinti szűrés, szakrális kikérés és felhasználás: sikeres")

    page = browser.new_page()
    page.goto(BASE, wait_until="networkidle")
    page.context.set_offline(True)
    page.get_by_role("button", name="KM-panel").click()
    page.get_by_text("KM-szerep a helyi tesztben").click()
    page.get_by_role("button", name="Varázslatok", exact=True).click()
    page.get_by_role("button", name="Elvarázsol").click()
    page.get_by_text("Nem · KM", exact=True).click()
    page.get_by_text("A helyzeti feltételek és komponensek teljesülnek.").click()
    page.get_by_role("button", name="Varázslás indítása").click()
    page.get_by_role("heading", name="Sikeres varázslás!").wait_for()
    page.get_by_role("button", name="Vissza a kódexhez").click()
    page.get_by_role("button", name="Elvarázsol").click()
    page.get_by_text("A helyzeti feltételek és komponensek teljesülnek.").click()
    page.get_by_role("button", name="Varázslás indítása").click()
    page.locator(".result").wait_for()
    print("Offline KM-döntés és automatikus d100: sikeres")
