# 小鱼彩墨行动（Ink Squad · 小鱼书包单词彩墨水枪）v6.0

> 面向小学 3–6 年级的纯前端 2D 英语背单词互动小游戏（湖北双城满血版）—— 阳光绘本 × 彩墨水枪，零枪械暴力、零毒舌嘲讽、零概率抽卡，支持电脑、iPad 与手机浏览器及离线 `file:///` 直开（整包约 `14.39 MB`，`1,702` 文件）。

- **在线试玩（念念微课官网）**：https://niannianweike.top/tools/xiaoyu-word-splash/
- **在线试玩（GitHub Pages）**：https://yuyuyu10021.github.io/xiaoyu-word-splash/

## 核心亮点

1. **湖北双城双教材全 8 册一键切换**
   - **人教 PEP（襄阳/湖北通用）**：覆盖三年级上册至六年级下册全 8 册、40 单元 **851 词**（`data/words_pep.js`）。
   - **剑桥 Join In（武汉专版）**：覆盖外研社剑桥小学英语三上至六下全 8 册、63 单元 **1,456 词**（`data/words_joinin.js`），保留原书 `Starter` / `Unit 1~6` / `拓展篇` 分组。
   - **FSRS-6 记忆调度**：集成纯 ESM 版 `ts-fsrs`（MIT），按教材独立追踪掌握度、错词优先回炉并支持收藏词与自定义导入词表。
2. **全词库 1,622 词离线美音朗读**
   - 覆盖双教材并集全部 **1,622** 个唯一英文单词，预合成并压缩为单声道 `22050Hz 24kbps` 离线 MP3（`assets/audio/words/`，共 `8.68 MB`），配合 Web Audio 升调音阶连击反馈（`C5 → D5 → E5 → F5 → 和弦`），支持点击「听发音」或空格随时跟读。
3. **高区分度易混干扰项 + 3→6 年级阶梯爬坡**
   - 内置 50+ 组形近易混簇（如 `younger/bigger/longer/stronger`、`and/hand/band/land`）+ Levenshtein 编辑距离 + 同尾韵加权与同义词冲突过滤，自然拼读同步优先抽取 `ee/ea`、`sh/ch/th` 等形近音节块。
   - **3→6 年级 8 阶梯爬坡模式**：70% 本册新词 + 30% 前置低年级错词/到期词动态组卷，准确率 ≥80% 自动晋级并奖励星币，未达标不掉阶。
4. **四种训练模式 & 8 把可解锁水枪 & 3 尊大魔王 Boss**
   - **听音选词 / 自然拼读积木 / 键盘拼写 / 混合突击**四模式一键切换，配备轻松 / 标准 / 硬核三档难度。
   - **8 把水枪**各有独立造型、发射音效与 Canvas 专属彩墨弹道特效，战备水枪库内置实时靶场试射。
   - 4 类彩墨小怪 + **DJ 墨水大魔王 / 深海章鱼机甲王 / 积木暴龙霸王** 三大 Boss（红区 `COUNTER!` 完美打断双倍破甲）。

## 本地运行与离线打包

- 直接双击打开 `index.html`（已内嵌离线合包 `js/app.bundle.js`），或在本目录启动静态 HTTP 服务器：
  ```bash
  python -m http.server 8910
  ```
- 修改源码或词库后重新生成离线单包：
  ```bash
  node build_bundle.mjs
  ```

## 开源致谢

- FSRS 记忆调度算法：`ts-fsrs`（MIT License）
- 人教版 PEP 3–6 年级词库参考：`cyforkk/pep-english-words`（MIT License）
- 剑桥 Join In 3–6 年级词库参考：`busiyiworld/maimemo-export` & `TimeTravelCoder/vocabulary-memory-print-system`（MIT License）
- 交互音效：`Kenney` Game Audio（CC0 1.0 Public Domain）
