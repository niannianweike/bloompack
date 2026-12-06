#!/usr/bin/env python3
"""
《小鱼岛守卫战 · Word Knight》v3.0 Playwright 6 维度全端自动化验收脚本
- 支持 --url (默认 http://127.0.0.1:8915) 与 --file / --file-only 开关
- 校验 file:/// 直开、桌面 1280x800、iPad 1024x768、手机横屏 844x390、手机竖屏 390x844、多模式与多武器
- 校验 v3.0 特性：4 张手绘武器缩略图加载、PERK_POOL === 20、弹药消耗与找词满弹、炮塔词能与活水词库进度
- 捕获 console error / pageerror / HTTP >= 400 / requestfailed
- 截图输出至 D:\\aijiaoyu\\xiaoyu-island-defense\\verify_shots\\
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, Page, sync_playwright

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PROJECT_DIR = Path(__file__).resolve().parent
SHOTS_DIR = PROJECT_DIR / "_verify_v4"


def attach_error_listeners(page: Page, bucket: dict[str, list[str]]) -> None:
    page.on(
        "console",
        lambda msg: bucket["console_errors"].append(msg.text)
        if msg.type == "error"
        else None,
    )
    page.on("pageerror", lambda err: bucket["page_errors"].append(str(err)))
    page.on(
        "response",
        lambda res: bucket["http_errors"].append(f"{res.status} {res.url}")
        if res.status >= 400
        else None,
    )
    page.on(
        "requestfailed",
        lambda req: bucket["request_failed"].append(
            f"{req.url} ({req.failure or 'failed'})"
        ),
    )


def new_error_bucket() -> dict[str, list[str]]:
    return {
        "console_errors": [],
        "page_errors": [],
        "http_errors": [],
        "request_failed": [],
    }


def has_any_errors(bucket: dict[str, list[str]]) -> bool:
    return any(len(v) > 0 for v in bucket.values())


def check_no_horizontal_overflow(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const sw = document.documentElement.scrollWidth;
            const iw = window.innerWidth;
            return { scrollWidth: sw, innerWidth: iw, ok: sw <= iw + 1 };
        }"""
    )


def check_hud_layout(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const ids = ['hud-left-card', 'hud-center-card', 'hud-right-card'];
            const rects = {};
            for (const id of ids) {
                const el = document.getElementById(id);
                if (!el) continue;
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) {
                    rects[id] = {
                        left: Math.round(r.left),
                        top: Math.round(r.top),
                        right: Math.round(r.right),
                        bottom: Math.round(r.bottom),
                        width: Math.round(r.width),
                        height: Math.round(r.height),
                    };
                }
            }
            const names = Object.keys(rects);
            const overlaps = [];
            for (let i = 0; i < names.length; i++) {
                for (let j = i + 1; j < names.length; j++) {
                    const a = rects[names[i]];
                    const b = rects[names[j]];
                    const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                    const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                    if (overlapX > 0 && overlapY > 0) {
                        overlaps.push(`${names[i]}<->${names[j]} (${overlapX}x${overlapY})`);
                    }
                }
            }
            const outOfBounds = [];
            for (const [id, r] of Object.entries(rects)) {
                if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
                    outOfBounds.push(id);
                }
            }
            return {
                rects,
                overlaps,
                outOfBounds,
                ok: overlaps.length === 0 && outOfBounds.length === 0,
            };
        }"""
    )


def check_canvas_aspect(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const stage = document.getElementById('canvas-stage');
            const canvas = document.getElementById('game-canvas');
            if (!stage || !canvas) return { ok: false, reason: 'missing canvas' };
            const sr = stage.getBoundingClientRect();
            const cr = canvas.getBoundingClientRect();
            const stageRatio = sr.width / Math.max(1, sr.height);
            const canvasRatio = cr.width / Math.max(1, cr.height);
            const internalRatio = canvas.width / Math.max(1, canvas.height);
            const diffCssPct = (Math.abs(stageRatio - canvasRatio) / Math.max(0.01, stageRatio)) * 100;
            const diffBufPct = (Math.abs(canvasRatio - internalRatio) / Math.max(0.01, canvasRatio)) * 100;
            return {
                stage: [Math.round(sr.width), Math.round(sr.height)],
                canvasCss: [Math.round(cr.width), Math.round(cr.height)],
                canvasBuf: [canvas.width, canvas.height],
                diffCssPct: Number(diffCssPct.toFixed(2)),
                diffBufPct: Number(diffBufPct.toFixed(2)),
                ok: diffCssPct < 3 && diffBufPct < 3,
            };
        }"""
    )


def run_file_scenario(browser: Browser) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    attach_error_listeners(page, bucket)

    file_url = (PROJECT_DIR / "index.html").resolve().as_uri()
    page.goto(file_url, wait_until="load")
    page.wait_for_timeout(550)

    audio_map_size = page.evaluate("() => window.__xiaoyuDebug?.getWordAudioMapSize?.() || 0")
    wb_summary = page.evaluate("() => window.__xiaoyuDebug?.getWordbookSummary?.() || {}")
    portrait_ok = page.evaluate(
        """() => {
            const img = document.getElementById('hero-portrait-img') || document.querySelector('.hero-portrait-mini');
            const cvs = document.getElementById('hero-preview-canvas');
            return Boolean(img && img.complete && img.naturalWidth > 0 && cvs && cvs.width > 0);
        }"""
    )
    overflow = check_no_horizontal_overflow(page)

    page.click("#btn-start-game")
    page.wait_for_timeout(750)

    play_active = page.evaluate("() => document.getElementById('screen-play')?.classList.contains('active')")
    snap = page.evaluate("() => window.__xiaoyuDebug?.getSnapshot?.() || null")
    terrain_baked = bool(snap.get("terrainBaked") is True) if isinstance(snap, dict) else False
    sprites_ok = bool(
        isinstance(snap, dict)
        and snap.get("heroSpritesLoaded")
        and snap.get("weaponsSpriteLoaded")
        and snap.get("turretSpritesLoaded")
        and snap.get("allThemeTilesLoaded")
    )

    context.close()
    passed = (
        audio_map_size >= 1622
        and (wb_summary.get("pep", {}).get("total", 0) == 851)
        and (wb_summary.get("joinin", {}).get("total", 0) == 1456)
        and portrait_ok
        and overflow["ok"]
        and bool(play_active)
        and snap is not None
        and terrain_baked
        and sprites_ok
        and not has_any_errors(bucket)
    )
    return {
        "name": "1_file_protocol_1280x800",
        "passed": passed,
        "wordAudioMapSize": audio_map_size,
        "wordbookSummary": wb_summary,
        "portraitLoaded": portrait_ok,
        "overflow": overflow,
        "playActive": play_active,
        "terrainBaked": terrain_baked,
        "spritesOk": sprites_ok,
        "phase": snap.get("phase") if isinstance(snap, dict) else None,
        "errors": bucket,
    }


def run_desktop_http_scenario(browser: Browser, url: str) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    attach_error_listeners(page, bucket)

    mp3_responses: list[dict[str, Any]] = []
    page.on(
        "response",
        lambda res: mp3_responses.append({"url": res.url, "status": res.status})
        if ".mp3" in res.url.lower()
        else None,
    )

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(450)
    lobby_overflow = check_no_horizontal_overflow(page)
    lobby_cards = page.evaluate(
        """() => {
            const thumbs = Array.from(document.querySelectorAll('#weapon-selector .weapon-card .weapon-thumb'));
            const weaponThumbsLoaded = thumbs.length === 8 && thumbs.every((img) => img.complete && img.naturalWidth > 0);
            const heroThumbs = Array.from(document.querySelectorAll('#hero-selector .hero-select-card .hero-select-thumb'));
            const heroThumbsLoaded = heroThumbs.length === 4 && heroThumbs.every((img) => img.complete && img.naturalWidth > 0);
            const themeSwatches = Array.from(document.querySelectorAll('#theme-selector .theme-select-card .theme-swatch'));
            const themeSwatchesLoaded = themeSwatches.length === 3 && themeSwatches.every((img) => img.complete && img.naturalWidth > 0);
            const heroWpn = document.getElementById('hero-weapon-thumb');
            const heroWeaponBadgeLoaded = Boolean(heroWpn && heroWpn.complete && heroWpn.naturalWidth > 0);
            return {
                modes: document.querySelectorAll('#mode-selector .mode-card').length,
                heroes: heroThumbs.length,
                heroThumbsLoaded,
                weapons: thumbs.length,
                weaponThumbsCount: thumbs.length,
                weaponThumbsLoaded,
                themes: themeSwatches.length,
                themeSwatchesLoaded,
                qstyles: document.querySelectorAll('#question-style-selector .qstyle-card').length,
                editions: document.querySelectorAll('#edition-tabs .edition-tab').length,
                heroWeaponBadgeLoaded,
            };
        }"""
    )

    # 校验双教材切换：PEP (851词) <-> Join In (1456词)
    page.click('[data-edition-id="joinin"]')
    page.wait_for_timeout(120)
    joinin_tag = page.evaluate("() => document.getElementById('hero-curriculum-tag')?.textContent || ''")
    page.click('[data-edition-id="pep"]')
    page.wait_for_timeout(120)
    pep_tag = page.evaluate("() => document.getElementById('hero-curriculum-tag')?.textContent || ''")
    dual_edition_ui_ok = ("1456" in joinin_tag) and ("851" in pep_tag)

    page.screenshot(path=str(SHOTS_DIR / "01_lobby_desktop.png"))

    # 点击开始守岛冒险，等待 700ms 断言开局静默不吵 + 地形烘焙 + 全图加载 + 帧耗时 + PERK_POOL === 20 + HUD 布局
    page.click("#btn-start-game")
    page.wait_for_timeout(700)
    silent_audio = page.evaluate("() => window.__xiaoyuDebug?.getAudioState?.() || {}")
    silent_ok = silent_audio.get("speakCount", -1) == 0
    init_snap = page.evaluate("() => window.__xiaoyuDebug?.getSnapshot?.() || {}")
    terrain_baked = bool(init_snap.get("terrainBaked") is True)
    all_sprites_ok = bool(
        init_snap.get("heroSpritesLoaded")
        and init_snap.get("weaponsSpriteLoaded")
        and init_snap.get("turretSpritesLoaded")
        and init_snap.get("allThemeTilesLoaded")
    )
    avg_frame_ms = float(init_snap.get("avgFrameMs", 0) or 0)
    perf_ok = avg_frame_ms < 40.0
    perk_pool_size = init_snap.get("perkPoolSize")
    if perk_pool_size is None:
        perk_pool_size = page.evaluate("() => window.__xiaoyuDebug?.getPerkPoolSize?.() || 0")
    perk_pool_ok = int(perk_pool_size or 0) == 20
    desktop_hud = check_hud_layout(page)

    # 8方向主角移动动画遍历验证 (0=E, 1=SE, 2=S, 3=SW, 4=W, 5=NW, 6=N, 7=NE)
    dir8_vecs = [
        (1.0, 0.0),
        (0.71, 0.71),
        (0.0, 1.0),
        (-0.71, 0.71),
        (-1.0, 0.0),
        (-0.71, -0.71),
        (0.0, -1.0),
        (0.71, -0.71),
    ]
    seen_dirs: set[int] = set()
    for vx, vy in dir8_vecs:
        page.evaluate(f"() => window.__xiaoyuDebug.setVirtualInput({{ moveX: {vx}, moveY: {vy} }})")
        s = page.evaluate("() => window.__xiaoyuDebug.step(0.04)")
        if isinstance(s, dict) and isinstance(s.get("hero"), dict):
            seen_dirs.add(int(s["hero"].get("dir8", -1)))
    page.evaluate("() => window.__xiaoyuDebug.setVirtualInput({ moveX: 0, moveY: 0 })")
    dir8_ok = seen_dirs == set(range(8))

    # [C] 干员战术技验证（开局满充能 3 格 -> 释放后消耗并产生星弹）
    charge_before = int((init_snap.get("hero") or {}).get("skillCharge", 0))
    page.keyboard.press("c")
    page.wait_for_timeout(120)
    after_skill_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    charge_after = int((after_skill_snap.get("hero") or {}).get("skillCharge", -1))
    skill_ok = charge_before >= 3 and charge_after == 0 and int(after_skill_snap.get("projectileCount", 0)) >= 8

    page.screenshot(path=str(SHOTS_DIR / "02_day_battle_desktop.png"))

    # 点击「听发音」按钮，断言触发 .mp3 HTTP 200/206 且 speakCount >= 1
    page.click("#btn-speak-word")
    page.wait_for_timeout(650)
    after_speak_audio = page.evaluate("() => window.__xiaoyuDebug?.getAudioState?.() || {}")
    speak_ok = after_speak_audio.get("speakCount", 0) >= 1 and any(
        r["status"] in (200, 206) for r in mp3_responses
    )

    # 弹药消耗与找词满弹联动验证 + 活水词库调度验证
    page.evaluate("() => window.__xiaoyuDebug.setVirtualInput({ firing: true })")
    page.wait_for_timeout(450)
    ammo_fire_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    page.evaluate("() => window.__xiaoyuDebug.setVirtualInput({ firing: false })")

    ammo_after_fire = ammo_fire_snap.get("ammo") if isinstance(ammo_fire_snap, dict) else None
    if ammo_after_fire is None and isinstance(ammo_fire_snap, dict):
        ammo_after_fire = (ammo_fire_snap.get("hero") or {}).get("ammo")
    max_ammo_fire = ammo_fire_snap.get("maxAmmo") if isinstance(ammo_fire_snap, dict) else None
    if max_ammo_fire is None and isinstance(ammo_fire_snap, dict):
        max_ammo_fire = (ammo_fire_snap.get("hero") or {}).get("maxAmmo")
    ammo_consumed_ok = (
        ammo_after_fire is not None
        and max_ammo_fire is not None
        and float(ammo_after_fire) < float(max_ammo_fire)
    )

    page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
    page.wait_for_timeout(180)
    ammo_refill_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    ammo_after_word = ammo_refill_snap.get("ammo") if isinstance(ammo_refill_snap, dict) else None
    if ammo_after_word is None and isinstance(ammo_refill_snap, dict):
        ammo_after_word = (ammo_refill_snap.get("hero") or {}).get("ammo")
    max_ammo_refill = ammo_refill_snap.get("maxAmmo") if isinstance(ammo_refill_snap, dict) else None
    if max_ammo_refill is None and isinstance(ammo_refill_snap, dict):
        max_ammo_refill = (ammo_refill_snap.get("hero") or {}).get("maxAmmo")
    ammo_refill_ok = (
        ammo_after_word is not None
        and max_ammo_refill is not None
        and float(ammo_after_word) == float(max_ammo_refill)
    )
    ammo_ok = ammo_consumed_ok and ammo_refill_ok

    word_progress = ammo_refill_snap.get("wordProgress") if isinstance(ammo_refill_snap, dict) else None
    word_progress_ok = (
        isinstance(word_progress, dict)
        and bool(word_progress.get("currentUnitLabel"))
        and "totalUnits" in word_progress
        and "unlockedCount" in word_progress
        and "rehearsalCount" in word_progress
    )
    hud_pills = page.evaluate(
        """() => ({
            ammoText: (document.getElementById('hud-ammo-pill')?.textContent || '').trim(),
            energyText: (document.getElementById('hud-tower-energy-pill')?.textContent || '').trim(),
            wordProgressText: (document.getElementById('hud-word-progress')?.textContent || '').trim(),
        })"""
    )

    # 连续命中正确目标以验证木/晶/连击即时增长
    before_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    before_wood = before_snap.get("wood", 0)
    before_crystal = before_snap.get("crystal", 0)

    for _ in range(3):
        page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
        page.wait_for_timeout(180)

    after_correct_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    collect_ok = (
        after_correct_snap.get("wood", 0) > before_wood
        and after_correct_snap.get("crystal", 0) > before_crystal
        and after_correct_snap.get("combo", 0) >= 1
    )

    # 故意命中错误目标 1 次，断言出现错词反馈提示且错词数 >= 1
    page.evaluate("() => window.__xiaoyuDebug.hitTarget('wrong')")
    page.wait_for_timeout(240)
    wrong_banner_visible = page.evaluate(
        "() => !document.getElementById('wrong-feedback-banner')?.classList.contains('hidden')"
    )
    mem_stats = page.evaluate("() => window.__xiaoyuDebug.getMemoryStats()")
    wrong_ok = bool(wrong_banner_visible) and mem_stats.get("wrongCount", 0) >= 1

    # 补足资源；期间若触发肉鸽三选一弹窗，先验收并点选关闭，避免遮挡后续建造测试
    perk_tested = False
    perk_modal_state = {"open": False, "cardCount": 0}
    for _ in range(9):
        page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
        page.wait_for_timeout(120)
        is_perk_open = page.evaluate(
            "() => !document.getElementById('modal-perk')?.classList.contains('hidden')"
        )
        if is_perk_open:
            if not perk_tested:
                perk_modal_state = page.evaluate(
                    """() => {
                        const modal = document.getElementById('modal-perk');
                        const cards = document.querySelectorAll('#perk-cards-grid .perk-card');
                        return {
                            open: Boolean(modal && !modal.classList.contains('hidden')),
                            cardCount: cards.length,
                        };
                    }"""
                )
                page.screenshot(path=str(SHOTS_DIR / "11_perk_modal.png"))
                perk_tested = True
            page.click("#perk-cards-grid .perk-card >> nth=0")
            page.wait_for_timeout(180)

    if not perk_tested:
        page.evaluate("() => window.__xiaoyuDebug.triggerPerkChoice()")
        page.wait_for_timeout(260)
        perk_modal_state = page.evaluate(
            """() => {
                const modal = document.getElementById('modal-perk');
                const cards = document.querySelectorAll('#perk-cards-grid .perk-card');
                return {
                    open: Boolean(modal && !modal.classList.contains('hidden')),
                    cardCount: cards.length,
                };
            }"""
        )
        page.screenshot(path=str(SHOTS_DIR / "11_perk_modal.png"))
        if perk_modal_state["cardCount"] >= 1:
            page.click("#perk-cards-grid .perk-card >> nth=0")
            page.wait_for_timeout(200)

    after_perk_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    perk_closed = page.evaluate(
        "() => document.getElementById('modal-perk')?.classList.contains('hidden')"
    )
    active_perks = after_perk_snap.get("activePerks", {}) if isinstance(after_perk_snap, dict) else {}
    perk_ok = (
        perk_modal_state["open"]
        and perk_modal_state["cardCount"] == 3
        and bool(perk_closed)
        and len(active_perks) >= 1
    )

    # 依次前往 4 个基座建 4 类建筑（含 4 建阳光风车）
    page.evaluate("() => window.__xiaoyuDebug.teleport(1200, 560)")
    page.wait_for_timeout(140)
    page.keyboard.press("2")
    page.wait_for_timeout(200)

    page.evaluate("() => window.__xiaoyuDebug.teleport(1200, 1040)")
    page.wait_for_timeout(140)
    page.keyboard.press("1")
    page.wait_for_timeout(200)

    page.evaluate("() => window.__xiaoyuDebug.teleport(1010, 620)")
    page.wait_for_timeout(140)
    page.keyboard.press("3")
    page.wait_for_timeout(200)

    page.evaluate("() => window.__xiaoyuDebug.teleport(1390, 620)")
    page.wait_for_timeout(140)
    page.keyboard.press("4")
    page.wait_for_timeout(220)

    four_build_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    four_buildings = four_build_snap.get("buildings", []) if isinstance(four_build_snap, dict) else []
    has_windmill = any(b.get("type") == "windmill" for b in four_buildings)
    build4_ok = len(four_buildings) >= 4 and has_windmill

    # 在东北角台测试 X 拆除返还资源
    wood_before_demolish = four_build_snap.get("wood", 0)
    crystal_before_demolish = four_build_snap.get("crystal", 0)
    count_before_demolish = len(four_buildings)
    page.keyboard.press("x")
    page.wait_for_timeout(220)
    after_demolish_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    after_demolish_blds = after_demolish_snap.get("buildings", []) if isinstance(after_demolish_snap, dict) else []
    demolish_ok = (
        len(after_demolish_blds) == count_before_demolish - 1
        and (
            after_demolish_snap.get("wood", 0) > wood_before_demolish
            or after_demolish_snap.get("crystal", 0) > crystal_before_demolish
        )
    )

    # 重新补建风车并追加第5种建筑迫击炮(pad_e)，再去北门基座把水枪哨塔升至 Lv3 分支进化
    page.keyboard.press("4")
    page.wait_for_timeout(180)
    page.evaluate("() => window.__xiaoyuDebug.teleport(1430, 800)")
    page.wait_for_timeout(160)
    page.keyboard.press("5")
    page.wait_for_timeout(200)
    page.evaluate("() => window.__xiaoyuDebug.teleport(1200, 560)")
    page.wait_for_timeout(160)
    page.keyboard.press("e")  # Lv1 -> Lv2
    page.wait_for_timeout(220)
    branch_btns_visible = page.evaluate(
        """() => {
            const a = document.getElementById('btn-pad-branch-a');
            const b = document.getElementById('btn-pad-branch-b');
            return Boolean(a && !a.classList.contains('hidden') && b && !b.classList.contains('hidden'));
        }"""
    )
    if branch_btns_visible:
        page.click("#btn-pad-branch-a")
    else:
        page.keyboard.press("e")
    page.wait_for_timeout(240)

    build_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    buildings = build_snap.get("buildings", []) if isinstance(build_snap, dict) else []
    pad_n = next((b for b in buildings if b.get("padId") == "pad_n"), None)
    has_mortar = any(b.get("type") == "mortar" for b in buildings)
    lv3_branch_ok = bool(
        branch_btns_visible
        and pad_n
        and int(pad_n.get("level") or pad_n.get("lv") or 0) >= 3
        and bool(pad_n.get("branch") or pad_n.get("branchId"))
    )
    build_ok = len(buildings) >= 5 and build4_ok and demolish_ok and lv3_branch_ok and has_mortar
    page.screenshot(path=str(SHOTS_DIR / "03_build_and_day_desktop.png"))

    # 切入第 1 夜，验证炮台/迫击炮平滑旋转与风车持续自转
    page.evaluate("() => window.__xiaoyuDebug.forcePhase(1, 'night')")
    page.wait_for_timeout(350)
    angles_t0 = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()?.turretAngles || []")
    mortar_seen = False
    for _ in range(18):
        s_step = page.evaluate("() => window.__xiaoyuDebug.step(0.08)")
        if isinstance(s_step, dict) and int(s_step.get("mortarShellCount", 0)) > 0:
            mortar_seen = True
    angles_t1 = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()?.turretAngles || []")
    turret_rotated = False
    windmill_spun = False
    for a0 in angles_t0:
        a1 = next((x for x in angles_t1 if x.get("padId") == a0.get("padId")), None)
        if not a1:
            continue
        if a0.get("type") in ("turret", "mortar") and abs((a1.get("aimAngle", 0)) - (a0.get("aimAngle", 0))) > 0.02:
            turret_rotated = True
        if a0.get("type") == "windmill" and abs((a1.get("spinAngle", 0)) - (a0.get("spinAngle", 0))) > 0.15:
            windmill_spun = True
    night1_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    page.screenshot(path=str(SHOTS_DIR / "04_night_defense_desktop.png"))

    # 切入第 3 夜 Boss 战
    page.evaluate("() => window.__xiaoyuDebug.forcePhase(3, 'night')")
    page.wait_for_timeout(900)
    page.screenshot(path=str(SHOTS_DIR / "05_boss_night3_desktop.png"))

    # 击倒 Boss 与夜3余怪触发胜利结算弹窗
    for _ in range(35):
        modal_open = page.evaluate(
            "() => !document.getElementById('modal-result')?.classList.contains('hidden')"
        )
        if modal_open:
            break
        hit_boss = page.evaluate("() => window.__xiaoyuDebug.hitTarget('boss')")
        if not hit_boss:
            page.evaluate("() => window.__xiaoyuDebug.hitTarget('enemy')")
        page.wait_for_timeout(160)

    page.wait_for_timeout(350)
    victory_modal_open = page.evaluate(
        "() => !document.getElementById('modal-result')?.classList.contains('hidden')"
    )
    wrong_cards_count = page.evaluate(
        "() => document.querySelectorAll('#result-wrong-list .wrong-word-card').length"
    )
    page.screenshot(path=str(SHOTS_DIR / "06_victory_result_desktop.png"))

    context.close()
    passed = (
        lobby_overflow["ok"]
        and lobby_cards["modes"] == 3
        and lobby_cards["heroes"] == 4
        and lobby_cards["heroThumbsLoaded"]
        and lobby_cards["weapons"] == 8
        and lobby_cards["weaponThumbsLoaded"]
        and lobby_cards["themes"] == 3
        and lobby_cards["themeSwatchesLoaded"]
        and lobby_cards["qstyles"] == 5
        and lobby_cards["editions"] == 2
        and dual_edition_ui_ok
        and lobby_cards["heroWeaponBadgeLoaded"]
        and all_sprites_ok
        and dir8_ok
        and skill_ok
        and perk_pool_ok
        and terrain_baked
        and perf_ok
        and desktop_hud["ok"]
        and silent_ok
        and speak_ok
        and ammo_ok
        and word_progress_ok
        and collect_ok
        and wrong_ok
        and build_ok
        and turret_rotated
        and windmill_spun
        and mortar_seen
        and perk_ok
        and night1_snap.get("phase") == "night"
        and bool(victory_modal_open)
        and wrong_cards_count >= 1
        and not has_any_errors(bucket)
    )
    return {
        "name": "2_desktop_http_1280x800",
        "passed": passed,
        "lobbyOverflow": lobby_overflow,
        "lobbyCards": lobby_cards,
        "dualEditionUiOk": dual_edition_ui_ok,
        "allSpritesOk": all_sprites_ok,
        "dir8Ok": dir8_ok,
        "seenDirs": sorted(seen_dirs),
        "skillOk": skill_ok,
        "turretRotated": turret_rotated,
        "windmillSpun": windmill_spun,
        "mortarSeen": mortar_seen,
        "perkPoolSize": perk_pool_size,
        "perkPoolOk": perk_pool_ok,
        "terrainBaked": terrain_baked,
        "avgFrameMs": avg_frame_ms,
        "desktopHud": desktop_hud,
        "silentStartOk": silent_ok,
        "speakOk": speak_ok,
        "ammoConsumedOk": ammo_consumed_ok,
        "ammoAfterFire": ammo_after_fire,
        "ammoRefillOk": ammo_refill_ok,
        "ammoAfterWord": ammo_after_word,
        "maxAmmo": max_ammo_refill,
        "wordProgressOk": word_progress_ok,
        "wordProgress": word_progress,
        "hudPills": hud_pills,
        "mp3Statuses": [r["status"] for r in mp3_responses],
        "collectOk": collect_ok,
        "wrongOk": wrong_ok,
        "build4Ok": build4_ok,
        "hasMortar": has_mortar,
        "demolishOk": demolish_ok,
        "lv3BranchOk": lv3_branch_ok,
        "buildCount": len(buildings),
        "perkOk": perk_ok,
        "activePerks": active_perks,
        "victoryModalOpen": victory_modal_open,
        "resultWrongCards": wrong_cards_count,
        "errors": bucket,
    }


def run_ipad_scenario(browser: Browser, url: str) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 1024, "height": 768})
    page = context.new_page()
    attach_error_listeners(page, bucket)

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(300)
    lobby_overflow = check_no_horizontal_overflow(page)

    page.click("#btn-start-game")
    page.wait_for_timeout(450)
    play_overflow = check_no_horizontal_overflow(page)
    hud = check_hud_layout(page)
    page.screenshot(path=str(SHOTS_DIR / "07_ipad_play.png"))

    context.close()
    passed = lobby_overflow["ok"] and play_overflow["ok"] and hud["ok"] and not has_any_errors(bucket)
    return {
        "name": "3_ipad_1024x768",
        "passed": passed,
        "lobbyOverflow": lobby_overflow,
        "playOverflow": play_overflow,
        "hud": hud,
        "errors": bucket,
    }


def run_mobile_landscape_scenario(browser: Browser, url: str) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 844, "height": 390}, has_touch=True)
    page = context.new_page()
    attach_error_listeners(page, bucket)

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(300)
    lobby_overflow = check_no_horizontal_overflow(page)
    page.click("#btn-start-game")
    page.wait_for_timeout(450)

    play_overflow = check_no_horizontal_overflow(page)
    hud = check_hud_layout(page)

    touch_check = page.evaluate(
        """() => {
            const tc = document.getElementById('touch-controls');
            const visible = tc && !tc.classList.contains('hidden');
            const btns = ['btn-touch-attack', 'btn-touch-roll', 'btn-touch-build', 'btn-touch-speak', 'btn-touch-skill'];
            const outOfView = [];
            for (const id of btns) {
                const r = document.getElementById(id)?.getBoundingClientRect();
                if (!r || r.width === 0) {
                    outOfView.push(id + ':hidden');
                } else if (r.left < 0 || r.top < 0 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
                    outOfView.push(id + ':oob');
                }
            }
            return { visible, outOfView, ok: Boolean(visible) && outOfView.length === 0 };
        }"""
    )

    before = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()?.hero")
    box = page.evaluate(
        """() => {
            const r = document.getElementById('joystick-base').getBoundingClientRect();
            return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
        }"""
    )
    page.mouse.move(box["cx"], box["cy"])
    page.mouse.down()
    page.mouse.move(box["cx"] + 36, box["cy"] - 18, steps=6)
    page.wait_for_timeout(200)
    dragging_hidden_ok = page.evaluate(
        "() => Boolean(document.getElementById('touch-joystick')?.classList.contains('is-dragging'))"
    )
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS_DIR / "08_mobile_landscape.png"))
    page.mouse.up()
    page.wait_for_timeout(120)
    released_restored_ok = page.evaluate(
        "() => !document.getElementById('touch-joystick')?.classList.contains('is-dragging')"
    )

    after = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()?.hero")
    moved = False
    if before and after:
        dx = abs((after.get("x", 0)) - (before.get("x", 0)))
        dy = abs((after.get("y", 0)) - (before.get("y", 0)))
        moved = (dx + dy) > 8

    context.close()
    passed = (
        lobby_overflow["ok"]
        and play_overflow["ok"]
        and hud["ok"]
        and touch_check["ok"]
        and moved
        and dragging_hidden_ok
        and released_restored_ok
        and not has_any_errors(bucket)
    )
    return {
        "name": "4_mobile_landscape_844x390",
        "passed": passed,
        "lobbyOverflow": lobby_overflow,
        "playOverflow": play_overflow,
        "hud": hud,
        "touchCheck": touch_check,
        "joystickIsDraggingOk": dragging_hidden_ok,
        "joystickReleasedOk": released_restored_ok,
        "heroMovedByJoystick": moved,
        "beforeHero": before,
        "afterHero": after,
        "errors": bucket,
    }


def run_mobile_portrait_scenario(browser: Browser, url: str) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
    page = context.new_page()
    attach_error_listeners(page, bucket)

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(300)
    lobby_overflow = check_no_horizontal_overflow(page)
    page.screenshot(path=str(SHOTS_DIR / "09_mobile_portrait_lobby.png"))

    page.click("#btn-start-game")
    page.wait_for_timeout(450)
    play_overflow = check_no_horizontal_overflow(page)
    hud = check_hud_layout(page)
    aspect = check_canvas_aspect(page)
    page.screenshot(path=str(SHOTS_DIR / "10_mobile_portrait_play.png"))

    context.close()
    passed = (
        lobby_overflow["ok"]
        and play_overflow["ok"]
        and hud["ok"]
        and aspect["ok"]
        and not has_any_errors(bucket)
    )
    return {
        "name": "5_mobile_portrait_390x844",
        "passed": passed,
        "lobbyOverflow": lobby_overflow,
        "playOverflow": play_overflow,
        "hud": hud,
        "canvasAspect": aspect,
        "errors": bucket,
    }


def run_modes_and_weapons_scenario(browser: Browser, url: str) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    attach_error_listeners(page, bucket)

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(300)

    # 1) 切换到「回旋彩墨镖 + 无尽割草」进场
    page.click('[data-mode-id="endless"]')
    page.click('[data-weapon-id="boomerang"]')
    page.wait_for_timeout(150)
    page.click("#btn-start-game")
    page.wait_for_timeout(550)

    # 开火产生回旋镖
    page.evaluate("() => window.__xiaoyuDebug.setVirtualInput({ firing: true })")
    page.wait_for_timeout(360)
    endless_snap_fire = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    page.evaluate("() => window.__xiaoyuDebug.setVirtualInput({ firing: false })")

    page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
    page.wait_for_timeout(200)
    endless_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    page.screenshot(path=str(SHOTS_DIR / "12_endless_mode.png"))

    boomerang_fired = False
    if isinstance(endless_snap_fire, dict):
        boomerang_fired = (
            len(endless_snap_fire.get("boomerangs", []) or []) > 0
            or len(endless_snap_fire.get("projectiles", []) or []) > 0
            or int(endless_snap_fire.get("boomerangCount", 0) or 0) > 0
            or int(endless_snap_fire.get("projectileCount", 0) or 0) > 0
        )

    endless_ok = (
        isinstance(endless_snap, dict)
        and endless_snap.get("mode") == "endless"
        and endless_snap.get("weaponId") == "boomerang"
        and boomerang_fired
        and endless_snap.get("wordsLearnedCount", 0) >= 1
    )

    # 2) 返回大厅切换到「连锁闪电笔 + 极速突袭」进场
    page.click("#btn-back-lobby")
    page.wait_for_timeout(250)
    page.click('[data-mode-id="blitz"]')
    page.click('[data-weapon-id="lightning"]')
    page.wait_for_timeout(150)
    page.click("#btn-start-game")
    page.wait_for_timeout(550)

    page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
    page.wait_for_timeout(220)
    page.evaluate("() => window.__xiaoyuDebug.hitTarget('enemy')")
    page.wait_for_timeout(220)
    blitz_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    page.screenshot(path=str(SHOTS_DIR / "13_blitz_mode.png"))

    blitz_ok = (
        isinstance(blitz_snap, dict)
        and blitz_snap.get("mode") == "blitz"
        and blitz_snap.get("weaponId") == "lightning"
        and float(blitz_snap.get("blitzScore", 0) or 0) > 0
    )

    context.close()
    passed = endless_ok and blitz_ok and not has_any_errors(bucket)
    return {
        "name": "6_modes_and_weapons_1280x800",
        "passed": passed,
        "endlessOk": endless_ok,
        "endlessMode": endless_snap.get("mode") if isinstance(endless_snap, dict) else None,
        "endlessWeapon": endless_snap.get("weaponId") if isinstance(endless_snap, dict) else None,
        "boomerangFired": boomerang_fired,
        "blitzOk": blitz_ok,
        "blitzMode": blitz_snap.get("mode") if isinstance(blitz_snap, dict) else None,
        "blitzWeapon": blitz_snap.get("weaponId") if isinstance(blitz_snap, dict) else None,
        "blitzScore": blitz_snap.get("blitzScore") if isinstance(blitz_snap, dict) else 0,
        "errors": bucket,
    }


def run_v4_themes_and_qstyles_scenario(browser: Browser, url: str) -> dict[str, Any]:
    bucket = new_error_bucket()
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    attach_error_listeners(page, bucket)

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(350)

    # 1) 樱花枫林岛 + 团团骑士 + 幻彩星辰弓 + 剑桥 Join In + 看词选义 (choose_meaning)
    page.click('[data-edition-id="joinin"]')
    page.click('[data-hero-id="bubble_knight"]')
    page.click('[data-weapon-id="star_bow"]')
    page.click('[data-theme-id="sakura"]')
    page.click('[data-qstyle-id="choose_meaning"]')
    page.wait_for_timeout(150)
    page.click("#btn-start-game")
    page.wait_for_timeout(650)

    s_meaning = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
    page.wait_for_timeout(180)
    page.screenshot(path=str(SHOTS_DIR / "14_sakura_hero_battle.png"))

    # 回归断言 1：夜晚降临后（跨多次 140ms HUD 同步），看英找中宝箱提示栏必须保持英文而非覆盖成中文
    page.evaluate("() => window.__xiaoyuDebug.forcePhase(1, 'night')")
    page.wait_for_timeout(450)
    s_meaning_night = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    night_crate_txt = page.evaluate("() => document.getElementById('night-crate-zh')?.textContent || ''")
    night_en = (s_meaning_night.get("bountyWord") or {}).get("en", "") if isinstance(s_meaning_night, dict) else ""
    night_zh = (s_meaning_night.get("bountyWord") or {}).get("zh", "") if isinstance(s_meaning_night, dict) else ""
    night_crate_no_zh_to_zh = bool(night_en) and (night_en in night_crate_txt) and (not night_zh or night_zh not in night_crate_txt)

    choose_meaning_ok = bool(
        isinstance(s_meaning, dict)
        and s_meaning.get("heroId") == "bubble_knight"
        and s_meaning.get("arenaTheme") == "sakura"
        and s_meaning.get("resolvedQuestionMode") == "choose_meaning"
        and int((s_meaning.get("hero") or {}).get("shield", 0)) >= 50
        and night_crate_no_zh_to_zh
    )

    # 2) 返回大厅切 听音辨词 (listen) 并断言题板既不泄漏英文拼写也不泄漏中文释义
    page.click("#btn-back-lobby")
    page.wait_for_timeout(200)
    page.click('[data-hero-id="spark_cat"]')
    page.click('[data-weapon-id="flame_cannon"]')
    page.click('[data-theme-id="citadel"]')
    page.click('[data-qstyle-id="listen"]')
    page.wait_for_timeout(150)
    page.click("#btn-start-game")
    page.wait_for_timeout(650)

    s_listen = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    listen_zh_txt = page.evaluate("() => document.getElementById('bounty-zh')?.textContent || ''")
    listen_en = (s_listen.get("bountyWord") or {}).get("en", "") if isinstance(s_listen, dict) else ""
    listen_word_zh = (s_listen.get("bountyWord") or {}).get("zh", "") if isinstance(s_listen, dict) else ""
    listen_no_leak = (
        bool(listen_en)
        and (listen_en.lower() not in listen_zh_txt.lower())
        and (not listen_word_zh or listen_word_zh not in listen_zh_txt)
    )
    listen_ok = bool(
        isinstance(s_listen, dict)
        and s_listen.get("arenaTheme") == "citadel"
        and s_listen.get("resolvedQuestionMode") == "listen"
        and listen_no_leak
    )

    # 在古堡场景建造迫击炮并截一张古堡战斗图
    page.evaluate("() => window.__xiaoyuDebug.teleport(1430, 800)")
    page.wait_for_timeout(140)
    page.keyboard.press("5")
    page.wait_for_timeout(180)
    page.evaluate("() => window.__xiaoyuDebug.forcePhase(1, 'night')")
    page.wait_for_timeout(450)
    page.screenshot(path=str(SHOTS_DIR / "15_citadel_mortar_battle.png"))

    # 3) 返回大厅切 星光小鹿 + 棱镜激光炮 + 音节拼读 (phonics)：断言未击破音节遮罩不泄题，击破第1段仅亮第1段
    page.click("#btn-back-lobby")
    page.wait_for_timeout(200)
    page.click('[data-hero-id="star_deer"]')
    page.click('[data-weapon-id="prism_laser"]')
    page.click('[data-qstyle-id="phonics"]')
    page.wait_for_timeout(150)
    page.click("#btn-start-game")
    page.wait_for_timeout(650)

    s_phonics = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    phonics_slots_visible = page.evaluate(
        "() => !document.getElementById('phonics-slots')?.classList.contains('hidden')"
    )
    steps = (s_phonics.get("phonicsState") or {}).get("steps", []) if isinstance(s_phonics, dict) else []
    initial_slots_arr = page.evaluate("() => Array.from(document.querySelectorAll('#phonics-slots .phonics-slot')).map(e => e.textContent || '')")
    page.screenshot(path=str(SHOTS_DIR / "16_phonics_masked.png"))
    phonics_masked_before = len(steps) >= 2 and len(initial_slots_arr) == len(steps) and all(
        steps[i] not in initial_slots_arr[i] for i in range(len(steps))
    )

    before_words = int(s_phonics.get("wordsLearnedCount", 0)) if isinstance(s_phonics, dict) else 0
    page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
    page.wait_for_timeout(160)
    mid_slots_arr = page.evaluate("() => Array.from(document.querySelectorAll('#phonics-slots .phonics-slot')).map(e => e.textContent || '')")
    phonics_step0_revealed_only = (
        len(steps) >= 2
        and len(mid_slots_arr) == len(steps)
        and (steps[0] in mid_slots_arr[0])
        and (steps[1] not in mid_slots_arr[1])
    )

    for _ in range(len(steps)):
        cur_snap = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
        if int(cur_snap.get("wordsLearnedCount", 0)) > before_words:
            break
        page.evaluate("() => window.__xiaoyuDebug.hitTarget('correct')")
        page.wait_for_timeout(150)
    after_phonics = page.evaluate("() => window.__xiaoyuDebug.getSnapshot()")
    phonics_ok = bool(
        isinstance(s_phonics, dict)
        and s_phonics.get("resolvedQuestionMode") == "phonics"
        and phonics_slots_visible
        and phonics_masked_before
        and phonics_step0_revealed_only
        and len(steps) >= 2
        and int(after_phonics.get("wordsLearnedCount", 0)) > before_words
    )

    context.close()
    passed = choose_meaning_ok and listen_ok and phonics_ok and not has_any_errors(bucket)
    return {
        "name": "7_v4_themes_heroes_qstyles_1280x800",
        "passed": passed,
        "chooseMeaningOk": choose_meaning_ok,
        "nightCrateNoZhToZh": night_crate_no_zh_to_zh,
        "nightCrateText": night_crate_txt,
        "listenOk": listen_ok,
        "listenNoLeak": listen_no_leak,
        "phonicsOk": phonics_ok,
        "phonicsMaskedBefore": phonics_masked_before,
        "phonicsStep0RevealedOnly": phonics_step0_revealed_only,
        "phonicsSteps": steps,
        "errors": bucket,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="小鱼岛守卫战 v4.0 Playwright 7 维度全端验收脚本")
    parser.add_argument("--url", default="http://127.0.0.1:8915", help="本地 HTTP 服务地址")
    parser.add_argument(
        "--file",
        action="store_true",
        help="显式包含/仅运行 file:/// 校验（默认同时跑全 7 场景）",
    )
    parser.add_argument(
        "--file-only",
        action="store_true",
        help="只跑 file:/// 离线直开场景",
    )
    args = parser.parse_args()

    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    results: list[dict[str, Any]] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=EDGE_PATH, headless=True)
        try:
            results.append(run_file_scenario(browser))
            if not args.file_only:
                results.append(run_desktop_http_scenario(browser, args.url))
                results.append(run_ipad_scenario(browser, args.url))
                results.append(run_mobile_landscape_scenario(browser, args.url))
                results.append(run_mobile_portrait_scenario(browser, args.url))
                results.append(run_modes_and_weapons_scenario(browser, args.url))
                results.append(run_v4_themes_and_qstyles_scenario(browser, args.url))
        finally:
            browser.close()

    all_passed = all(r.get("passed") for r in results)
    summary = {
        "allPassed": all_passed,
        "totalScenarios": len(results),
        "passedCount": sum(1 for r in results if r.get("passed")),
        "shotsDir": str(SHOTS_DIR),
        "scenarios": results,
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
