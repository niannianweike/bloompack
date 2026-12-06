import json
import random
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r"D:\aijiaoyu\xiaoyu-gate-rush")
VERIFY_DIR = ROOT / "_verify"
VERIFY_DIR.mkdir(parents=True, exist_ok=True)

EDGE_EXE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
HTTP_URL = "http://127.0.0.1:8918/index.html"
FILE_URL = "file:///" + str(ROOT / "index.html").replace("\\", "/")


def check_viewport_metrics(page, label):
    metrics = page.evaluate("""() => {
        const doc = document.documentElement;
        const overflowX = doc.scrollWidth > doc.clientWidth;
        const c = document.getElementById('gameCanvas');
        const r = c.getBoundingClientRect();
        const ratio = r.width / Math.max(1, r.height);
        const targetRatio = 9 / 16;
        const ratioDiffPct = Math.abs(ratio - targetRatio) / targetRatio * 100;
        return {
            scrollWidth: doc.scrollWidth,
            clientWidth: doc.clientWidth,
            overflowX,
            canvasW: Math.round(r.width),
            canvasH: Math.round(r.height),
            ratioDiffPct: Number(ratioDiffPct.toFixed(2)),
        };
    }""")
    assert not metrics["overflowX"], f"[{label}] horizontal overflow: {metrics}"
    assert metrics["ratioDiffPct"] < 2.5, f"[{label}] canvas ratio distorted: {metrics}"
    print(f"[VIEWPORT OK] {label}: {metrics}")


def run_all():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=EDGE_EXE, headless=True)

        # 1. file:/// 离线直开验证
        print("=== 1. FILE:/// OFFLINE CHECK ===")
        ctx_file = browser.new_context(viewport={"width": 1280, "height": 800})
        page_file = ctx_file.new_page()
        f_errors = []
        f_ext_reqs = []
        page_file.on("console", lambda m: f_errors.append(m.text) if m.type == "error" else None)
        page_file.on("pageerror", lambda e: f_errors.append(str(e)))
        page_file.on("request", lambda req: f_ext_reqs.append(req.url) if req.url.startswith("http") else None)

        page_file.goto(FILE_URL, wait_until="networkidle")
        page_file.wait_for_timeout(400)
        self_tests = page_file.evaluate("() => window.__xiaoyuDebug.runSelfTests()")
        for k, v in self_tests.items():
            assert v["pass"], f"file:/// selfTest failed {k}: {v}"
        page_file.click("#btnStartRun")
        page_file.wait_for_timeout(400)
        st_file = page_file.evaluate("() => window.__xiaoyuDebug.getState()")
        assert st_file["phase"] == "running", f"file:/// failed start: {st_file}"
        assert len(f_errors) == 0, f"file:/// console/page errors: {f_errors}"
        assert len(f_ext_reqs) == 0, f"file:/// external reqs: {f_ext_reqs}"
        print("[FILE_OK]", self_tests)
        ctx_file.close()

        # 2. HTTP 桌面 1280x800 全流程（英语双教材 + 盲听真音 + 答对/答错 + Boss 结算）
        print("=== 2. DESKTOP 1280x800 ENGLISH + BLIND + BOSS ===")
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        errs = []
        mp3_hits = []
        failed_reqs = []
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("response", lambda resp: (
            mp3_hits.append((resp.url, resp.status)) if "/assets/audio/words/" in resp.url else None,
            failed_reqs.append((resp.url, resp.status)) if resp.status >= 400 and "favicon" not in resp.url else None,
        ))

        page.goto(HTTP_URL, wait_until="networkidle")
        page.wait_for_timeout(400)
        unit_info = page.evaluate("""() => {
            const sel = document.getElementById('selUnit');
            return { count: sel.options.length, text: sel.options[sel.selectedIndex]?.textContent || '' };
        }""")
        assert unit_info["count"] >= 3 and len(unit_info["text"]) > 2, f"Unit select empty: {unit_info}"
        check_viewport_metrics(page, "Desktop-1280x800-Lobby")
        page.screenshot(path=str(VERIFY_DIR / "01_desktop_lobby.png"))

        # 切 Join In 教材 + 盲听模式检查 MP3 加载
        page.click("#btnEdJoinIn")
        page.click('[data-eng-mode="listen_en"]')
        page.wait_for_timeout(150)
        page.click("#btnStartRun")
        page.wait_for_timeout(600)
        st_blind = page.evaluate("() => window.__xiaoyuDebug.getState()")
        assert st_blind["engMode"] == "listen_en" and st_blind["edition"] == "joinin"
        assert len(mp3_hits) >= 1 and mp3_hits[-1][1] in (200, 206), f"Blind MP3 failed: {mp3_hits}"
        page.screenshot(path=str(VERIFY_DIR / "02_desktop_english_blind.png"))

        # 回大厅切回 PEP 看义撞词并完成一局（含故意错1次触发1.1s轻纠错条）
        page.click("#btnPauseToggle")
        page.click("#btnBackLobby")
        page.click("#btnEdPep")
        page.click('[data-eng-mode="zh_to_en"]')
        page.click("#btnStartRun")
        page.wait_for_timeout(350)

        # 故意错 1 道题验证轻纠错条与错词记录
        page.evaluate("() => window.__xiaoyuDebug.forcePassGate(false)")
        page.wait_for_timeout(150)
        corr_visible = page.is_visible("#correctionBar")
        assert corr_visible, "Correction bar should show on wrong answer!"
        page.screenshot(path=str(VERIFY_DIR / "03_desktop_correction.png"))

        # 剩余全部答对通关到 Boss
        for _ in range(10):
            st = page.evaluate("() => window.__xiaoyuDebug.getState()")
            if st["phase"] != "running":
                break
            page.evaluate("() => window.__xiaoyuDebug.forcePassGate(true)")
            page.wait_for_timeout(100)

        # Boss 阶段截图并等结算
        page.wait_for_timeout(650)
        st_boss = page.evaluate("() => window.__xiaoyuDebug.getState()")
        if st_boss["phase"] == "boss":
            page.screenshot(path=str(VERIFY_DIR / "04_desktop_boss_clash.png"))

        page.wait_for_function("() => ['won', 'lost'].includes(window.__xiaoyuDebug.getState().phase)", timeout=12000)
        page.wait_for_timeout(250)
        st_end = page.evaluate("() => window.__xiaoyuDebug.getState()")
        assert st_end["phase"] == "won", f"Expected English win: {st_end}"
        page.screenshot(path=str(VERIFY_DIR / "05_desktop_result.png"))
        print("[ENGLISH_PASS]", st_end["score"], "mp3_hits=", len(mp3_hits))

        # 3. 数学模式通关测试（切到 3 年级 + 跑完10门包括策略门）
        print("=== 3. MATH GRADE 3 RUN ===")
        page.click("#btnResultLobby")
        page.click("#tabSubjMath")
        page.click('[data-math-grade="g3"]')
        page.click("#btnStartRun")
        page.wait_for_timeout(350)
        page.screenshot(path=str(VERIFY_DIR / "06_desktop_math_play.png"))

        for _ in range(11):
            st = page.evaluate("() => window.__xiaoyuDebug.getState()")
            if st["phase"] != "running":
                break
            page.evaluate("() => window.__xiaoyuDebug.forcePassGate(true)")
            page.wait_for_timeout(90)

        page.wait_for_function("() => ['won', 'lost'].includes(window.__xiaoyuDebug.getState().phase)", timeout=12000)
        st_math_end = page.evaluate("() => window.__xiaoyuDebug.getState()")
        assert st_math_end["phase"] == "won", f"Expected Math win: {st_math_end}"
        print("[MATH_PASS]", st_math_end["score"])
        assert len(errs) == 0 and len(failed_reqs) == 0, f"Desktop errors={errs} reqs={failed_reqs}"
        ctx.close()

        # 4. iPad 1024x768 + 手机 390x844 + 小屏手机 375x667 视口实测
        print("=== 4. MULTI-VIEWPORT (iPad & Mobile) ===")
        for label, vw, vh, shot in [
            ("iPad-1024x768", 1024, 768, "07_ipad_play.png"),
            ("Mobile-390x844", 390, 844, "08_mobile_390_lobby.png"),
            ("Mobile-375x667", 375, 667, "09_mobile_375_play.png"),
        ]:
            c_vp = browser.new_context(viewport={"width": vw, "height": vh})
            p_vp = c_vp.new_page()
            vp_errs = []
            p_vp.on("console", lambda m: vp_errs.append(m.text) if m.type == "error" else None)
            p_vp.on("pageerror", lambda e: vp_errs.append(str(e)))
            p_vp.goto(HTTP_URL, wait_until="networkidle")
            p_vp.wait_for_timeout(300)
            check_viewport_metrics(p_vp, label + "-Lobby")
            if label == "Mobile-390x844":
                p_vp.screenshot(path=str(VERIFY_DIR / shot))
                p_vp.click("#btnStartRun")
                p_vp.wait_for_timeout(450)
                check_viewport_metrics(p_vp, label + "-Play")
                p_vp.screenshot(path=str(VERIFY_DIR / "10_mobile_390_play.png"))
            else:
                p_vp.click("#btnStartRun")
                p_vp.wait_for_timeout(450)
                check_viewport_metrics(p_vp, label + "-Play")
                p_vp.screenshot(path=str(VERIFY_DIR / shot))
            assert len(vp_errs) == 0, f"[{label}] errors: {vp_errs}"
            c_vp.close()

        # 5. OpenGame 四画像熊孩子压测 (personaAudit: idle / masher / edge_sweeper / hesitant)
        print("=== 5. OPENGAME 4-PERSONA AUDIT ===")
        c_p = browser.new_context(viewport={"width": 390, "height": 844})
        p_p = c_p.new_page()
        p_errs = []
        p_p.on("console", lambda m: p_errs.append(m.text) if m.type == "error" else None)
        p_p.on("pageerror", lambda e: p_errs.append(str(e)))
        p_p.goto(HTTP_URL, wait_until="networkidle")

        # 5a. idle (调快速度让挂机不操作自然跑完到结算)
        p_p.evaluate("() => window.__xiaoyuDebug.tuning.set({ speeds: { normal: { zPerSec: 2.2 } } })")
        p_p.click("#btnStartRun")
        p_p.wait_for_function("() => ['won', 'lost'].includes(window.__xiaoyuDebug.getState().phase)", timeout=15000)
        st_idle = p_p.evaluate("() => window.__xiaoyuDebug.getState()")
        print("[PERSONA_IDLE_OK] phase=", st_idle["phase"], "squad=", st_idle["squad"])

        # 5b. masher (随机高频乱点画布与按键)
        p_p.click("#btnPlayAgain")
        p_p.wait_for_timeout(150)
        for _ in range(25):
            rx = random.randint(20, 370)
            ry = random.randint(150, 780)
            p_p.mouse.click(rx, ry)
            p_p.keyboard.press(random.choice(["ArrowLeft", "ArrowRight", "1", "2", "3"]))
            p_p.wait_for_timeout(40)
        st_mash = p_p.evaluate("() => window.__xiaoyuDebug.getState()")
        assert str(st_mash["squad"]).lower() != "nan" and str(st_mash["score"]).lower() != "nan"
        print("[PERSONA_MASHER_OK] squad=", st_mash["squad"], "score=", st_mash["score"])

        # 5c. edge_sweeper (贴左右边缘滑动并测横向滚动为0)
        for _ in range(8):
            p_p.mouse.move(8, 520)
            p_p.mouse.down()
            p_p.mouse.move(382, 520, steps=6)
            p_p.mouse.up()
            p_p.wait_for_timeout(30)
        check_viewport_metrics(p_p, "Persona-EdgeSweeper")

        # 5d. hesitant (反复暂停/重开/切学科)
        p_p.click("#btnPauseToggle")
        p_p.wait_for_timeout(100)
        p_p.click("#btnResume")
        p_p.wait_for_timeout(100)
        p_p.click("#btnPauseToggle")
        p_p.click("#btnBackLobby")
        p_p.click("#tabSubjMath")
        p_p.click("#tabSubjEnglish")
        assert len(p_errs) == 0, f"Persona errors: {p_errs}"
        print("[PERSONA_HESITANT_OK] 0 errors")
        c_p.close()

        browser.close()
        print("ALL_E2E_AND_PERSONA_PASS")


if __name__ == "__main__":
    run_all()
