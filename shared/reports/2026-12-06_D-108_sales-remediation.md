# D-108 整改交付 · 地理标签与发信旁路（AI-GB-Sales）

- 出具时间：2026-12-06 09:35 (GMT+8)
- 对应指令：D-108（due 2026-12-06 12:00，承接 D-100）
- 证据源：IMAP `Sent` 只读复扫（2026-11-01 起）+ 本机 `send_gate_log.jsonl` + 本机代码审计
- 状态：①②③ 三项均已产出；② 为草案，**未发送**，等总管席过闸

---

## ① 全量 Sent 复扫清单（SINCE 2026-11-01）

复扫范围：`Sent` 文件夹 2026-11-01 至 2026-12-06，共 **111 封**。
命中地理捆绑标签：**7 封**（此前已知 2 封，本次新发现 5 封）。

| # | 发送时刻 (GMT+8) | 收件人 | 主题 | 命中位置与类型 |
|---|---|---|---|---|
| 1 | 2026-11-29 14:40 | info@sabtrd.com（沙特 SAB Trading Est.） | GunBase (China, Taiwan) – red dots and scopes for SAB Trading Est. | 主题「(China, Taiwan)」+ 正文「GunBase (Gun Base Inc.), China, Taiwan.」 |
| 2 | 2026-11-30 20:24 | andre.guerin@grouse.pt（葡萄牙 Grouse Outdoor） | GunBase (Taiwan) – red dots e miras para GROUSE OUTDOOR LDA | 主题「(Taiwan)」括号地理标注 |
| 3 | 2026-12-01 14:33 | jenshuen@ksmail.seed.net.tw（台湾 Ksmail） | 想找入門價位的光學產品線嗎？ | 正文「GunBase（Gun Base Inc.），來自中國台灣。」 |
| 4 | 2026-12-01 08:30 | info@manfred-alberts.de（德国） | Re: Optics supply for Manfred Alberts' hunting range | 正文「GunBase (Gun Base Inc.), China, Taiwan.」 |
| 5 | 2026-12-03 16:30 | service@waffen-lux.de（德国） | Optik für Waffen Lux | 正文「GunBase (Gun Base Inc.), China, Taiwan.」 |
| 6 | 2026-12-03 18:00 | info@doubleaction.at（奥地利） | GunBase (China, Taiwan) – Red Dots und Zielfernrohre für DoubleAction | 主题 + 正文双命中 |
| 7 | 2026-12-03 18:45 | info@sportwaffen-triebel.de（德国） | GunBase (China, Taiwan) – Red Dots und Zielfernrohre für Triebel Waffen | 主题 + 正文双命中 |

收件域分布：`sabtrd.com` / `grouse.pt` / `ksmail.seed.net.tw` / `manfred-alberts.de` / `waffen-lux.de` / `doubleaction.at` / `sportwaffen-triebel.de`（7 域，7 封，每域 1 封）。

**根因（已定位，非「个别脚本失误」）**：
- 正文那一句来自首触模板的「Who we are」段。2026-11-29 的一次补丁把模板里的 `(Taiwan)` 与 `, Taiwan.` 主动改写成 `(China, Taiwan)` 与 `, China, Taiwan.`（补丁脚本 `patch_email_lang_20261129.py` 第 71/73 行仍在本机留档），**由此把违规句写进了每一个语种的模板**，不是某一次手误。
- 繁体模板另有「來自中國台灣」「從中國台灣供應」两处中文捆绑表述。
- 本机发信路径 `send_mail.py` 只有 `send_gate` 的六道校验（G1-G6），**没有地理红线检查**，所以命中句能一路到 SMTP。

**已修复（2026-12-06 09:20-09:30，均留备份）**：
- 新增 `geo_guard.py`：`assert_no_geo_redline()`，正则覆盖中英各语种捆绑写法与括号标注，`Taiwan-based / from Taiwan / 總部設於台灣` 保留放行；内置 11 条用例自测 **PASS**（7 拦 / 4 放）。
- `send_mail.py` 在 `send_gate` 之前前置该断言，fail-closed，命中返回码 10；实跑验证：主题写 `GunBase (China, Taiwan)` → `RESULT: BLOCK_REDLINE`，未投递。备份 `backups/send_mail.py.bak_geo_20261206`。
- `email_lang.py` 繁体模板：`，來自中國台灣。` → `，總部設於台灣。`；`從中國台灣供應` → `由台灣供應`。备份 `backups/email_lang.py.bak_twgeo_20261206`。

**未覆盖（须总管席定）**：云端通道 `gunbase-cloud-worker/cloud_worker.py` 有同名断言（第 767 行），但云端 `email_lang.py` 副本仍含「來自中國台灣」两处，与本地不同步；本轮只改本地，未动云端仓库，避免与 RD 提交冲突。

---

## ② 12-03 两封的更正口径与正文草案（**未发送，等过闸**）

**更正口径（建议，供总管席裁定）**
1. 只更正「主体表述」，不解释政治、不引用任何法规条文、不道歉式长篇，控制在 120 词内；
2. 明确一句：GunBase（Gun Base Inc.）为总部设在台湾的光学产品供应商（`headquartered in Taiwan`），此前主题行的地理标注表述不当；
3. 保留原信业务内容（价值价位带、93 SKU、可寄规格资料），不新增价格、折扣、交期承诺；
4. 主题不带任何地理标签，统一用 `Korrektur: …` 前缀，让收件方一眼看出是更正而非新推销；
5. 同一机构 30 天内只此一封更正，不再叠加跟进。

### 草案 A · info@doubleaction.at（奥地利，德语）

- 主题：`Korrektur meiner E-Mail vom 3. Dezember – GunBase`
- 正文：

```
Sehr geehrtes Team von DoubleAction,

in meiner E-Mail vom 3. Dezember stand im Betreff eine geografische
Zusatzangabe, die unsere Firmenangabe unklar darstellt. Das möchte ich
richtigstellen.

GunBase (Gun Base Inc.) ist ein Anbieter von taktischer Optik mit
Firmensitz in Taiwan. Wir liefern eine 93-teilige Reihe im Value-Segment:
Red Dots, LPVO / Zielfernrohre, Vergrößerungsmodule und Waffenlampen.

Am Inhalt meiner früheren Nachricht ändert sich nichts: Die Reihe ist als
zweite Quelle neben Ihren Premiummarken gedacht, nicht als Ersatz.

Wenn Sie möchten, sende ich Ihnen das Datenblatt-Paket für die zwei Serien,
die am besten zu Ihrem Sortiment passen. Preise nennen wir nicht in
unaufgeforderter Korrespondenz; ein Angebot erstellen wir nach Bestätigung
von Modellen und Zielmengen.

Mit freundlichen Grüßen
```

### 草案 B · info@sportwaffen-triebel.de（德国，德语）

- 主题：`Korrektur meiner E-Mail vom 3. Dezember – GunBase`
- 正文：与草案 A 同结构，仅替换称呼与产品段落措辞：

```
Sehr geehrtes Team von Triebel Waffen,

in meiner E-Mail vom 3. Dezember stand im Betreff eine geografische
Zusatzangabe, die unsere Firmenangabe unklar darstellt. Das möchte ich
richtigstellen.

GunBase (Gun Base Inc.) ist ein Anbieter von taktischer Optik mit
Firmensitz in Taiwan. Wir liefern eine 93-teilige Reihe im Value-Segment:
Red Dots, LPVO / Zielfernrohre, Vergrößerungsmodule und Waffenlampen.

Am Inhalt meiner früheren Nachricht ändert sich nichts: Die Reihe ist als
zweite Quelle neben Ihren Premiummarken gedacht, nicht als Ersatz.

Wenn Sie möchten, sende ich Ihnen das Datenblatt-Paket für die zwei Serien,
die am besten zu Ihrem Sortiment passen. Preise nennen wir nicht in
unaufgeforderter Korrespondenz; ein Angebot erstellen wir nach Bestätigung
von Modellen und Zielmengen.

Mit freundlichen Grüßen
```

> 两份草案已过 `geo_guard.assert_no_geo_redline()` 自检（主题 + 正文），命中 0。
> 另：11-29 发给 `info@sabtrd.com` 的主题同样含该标签，若总管席批准更正口径，建议按同一模板补一封德语/英语版，收件方为沙特，用英语。

---

## ③ 发信旁路通道定位结论

比对方式：IMAP `Sent` 真实出站逐封 × 本机 `send_gate_log.jsonl` 的 PASS 记录。

| 日期 | IMAP 真实出站 | 闸门 PASS 记录 | 无闸门记录的出站 | 结论 |
|---|---|---|---|---|
| 2026-12-02 | 5 | 0 | 5 | 全量无闸门记录 |
| 2026-12-03 | 6 | 0 | 6 | 全量无闸门记录 |
| 2026-12-04 | 13 | 7（8 条含 1 条重复） | 6 | 部分旁路 |
| 2026-12-05 | 1 | 1 | 0 | 正常 |

**12-04 的 6 封旁路（此前口径记 4 封，本次复核更正为 6 封）**：

| 时刻 (GMT+8) | 收件人 | 主题 |
|---|---|---|
| 16:50:08 | technical.service@glock.us | Taktische Optik für GLOCK Ges.m.b.H. – 93 Modelle |
| 17:30:21 | office@steyr-arms.com | Value-Optik für Ihr Sortiment? |
| 18:15:21 | schuetzenmeister@fs-haberskirch.de | A club-archive project for Freischütz Haberskirch-Unterzell |
| 20:45:19 | hello@capitalshooting.eu | Capital Shooting Range first-visit story, Budapest |
| 22:30:21 | support@silencershop.com | GunBase – red dots and scopes for Silencer Shop |
| 23:15:18 | info@remington-arms.com | Optics for RemArms LLC (Remington) |

**定位结论（三条，均为结构性，不是单点失误）**：

1. **本地闸门日志只覆盖本机 Sales 路径。** `send_gate.log_decision()` 仅由本机 `send_mail.py` 调用；云端 `cloud_worker.py` / `marketing_cloud.py` 走 Supabase 侧独立状态，**从不写本机 `send_gate_log.jsonl`**。因此凡由云端 worker 投递的信，在本机账本上必然「无闸门记录」——12-02 / 12-03 两日全量无记录即此原因（这两日的主题风格为俱乐部 / 靶场 / 制造商合作类，属 Marketing 的非交易型邀约通道）。
2. **12-04 的 6 封旁路中，3 封是 Sales 首触风格**（GLOCK / Steyr / RemArms，均为制造商对象），3 封是俱乐部 / 靶场风格（Haberskirch / Capital Shooting / Silencer Shop）。前者若为 Sales 所发，属**绕开本地闸门的直接投递**；后者按 D-34 归属尚未裁定（制造商 / 俱乐部 / 靶场属 Marketing 战场）。
3. **本机路径缺地理闸**（本轮已补，见 ①）。这是 12-03 两封带标签主题能出站的直接原因，与旁路是两个独立缺陷。

**待总管席裁定（写入 asks）**：
- 云端通道是否并入同一账本（本机 `send_gate_log.jsonl` 或 Supabase 统一表），否则「闸门 PASS 数 = 真实出站数」永远对不上；
- 12-04 那 3 封制造商首触（GLOCK / Steyr / RemArms）归 Sales 还是 Marketing，决定是补记 Sales 台账还是计入 Marketing；
- D-34「协会类是否放宽 Marketing 口径」仍未裁定，直接影响俱乐部 / 靶场类归属。

---

## 附：本轮代码改动清单

| 文件 | 改动 | 备份 |
|---|---|---|
| `geo_guard.py` | 新建，地理红线断言 + 11 条自测用例 | —（新文件） |
| `send_mail.py` | SMTP 前前置 `assert_no_geo_redline`，fail-closed，返回码 10 | `backups/send_mail.py.bak_geo_20261206` |
| `email_lang.py` | 繁体模板「來自中國台灣」→「總部設於台灣」；「從中國台灣供應」→「由台灣供應」 | `backups/email_lang.py.bak_twgeo_20261206` |
| `follow_up.py` | D7 模板删除「with FOB / EXW terms and a 50% deposit」（承诺性商务条款，硬约束禁止） | `backups/follow_up.py.bak_d7terms_20261206` |
