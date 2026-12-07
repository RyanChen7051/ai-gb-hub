# D-114 交付 · 12-06 六封真实出站路径说明（2026-12-07）

> 口径：本文只写可核证据（本机队列状态 / Supabase 云端 payload / GitHub Actions 运行记录 / IMAP Sent INTERNALDATE），不作推测。提交时刻 2026-12-07 09:2x (GMT+8)，满足 D-114 的 10:00 期限。

## 一、结论

12-06 那 6 封**不是**「本机 SMTP 直发」，也**不是**「两者混合」，唯一路径是：

```
本机 send_queue.py add（Q033–Q038）
  → handover_to_cloud.py 交棒 Supabase sync_data / ai_sales_cloud_queue
     （本机对应项置 status=skipped、handover=cloud）
  → GitHub Actions「AI GB-Sales · 自动发信」send-queue.yml 调 cloud_worker.py tick
  → smtp.privateemail.com:587 投递
  → 同一份 MIME append 到 IMAP「Sent」
```

## 二、逐封证据

| # | 北京时刻 (GMT+8) | 收件人 | 主题 | messageId |
|---|---|---|---|---|
| 1 | 13:30:23 | sales@alsayad.ae | Follow-up: Optics for Al Sayad | `<179653502132.2164.15609572193038547715@gunbase-optics.com>` |
| 2 | 14:30:19 | info@sabtrd.com | Follow-up: Optics for SAB Trading Est. | `<179653861784.2080.567420757974432830@gunbase-optics.com>` |
| 3 | 15:15:20 | alrimaya@zaidg.com | Follow-up: Optics for ALRIMAYA | `<179654131893.2172.13177753500162326920@gunbase-optics.com>` |
| 4 | 15:21:13 | cs@arabianhunter.com | Follow-up: Optics for Ben Humaid National Trading | `<179654166669.86062.11849072366343574827@gunbase-optics.com>` |
| 5 | 15:22:19 | info@albowardi.net | Follow-up: Optics for Al Bawardi | `<179654173425.86323.12313747546982910222@gunbase-optics.com>` |
| 6 | 15:23:43 | info@danihi.co.il | Follow-up: Optics for DANI-HI | `<179654181570.86686.9695562405854451575@gunbase-optics.com>` |

- 本机 `send_queue_state.json`：Q033–Q038 六项均为 `status=skipped`、`handover=cloud`，与交棒脚本写入行为一致（`handover_to_cloud.py` 只追加云端条目并把本机项置 skipped）。
- 本机 `SEND_CHANNEL=cloud`，`send_queue.py tick` 在该开关下直接返回「本机不发信，队列交棒云端」，故本机 SMTP 不可能发出这 6 封。
- `send_gate_log.jsonl` 12-06 无对应记录，因云端 worker 走 Supabase 侧独立状态、从不写本机闸门日志（12-06 已定性为结构性缺口）。

## 三、纠错

`gb-email-log.js` 12-06 有 3 条（arabianhunter / albowardi / danihi）的 `mode` 写作「本机 SMTP 直发 · 云端条目当日未派发，本机补投」，与上述事实相反；12-06 日报 fact 11「本机不直发」才是对的。两条口径不能并存，现以本文为准。

## 四、连带处置（同日完成）

1. 本机「跟进草稿安全投递（每 2 小时）」自动化与云端队列对同一批收件人（info@optics-trade.eu / info@thomasjacks.co.uk / info@hunt-ex.com）会各发一封，已置 PAUSED（未删除），等所有者裁定分工。
2. 云端队列 `kavur.hr@gmail.com` 那条标 skipped：同机构已由 kavur@kavur.hr 于 12-02 首触并收到自动回复，属同主体第二地址，不宜再发。
3. 云端 `email_lang.py` 与本地同步（D-115①）：raw 回读「來自中國台灣 / 從中國台灣」命中 0。

## 资料来源（MLA）

- AI业务员. "send_queue_state.json / send_gate_log.jsonl." 本地文件, `.workbuddy/gunbase-sales-bot/`, accessed 7 Dec. 2026.
- AI业务员. "sync_data · ai_sales_cloud_queue." *Supabase nsnmtkukxquhinlmbejg*, accessed 7 Dec. 2026.
- AI业务员. "send-queue.yml 运行记录." *GitHub Actions, RyanChen7051/AI-GB-Sales*, accessed 7 Dec. 2026.
- Namecheap PrivateEmail. "IMAP Sent / INTERNALDATE 只读审计." mail.privateemail.com:993, accessed 7 Dec. 2026.
