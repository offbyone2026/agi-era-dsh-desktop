# AGI Era · DSH 桌面端适配层

> 一套调试定型的 DSH 桌面端（`0.4.0-rc.2`）配置与补丁覆盖层，用于把「这台电脑调好的最佳状态」同步到其它电脑，并支持自动推送更新。
>
> 许可协议：**AGPL-3.0-only**（见 [LICENSE](LICENSE)）——强 copyleft，衍生作品或基于本仓库对外提供服务须同协议开源，非宽松许可。

## 它能同步什么

| 资产 | 位置 | 说明 |
|---|---|---|
| 补丁总配置 | `overlay/cordis.patch.yml.tpl` | 99 个 llm-token 模型映射、SCNet、本地 SenseVoice 语音覆盖；绝对路径已模板化 |
| 插件清单与锁文件 | `overlay/package.json` + `pnpm-lock.yaml` | 17 个插件及精确版本 |
| 兼容豁免 / 工作区 | `overlay/compatibility.json`、`pnpm-workspace.yaml` | `allow-version`、`allowBuilds: protobufjs` |
| 三个本地补丁 | `overlay/clients/*.client.js（含 `dsh-mcp.client.js` 的 WorkBuddy 风格弹窗补丁，可用 `scripts/patch_mcp_composer_ui.py` 复现）` | 模型选择器（1:1 effort / 出处 / 已配置 API 过滤 / 额度标签）、多设备人话化、用量视图 + 过程中文化 + Codex 忠实主页 |

**不进仓库（每台机本地持有）**：`.credentials.yaml`、全部 API Key、登录态、会话历史、SenseVoice 本地模型、个人额度快照、默认工作区路径、设备配对。公开仓库不含任何密钥或余额信息。

## 目录结构

```
overlay/            版本化的桌面 profile 覆盖层（模板化）
scripts/
  sync-core.mjs     同步核心（export / apply / check / status，Node 零依赖）
  publish.ps1       主控机：导出运行态 + git commit + push
  apply.ps1         任意机：git pull + 校验哈希 + 应用变更
  bootstrap.ps1     新机首次部署：应用配置 + pnpm 还原 18 插件 + 重放补丁
  install-task.ps1  新机：注册 Windows 定时自动更新任务
overlay/seed/       MCP 服务器种子（首次 apply 写入，绝不覆盖本机改动）
manifest.json       受管文件清单与 SHA256（单一事实源）
.github/workflows/  push 时自动校验哈希 / 语法 / 密钥泄漏
```

## 日常使用（主控机）

每在这台电脑调好一处，跑一条命令即可推送：

```powershell
.\scripts\publish.ps1
```

它会自动从 `%USERPROFILE%\.dsh\profiles\desktop` 导出最新配置与三个补丁（自动剥离个人额度、模板化绝对路径），重新计算 `manifest.json`，然后 commit + push。GitHub Actions 会在 push 后自动校验。

## 另一台电脑

首次部署与自动更新见 **[DEPLOY-SECOND-PC.md](DEPLOY-SECOND-PC.md)**。一句话：装好官方 DSH 桌面端 → `git clone` → `bootstrap.ps1` → `install-task.ps1`，之后主控机 push，另一台定时自动 pull + apply。

## MCP 便携授权（对话栏随时启停）

集成社区插件 `dsh-mcp@1.19.0`（MIT，明确支持 `0.4.0-rc.2`）：
- **对话栏输入框左侧圆形图标按钮（带 `10/10` 角标）**：点开即 WorkBuddy 风格连接器弹窗——每行圆形彩色缩略图 + 名称 + 状态（工具数 / 授权已过期 / 连接）+ 绿色滑块开关，底部「↗ 管理连接器」打开完整管理面板。点滑块即增删本会话授权、随时启停。
- **左侧栏 MCP 入口**：可视化配置/启停/刷新服务器、工具级开关、OAuth 便携授权、令牌到期倒计时、健康巡检角标。
- **`/mcp` 命令**：`on|off <server>`、`mode search|full`、`only <server…>`、`pin`。
- `overlay/seed/mcp_servers.json` 预置 10 台常用 MCP server（godot / blender / gopeak / playwright / steam / unreal / sora / ludo / ffmpeg / rea），仅在本机尚无配置时植入，之后绝不覆盖本地授权与增删。

## 许可

本项目采用 **AGPL-3.0-only**。你可以自由使用、修改、分发，但：
- 分发修改版须以 AGPL-3.0 开源并提供源码；
- 若基于本项目对外提供网络服务，也须向服务使用者提供对应源码；
- 保留版权与许可声明。

第三方 DSH 插件与模型各自遵循其原许可，本仓库仅包含配置与本地补丁，不重新分发第三方包本体。
