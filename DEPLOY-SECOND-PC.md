# 另一台电脑部署指南

目标：让第二台电脑的 DSH 桌面端用上与主控机完全一致的适配内容，并且主控机每次 `publish.ps1` 后能自动同步过来。

## 0. 准备（第二台电脑上）

1. 安装 **官方 DSH 桌面端 `0.4.0-rc.2`**，启动一次再退出，让它生成 `%USERPROFILE%\.dsh\profiles\desktop`。
2. 确认有 **Node 24**（`node -v` 显示 `v24.x`）；DSH 桌面端自带一份，也可用 `.\agi-era-dsh\install.ps1` 装独立 Node。
3. 确认有 **Git**；首次 `git clone` 会用到 Windows 凭据管理器里的 GitHub 凭证（与主控机同一账号 `offbyone2026`，在「控制面板 → 凭据管理器 → Windows 凭据」里添加一条 `git:https://github.com`，用户名 `offbyone2026`，密码为 GitHub PAT）。

## 1. 克隆仓库

```powershell
git clone https://github.com/offbyone2026/agi-era-dsh-desktop.git "$env:USERPROFILE\agi-era-dsh-desktop"
cd "$env:USERPROFILE\agi-era-dsh-desktop"
```

## 2. 首次引导（一次性）

```powershell
.\scripts\bootstrap.ps1
```

它会：应用配置 → 用 `corepack pnpm install --frozen-lockfile` 精确还原 17 个插件 → 重放 3 个 client.js 补丁（因为 pnpm 会覆盖 node_modules）。

如果提示找不到 pnpm，先运行 `corepack enable pnpm` 再重跑。

## 3. 配置本机密钥（每台机各自填，绝不进仓库）

在 `%USERPROFILE%\.dsh\.credentials.yaml` 里按 `secrets.env.example` 配好：
- `LLMTOKEN_API_KEY`（99 模型聚合 API）
- `SCNET_API_KEY`（SCNet 免费额度）
- 其它你启用的渠道

`refs:` 段需包含 `LLMTOKEN_API_KEY` 等变量名，才能被 DSH 读取。可参照主控机 `.credentials.yaml` 的 `refs:` 结构（**只抄结构，不要复制密钥明文**）。

## 4. 本地语音模型（可选，不花 DeepSeek 余额）

把 SenseVoice int8 与 Silero VAD 模型放到：

```
%LOCALAPPDATA%\dsh-voice-mode\models\csukuangfj\
  sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17\
  vad\silero_vad.onnx
```

或在官方语音输入里触发一次下载。`cordis.patch.yml` 会自动指向这些路径（已按本机 `%LOCALAPPDATA%` 展开）。

## 5. 注册自动同步（关键）

```powershell
.\scripts\install-task.ps1
```

这会注册一个 Windows 计划任务「AGI Era - DSH Overlay Auto Sync」：**登录时 + 每 30 分钟**执行一次 `apply.ps1 -Quiet`（`git pull` → 校验 SHA256 → 只写变更文件 → 记日志）。不需要管理员权限。

日志在 `%LOCALAPPDATA%\agi-era-sync\apply.log`。想改频率用 `-IntervalMinutes 15`，想卸载用 `-Remove`。

## 6. 启动验证

启动 DSH 桌面端，确认顶部 Tab 为 **对话 / 过程 / 房间 / 用量**，模型选择器列出已配置渠道与额度标签，过程是人话摘要。

## 日常更新是怎么发生的

```
主控机调好  →  .\scripts\publish.ps1  →  GitHub（Actions 自动校验）
                                              ↓ 第二台定时 pull + apply
                                        变更文件写入 + 提示重启 DSH
```

- 只有变更文件会被写入；密钥、会话、额度快照、本地模型一律不动。
- 有配置或补丁变更时，日志会提示重启 DSH 桌面端生效。
- 如果某次 `git pull` 或哈希校验失败，会在日志里记 `ERROR`，不会影响现有配置。

## 常见问题

- **首次 `git pull` 报认证失败**：在第二台补上 GitHub 凭据（见步骤 0.3）；PAT 需要 `repo` 读权限。
- **`pnpm install` 报证书吊销检查失败**：设置 `$env:GIT_SSL_NO_VERIFY="true"` 后重试，或按 Windows 网络环境处理代理。
- **语音没反应**：确认第 4 步模型文件齐全，且 `cordis.patch.yml` 展开后的路径指向正确位置。
- **想手动立即同步**：`.\scripts\apply.ps1`（不加 `-Quiet` 可看逐文件输出）。
