#!/usr/bin/env python3
"""Vérifie que la page charge sans erreur console et que déposer le client sur la réception affiche les actions."""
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
            print("FAIL actions attendues absentes :", text, file=sys.stderr)
            return 1
        if errors:
            print("FAIL erreurs console :", "\n".join(errors), file=sys.stderr)
            return 1
        print("ok — page chargée, dépôt du client sur la réception, actions visibles")
        browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
