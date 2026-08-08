# HexMayhem

ARAM: Mayhem（海克斯大乱斗）英雄海克斯 / 出装推荐站。

- UI：参考 [awesome-design-md / Raycast](https://github.com/VoltAgent/awesome-design-md) 的搜索优先命令面板风格（见 `DESIGN.md`）
- 数据：OP.GG 非公开 Champion API + 页面出装列表同步到本地缓存

## 快速开始

```bash
npm install
# 同步全部英雄（约 170+，需几分钟）
npm run sync
# 或只同步前 40 名（PowerShell）
$env:SYNC_LIMIT=40; npm run sync
# 强制全量刷新（跳过 TTL 判断）
$env:SYNC_FORCE=1; npm run sync
npm run dev
```

打开 http://localhost:3000

## 同步脚本环境变量

| 变量 | 默认 | 说明 |
|------|------|------|
| `SYNC_LIMIT` | 全部 | 只同步排名前 N 名 |
| `SYNC_CONCURRENCY` | 4 | 并行抓取数 |
| `SYNC_TTL_HOURS` | 24 | 缓存未过期（< 该小时数）的英雄会跳过，避免重复抓取 |
| `SYNC_FORCE` | 0 | 设为 1（或传 `--force`）忽略 TTL 全量重抓 |
| `SYNC_DELAY_MS` | 150 | 相邻请求最小间隔（毫秒），用于限速 |
| `SYNC_RETRIES` | 2 | 单个请求失败重试次数 |

## 数据接口（已验证）

- 海克斯：`GET https://lol-api-champion.op.gg/api/global/champions/aram-mayhem/{championId}/augments?hl=zh_CN`
- 海克斯元数据：`GET https://lol-api-champion.op.gg/api/meta/augments?mode=aram-mayhem&hl=zh_CN`
- 装备元数据：`GET https://lol-api-champion.op.gg/api/meta/items?mode=aram-mayhem&hl=zh_CN`
- 出装列表：解析 `https://op.gg/zh-cn/lol/modes/aram-mayhem/{key}/items`（暂无稳定 JSON 路由）

## 说明

OP.GG 未提供面向第三方产品的官方公开 API。本项目通过其前端同源接口做定时/按需同步，并落盘缓存；请控制请求频率，仅供个人学习使用，页面需标注数据来源。
