"""Black-box Playwright E2E acceptance test suite for CampusExchange.

Covers all Acceptance Criteria in ORIGINAL_REQUEST.md & SPEC.md:
  1. Seed data & local crisp images (/ and /products/[id], /reports, /admin/reports):
     HTTP 200, naturalWidth > 0, and zero example.com evidence links on seeded reports.
  2. Admin isolation & role-aware routing:
     - Unauthenticated /admin and /admin/reports -> redirect to /login
     - Student (20210001) login -> redirect to /, /admin and /admin/reports -> redirect to /
     - Admin (ADMIN01) login -> auto-redirect to /admin, AdminShell sidebar/topbar rendered,
       zero SiteHeader/Navbar or SiteFooter in DOM on /admin and /admin/reports.
  3. Multi-image report upload (preview + remove + optional external URL) & Lightbox gallery:
     - Upload 3 images in ReportModal, verify 3 previews, remove 1 -> verify 2 remain,
       add optional external URL, submit -> verify /reports gallery thumbnails (HTTP 200,
       naturalWidth > 0), open Lightbox, toggle zoom, navigate next/prev, close via Escape;
       verify /admin/reports as ADMIN01 shows identical gallery & Lightbox.
  4. 2-session real-time chat & notifications (zero page reload / F5):
     - Isolated browser contexts for 20210001 and 20210002.
     - Sending a message in Session A immediately updates Session B's chat unread badge
       and notification bell badge without reload, and delivers live messages when open;
       reading in Session B clears unread counts in real time.
  5. Zero uncaught pageerror / HTTP 500 responses & zero hardcoded localhost in deploy code.
"""

from __future__ import annotations

import os
import re
import struct
import sys
import tempfile
import time
import zlib
from pathlib import Path
from typing import Iterable

from playwright.sync_api import Browser, BrowserContext, Locator, Page, Response, sync_playwright


BASE_URL = os.environ.get("E2E_BASE_URL", "http://127.0.0.1:3000").rstrip("/")
STUDENT_CODE = os.environ.get("E2E_STUDENT_CODE", "20210001")
STUDENT_PASSWORD = os.environ.get("E2E_STUDENT_PASSWORD", "123456")
STUDENT2_CODE = os.environ.get("E2E_STUDENT2_CODE", "20210002")
STUDENT2_PASSWORD = os.environ.get("E2E_STUDENT2_PASSWORD", "123456")
ADMIN_CODE = os.environ.get("E2E_ADMIN_CODE", "ADMIN01")
ADMIN_PASSWORD = os.environ.get("E2E_ADMIN_PASSWORD", "admin123")
REPO_ROOT = Path(__file__).resolve().parent.parent


def make_png_bytes(width: int, height: int, rgb: tuple[int, int, int]) -> bytes:
    """Create a valid solid-color RGBA PNG without external image libraries."""
    r, g, b = rgb
    raw_row = b"\x00" + bytes([r, g, b, 255]) * width
    raw_data = raw_row * height

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(raw_data, level=6)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


class TelemetryRecorder:
    """Captures uncaught page errors, HTTP 5xx responses, and /uploads/ statuses."""

    def __init__(self) -> None:
        self.page_errors: list[str] = []
        self.server_errors: list[str] = []
        self.upload_statuses: dict[str, int] = {}

    def attach(self, page: Page, label: str) -> None:
        def on_pageerror(err: object) -> None:
            self.page_errors.append(f"[{label}] {err}")

        def on_response(resp: Response) -> None:
            url = resp.url
            status = resp.status
            if status >= 500:
                self.server_errors.append(f"[{label}] HTTP {status} {url}")
            if "/uploads/" in url:
                self.upload_statuses[url] = status

        page.on("pageerror", on_pageerror)
        page.on("response", on_response)

    def assert_clean(self) -> None:
        assert not self.page_errors, f"Uncaught pageerror(s): {self.page_errors}"
        assert not self.server_errors, f"HTTP 5xx response(s): {self.server_errors}"


def wait_for_images_loaded(page: Page, locator: Locator, min_count: int = 1) -> list[dict]:
    """Scroll each matched <img> into view and verify complete && naturalWidth > 0."""
    count = locator.count()
    assert count >= min_count, f"Expected at least {min_count} <img> element(s), found {count}"
    results: list[dict] = []
    for i in range(count):
        img = locator.nth(i)
        img.scroll_into_view_if_needed()
        # Wait briefly for lazy-loaded images to decode
        page.wait_for_function(
            """(el) => el && el.complete && el.naturalWidth > 0""",
            arg=img.element_handle(),
            timeout=15000,
        )
        info = img.evaluate(
            """(el) => ({
                src: el.currentSrc || el.getAttribute('src') || '',
                alt: el.getAttribute('alt') || '',
                complete: el.complete,
                naturalWidth: el.naturalWidth,
                naturalHeight: el.naturalHeight
            })"""
        )
        assert info["complete"] and info["naturalWidth"] > 0, f"Broken image detected: {info}"
        results.append(info)
    return results


def verify_upload_urls_http_200(page: Page, imgs: Iterable[dict], recorder: TelemetryRecorder) -> None:
    """Confirm every /uploads/ asset referenced by <img> loaded with HTTP 200."""
    checked = set()
    for info in imgs:
        src = info["src"]
        if "/uploads/" not in src or src in checked:
            continue
        checked.add(src)
        matched_status = None
        for recorded_url, status in recorder.upload_statuses.items():
            if recorded_url == src or recorded_url.endswith(src) or src.endswith(recorded_url):
                matched_status = status
                break
        if matched_status is None:
            resp = page.request.get(src)
            matched_status = resp.status
        assert matched_status == 200, f"Expected HTTP 200 for {src}, got {matched_status}"


def login_via_ui(page: Page, code: str, password: str, expected_path_prefix: str) -> None:
    page.goto(f"{BASE_URL}/login", wait_until="networkidle")
    code_input = page.locator('input[name="studentCode"]')
    pass_input = page.locator('input[name="password"]')
    code_input.fill(code)
    pass_input.fill(password)
    page.locator('button[type="submit"]').click()
    page.wait_for_url(re.compile(rf"^{re.escape(BASE_URL)}{re.escape(expected_path_prefix)}(\?.*|#.*)?$"), timeout=15000)


def assert_public_shell_absent_on_admin(page: Page) -> None:
    """Verify SiteHeader/Navbar and SiteFooter are NOT rendered in the DOM on /admin/*."""
    admin_nav = page.locator('nav[aria-label="Điều hướng quản trị"]')
    admin_nav.first.wait_for(state="visible", timeout=15000)
    assert page.locator('nav[aria-label="Điều hướng chính"]').count() == 0, (
        "Public Navbar main navigation must NOT render on admin routes"
    )
    assert admin_nav.count() >= 1, (
        "Dedicated AdminShell sidebar navigation must render on admin routes"
    )
    assert page.locator("main#admin-main").count() == 1, (
        "AdminShell must render single <main id='admin-main'> landmark"
    )
    assert page.locator("main main").count() == 0, (
        "Must not nest <main> inside <main>"
    )
    footer_count = page.locator("footer").filter(has_text="Nền tảng trao đổi đồ cũ dành cho sinh viên").count()
    assert footer_count == 0, "Public SiteFooter must NOT render on admin routes"


def parse_badge_number(locator: Locator) -> int:
    if locator.count() == 0:
        return 0
    raw = (locator.first.inner_text() or "").strip()
    if not raw:
        return 0
    if raw.endswith("+"):
        return int(raw[:-1])
    return int(raw)


def test_seed_images_and_marketplace(browser: Browser, recorder: TelemetryRecorder) -> None:
    print("[1/5] Checking seeded product images on / and /products/[id]...")
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    recorder.attach(page, "seed_marketplace")
    try:
        page.goto(f"{BASE_URL}/", wait_until="domcontentloaded")
        product_cards = page.locator("article a[href^='/products/']")
        product_cards.first.wait_for(state="visible", timeout=15000)
        card_imgs = wait_for_images_loaded(page, page.locator("article img"), min_count=6)
        verify_upload_urls_http_200(page, card_imgs, recorder)

        # Open first seeded product detail page
        href = product_cards.first.get_attribute("href")
        assert href and href.startswith("/products/"), f"Unexpected product href: {href}"
        page.goto(f"{BASE_URL}{href}", wait_until="domcontentloaded")
        page.locator("h1").wait_for(state="visible", timeout=15000)
        detail_imgs = wait_for_images_loaded(page, page.locator("main img"), min_count=1)
        verify_upload_urls_http_200(page, detail_imgs, recorder)
        print(f"      OK ({len(card_imgs)} marketplace images + {len(detail_imgs)} detail images loaded HTTP 200)")
    finally:
        ctx.close()


def test_admin_isolation_and_seeded_reports(browser: Browser, recorder: TelemetryRecorder) -> None:
    print("[2/5] Checking admin isolation, role-based redirects & seeded reports...")
    # 2a. Unauthenticated user redirected to /login
    anon_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    anon_page = anon_ctx.new_page()
    recorder.attach(anon_page, "anon_admin_guard")
    try:
        for route in ("/admin", "/admin/reports"):
            anon_page.goto(f"{BASE_URL}{route}", wait_until="domcontentloaded")
            anon_page.wait_for_url(re.compile(rf"^{re.escape(BASE_URL)}/login(\?.*)?$"), timeout=15000)
    finally:
        anon_ctx.close()

    # 2b. Student cannot access /admin or /admin/reports, and /reports has no legacy example.com evidence links
    student_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    student_page = student_ctx.new_page()
    recorder.attach(student_page, "student_admin_guard")
    try:
        login_via_ui(student_page, STUDENT_CODE, STUDENT_PASSWORD, "/")
        for route in ("/admin", "/admin/reports"):
            student_page.goto(f"{BASE_URL}{route}", wait_until="domcontentloaded")
            student_page.wait_for_url(re.compile(rf"^{re.escape(BASE_URL)}/?$"), timeout=15000)
            assert student_page.locator('nav[aria-label="Điều hướng quản trị"]').count() == 0

        student_page.goto(f"{BASE_URL}/reports", wait_until="domcontentloaded")
        student_page.locator("article").first.wait_for(state="visible", timeout=15000)
        assert student_page.locator('article a[href*="example.com"]').count() == 0, (
            "Found legacy example.com evidence link on student /reports"
        )
        student_ev_imgs = student_page.locator('article img[src*="/uploads/"]')
        if student_ev_imgs.count() > 0:
            loaded_student_ev = wait_for_images_loaded(student_page, student_ev_imgs, min_count=1)
            verify_upload_urls_http_200(student_page, loaded_student_ev, recorder)
    finally:
        student_ctx.close()

    # 2b-ii. Check student2 (20210002) /reports displays local /uploads/evidence-*.jpg and zero example.com links
    student2_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    student2_page = student2_ctx.new_page()
    recorder.attach(student2_page, "student2_seeded_reports")
    try:
        login_via_ui(student2_page, STUDENT2_CODE, STUDENT2_PASSWORD, "/")
        student2_page.goto(f"{BASE_URL}/reports", wait_until="domcontentloaded")
        student2_page.locator("article").first.wait_for(state="visible", timeout=15000)
        assert student2_page.locator('article a[href*="example.com"]').count() == 0, (
            "Found legacy example.com evidence link on student2 /reports"
        )
        s2_ev_imgs = wait_for_images_loaded(
            student2_page,
            student2_page.locator('article img[src*="/uploads/"]'),
            min_count=1,
        )
        verify_upload_urls_http_200(student2_page, s2_ev_imgs, recorder)
        assert any("evidence-" in img["src"] for img in s2_ev_imgs), (
            f"Expected local /uploads/evidence-*.jpg on student2 /reports, got: {s2_ev_imgs}"
        )
    finally:
        student2_ctx.close()

    # 2c. Admin auto-redirects to /admin, uses AdminShell without public header/footer,
    #     and seeded reports on /admin/reports display local /uploads/evidence-*.jpg (no example.com)
    admin_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    admin_page = admin_ctx.new_page()
    recorder.attach(admin_page, "admin_isolation")
    try:
        login_via_ui(admin_page, ADMIN_CODE, ADMIN_PASSWORD, "/admin")
        admin_page.locator("text=Khu vực quản trị").first.wait_for(state="visible", timeout=15000)
        assert_public_shell_absent_on_admin(admin_page)

        # Navigate to /admin/reports via AdminShell sidebar link
        admin_page.locator('nav[aria-label="Điều hướng quản trị"] a[href="/admin/reports"]').click()
        admin_page.wait_for_url(re.compile(rf"^{re.escape(BASE_URL)}/admin/reports$"), timeout=15000)
        assert_public_shell_absent_on_admin(admin_page)

        # View all seeded reports ("Tất cả báo cáo")
        all_tab = admin_page.get_by_role("button", name="Tất cả báo cáo")
        all_tab.wait_for(state="visible", timeout=15000)
        all_tab.click()
        admin_page.locator("article").first.wait_for(state="visible", timeout=15000)

        # Check seeded evidence images load locally with HTTP 200 and naturalWidth > 0
        ev_imgs = wait_for_images_loaded(
            admin_page,
            admin_page.locator('article img[src*="/uploads/"]'),
            min_count=1,
        )
        verify_upload_urls_http_200(admin_page, ev_imgs, recorder)
        has_local_evidence = any("evidence-" in img["src"] for img in ev_imgs)
        assert has_local_evidence, f"Expected local /uploads/evidence-*.jpg in seeded reports, got: {ev_imgs}"

        # Ensure no seeded report points to example.com evidence link
        example_links = admin_page.locator('article a[href*="example.com"]').count()
        assert example_links == 0, f"Found {example_links} legacy example.com evidence link(s) on /admin/reports"
        print(f"      OK (AdminShell isolated, {len(ev_imgs)} local evidence images verified)")
    finally:
        admin_ctx.close()


def test_multi_image_report_and_lightbox(browser: Browser, recorder: TelemetryRecorder) -> None:
    print("[3/5] Checking multi-image report upload, preview/remove, /reports & /admin/reports Lightbox...")
    unique_tag = f"E2E_REPORT_{int(time.time() * 1000)}"
    external_url = f"https://example.org/evidence/{unique_tag}"

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_path = Path(tmp_dir)
        img1 = tmp_path / "evidence_one.png"
        img2 = tmp_path / "evidence_two.png"
        img3 = tmp_path / "evidence_three.png"
        img1.write_bytes(make_png_bytes(320, 240, (220, 48, 48)))
        img2.write_bytes(make_png_bytes(320, 240, (37, 99, 235)))
        img3.write_bytes(make_png_bytes(320, 240, (16, 185, 129)))

        # 3a. Student submits report with 3 selected images -> remove 1 -> 2 remain + optional external URL
        student_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
        student_page = student_ctx.new_page()
        recorder.attach(student_page, "report_upload")
        try:
            login_via_ui(student_page, STUDENT_CODE, STUDENT_PASSWORD, "/")

            # Inspect existing OPEN reports for STUDENT_CODE so we pick a seller without an active OPEN report
            with student_page.expect_response(
                lambda r: "/api/v1/reports" in r.url and r.request.method == "GET",
                timeout=15000,
            ):
                student_page.goto(f"{BASE_URL}/reports", wait_until="domcontentloaded")
            student_page.locator("article").first.or_(
                student_page.get_by_text("Bạn chưa gửi báo cáo nào")
            ).wait_for(state="visible", timeout=15000)
            open_reported_user_hrefs: set[str] = set()
            open_articles = student_page.locator("article").filter(has_text="Đang xử lý")
            for idx in range(open_articles.count()):
                seller_link = open_articles.nth(idx).locator('a[href^="/users/"]').first
                if seller_link.count() > 0:
                    href_val = seller_link.get_attribute("href")
                    if href_val:
                        open_reported_user_hrefs.add(href_val.strip())

            # Find a product not owned by STUDENT_CODE and not already having an OPEN report
            student_page.goto(f"{BASE_URL}/", wait_until="domcontentloaded")
            student_page.locator("article a[href^='/products/']").first.wait_for(state="visible", timeout=15000)
            hrefs = student_page.eval_on_selector_all(
                "article a[href^='/products/']",
                "els => Array.from(new Set(els.map(e => e.getAttribute('href')).filter(Boolean)))",
            )
            found_report_btn = False
            for href in hrefs:
                student_page.goto(f"{BASE_URL}{href}", wait_until="domcontentloaded")
                student_page.locator("h1").wait_for(state="visible", timeout=15000)
                report_btn = student_page.get_by_role("button", name="Báo cáo")
                if report_btn.count() == 0:
                    continue
                seller_link_el = student_page.locator('main a[href^="/users/"]').first
                seller_href = (seller_link_el.get_attribute("href") or "").strip() if seller_link_el.count() > 0 else ""
                if seller_href in open_reported_user_hrefs:
                    continue
                report_btn.first.click()
                found_report_btn = True
                break
            assert found_report_btn, (
                f"Could not find an available product/seller without an OPEN report (skipped: {open_reported_user_hrefs})"
            )

            # Upload 3 files into ReportModal
            modal_form = student_page.locator("form").filter(has=student_page.locator('input[name="evidenceFiles"]'))
            modal_form.wait_for(state="visible", timeout=10000)
            modal_form.locator('input[name="evidenceFiles"]').set_input_files(
                [str(img1), str(img2), str(img3)]
            )

            # Verify 3 previews appear and counter says 3/5 ảnh
            modal_form.get_by_text("3/5 ảnh").wait_for(state="visible", timeout=10000)
            preview_imgs = wait_for_images_loaded(student_page, modal_form.locator("img"), min_count=3)
            assert len(preview_imgs) == 3, f"Expected 3 preview images, found {len(preview_imgs)}"

            # Remove 1 preview image before submit
            modal_form.get_by_role("button", name="Gỡ ảnh evidence_two.png").click()
            modal_form.get_by_text("2/5 ảnh").wait_for(state="visible", timeout=10000)
            assert modal_form.locator("img").count() == 2, "Expected 2 preview images after removing 1"

            # Fill description & optional external link, submit
            modal_form.locator('textarea[name="description"]').fill(
                f"Kiểm thử báo cáo nhiều ảnh {unique_tag} với bằng chứng rõ nét."
            )
            modal_form.locator('input[name="evidenceUrl"]').fill(external_url)
            modal_form.get_by_role("button", name="Gửi báo cáo").click()

            student_page.get_by_text("Đã gửi báo cáo tin đăng").wait_for(state="visible", timeout=20000)

            # Verify on /reports
            student_page.goto(f"{BASE_URL}/reports", wait_until="domcontentloaded")
            report_card = student_page.locator("article").filter(has_text=unique_tag).first
            report_card.wait_for(state="visible", timeout=15000)

            gallery_imgs = wait_for_images_loaded(student_page, report_card.locator("img"), min_count=2)
            assert len(gallery_imgs) == 2, f"Expected 2 gallery thumbnails on /reports, got {len(gallery_imgs)}"
            verify_upload_urls_http_200(student_page, gallery_imgs, recorder)
            assert report_card.locator(f'a[href="{external_url}"]').count() == 1, (
                "Optional external evidenceUrl link missing on /reports"
            )

            # Open Lightbox and test zoom, next/prev, and Escape close
            report_card.locator("button").filter(has=student_page.locator("img")).first.click()
            dialog = student_page.locator("dialog[open]")
            dialog.wait_for(state="visible", timeout=10000)
            assert dialog.get_by_test_id("lightbox-counter").inner_text().strip() == "1 / 2"
            lb_imgs = wait_for_images_loaded(student_page, dialog.locator("img").first, min_count=1)
            verify_upload_urls_http_200(student_page, lb_imgs, recorder)

            # Toggle zoom
            dialog.get_by_role("button", name="Phóng to chi tiết").click()
            dialog.get_by_role("button", name="Thu gọn vừa màn hình").wait_for(state="visible", timeout=5000)

            # Navigate Next & Prev
            dialog.get_by_role("button", name="Ảnh tiếp theo").click()
            assert dialog.get_by_test_id("lightbox-counter").inner_text().strip() == "2 / 2"
            dialog.get_by_role("button", name="Ảnh trước").click()
            assert dialog.get_by_test_id("lightbox-counter").inner_text().strip() == "1 / 2"

            # Close via Escape
            student_page.keyboard.press("Escape")
            dialog.wait_for(state="hidden", timeout=5000)
        finally:
            student_ctx.close()

        # 3b. Verify ADMIN01 sees the exact same gallery & Lightbox on /admin/reports
        admin_ctx = browser.new_context(viewport={"width": 1280, "height": 900})
        admin_page = admin_ctx.new_page()
        recorder.attach(admin_page, "admin_report_lightbox")
        try:
            login_via_ui(admin_page, ADMIN_CODE, ADMIN_PASSWORD, "/admin")
            admin_page.goto(f"{BASE_URL}/admin/reports", wait_until="domcontentloaded")
            assert_public_shell_absent_on_admin(admin_page)

            admin_card = admin_page.locator("article").filter(has_text=unique_tag).first
            admin_card.wait_for(state="visible", timeout=15000)
            admin_imgs = wait_for_images_loaded(admin_page, admin_card.locator("img"), min_count=2)
            assert len(admin_imgs) == 2
            verify_upload_urls_http_200(admin_page, admin_imgs, recorder)

            admin_card.locator("button").filter(has=admin_page.locator("img")).first.click()
            dialog = admin_page.locator("dialog[open]")
            dialog.wait_for(state="visible", timeout=10000)
            assert dialog.get_by_test_id("lightbox-counter").inner_text().strip() == "1 / 2"
            dialog.get_by_role("button", name="Ảnh tiếp theo").click()
            assert dialog.get_by_test_id("lightbox-counter").inner_text().strip() == "2 / 2"
            dialog.get_by_role("button", name="Đóng xem ảnh").click()
            dialog.wait_for(state="hidden", timeout=5000)

            # Resolve the temporary E2E report so repeated test runs stay idempotent
            admin_card.get_by_role("button", name="Xử lý báo cáo").click()
            resolve_form = admin_page.locator("form").filter(has=admin_page.locator('select[name="status"]'))
            resolve_form.wait_for(state="visible", timeout=5000)
            resolve_form.locator('select[name="status"]').select_option("DISMISSED")
            resolve_form.locator('textarea[name="resolutionNote"]').fill("Kiểm thử E2E hoàn tất, đóng báo cáo test.")
            resolve_form.get_by_role("button", name="Lưu kết luận").click()
            admin_card.wait_for(state="hidden", timeout=10000)
            print("      OK (3 uploaded -> 1 removed -> 2 submitted, gallery + Lightbox verified on /reports & /admin/reports)")
        finally:
            admin_ctx.close()


def test_realtime_two_sessions(browser: Browser, recorder: TelemetryRecorder) -> None:
    print("[4/5] Checking 2-session real-time chat & notifications without F5...")
    ctx_a: BrowserContext = browser.new_context(viewport={"width": 1280, "height": 900})
    ctx_b: BrowserContext = browser.new_context(viewport={"width": 1280, "height": 900})
    page_a = ctx_a.new_page()
    page_b = ctx_b.new_page()
    recorder.attach(page_a, "realtime_sender")
    recorder.attach(page_b, "realtime_receiver")

    try:
        # Session B (receiver) logs in and stays on / (Navbar with MessagesNavLink + NotificationBell)
        login_via_ui(page_b, STUDENT2_CODE, STUDENT2_PASSWORD, "/")
        bell_btn = page_b.get_by_role("button", name="Thông báo")
        bell_btn.wait_for(state="visible", timeout=15000)
        page_b.locator('a[href="/chat"]').first.wait_for(state="visible", timeout=15000)
        # Allow STOMP client in Session B to finish connecting
        page_b.wait_for_timeout(1500)

        bell_badge = bell_btn.locator("span.rounded-full")
        chat_badge = page_b.get_by_test_id("chat-unread-badge")
        initial_bell_count = parse_badge_number(bell_badge)
        initial_chat_count = parse_badge_number(chat_badge)

        # Session A (sender) logs in, navigates to /chat, and opens conversation with STUDENT2_CODE
        login_via_ui(page_a, STUDENT_CODE, STUDENT_PASSWORD, "/")
        page_a.goto(f"{BASE_URL}/chat", wait_until="domcontentloaded")
        page_a.locator("h1", has_text="Tin nhắn").wait_for(state="visible", timeout=15000)

        # Ensure WebSocket is connected (input placeholder becomes "Nhập tin nhắn…" once a chat is opened)
        page_a.get_by_role("button", name="Chat mới").first.click()
        new_chat_form = page_a.locator("form").filter(has=page_a.locator('input[name="otherStudentCode"]'))
        new_chat_form.wait_for(state="visible", timeout=10000)
        new_chat_form.locator('input[name="otherStudentCode"]').fill(STUDENT2_CODE)
        new_chat_form.get_by_role("button", name="Mở cuộc trò chuyện").click()

        msg_input_a = page_a.locator('input[name="message"][placeholder="Nhập tin nhắn…"]')
        msg_input_a.wait_for(state="visible", timeout=15000)

        # Send message 1 from Session A
        msg_one = f"E2E_RT_MSG1_{int(time.time() * 1000)}"
        msg_input_a.fill(msg_one)
        page_a.locator('form button[type="submit"]').filter(has_text="Gửi").click()
        page_a.locator("section p", has_text=msg_one).wait_for(state="visible", timeout=10000)

        # Session B MUST receive unread chat badge + notification bell increment WITHOUT reload
        page_b.wait_for_function(
            """([initialChat, initialBell]) => {
                const chatEl = document.querySelector('[data-testid="chat-unread-badge"]');
                const chatVal = chatEl ? parseInt((chatEl.textContent || '0').replace('+', ''), 10) : 0;
                const bellBtn = document.querySelector('button[aria-label="Thông báo"]');
                const bellSpan = bellBtn ? bellBtn.querySelector('span.rounded-full') : null;
                const bellVal = bellSpan ? parseInt((bellSpan.textContent || '0').replace('+', ''), 10) : 0;
                return chatVal > initialChat && bellVal > initialBell;
            }""",
            arg=[initial_chat_count, initial_bell_count],
            timeout=15000,
        )

        # Verify NotificationBell dropdown contains the new message notification
        bell_btn.click()
        page_b.get_by_text("Tin nhắn mới", exact=False).first.wait_for(state="visible", timeout=5000)
        # Click "Mở tin nhắn" in bell dropdown (SPA navigation, no F5)
        page_b.get_by_role("link", name="Mở tin nhắn").click()
        page_b.wait_for_url(re.compile(rf"^{re.escape(BASE_URL)}/chat$"), timeout=15000)

        # Open conversation with STUDENT_CODE (Nguyễn Văn An) in Session B
        conv_btn = page_b.locator("aside button").filter(has_text="Nguyễn Văn An").first
        conv_btn.wait_for(state="visible", timeout=15000)
        conv_btn.click()

        # Verify message 1 appears and chat unread badge clears / drops back in real time
        page_b.locator("section p", has_text=msg_one).wait_for(state="visible", timeout=10000)
        page_b.wait_for_function(
            """(expectedMax) => {
                const chatEl = document.querySelector('[data-testid="chat-unread-badge"]');
                const chatVal = chatEl ? parseInt((chatEl.textContent || '0').replace('+', ''), 10) : 0;
                return chatVal <= expectedMax;
            }""",
            arg=initial_chat_count,
            timeout=15000,
        )

        # While BOTH sessions have the conversation open, send message 2 from A -> immediate live render in B
        msg_two = f"E2E_RT_MSG2_{int(time.time() * 1000)}"
        msg_input_a.fill(msg_two)
        page_a.locator('form button[type="submit"]').filter(has_text="Gửi").click()
        page_b.locator("section p", has_text=msg_two).wait_for(state="visible", timeout=10000)
        print("      OK (2-session realtime delivery, bell/badge increment & read-clear verified without F5)")
    finally:
        ctx_a.close()
        ctx_b.close()


def test_no_hardcoded_localhost_and_telemetry(recorder: TelemetryRecorder) -> None:
    print("[5/5] Checking deploy config (no hardcoded localhost) & runtime errors...")
    recorder.assert_clean()

    frontend_src = REPO_ROOT / "frontend" / "src"
    offenders: list[str] = []
    for path in frontend_src.rglob("*"):
        if path.suffix in {".ts", ".tsx", ".js", ".jsx"} and path.is_file():
            text = path.read_text(encoding="utf-8", errors="ignore")
            for idx, line in enumerate(text.splitlines(), start=1):
                if "localhost" in line or "127.0.0.1" in line:
                    offenders.append(f"{path.relative_to(REPO_ROOT)}:{idx}: {line.strip()}")

    for java_rel in (
        "backend/src/main/java/com/student/exchange/config/CorsConfig.java",
        "backend/src/main/java/com/student/exchange/config/WebSocketConfig.java",
    ):
        java_path = REPO_ROOT / java_rel
        if java_path.exists():
            text = java_path.read_text(encoding="utf-8", errors="ignore")
            for idx, line in enumerate(text.splitlines(), start=1):
                if "localhost" in line or "127.0.0.1" in line:
                    offenders.append(f"{java_rel}:{idx}: {line.strip()}")

    assert not offenders, "Hardcoded localhost found in production code:\n" + "\n".join(offenders)
    print("      OK (0 pageerror, 0 HTTP 5xx, 0 hardcoded localhost in frontend/src & backend CORS/WS config)")


def main() -> int:
    print(f"Running CampusExchange black-box E2E acceptance suite against {BASE_URL}")
    recorder = TelemetryRecorder()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            test_seed_images_and_marketplace(browser, recorder)
            test_admin_isolation_and_seeded_reports(browser, recorder)
            test_multi_image_report_and_lightbox(browser, recorder)
            test_realtime_two_sessions(browser, recorder)
            test_no_hardcoded_localhost_and_telemetry(recorder)
        finally:
            browser.close()
    print("ALL E2E ACCEPTANCE CHECKS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
