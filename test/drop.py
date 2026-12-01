#!/usr/bin/env python3
"""Page sans erreur console ; deux clients sur deux mobil-homes gardent des états indépendants."""
import os
import sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("URL", "http://127.0.0.1:8766/")


def main() -> int:
    errors = []
    with sync_playwright() as p:
        browser = p.webkit.launch()
        page = browser.new_page(viewport={"width": 1180, "height": 820})
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(URL, wait_until="networkidle")
        page.locator('[data-bubble="famille"]').wait_for()
        page.evaluate("() => localStorage.clear()")
        page.reload(wait_until="networkidle")
        page.locator('[data-bubble="famille"]').wait_for()

        page.locator('[data-bubble="famille"]').drag_to(page.locator('[data-place="u3"]'))
        panel = page.locator("#panel")
        panel.wait_for(state="visible")
        text = panel.inner_text()
        if "Présent dans ce logement" not in text or "Mobil-home 3" not in text:
            print("FAIL actions mobil-home 3 absentes :", text, file=sys.stderr)
            return 1
        page.locator('button[data-act="present"][data-v="true"]').click()
        if page.locator('[data-place="u3"]').get_attribute("data-status") != "occupe":
            print("FAIL le mobil-home 3 devrait être occupé", file=sys.stderr)
            return 1
        page.locator("#pclose").click()
        panel.wait_for(state="hidden")

        page.locator('[data-bubble="couple"]').drag_to(page.locator('[data-place="u7"]'))
        panel.wait_for(state="visible")
        text = panel.inner_text()
        if "Présent dans ce logement" not in text or "Mobil-home 7" not in text:
            print("FAIL actions mobil-home 7 absentes :", text, file=sys.stderr)
            return 1
        page.locator('button[data-act="present"][data-v="true"]').click()
        st3 = page.locator('[data-place="u3"]').get_attribute("data-status")
        st7 = page.locator('[data-place="u7"]').get_attribute("data-status")
        sit = page.locator("#situation").inner_text()
        if st3 != "occupe" or st7 != "occupe":
            print("FAIL états logements :", st3, st7, file=sys.stderr)
            return 1
        if "Famille" not in sit or "Couple" not in sit or "3" not in sit or "7" not in sit:
            print("FAIL situation non indépendante :", sit, file=sys.stderr)
            return 1
        if errors:
            print("FAIL erreurs console :", "\n".join(errors), file=sys.stderr)
            return 1
        print("ok — page chargée, famille sur le mobil-home 3 et couple sur le 7, états indépendants")
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
