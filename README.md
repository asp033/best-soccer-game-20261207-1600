# Juniper Cup · 杜松杯

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/asp033/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/asp033/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

参赛作品：[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600)（make.fun 赏金赛，奖金 $100，前 50 名分奖）。

一款原创 5 人制灯光足球游戏：杜松 FC（蓝）对阵花楸流浪者（红），两分钟一场，胜者捧杯。俯视球场、双球门、记分牌与时钟俱全，比赛可以踢完。

## 玩法

- **你踢带圈的蓝队球员**：控制权自动交给离球最近的蓝队队员，换人不会闪烁。
- **带球、传球、射门**：靠近球时身体会把球带起来；`空格` 向对方球门射门，`X` 传给位置最好的队友，点鼠标向点击处射门，`Shift` 冲刺。
- **真的守门员**：两边门将守门线、盯球走位，近身的散球会大脚解围；对方前锋到禁区会起脚。
- **比赛流程**：开球 → 进球横幅 → 中圈重开 → 终场哨响出结果，`R` 再踢一场。进球、射门、终场都有合成音效（WebAudio，无音频文件）。
- **AI**：无球队员按角色站位——拿球队友拉开接应、丢球队友就近逼抢、其余回撤护门，门将只在安全时出击。

## 操作

- 键盘：`WASD` / 方向键移动，`空格` 射门，`X` 传球，`Shift` 冲刺，`Enter` 开球，`R` 重踢。
- 鼠标：点击球场任意处向该点射门，点击标题画面开球。

## 技术

- 纯静态文件，`game/index.html` 在桌面 Chrome 打开即玩，零网络请求；全部美术由 Canvas 程序化绘制，音效由 WebAudio 合成。
- 结构：`src/config.js`（常量与色板）、`src/random.js`（种子随机数）、`src/world.js`（比赛模拟：物理、AI、进球、时钟）、`src/render.js`（球场与 HUD 绘制）、`src/input.js`（键鼠状态）、`src/audio.js`（合成音效）、`src/shots.js`（截图场景）、`src/main.js`（循环与状态机）。
- 截图用 `?shot=start|play|goal|end` 预置真实游戏状态，种子固定，同一场景每次渲染一致。

## 本地运行

```sh
python3 -m http.server --directory game
```

打开 http://localhost:8080 ，即玩。

## 递交

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` 把 `game/` 与 `screenshots/` 复制到 `/output`，并用 `vendor/makefun-game.ts` 的 `buildDossier` 写出 `/output/dossier.json`。两次运行输出字节完全相同。
