#!/usr/bin/env python3
"""Page sans erreur console ; dépôt du client sur la réception puis sur le logement 3."""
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
        page.locator('[data-bubble="client"]').wait_for()
        page.evaluate("() => localStorage.clear()")
        page.reload(wait_until="networkidle")
        page.locator('[data-bubble="client"]').wait_for()

        page.locator('[data-bubble="client"]').drag_to(page.locator('[data-place="reception"]'))
        panel = page.locator("#panel")
        panel.wait_for(state="visible")
        text = panel.inner_text()
        if "Check-in fait" not in text or "Clés" not in text:
            print("FAIL actions réception absentes :", text, file=sys.stderr)
            return 1
        page.locator("#pclose").click()
        panel.wait_for(state="hidden")

        page.locator('[data-bubble="client"]').drag_to(page.locator('[data-place="u3"]'))
        panel.wait_for(state="visible")
        text = panel.inner_text()
        if "Présent dans ce logement" not in text or "Chambre 3" not in text:
            print("FAIL actions logement 3 absentes :", text, file=sys.stderr)
            return 1
        if errors:
            print("FAIL erreurs console :", "\n".join(errors), file=sys.stderr)
            return 1
        print("ok — page chargée, dépôt sur la réception puis le logement 3, actions visibles")
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
