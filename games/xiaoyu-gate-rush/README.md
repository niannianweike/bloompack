# 小鱼极速冲刺（Fish Gate Rush）v1.0

> 面向小学 1–6 年级的 9:16 竖屏双科单手教育跑酷小游戏 —— 阳光海滨彩虹公路 × 零弹窗撞门召唤小鱼小队，支持 **英语双教材 16 册（1,622 词离线美音）⇄ 数学 1–6 年级课标口算** 一键切换，兼容电脑、iPad、手机及纯离线 `file:///` 直开。

- **在线试玩（念念微课官网）**：https://niannianweike.top/tools/xiaoyu-gate-rush/
- **在线试玩（GitHub Pages）**：https://yuyuyu10021.github.io/xiaoyu-gate-rush/

## 核心亮点

1. **英语双教材 16 册 × 1,622 词离线真音**
   - 内置 **人教 PEP（襄阳/通用 851 词）⇄ 剑桥 Join In（武汉专版 1,456 词）** 全 8 册单元，集成 `ts-fsrs` 遗忘曲线调度与 50+ 组形近易混干扰项。
   - 支持 **看义撞词 / 看词撞义 / 盲听冲刺（+35% 星币赏金）** 三种跑酷模式及「错词专练」。
2. **小学 1–6 年级课标口算 + 策略倍增门**
   - 覆盖一年级 20 以内凑十法到六年级分数/百分数/平方速算，搭配针对性易错干扰项。
   - 每 3 扇题门自动插入双车道「策略增益门」（如 `+8 队员` vs `×2 翻倍`），边跑酷边心算博弈。
3. **4 位原创小鱼干员 + 终点 Boss 对撞**
   - 小鱼队长（连对增员）、团团骑士（开局护盾）、喵呜技师（氮气延长）、鹿鸣星使（盲听加成与宽容减速）。
   - 跑完 10 扇门全军冲锋撞碎终点大墨水怪 Boss，结算提供错题复盘与美音重听。

## 本地运行与离线合包

- 直接双击打开 `index.html`（已内嵌双协议离线单包 `js/app.bundle.js`），或在本目录启动静态服务：
  ```bash
  python -m http.server 8918
  ```
- 修改源码后重新打包 `js/app.bundle.js`：
  ```bash
  node build_bundle.mjs
  ```

## 开源致谢

- FSRS 记忆调度算法：`ts-fsrs`（MIT License）
- 人教版 PEP 3–6 年级词库参考：`cyforkk/pep-english-words`（MIT License）
- 剑桥 Join In 3–6 年级词库参考：`busiyiworld/maimemo-export` & `TimeTravelCoder/vocabulary-memory-print-system`（MIT License）
- 交互音效：`Kenney` Game Audio（CC0 1.0 Public Domain）
- 竖屏单手输入与防爆音压限机制参考：`nexu-io/opengame`（Apache-2.0 License）
