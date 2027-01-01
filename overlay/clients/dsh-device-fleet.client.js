// Fleet console, approval inbox and Room surfaces (Client half).
//
// UI rules this file keeps:
//  - every control comes from @deepseek-ai/dsh-client-ui-primitives, so button
//    geometry, focus rings and hover fills are the DSH ones;
//  - every surface colour, radius and font comes from a --dsw-* token, so light
//    and dark themes need no per-theme code here;
//  - destructive actions are confirmed in-page (Modal / RiskConfirmation), never
//    through window.confirm or window.prompt.
window.__ModuleLoader__.load({
  id: 'dsh-device-fleet',
  factory(require) {
    const React = require('react');
    let ReactDOM = null;
    try {
      ReactDOM = require('react-dom');
    } catch {
      ReactDOM = null;
    }
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    // ---- platform primitives ----------------------------------------------
    // The shared module table resolves this package for every client bundle. A
    // host without it would otherwise fail the whole entry, so a small
    // token-styled shim keeps the surfaces usable instead of disappearing.
    const fallbackPrimitives = () => {
      const cx = (...parts) => parts.filter(Boolean).join(' ');
      const Button = ({ variant = 'ghost', size = 'md', icon, className, children, ...rest }) =>
        h(
          'button',
          { type: 'button', ...rest, className: cx('dsh-fleet-fb-button', 'dsh-fleet-fb-' + variant, 'dsh-fleet-fb-' + size, className) },
          icon != null ? h('span', { className: 'dsh-fleet-fb-icon', 'aria-hidden': true }, icon) : null,
          children,
        );
      const Switch = ({ checked, onChange, label, disabled, title, className }) =>
        h(
          'button',
          {
            type: 'button', role: 'switch', 'aria-checked': checked, 'aria-label': label, title, disabled,
            className: cx('dsh-fleet-fb-switch', className), onClick: () => onChange(!checked),
          },
          h('span', { className: 'dsh-fleet-fb-switch-thumb' }),
        );
      const Checkbox = ({ checked, onChange, label, disabled, title, className }) =>
        h(
          'label',
          { className: cx('dsh-fleet-fb-checkbox', className), title },
          h('input', { type: 'checkbox', checked, disabled, onChange: (event) => onChange(event.target.checked) }),
          h('span', null, label),
        );
      const Input = ({ icon, className, ...rest }) =>
        h(
          'span',
          { className: cx('dsh-fleet-fb-input', className) },
          icon != null ? h('span', { className: 'dsh-fleet-fb-icon', 'aria-hidden': true }, icon) : null,
          h('input', { ...rest }),
        );
      const Tag = ({ tone = 'outline', className, children }) =>
        h('span', { className: cx('dsh-fleet-fb-tag', className), 'data-tone': tone }, children);
      const Pill = ({ active = false, className, children, onClick, ...rest }) =>
        onClick
          ? h('button', { type: 'button', ...rest, className: cx('dsh-fleet-fb-pill', active && 'dsh-fleet-fb-pill-active', className), onClick }, children)
          : h('span', { className: cx('dsh-fleet-fb-pill', active && 'dsh-fleet-fb-pill-active', className) }, children);
      const StateDot = ({ state, size, className }) =>
        h('span', { className: cx('dsh-fleet-fb-dot', className), 'data-state': state, style: { width: size ?? 10, height: size ?? 10 }, 'aria-hidden': true });
      const SegmentedTabs = ({ items, value, onChange, label, className, size }) =>
        h(
          'div',
          { role: 'tablist', 'aria-label': label, 'data-size': size, className: cx('dsh-fleet-fb-tabs', className) },
          items.map((item) =>
            h(
              'button',
              {
                key: item.value, id: item.id, type: 'button', role: 'tab', 'aria-selected': value === item.value,
                'aria-controls': item.panelId, className: 'dsh-fleet-fb-tab', onClick: () => onChange(item.value),
              },
              item.label,
            ),
          ),
        );
      const SegmentedControl = ({ id, value, options, onChange, label, className }) =>
        h(
          'div',
          { role: 'tablist', 'aria-label': label, className: cx('dsh-fleet-fb-tabs', className) },
          options.map((option) =>
            h(
              'button',
              {
                key: option.value, id: id + '-' + option.value, type: 'button', role: 'tab',
                'aria-selected': value === option.value, 'aria-controls': id + '-' + option.value + '-panel',
                className: 'dsh-fleet-fb-tab', disabled: option.disabled, title: option.title,
                onClick: () => { if (value !== option.value) onChange(option.value); },
              },
              option.label,
            ),
          ),
        );
      const Modal = ({ open, onClose, title, closeLabel, description, children, footer, className, contentClassName, tone }) =>
        open === true
          ? h(
            'div',
            { className: 'dsh-fleet-fb-modal-root', role: 'presentation' },
            h('div', { className: 'dsh-fleet-fb-modal-mask', 'aria-hidden': true, onClick: onClose }),
            h(
              'div',
              { className: cx('dsh-fleet-fb-modal', tone === 'warning' && 'dsh-fleet-fb-modal-warning', className), role: 'dialog', 'aria-modal': true, 'aria-label': title },
              h(
                'div',
                { className: cx('dsh-fleet-fb-modal-content', contentClassName) },
                h(
                  'div',
                  { className: 'dsh-fleet-fb-modal-header' },
                  h('h2', { className: 'dsh-fleet-fb-modal-title' }, title),
                  h('button', { type: 'button', className: 'dsh-fleet-fb-modal-close', 'aria-label': closeLabel, onClick: onClose }, '×'),
                ),
                description ? h('p', { className: 'dsh-fleet-fb-modal-description' }, description) : null,
                children != null ? h('div', { className: 'dsh-fleet-fb-modal-body' }, children) : null,
              ),
              footer != null ? h('div', { className: 'dsh-fleet-fb-modal-footer' }, footer) : null,
            ),
          )
          : null;
      const RiskConfirmation = ({ open, title, description, acknowledgeLabel, cancelLabel, closeLabel, confirmLabel, acknowledged, disabled, onAcknowledgedChange, onCancel, onConfirm }) =>
        h(
          Modal,
          { open, onClose: onCancel, title, tone: 'warning', closeLabel },
          h('p', { className: 'dsh-fleet-fb-modal-description' }, description),
          h(Checkbox, { checked: acknowledged, disabled, label: acknowledgeLabel, onChange: onAcknowledgedChange }),
          h(
            'div',
            { className: 'dsh-fleet-fb-modal-footer' },
            h(Button, { variant: 'outline', onClick: onCancel }, cancelLabel),
            h(Button, { variant: 'primary', disabled: disabled === true || !acknowledged, onClick: onConfirm }, confirmLabel),
          ),
        );
      const Menu = ({ open, anchor, items = [], onSelect, onClose }) =>
        h(
          'div',
          { className: 'dsh-fleet-fb-menu' },
          anchor,
          open === true
            ? h(
              'div',
              { className: 'dsh-fleet-fb-menu-list', role: 'menu' },
              items.map((entry) =>
                entry.type === 'separator'
                  ? h('hr', { key: entry.id, className: 'dsh-fleet-fb-menu-separator' })
                  : entry.type === 'label'
                    ? h('div', { key: entry.id, className: 'dsh-fleet-fb-menu-label' }, entry.text)
                    : h(
                      'button',
                      {
                        key: entry.id, type: 'button', role: 'menuitem', disabled: entry.disabled,
                        className: cx('dsh-fleet-fb-menu-item', entry.danger === true && 'dsh-fleet-fb-danger'),
                        onClick: () => { onSelect?.(entry.id); onClose?.(); },
                      },
                      entry.icon != null ? h('span', { className: 'dsh-fleet-fb-icon', 'aria-hidden': true }, entry.icon) : null,
                      entry.label,
                    ),
              ),
            )
            : null,
        );
      const useClipboardCopy = (text) => {
        const [copied, setCopied] = useState(false);
        return {
          copied,
          onCopy: () => {
            void navigator.clipboard?.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1000);
          },
        };
      };
      const icons = new Proxy({}, { get: () => () => null });
      return { Button, Switch, Checkbox, Input, Tag, Pill, StateDot, SegmentedTabs, SegmentedControl, Modal, RiskConfirmation, Menu, useClipboardCopy, ...icons, native: false };
    };

    const loadPrimitives = () => {
      try {
        const mod = require('@deepseek-ai/dsh-client-ui-primitives');
        if (mod && typeof mod.Button === 'function' && typeof mod.Modal === 'function' && typeof mod.SegmentedTabs === 'function') {
          return { ...mod, native: true };
        }
      } catch {
        /* fall through to the shim */
      }
      return fallbackPrimitives();
    };

    const P = loadPrimitives();
    // Platform components localize through the labels their callers pass, and
    // some of them match their children by type, so they are never re-wrapped.
    const PRIMITIVE_TYPES = new Set(Object.values(P).filter((value) => typeof value === 'function'));
    const Icon = (name, size = 16) => {
      const component = P[name];
      return typeof component === 'function' ? h(component, { size }) : null;
    };

    // ---- i18n ---------------------------------------------------------------
    // The platform writes the effective locale to <html lang>, so the console
    // follows the application language instead of owning a second switch.
    // The effective language comes from the platform locale service; <html lang>
    // is only a fallback because the desktop shell does not always keep it in
    // sync with the UI language.
    let localeProbe = null;
    const detectLanguage = () => {
      try {
        if (localeProbe) {
          const probed = localeProbe();
          if (probed === 'zh' || probed === 'en') return probed;
        }
        const htmlLang = String(window.document?.documentElement?.lang ?? '').toLowerCase();
        if (htmlLang.startsWith('zh')) return 'zh';
        if (htmlLang.startsWith('en')) return 'en';
        const nav = String(window.navigator?.language ?? 'zh').toLowerCase();
        return nav.startsWith('zh') ? 'zh' : 'en';
      } catch {
        return 'zh';
      }
    };
    const applyLanguage = () => {
      const next = detectLanguage();
      if (next === LANG) return;
      LANG = next;
      for (const listener of LANG_LISTENERS) listener();
    };
    let LANG = detectLanguage();
    const LANG_LISTENERS = new Set();
    const I18N_EN = {
      '设备联邦': 'Device Fleet', '本机': 'This device', '设备': 'Devices', '房间': 'Rooms',
      '概览': 'Overview', '活动': 'Activity', '设置': 'Settings', '审批': 'Approvals',
      '通知': 'Notifications', '调用': 'Calls', '已归档': 'Archived',
      '在线设备': 'Online devices', '活跃房间': 'Active rooms', '未读通知': 'Unread',
      '设备密钥链': 'Device key chain', '密钥泄露恢复': 'Key compromise recovery',
      '压缩到最近 64 条': 'Compact to 64', '轮换本机密钥': 'Rotate keys', '重置身份': 'Reset identity',
      '密钥链': 'Key chain', '回连地址': 'Reconnect addresses', '配对与连接': 'Pairing & connection',
      '生成邀请码': 'Create invite', '连接': 'Connect', '加入 Fleet': 'Join Fleet',
      'FLEET 成员': 'Fleet members', '已吊销': 'Revoked', '在线': 'Online', '离线': 'Offline',
      '移除': 'Remove', '删除记录': 'Remove tombstone', '吊销': 'Revoke',
      '恢复': 'Restore', '删除': 'Delete', '关闭房间': 'Close room', '成员': 'Members',
      '发消息（以用户身份）': 'Send message (as user)', '全选': 'All', '清空': 'Clear',
      '发送': 'Send', '看板': 'Board', '暂无任务': 'No tasks yet', '添加任务': 'Add task',
      '时间线': 'Timeline', '暂无消息': 'No messages yet', '房间加载失败：': 'Failed to load room: ',
      '尚未选择房间': 'Select a room', '选择 owner': 'Select owner', '新任务标题': 'New task title',
      '主持人': 'Host', '远程': 'Remote', '用户': 'User', '你': 'You',
      '待处理': 'Pending', '进行中': 'In progress', '已完成': 'Done', '受阻': 'Blocked',
      '基础': 'Basics', '连接与发现': 'Connection & discovery', '执行': 'Execution',
      '权限策略': 'Permission policy', '邀请与审批': 'Invites & approvals',
      'Room 与轮换': 'Room & rotation',
      '设备名称': 'Device name', '自动批准远程请求': 'Auto-approve remote requests',
      '注入 Fleet 提示词': 'Inject Fleet prompt', '直连地址': 'Direct host', '直连端口': 'Direct port',
      '启用局域网发现': 'Enable LAN discovery', 'Relay 地址': 'Relay host', 'Relay 控制端口': 'Relay control port',
      'Relay 数据端口': 'Relay data port', 'TLS CA（PEM 或路径）': 'TLS CA (PEM or path)',
      'TLS 客户端证书': 'TLS client certificate', 'TLS 客户端私钥': 'TLS client key',
      'TLS servername': 'TLS servername', '跳过证书校验（仅配置项）': 'Skip certificate check (config only)',
      '工作目录': 'Working directory', 'Agent 预设': 'Agent preset', 'Shell 工具': 'Shell tool',
      '审批超时（ms）': 'Approval timeout (ms)', '委派超时（ms）': 'Delegation timeout (ms)',
      '子代理提供方': 'Subagent provider', '允许目录（每行一个）': 'Allowed roots (one per line)',
      '能力策略': 'Capabilities', '允许的原始工具': 'Allowed raw tools', '授权 TTL（ms）': 'Grant TTL (ms)',
      '邀请有效期（ms）': 'Invite TTL (ms)', '审批 TTL（ms）': 'Approval TTL (ms)',
      '最大待审批数': 'Max pending approvals', '开启审批模拟工具': 'Enable approval simulation',
      'Room rotationSeq 模式': 'Room rotationSeq mode', '审计（兼容历史事件）': 'Audit (legacy compatible)',
      '严格（必须当前 epoch）': 'Strict (current epoch required)', 'checkpoint 确认数': 'Checkpoint confirmations',
      'Room 自动压缩阈值': 'Room auto-compact threshold', 'Webhook URL': 'Webhook URL',
      'Webhook 超时（ms）': 'Webhook timeout (ms)', '保存配置': 'Save settings', '重新加载': 'Reload',
      '全部已读': 'Mark all read', '桌面通知（浏览器）': 'Desktop notifications (browser)',
      '暂无通知': 'No notifications', '暂无历史': 'No history yet', '暂无待审批请求': 'No pending approvals',
      '待审批请求': 'Pending approvals', '审批历史': 'Approval history', '允许一次': 'Allow once',
      '允许 15 分钟': 'Allow 15 minutes', '允许本房间': 'Allow in this Room', '允许本任务': 'Allow for this task',
      '拒绝': 'Deny', '远程调用等待审批': 'Remote call awaiting approval',
      '设备轮换链分叉': 'Rotation fork', '对方声明吊销一台设备': 'Peer revocation advisory',
      '设备已吊销': 'Device revoked', '对端确认了 checkpoint': 'Peer confirmed checkpoint',
      '房间（': 'Rooms (', '已归档（': 'Archived (', '成员（': 'Members (',
      '看板（': 'Board (', '通知（': 'Notifications (', '未读': 'unread',
      '收起': 'Collapse', '收起看板': 'Hide board', '收起邀请': 'Hide invite',
      '标记已读': 'Mark read', '重试': 'Retry', '复制': 'Copy', '已复制': 'Copied',
      '升级为 Room': 'Upgrade to Room', '添加': 'Add', '状态': 'Status', '负责人': 'Owner',
      '普通会话': 'Regular session', '学习': 'Learned', '删除 Room': 'Delete Room',
      '归档 Room': 'Archive Room', '恢复归档房间': 'Restore archived Room', '信任': 'Trust',
      '信任 checkpoint': 'Trust checkpoint', '忽略': 'Ignore', '忽略吊销提醒': 'Ignore revocation advisory',
      '采用对端': 'Adopt peer branch', '采用对端分支': 'Adopt peer branch', '保留本机': 'Keep local',
      '保留本机分支': 'Keep local branch', '处理轮换分叉': 'Resolve rotation fork',
      '转移 Authority': 'Transfer authority', '设置 Coordinator': 'Set coordinator',
      '移出房间': 'Leave Room', '移除成员': 'Remove member', '移除设备': 'Remove device',
      '移除 Fleet 设备': 'Remove Fleet device', '邀请设备': 'Invite device', '邀请成员': 'Invite member',
      '连接设备': 'Connect device', '文件与文件夹': 'Files & folders', '新任务': 'New task',
      '来自': 'From', '来自另一台设备': 'From another device',
      '未登录': 'Not signed in', '未监听': 'Not listening', '未配置': 'Not configured',
      '未设置': 'Not set', '未命名房间': 'Unnamed Room', '未入网': 'Not joined',
      '加载中…': 'Loading…', '加载失败：': 'Load failed: ', '升级中…': 'Upgrading…',
      '升级失败：': 'Upgrade failed: ', '保存失败：': 'Save failed: ', '读取配置失败：': 'Failed to load settings: ',
      '还没有消息': 'No messages yet', '还没有配对设备': 'No paired devices yet',
      '还没有配对设备；在任一台设备上生成邀请码完成配对。': 'No paired devices yet. Create an invite on either device.',
      '未检测到 Tailscale/ZeroTier': 'Tailscale/ZeroTier not detected',
      '桌面通知已开启': 'Desktop notifications enabled',
      '桌面通知权限被拒绝': 'Desktop notification permission denied',
      '当前环境不支持桌面通知': 'Desktop notifications are unavailable here',
      '邀请已排队，重载插件后生效': 'Invite queued; reload the plugin to apply',
      '粘贴 Fleet 邀请码加入': 'Paste a Fleet invite to join',
      '请先粘贴邀请码': 'Paste an invite code first', '请先选择房间': 'Select a Room first',
      '消息不能为空': 'Message cannot be empty', '任务标题不能为空': 'Task title cannot be empty',
      '没有修改': 'No changes', '已保存并即时生效': 'Saved and applied', '已重新加载': 'Reloaded',
      '已取消身份重置（需要输入 RESET）': 'Identity reset cancelled (RESET required)',
      '输入 RESET 以确认重置身份': 'Type RESET to confirm identity reset',
      '轮换本机密钥': 'Rotate local keys',
      '压缩轮换链': 'Compact rotation chain',
      '当前公钥的信任，只有在核对过对方设备后才继续。': 'Only continue after verifying the peer device.',
      '自动': 'Auto', '询问': 'Ask', '禁止': 'Deny',
      '允许': 'Allow', '取消': 'Cancel', '关闭': 'Close', '确定': 'Confirm', '保存': 'Save',
      '归档': 'Archive', '取消归档': 'Unarchive', '生成': 'Generate',
      '重新生成': 'Regenerate', '刷新': 'Refresh', '查看': 'View', '编辑': 'Edit',
      '打开': 'Open', '进入': 'Enter', '返回': 'Back',
      '跨设备调用详情': 'Cross-device calls', '方向': 'Direction',
      '轨迹': 'Trajectory', '暂无轨迹事件': 'No trajectory events',
      'DSH 会话轨迹': 'DSH session trajectory',
      '出站': 'Outbound', '入站': 'Inbound', '耗时': 'Duration', '参数/结果': 'Args / result',
      '暂无调用记录': 'No calls recorded', '失败': 'Failed', '成功': 'Succeeded',
      '能力/工具': 'Capability / tool', '时间': 'Time',
      'Fleet 审批': 'Fleet approvals', 'Fleet 待审批请求': 'Fleet pending approvals',
      '吊销设备': 'Revoke device', '确认吊销': 'Confirm revocation', '吊销原因：': 'Revocation reason: ',
      '设备 ID': 'Device ID', '由': 'by', '直连': 'Direct', '邀请码': 'Invite code',
      '邀请码已复制：': 'Invite copied: ', '单次使用 ·': 'single use · ', '到期': 'expires',
      '个': '', '项': 'items', '台已配对）': 'paired)', '名成员': 'members', '分钟前': 'minutes ago',
      '已连接': 'Connected', '密钥 seq': 'key seq',
      '房': 'Room', 'TLS 当前：': 'TLS now: ', '已配置 CA': 'CA configured',
      '已配置客户端证书': 'client certificate configured', 'mTLS 时填写': 'fill for mTLS',
      '可留空': 'optional', '仅开发环境建议开启；关闭时按审批收件箱处理。': 'Development only; when off, use the approval inbox.',
      '在上方「房间」Tab 中交流': 'Chat in the Rooms tab above',
      '在下方 DSH 输入框发送：用 @成员名 点名（例如 @worker-c），不点名则发给所有人。': 'Send from the DSH composer below; @member names a recipient, otherwise everyone is addressed.',
      '（主持人）': ' (host)', '（远程）': ' (remote)',
      '这个会话还不是 Room。在下方输入框旁点击「升级为 Room」，或让 agent 执行 room_create。': 'This session is not a Room yet. Use "Upgrade to Room" or ask the agent to run room_create.',
      '这个会话还不是 Room。点击输入框下方的「升级为 Room」即可创建。': 'This session is not a Room yet. Use "Upgrade to Room" below the composer.',
      '还没有房间。让 agent 在当前会话执行 room_create 升级为 Room Host。': 'No Rooms yet. Ask the agent to run room_create in this session.',
      '选择一个房间查看成员、时间线与看板。': 'Select a Room to view members, timeline and board.',
      '暂无已连接设备': 'No connected devices',
      '发送消息': 'Send message', '更新任务': 'Update task',
      '读取配置': 'Load settings',
      '创建邀请码': 'Create invite', '刷新状态': 'Refresh status',
      '当前公钥的信任': 'trust in the current public key',
      'Room 载入中…': 'Loading Room…', 'Room 数据加载失败：': 'Failed to load Room data: ',
      '房间数据加载失败：': 'Failed to load Room: ',
      '副本 · 主设备': 'Replica · host', '副本 · 已同步': 'Replica · synced',
      '副本 · 待同步': 'Replica · pending sync', '仅本地副本': 'local replica only',
      '仍在内存': 'still in memory',
      '邀请成员加入': 'Invite members',
      '房间管理': 'Room management',
      '更多操作': 'More actions',
      '危险操作': 'Dangerous actions',
      '我已确认此操作不可撤销': 'I understand this action cannot be undone',
      '确认删除': 'Confirm delete',
      '选择设备': 'Select a device',
      '未选择设备': 'No device selected',
      '邀请': 'Invite',
      '点名': 'Mention',
      '发给所有人': 'Everyone',
      '暂无成员': 'No members yet',
      '成员管理': 'Member management',
      '待同步事件': 'Pending events',
      '房间已删除': 'Room deleted',
      '房间不存在或已删除': 'Room not found or deleted',
      '选择一个房间开始群聊。': 'Select a Room to start chatting.',
      '设备与网络': 'Devices & network',
      '执行上下文': 'Execution context',
      '远端权限': 'Remote permissions',
      '本地审批': 'Local approvals',
      '高级': 'Advanced',
      '显示': 'Show', '隐藏': 'Hide',
      '未保存的修改': 'Unsaved changes',
      '已同步': 'In sync',
      '立即刷新': 'Refresh now',
      '连接状态': 'Connection',
      '直连': 'Direct',
      '中继': 'Relay',
      '发现': 'Discovery',
      '个设备': 'devices',
      '邀请码已生成': 'Invite created',
      '邀请码已复制': 'Invite copied',
      '手动连接': 'Manual connection',
      '步骤 1：在本机生成邀请码': 'Step 1: create an invite here',
      '步骤 2：在另一台设备粘贴邀请码': 'Step 2: paste an invite on the other device',
      '步骤 3：连不上时手动连接': 'Step 3: connect manually when discovery fails',
      '吊销后无法恢复': 'Revocation cannot be undone',
      '该操作会影响所有已连接设备': 'This affects every connected device',
      '密钥轮换': 'Key rotation',
      '身份重置': 'Identity reset',
      '轮换链压缩': 'Rotation chain compaction',
      '已配置': 'Configured',
      '当前会话': 'This session',
      '切换房间': 'Switch Room',
      '确认操作': 'Confirm action',
      '另一台设备': 'another device',
      '发送消息给选中的成员，输入 @ 可点名…': 'Send to the selected members; type @ to mention…',
      '重置本机身份？生成全新 deviceId，旧身份不可恢复；所有连接会断开，其它设备需要重新接纳，Room 成员需要重新邀请。': 'Reset this device identity? A new deviceId is minted and the old one cannot be restored; every connection drops, other devices must accept it again, and Room members must be re-invited.',
      '邀请码缺失': 'invite code missing',
      '房间视图': 'Room view',
      '允许目录': 'Allowed roots',
      '设备联邦分区': 'Device Fleet sections',
      '加载房间…': 'Loading Room…',
      '副本 · 待同步 ': 'Replica · pending sync ',
      '1. 先在其它设备上「吊销」旧 deviceId，留下墓碑': '1. Revoke the old deviceId on the other devices to leave a tombstone',
      '2. 在被泄露设备上「重置身份」，生成新的 deviceId': '2. Reset the identity on the compromised device to mint a new deviceId',
      '3. 新身份重新入网；Room 成员需要重新邀请': '3. Enroll the new identity again; Room members must be re-invited',
      '开启后不再校验证书；仅开发环境使用。': 'Certificate verification is skipped; development only.',
      '直调读取/写入只允许这些目录内的路径。': 'Direct-call reads and writes are limited to these directories.',
      '留空表示不限制具体工具名。': 'Leave empty to allow any tool name.',
      '选择要从房间移除的设备。': 'Pick a device to remove from this Room.',
      '选择一台已连接设备加入此房间。': 'Pick a connected device to join this Room.',
      '邀请已连接设备加入此房间：': 'Invite a connected device into this Room:',
      '选择协调者设备；协调者只负责引导同步，没有写入特权。': 'Pick the coordinator device; it only bootstraps sync and has no write privilege.',
      '删除本地 Room 副本？会先关闭 Room，事件日志会一并删除。': 'Delete the local Room replica? The Room is closed first and its event log is deleted too.',
    };
    const I18N_PATTERNS = [
      [/^来自 (.+) · (\d+)s 后超时$/, (m) => `From ${m[1]} · timeout in ${m[2]}s`],
      [/^单次使用 · (.+) 到期$/, (m) => `single use · expires ${m[1]}`],
      [/^吊销原因：(.+)$/, (m) => `Revocation reason: ${m[1]}`],
      [/^由 (.+) 声明此设备已被吊销：(.+)（seq (\d+)）$/, (m) => `Reported revoked by ${m[1]}: ${m[2]} (seq ${m[3]})`],
      [/^由 (.+) 声明此设备已被吊销：(.+)$/, (m) => `Reported revoked by ${m[1]}: ${m[2]}`],
      [/^由 (.+) 声明此设备已被吊销（seq (\d+)）$/, (m) => `Reported revoked by ${m[1]} (seq ${m[2]})`],
      [/^由 (.+) 声明此设备已被吊销$/, (m) => `Reported revoked by ${m[1]}`],
      [/^轮换链分叉（seq (\d+)）：本机 head (.+)… \/ 对端 head (.+)…。自动更新已暂停。$/, (m) => `Rotation fork (seq ${m[1]}): local head ${m[2]}… / peer head ${m[3]}…. Auto-update paused.`],
      [/^对端链已压缩到 seq (\d+)，本机 pin 更旧，无法逐条验链。$/, (m) => `Peer chain compacted to seq ${m[1]}; the local pin is older, so the chain cannot be verified event by event.`],
      [/^采用对端分支？这会改变对 (.+) 当前公钥的信任[\s\S]*$/, (m) => `Adopt the peer branch? This changes the trust in ${m[1]}'s current public key; continue only after verifying that device.`],
      [/^保留本机分支？这会改变对 (.+) 当前公钥的信任[\s\S]*$/, (m) => `Keep the local branch? This changes the trust in ${m[1]}'s current public key; continue only after verifying that device.`],
      [/^压缩本机轮换链？[\s\S]*$/, () => 'Compact the local rotation chain? Old records are archived under device-fleet and only the last 64 are kept; offline devices still on an old seq cannot catch up and must pair again.'],
      [/^DSH 会话轨迹 · (.+) · (.+)$/, (m) => `DSH session trajectory · ${m[1]} · ${m[2]}`],
      [/^审批失败：(.+)$/, (m) => `Approval failed: ${m[1]}`],
      [/^失败 (\d+)$/, (m) => `Failed ${m[1]}`],
      [/^seq (\d+) · (.+) · 仍在内存$/, (m) => `seq ${m[1]} · ${m[2]} · still in memory`],
      [/^seq (\d+) · (.+) · 仅本地副本$/, (m) => `seq ${m[1]} · ${m[2]} · local replica only`],
      [/^seq (\d+) · 仍在内存$/, (m) => `seq ${m[1]} · still in memory`],
      [/^seq (\d+) · 仅本地副本$/, (m) => `seq ${m[1]} · local replica only`],
      [/^seq (\d+)$/, (m) => `seq ${m[1]}`],
      [/^直连 (.+) · 发现 (\d+) 个$/, (m) => `Direct ${translateText(m[1])} · ${m[2]} discovered`],
      [/^(.+) 策略$/, (m) => `${m[1]} policy`],
      [/^待同步事件（(\d+)）$/, (m) => `Pending events (${m[1]})`],
      [/^Room 界面渲染失败（(.+)）：(.+)$/, (m) => `Room UI failed to render (${m[1]}): ${m[2]}`],
      [/^选择新的 authority 设备（当前 (.+)，epoch (\d+)）。$/, (m) => `Pick the new authority device (current ${m[1]}, epoch ${m[2]}).`],
      [/^身份已重置：新 deviceId (.+)，请重新入网并邀请 Room 成员$/, (m) => `Identity reset: new deviceId ${m[1]}; re-enroll and re-invite Room members`],
      [/^\[(.+)\] (.+) → (.+)$/, (m) => `[${m[1]}] ${m[2]} → ${m[3]}`],
      [/^(\d+) 位成员 · (\d+) 条消息 · (\d+) 个任务$/, (m) => `${m[1]} members · ${m[2]} messages · ${m[3]} tasks`],
      [/^(\d+) 位成员 · (\d+) 条消息$/, (m) => `${m[1]} members · ${m[2]} messages`],
      [/^已归档（(\d+)）$/, (m) => `Archived (${m[1]})`],
      [/^房间（(\d+)）$/, (m) => `Rooms (${m[1]})`],
      [/^成员（(\d+)）$/, (m) => `Members (${m[1]})`],
      [/^看板（(\d+)）$/, (m) => `Board (${m[1]})`],
      [/^通知（(\d+)，未读 (\d+)）$/, (m) => `Notifications (${m[1]}, ${m[2]} unread)`],
      [/^审批历史（最近 (\d+) 条）$/, (m) => `Approval history (last ${m[1]})`],
      [/^待审批请求（(\d+)）$/, (m) => `Pending approvals (${m[1]})`],
      [/^Fleet 成员（(\d+) 台已配对）$/, (m) => `Fleet members (${m[1]} paired)`],
      [/^Relay 候选（(\d+)）$/, (m) => `Relay candidates (${m[1]})`],
      [/^已连接 (\d+) 台设备$/, (m) => `${m[1]} devices connected`],
      [/^(\d+) 名成员$/, (m) => `${m[1]} members`],
      [/^(\d+) 条待处理$/, (m) => `${m[1]} pending`],
      [/^密钥 seq (\d+)$/, (m) => `key seq ${m[1]}`],
      [/^密钥 seq (\d+) · 本地记录 (\d+)$/, (m) => `key seq ${m[1]} · local records ${m[2]}`],
      [/^(\d+) 分钟前$/, (m) => `${m[1]} minutes ago`],
      [/^(\d+)s 后超时$/, (m) => `timeout in ${m[1]}s`],
      [/^来自另一台设备 · (\d+)s 后超时$/, (m) => `From another device · timeout in ${m[1]}s`],
      [/^(.+) 请求 (.+)$/, (m) => `${translateText(m[1])} requested ${m[2]}`],
      [/^(.+) 确认了 (.+) 的 seq (.+)$/, (m) => `${translateText(m[1])} confirmed ${translateText(m[2])} at seq ${m[3]}`],
      [/^(.+) 的 seq (.+) 与本地不一致，自动更新已暂停$/, (m) => `${translateText(m[1])} seq ${m[2]} differs from local; auto-update paused`],
      [/^(.+) 声明 (.+) 已被吊销，需本机确认$/, (m) => `${translateText(m[1])} reports ${translateText(m[2])} revoked; local confirmation required`],
      [/^(.+) 已被本机吊销$/, (m) => `${translateText(m[1])} was revoked locally`],
      [/^(.+)失败：(.+)$/, (m) => `${translateText(m[1])} failed: ${m[2]}`],
      [/^(.+)成功$/, (m) => `${translateText(m[1])} succeeded`],
      [/^(\d+) 个任务$/, (m) => `${m[1]} tasks`],
      [/^(\d+) 条消息$/, (m) => `${m[1]} messages`],
      [/^(\d+) 位成员$/, (m) => `${m[1]} members`],
      [/^本机 (.+)$/, (m) => `This device ${m[1]}`],
      [/^来自 (.+)$/, (m) => `From ${m[1]}`],
      [/^设备 ID (.+)$/, (m) => `Device ID ${m[1]}`],
      [/^审批 (\d+) 条待处理$/, (m) => `${m[1]} pending approvals`],
      [/^(.+) · 仅本地副本$/, (m) => `${translateText(m[1])} · local replica only`],
      [/^(.+) · 仍在内存$/, (m) => `${translateText(m[1])} · still in memory`],
      [/^(.+) · 已同步$/, (m) => `${translateText(m[1])} · synced`],
      [/^(.+) · 待同步$/, (m) => `${translateText(m[1])} · pending sync`],
      [/^Room 数据加载失败：(.+)$/, (m) => `Failed to load Room data: ${m[1]}`],
      [/^房间数据加载失败：(.+)$/, (m) => `Failed to load Room: ${m[1]}`],
      [/^轨迹加载失败：(.+)$/, (m) => `Failed to load trajectory: ${m[1]}`],
      [/^邀请码已复制：(.+)$/, (m) => `Invite copied: ${m[1]}`],
      [/^轮换完成：seq (.+)$/, (m) => `Rotation complete: seq ${m[1]}`],
      [/^身份已重置：新 deviceId (.+)$/, (m) => `Identity reset: new deviceId ${m[1]}`],
      [/^已连接 (.+)$/, (m) => `Connected ${m[1]}`],
      [/^(.+) · 依赖 (\d+) 项$/, (m) => `${translateText(m[1])} · depends on ${m[2]}`],
      [/^审批 (\d+)$/, (m) => `Approvals ${m[1]}`],
      [/^通知 (\d+)$/, (m) => `Notifications ${m[1]}`],
      [/^房间 (\d+)$/, (m) => `Rooms ${m[1]}`],
      [/^房间（(\d+)）$/, (m) => `Rooms (${m[1]})`],
      [/^Fleet 审批：(\d+) 条待处理$/, (m) => `Fleet approvals: ${m[1]} pending`],
      [/^Fleet 审批（(\d+) 条待处理）$/, (m) => `Fleet approvals (${m[1]} pending)`],
      [/^(.+) · 依赖 (.+)$/, (m) => `${translateText(m[1])} · depends on ${m[2]}`],
      [/^(\d+) 项$/, (m) => `${m[1]} items`],
      [/^(\d+) 条待处理）$/, (m) => `${m[1]} pending)`],
      [/^删除 (.+) 的吊销记录？[\s\S]*$/, (m) => `Delete ${m[1]}'s revocation record? The peer could be re-trusted by Fleet key (TOFU).`],
      [/^从 Fleet 移除 (.+)？[\s\S]*$/, (m) => `Remove ${m[1]} from the Fleet? All Room memberships are removed.`],
      [/^删除归档 Room (.+) 的本地副本？[\s\S]*$/, (m) => `Delete the local replica of archived Room ${m[1]}? Event logs are deleted too.`],
      [/^信任 (.+) 的 checkpoint？[\s\S]*$/, (m) => `Trust ${m[1]}'s checkpoint? Continue only after verifying that device.`],
      [/^删除本地 Room 副本？[\s\S]*$/, () => 'Delete the local Room replica? The Room will be closed first.'],
      [/^轮换本机密钥？[\s\S]*$/, () => 'Rotate this device key? Every connected device must confirm; offline devices catch up on reconnect.'],
      [/^重置本机身份？[\s\S]*$/, () => 'Reset this device identity? A new deviceId is generated and the old identity cannot be restored.'],
      [/^吊销 (.+)？[\s\S]*$/, (m) => `Revoke ${m[1]}? It is disconnected and removed from every Room.`],
    ];
    // ---- 人话化补丁（AGI Era · 2026-12-31）----
    // 面向人类用户，把工程黑话（Room / Fleet / 轨迹 / 审批 / 调用 / 统计卡片）
    // 替换成大白话。仅改显示文案，不改任何功能与 RPC。可整段删除回滚。
    const HUMANIZE_EXACT = {
      '设备联邦': '多设备协作',
      '房间': '协作', '房间视图': '协作视图', '房间管理': '协作管理',
      '升级为 Room': '开启多人协作', '升级中…': '正在开启协作…', '升级失败：': '开启协作失败：',
      '活跃房间': '进行中的协作', '在线设备': '已连接设备', '未读通知': '未读消息',
      '概览': '总览', '审批': '待确认', '调用': '远程操作', '看板': '任务清单',
      'Fleet 审批': '设备请求待确认', 'Fleet 待审批请求': '待确认的设备请求',
      '跨设备调用详情': '远程操作详情', '普通会话': '单人对话',
      '未命名房间': '未命名协作', '房间已删除': '协作已结束',
      '房间不存在或已删除': '协作不存在或已结束',
      '选择一个房间开始群聊。': '选择一个协作，开始一起干活。',
      '选择一个房间查看成员、时间线与看板。': '选择一个协作，查看参与的设备、消息和任务。',
      '这个会话还不是 Room。点击输入框下方的「升级为 Room」即可创建。': '当前是单人对话。点输入框下方的「开启多人协作」，就能让其他设备或助手一起参与。',
      '这个会话还不是 Room。在下方输入框旁点击「升级为 Room」，或让 agent 执行 room_create。': '当前是单人对话。点下方「开启多人协作」即可邀请其他设备或助手一起参与。',
      '还没有房间。让 agent 在当前会话执行 room_create 升级为 Room Host。': '还没有协作。点下方「开启多人协作」即可创建一个。',
      '在上方「房间」Tab 中交流': '在上方「协作」里一起聊天',
      '轨迹': '执行过程', 'DSH 会话轨迹': '本次对话的执行过程',
      '暂无轨迹事件': '还没有执行记录', '轨迹加载失败：': '执行过程加载失败：',
      '关闭房间': '结束协作', '删除 Room': '删除协作', '归档 Room': '归档协作',
      '恢复归档房间': '恢复协作', '移出房间': '退出协作', '切换房间': '切换协作',
      '邀请设备': '邀请设备加入', '选择一台已连接设备加入此房间。': '选择一台已连接的设备加入协作。',
      '选择要从房间移除的设备。': '选择要从协作中移除的设备。',
    };
    const HUMANIZE_PREFIX = [
      ['这个会话还不是 Room', '当前是单人对话'],
      ['房间（', '协作（'], ['房间 ', '协作 '], ['房间数据加载失败：', '协作加载失败：'],
      ['房间加载失败：', '协作加载失败：'], ['还没有房间', '还没有协作'],
      ['这个会话还不是 Room。', '当前是单人对话。'],
      ['允许本房间', '允许本次协作'], ['Fleet 审批：', '设备请求待确认：'],
      ['Fleet 审批（', '设备请求待确认（'], ['已归档（', '已归档（'],
    ];
    function humanize(text) {
      if (HUMANIZE_EXACT[text] !== undefined) return HUMANIZE_EXACT[text];
      for (const [prefix, replacement] of HUMANIZE_PREFIX) {
        if (text.startsWith(prefix)) return replacement + text.slice(prefix.length);
      }
      return text;
    }
    function translateText(text) {
      if (typeof text !== 'string' || text === '') return text;
      if (LANG !== 'en') return humanize(text);
      const exact = I18N_EN[text];
      if (exact) return exact;
      for (const [pattern, replace] of I18N_PATTERNS) {
        const match = pattern.exec(text);
        if (match) return replace(match);
      }
      return text;
    }
    // Nested function components render their own copy, which a tree walk never
    // reaches, so each one is swapped for a memoized localized wrapper.
    const LOCALIZED_TYPES = new WeakMap();
    const localizedType = (type) => {
      if (typeof type !== 'function' || type.__fleetLocalized === true) return type;
      if (PRIMITIVE_TYPES.has(type)) return type;
      if (type.prototype && typeof type.prototype.render === 'function') return type;
      let wrapped = LOCALIZED_TYPES.get(type);
      if (!wrapped) {
        wrapped = withI18n(type);
        wrapped.__fleetLocalized = true;
        LOCALIZED_TYPES.set(type, wrapped);
      }
      return wrapped;
    };
    const localize = (node) => {
      if (typeof node === 'string') return translateText(node);
      if (Array.isArray(node)) return node.map(localize);
      if (!node || typeof node !== 'object' || !node.props) return node;
      const props = { ...node.props };
      if ('children' in props) props.children = localize(props.children);
      for (const key of ['anchor', 'footer']) {
        if (props[key] !== undefined) props[key] = localize(props[key]);
      }
      for (const key of ['placeholder', 'title', 'aria-label', 'label', 'description', 'text', 'acknowledgeLabel', 'cancelLabel', 'closeLabel', 'confirmLabel']) {
        if (typeof props[key] === 'string') props[key] = translateText(props[key]);
      }
      // Tab, segment and menu rows carry their copy in data entries.
      for (const key of ['items', 'options']) {
        const rows = props[key];
        if (!Array.isArray(rows)) continue;
        props[key] = rows.map((row) => {
          if (!row || typeof row !== 'object') return row;
          const next = { ...row };
          if (next.label !== undefined) next.label = localize(next.label);
          if (typeof next.text === 'string') next.text = translateText(next.text);
          return next;
        });
      }
      return { ...node, type: localizedType(node.type), props };
    };
    const useLanguage = () => {
      const [, force] = useState(0);
      useEffect(() => {
        const listener = () => force((value) => value + 1);
        LANG_LISTENERS.add(listener);
        let observer = null;
        const element = window.document?.documentElement;
        if (element && typeof window.MutationObserver === 'function') {
          observer = new window.MutationObserver(applyLanguage);
          observer.observe(element, { attributes: true, attributeFilter: ['lang'] });
        }
        return () => {
          LANG_LISTENERS.delete(listener);
          observer?.disconnect();
        };
      }, []);
      return LANG;
    };
    const withI18n = (Component) => {
      const LocalizedComponent = function LocalizedComponent(props) {
        useLanguage();
        return localize(Component(props));
      };
      LocalizedComponent.displayName = 'Localized(' + (Component.displayName || Component.name || 'anonymous') + ')';
      return LocalizedComponent;
    };

    // ---- styles ------------------------------------------------------------
    // Only tokens: no literal colours, no off-scale radii, no invented variables.
    const FLEET_CSS = [
      '.dsh-fleet{color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);font-size:14px;line-height:22px}',
      '.dsh-fleet *{box-sizing:border-box}',
      '.dsh-fleet-page{display:flex;flex-direction:column;gap:16px;height:100%;overflow:hidden;padding:20px 24px}',
      '.dsh-fleet-page-inner{display:flex;flex-direction:column;gap:16px;margin:0 auto;width:100%;max-width:1120px;flex:1 1 auto;min-height:0}',
      '.dsh-fleet-panel{flex:1 1 auto;min-height:0;overflow-y:auto}',
      '.dsh-fleet-panel-rooms{flex:1 1 auto;min-height:0;display:flex;overflow:hidden}',
      '.dsh-fleet-rooms{display:flex;gap:16px;align-items:stretch;flex:1 1 auto;min-height:0;width:100%}',
      '.dsh-fleet-rooms-side{flex:0 0 300px;max-width:340px;display:flex;flex-direction:column;gap:8px;min-height:0;overflow-y:auto;padding-right:4px}',
      '.dsh-fleet-rooms-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:12px;min-height:0}',
      '.dsh-fleet-rooms-main > .dsh-fleet-chat{flex:1 1 auto;min-height:0}',
      '.dsh-fleet-chat-footer{flex:0 0 auto;padding:8px 16px 12px;background:var(--dsw-alias-bg-base)}',
      '.dsh-fleet-chat-footer-inner{width:100%;max-width:var(--dsh-chat-content-width,880px);margin:0 auto}',
      '.dsh-fleet-composer{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-fleet-composer-input{width:100%;min-height:44px;max-height:160px;padding:2px;border:none;outline:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;resize:none}',
      '.dsh-fleet-composer-input::placeholder{color:var(--dsw-alias-label-tertiary)}',
      '.dsh-fleet-composer-row{display:flex;align-items:center;gap:8px}',
      '.dsh-fleet-composer-recipients{flex:1 1 auto;min-width:0}',
      '.dsh-fleet-send{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:none;border-radius:999px;corner-shape:round;background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-on-color);cursor:pointer;transition:background-color 100ms ease}',
      '@media (hover: hover){.dsh-fleet-send:hover:not(:disabled){background:var(--dsw-alias-button-info-hover)}}',
      '.dsh-fleet-send:disabled{cursor:default;opacity:.4}',
      '.dsh-fleet-send:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}',
      '.dsh-fleet-header{display:flex;align-items:center;gap:12px;flex-wrap:wrap}',
      '.dsh-fleet-title{font-size:16px;line-height:24px;font-weight:500}',
      '.dsh-fleet-sub{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.dsh-fleet-weak{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}',
      '.dsh-fleet-mono{font-family:var(--ds-font-family-code);font-size:12px;line-height:18px}',
      '.dsh-fleet-spacer{flex:1 1 auto}',
      '.dsh-fleet-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-fleet-card{display:flex;flex-direction:column;gap:12px;padding:16px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill)}',
      '.dsh-fleet-card-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-fleet-card-title{font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-secondary)}',
      '.dsh-fleet-list{display:flex;flex-direction:column}',
      '.dsh-fleet-list-item{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 0;border-top:0.5px solid var(--dsw-alias-border-l1)}',
      '.dsh-fleet-list-item:first-child{border-top:none}',
      '.dsh-fleet-list-item-main{display:flex;align-items:center;gap:8px;flex:1 1 160px;min-width:0}',
      '.dsh-fleet-list-item-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-fleet-note{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.dsh-fleet-alert{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-module-platform)}',
      '.dsh-fleet-stat{display:flex;flex-direction:column;gap:2px;padding:12px 14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill)}',
      '.dsh-fleet-stat-value{font-size:20px;line-height:28px;font-weight:500}',
      '.dsh-fleet-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}',
      '.dsh-fleet-room-item{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill);color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.dsh-fleet-room-item:hover{background:var(--dsw-alias-card-fill-hover)}',
      '.dsh-fleet-room-item[aria-selected="true"]{border-color:var(--dsw-alias-border-selected)}',
      '.dsh-fleet-room-badge{display:grid;place-items:center;flex:0 0 auto;width:32px;height:32px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-module-platform);font-size:13px;font-weight:500}',
      '.dsh-fleet-avatar{flex:0 0 auto;width:26px;height:26px;border-radius:50%;corner-shape:round;object-fit:cover;border:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2)}',
      '.dsh-fleet-field{display:grid;gap:6px;grid-template-columns:minmax(160px,220px) minmax(0,1fr);align-items:center;padding:8px 0;border-top:0.5px solid var(--dsw-alias-border-l1)}',
      '.dsh-fleet-field:first-child{border-top:none}',
      '.dsh-fleet-field-label{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-fleet-field-body{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.dsh-fleet-textarea{width:100%;min-height:76px;padding:8px 12px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;resize:vertical}',
      '.dsh-fleet-select{height:32px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit}',
      '.dsh-fleet-code{padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);font-family:var(--ds-font-family-code);font-size:12px;line-height:18px;white-space:pre-wrap;word-break:break-all;max-height:140px;overflow:auto}',
      '.dsh-fleet-table{width:100%;border-collapse:collapse;font-size:12px;line-height:18px}',
      '.dsh-fleet-table th{text-align:left;padding:6px 8px;color:var(--dsw-alias-label-tertiary);font-weight:500;border-bottom:0.5px solid var(--dsw-alias-border-l2)}',
      '.dsh-fleet-table td{padding:6px 8px;vertical-align:top;border-top:0.5px solid var(--dsw-alias-border-l1)}',
      '.dsh-fleet-table th,.dsh-fleet-table td:nth-child(-n+6){white-space:nowrap}',
      '.dsh-fleet-chat{display:flex;flex-direction:column;height:100%;overflow:hidden}',
      '.dsh-fleet-chat-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden}',
      '.dsh-fleet-chat-column{position:relative;display:flex;flex-direction:column;gap:12px;width:100%;max-width:var(--dsh-chat-content-width,880px);margin:0 auto;padding:12px 16px}',
      '.dsh-fleet-room-pick{display:flex;align-items:center;gap:8px;min-width:0}',
      '.dsh-fleet-room-pick-text{display:flex;flex-direction:column;gap:1px;min-width:0}',
      '.dsh-fleet-room-pick-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:18px}',
      '.dsh-fleet-room-pick-info{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.dsh-fleet-msg{display:flex;gap:9px;align-items:flex-start}',
      '.dsh-fleet-msg-user{justify-content:flex-end}',
      '.dsh-fleet-msg-body{display:flex;flex-direction:column;gap:3px;max-width:72%;min-width:0}',
      '.dsh-fleet-msg-meta{display:flex;gap:6px;align-items:center;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.dsh-fleet-bubble{padding:9px 13px;font-size:13px;line-height:20px;white-space:pre-wrap;word-break:break-word}',
      '.dsh-fleet-bubble-agent{border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg) var(--dsw-radius-lg) var(--dsw-radius-lg) var(--dsw-radius-xs);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.dsh-fleet-bubble-user{border-radius:var(--dsw-radius-lg) var(--dsw-radius-lg) var(--dsw-radius-xs) var(--dsw-radius-lg);background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}',
      '.dsh-fleet-dock{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:4px 2px 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-fleet-mentions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 2px}',
      '.dsh-fleet-status{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-fleet-status-error{color:var(--dsw-alias-state-error-primary)}',
      '.dsh-fleet-footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0 4px;border-top:0.5px solid var(--dsw-alias-border-l2)}',
      '.dsh-fleet-tabs{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:2px;padding:4px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-fleet-tabs-indicator{position:absolute;top:4px;left:4px;width:calc((100% - 8px - 2px * (var(--dsh-fleet-tab-count) - 1)) / var(--dsh-fleet-tab-count));height:calc(100% - 8px);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-button-ghost-active-fill);box-shadow:inset 0 0 0 1px var(--dsw-alias-button-ghost-active-border);transform:translateX(calc(var(--dsh-fleet-tab-index) * (100% + 2px)));transition:transform 160ms ease;pointer-events:none}',
      '.dsh-fleet-tab{position:relative;z-index:1;height:28px;padding:0 12px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;cursor:pointer;transition:color 120ms ease}',
      '.dsh-fleet-tab[aria-selected=\'true\']{color:var(--dsw-alias-label-primary)}',
      '.dsh-fleet-tab:hover:not(:disabled){color:var(--dsw-alias-label-primary)}',
      '.dsh-fleet-tab:disabled{cursor:default;opacity:.4}',
      '.dsh-fleet-tab:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}',
      '@media (prefers-reduced-motion: reduce){.dsh-fleet-tabs-indicator,.dsh-fleet-tab{transition:none}}',
      '.dsh-fleet ::-webkit-scrollbar{width:9px;height:9px}',
      '.dsh-fleet ::-webkit-scrollbar-thumb{background:var(--dsw-alias-scrollbar-bg-l2);border-radius:999px;border:2px solid transparent;background-clip:content-box}',
      '.dsh-fleet ::-webkit-scrollbar-thumb:hover{background:var(--dsw-alias-scrollbar-hover-l2);background-clip:content-box}',
      '.dsh-fleet ::-webkit-scrollbar-track{background:transparent}',
      // shim geometry, used only when the primitives package is unavailable
      '.dsh-fleet-fb-button{display:inline-flex;align-items:center;justify-content:center;gap:4px;border:none;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;padding:0 14px}',
      '.dsh-fleet-fb-md{height:36px;font-size:14px;line-height:22px}',
      '.dsh-fleet-fb-sm{height:28px;font-size:12px;line-height:18px;padding:0 10px;border-radius:var(--dsw-radius-sm)}',
      '.dsh-fleet-fb-primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}',
      '.dsh-fleet-fb-outline{box-shadow:inset 0 0 0 0.5px var(--dsw-alias-border-l3)}',
      '.dsh-fleet-fb-toolbar{background:var(--dsw-alias-button-tool-bar-fill)}',
      '.dsh-fleet-fb-button:disabled{cursor:not-allowed;opacity:.4}',
      '.dsh-fleet-fb-switch{position:relative;width:36px;height:20px;padding:2px;border:none;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3);cursor:pointer}',
      '.dsh-fleet-fb-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary)}',
      '.dsh-fleet-fb-switch-thumb{display:block;width:16px;height:16px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-switch-thumb)}',
      '.dsh-fleet-fb-switch[aria-checked="true"] .dsh-fleet-fb-switch-thumb{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground)}',
      '.dsh-fleet-fb-checkbox{display:inline-flex;align-items:center;gap:6px;font-size:13px;line-height:20px}',
      '.dsh-fleet-fb-input{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-fleet-fb-input input{flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit}',
      '.dsh-fleet-fb-tag{display:inline-flex;align-items:center;padding:1px 8px;border-radius:999px;corner-shape:round;font-size:11px;line-height:17px;font-weight:500;white-space:nowrap;border:0.5px solid var(--dsw-alias-border-l4);color:var(--dsw-alias-label-tertiary)}',
      '.dsh-fleet-fb-tag[data-tone="success"]{border-color:transparent;background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent);color:var(--dsw-alias-state-success-primary)}',
      '.dsh-fleet-fb-tag[data-tone="info"]{border-color:transparent;background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent);color:var(--dsw-alias-state-business-primary)}',
      '.dsh-fleet-fb-tag[data-tone="warning"]{border-color:transparent;background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);color:var(--dsw-alias-state-warn-primary)}',
      '.dsh-fleet-fb-tag[data-tone="danger"]{border-color:transparent;background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);color:var(--dsw-alias-state-error-primary)}',
      '.dsh-fleet-fb-tag[data-tone="neutral"]{border-color:transparent;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}',
      '.dsh-fleet-fb-pill{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:none;border-radius:999px;corner-shape:round;font-size:12px;line-height:18px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}',
      '.dsh-fleet-fb-pill-active{background:var(--dsw-alias-button-ghost-active-fill);color:var(--dsw-alias-label-primary)}',
      '.dsh-fleet-fb-dot{display:inline-block;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-idle-primary)}',
      '.dsh-fleet-fb-dot[data-state="done"]{background:var(--dsw-alias-state-success-primary)}',
      '.dsh-fleet-fb-dot[data-state="warning"]{background:var(--dsw-alias-state-warn-primary)}',
      '.dsh-fleet-fb-dot[data-state="error"]{background:var(--dsw-alias-state-error-primary)}',
      '.dsh-fleet-fb-tabs{display:flex;gap:2px;padding:2px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-module-platform)}',
      '.dsh-fleet-fb-tab{flex:1 1 0;height:30px;padding:0 12px;border:none;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer}',
      '.dsh-fleet-fb-tab[aria-selected="true"]{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary)}',
      '.dsh-fleet-fb-modal-root{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px}',
      '.dsh-fleet-fb-modal-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1)}',
      '.dsh-fleet-fb-modal{position:relative;z-index:1;display:flex;flex-direction:column;gap:20px;width:min(380px,100%);padding:0 0 24px;border-radius:var(--dsw-radius-panel);background:var(--dsw-alias-bg-layer-2);overflow:hidden}',
      '.dsh-fleet-fb-modal-content{display:flex;flex-direction:column;width:100%}',
      '.dsh-fleet-fb-modal-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:22px 24px 12px}',
      '.dsh-fleet-fb-modal-title{margin:0;font-size:16px;line-height:24px;font-weight:500}',
      '.dsh-fleet-fb-modal-close{width:28px;height:28px;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.dsh-fleet-fb-modal-description{margin:0;padding:0 24px;font-size:14px;line-height:22px}',
      '.dsh-fleet-fb-modal-body{display:flex;flex-direction:column;gap:12px;margin-top:8px;padding:0 24px}',
      '.dsh-fleet-fb-modal-footer{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:0 24px}',
      '.dsh-fleet-fb-menu{position:relative;display:inline-flex}',
      '.dsh-fleet-fb-menu-list{position:absolute;top:100%;right:0;z-index:20;display:flex;flex-direction:column;min-width:180px;padding:4px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-overlay)}',
      '.dsh-fleet-fb-menu-item{display:flex;align-items:center;gap:8px;padding:6px 10px;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.dsh-fleet-fb-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-fleet-fb-danger{color:var(--dsw-alias-state-error-primary)}',
      '.dsh-fleet-fb-menu-separator{border:none;border-top:0.5px solid var(--dsw-alias-border-l2);margin:4px 0}',
      '.dsh-fleet-fb-menu-label{padding:6px 10px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.dsh-fleet-fb-icon{display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center}',
    ].join('\n');

    const STYLE_ID = 'dsh-fleet-style';
    const ensureStyle = () => {
      try {
        const doc = window.document;
        if (!doc?.head || doc.getElementById(STYLE_ID)) return;
        const tag = doc.createElement('style');
        tag.id = STYLE_ID;
        tag.textContent = FLEET_CSS;
        doc.head.appendChild(tag);
      } catch {
        /* styles are best effort */
      }
    };

    // ---- host API ----------------------------------------------------------
    const getJson = async (url) => {
      const response = await fetch(url, { headers: { accept: 'application/json' } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'HTTP ' + response.status);
      return data;
    };
    const postJson = async (url, body) => {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'HTTP ' + response.status);
      return data;
    };
    const errorText = (problem) => String(problem?.message ?? problem);

    const fmtTime = (value) => {
      try {
        return new Date(value).toLocaleTimeString();
      } catch {
        return '';
      }
    };

    /** One in-flight action at a time, so a button cannot be double-fired. */
    const useBusy = () => {
      const [busy, setBusy] = useState(null);
      const run = useCallback(async (key, action) => {
        setBusy(key);
        try {
          return await action();
        } finally {
          setBusy((current) => (current === key ? null : current));
        }
      }, []);
      return { busy, run };
    };

    /** Status line that reports the last action and clears itself on demand. */
    const useStatus = () => {
      const [status, setStatus] = useState(null);
      const report = useCallback((text, tone = 'info') => setStatus(text === null ? null : { text, tone }), []);
      return { status, report };
    };
    const StatusLine = ({ status }) =>
      status
        ? h('span', { className: status.tone === 'error' ? 'dsh-fleet-status dsh-fleet-status-error' : 'dsh-fleet-status', role: 'status' }, status.text)
        : null;

    // ---- shared building blocks -------------------------------------------
    const Card = ({ title, actions, children }) =>
      h(
        'section',
        { className: 'dsh-fleet-card' },
        title || actions
          ? h('div', { className: 'dsh-fleet-card-head' }, title ? h('h3', { className: 'dsh-fleet-card-title' }, title) : null, h('span', { className: 'dsh-fleet-spacer' }), actions ?? null)
          : null,
        children,
      );

    const EmptyState = ({ text, action }) =>
      h('div', { className: 'dsh-fleet-note' }, h('span', null, text), action ?? null);

    const ConfirmDialog = ({ open, title, description, confirmLabel, cancelLabel = '取消', acknowledgeLabel = '我已确认此操作不可撤销', busy = false, onCancel, onConfirm }) => {
      const [acknowledged, setAcknowledged] = useState(false);
      useEffect(() => {
        if (open) setAcknowledged(false);
      }, [open]);
      return h(P.RiskConfirmation, {
        open,
        title: title || '确认操作',
        description,
        acknowledgeLabel,
        cancelLabel,
        closeLabel: cancelLabel,
        confirmLabel,
        acknowledged,
        disabled: busy,
        onAcknowledgedChange: setAcknowledged,
        onCancel,
        onConfirm,
      });
    };

    const ResetIdentityDialog = ({ open, busy, onCancel, onConfirm }) => {
      const [typed, setTyped] = useState('');
      useEffect(() => {
        if (open) setTyped('');
      }, [open]);
      return h(
        P.Modal,
        {
          open,
          onClose: onCancel,
          title: '重置身份',
          tone: 'warning',
          closeLabel: '关闭',
          description: '重置本机身份？生成全新 deviceId，旧身份不可恢复；所有连接会断开，其它设备需要重新接纳，Room 成员需要重新邀请。',
          footer: h(
            React.Fragment,
            null,
            h(P.Button, { variant: 'outline', onClick: onCancel }, '取消'),
            h(P.Button, { variant: 'primary', disabled: busy || typed !== 'RESET', onClick: onConfirm }, '重置身份'),
          ),
        },
        h(
          'div',
          { className: 'dsh-fleet-field-body' },
          h('span', { className: 'dsh-fleet-field-label' }, '输入 RESET 以确认重置身份'),
          h(P.Input, { value: typed, placeholder: 'RESET', onChange: (event) => setTyped(event.target.value) }),
        ),
      );
    };

    const DevicePickerDialog = ({ open, title, description, devices, confirmLabel, busy, onCancel, onConfirm }) => {
      const [selected, setSelected] = useState('');
      useEffect(() => {
        if (open) setSelected('');
      }, [open]);
      return h(
        P.Modal,
        {
          open,
          onClose: onCancel,
          title,
          closeLabel: '关闭',
          description,
          footer: h(
            React.Fragment,
            null,
            h(P.Button, { variant: 'outline', onClick: onCancel }, '取消'),
            h(P.Button, { variant: 'primary', disabled: busy || selected === '', onClick: () => onConfirm(selected) }, confirmLabel),
          ),
        },
        devices.length === 0
          ? h(EmptyState, { text: '暂无已连接设备' })
          : h(
            'div',
            { className: 'dsh-fleet-row' },
            devices.map((device) =>
              h(
                P.Pill,
                { key: device.deviceId, active: selected === device.deviceId, onClick: () => setSelected(device.deviceId) },
                device.name ?? device.deviceId,
              ),
            ),
          ),
      );
    };

    const CopyField = ({ value, label }) => {
      const copy = P.useClipboardCopy(value);
      return h(
        'div',
        { className: 'dsh-fleet-row' },
        h(P.Input, { value, readOnly: true, 'aria-label': label, className: 'dsh-fleet-spacer' }),
        h(P.Button, { variant: 'outline', size: 'sm', icon: Icon('IconCopyOutlineRegular'), onClick: copy.onCopy }, copy.copied ? '已复制' : '复制'),
      );
    };

    const ApprovalList = ({ items, deviceLabel, busy, onDecide }) => {
      if (items.length === 0) return h(EmptyState, { text: '暂无待审批请求' });
      return h(
        'div',
        { className: 'dsh-fleet-list' },
        items.map((item) =>
          h(
            'div',
            { key: item.id, className: 'dsh-fleet-list-item' },
            h(
              'div',
              { className: 'dsh-fleet-list-item-main' },
              h(P.StateDot, { state: 'warning' }),
              h(
                'div',
                { className: 'dsh-fleet-field-body' },
                h('span', { className: 'dsh-fleet-list-item-text' }, (item.capability || 'tool') + (item.tool ? ' / ' + item.tool : '')),
                h(
                  'span',
                  { className: 'dsh-fleet-weak' },
                  '来自 ' + deviceLabel(item.fromDeviceId) + ' · ' + Math.max(0, Math.round(item.expiresInMs / 1000)) + 's 后超时',
                ),
                item.reason ? h('span', { className: 'dsh-fleet-weak' }, item.reason) : null,
                item.argsSummary ? h('code', { className: 'dsh-fleet-mono' }, item.argsSummary) : null,
              ),
            ),
            h(
              'div',
              { className: 'dsh-fleet-row' },
              h(P.Button, { variant: 'primary', size: 'sm', disabled: busy, onClick: () => onDecide(item.id, 'approve') }, '允许一次'),
              h(P.Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: () => onDecide(item.id, 'approve', 'ttl') }, '允许 15 分钟'),
              item.roomId ? h(P.Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: () => onDecide(item.id, 'approve', 'room') }, '允许本房间') : null,
              item.taskId ? h(P.Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: () => onDecide(item.id, 'approve', 'task') }, '允许本任务') : null,
              h(P.Button, { variant: 'ghost', size: 'sm', disabled: busy, onClick: () => onDecide(item.id, 'deny') }, '拒绝'),
            ),
          ),
        ),
      );
    };

    const STATUS_LABEL = { pending: '待处理', running: '进行中', done: '已完成', blocked: '受阻' };
    const STATUS_TONE = { pending: 'neutral', running: 'info', done: 'success', blocked: 'danger' };

    const TaskBoard = ({ tasks, members, onUpdate, onAdd, busy }) => {
      const [title, setTitle] = useState('');
      const [owner, setOwner] = useState('');
      const memberName = (memberId) => members.find((member) => member.memberId === memberId)?.displayName ?? members.find((member) => member.memberId === memberId)?.name ?? '成员';
      return h(
        'div',
        { className: 'dsh-fleet-field-body' },
        tasks.length === 0
          ? h(EmptyState, { text: '暂无任务' })
          : h(
            'div',
            { className: 'dsh-fleet-list' },
            tasks.map((task) =>
              h(
                'div',
                { key: task.id, className: 'dsh-fleet-list-item' },
                h(P.Tag, { tone: STATUS_TONE[task.status] ?? 'neutral' }, STATUS_LABEL[task.status] ?? task.status),
                h(
                  'span',
                  { className: 'dsh-fleet-list-item-text dsh-fleet-spacer' },
                  task.title + ' · ' + memberName(task.owner) + (task.dependsOn?.length ? ' · 依赖 ' + task.dependsOn.length + ' 项' : ''),
                ),
                h(
                  'select',
                  {
                    className: 'dsh-fleet-select', value: task.owner, 'aria-label': '负责人', disabled: busy,
                    onChange: (event) => onUpdate(task.id, { owner: event.target.value }),
                  },
                  members.map((member) => h('option', { key: member.memberId, value: member.memberId }, member.displayName ?? member.name ?? '成员')),
                ),
                h(
                  'select',
                  {
                    className: 'dsh-fleet-select', value: task.status, 'aria-label': '状态', disabled: busy,
                    onChange: (event) => onUpdate(task.id, { status: event.target.value }),
                  },
                  Object.keys(STATUS_LABEL).map((status) => h('option', { key: status, value: status }, STATUS_LABEL[status])),
                ),
              ),
            ),
          ),
        h(
          'div',
          { className: 'dsh-fleet-row' },
          h(P.Input, { value: title, placeholder: '新任务标题', 'aria-label': '新任务标题', onChange: (event) => setTitle(event.target.value) }),
          h(
            'select',
            { className: 'dsh-fleet-select', value: owner, 'aria-label': '负责人', onChange: (event) => setOwner(event.target.value) },
            h('option', { value: '' }, '选择 owner'),
            members.map((member) => h('option', { key: member.memberId, value: member.memberId }, member.displayName ?? member.name ?? '成员')),
          ),
          h(
            P.Button,
            {
              variant: 'primary', size: 'sm', icon: Icon('IconPlusOutlineRegular'), disabled: busy || title.trim() === '',
              onClick: () => { onAdd({ title, owner }); setTitle(''); },
            },
            '添加任务',
          ),
        ),
      );
    };

    const MemberChips = ({ members, selectedIds, onToggle, onSelectAll, onClear, className }) =>
      h(
        'div',
        { className: 'dsh-fleet-row' + (className ? ' ' + className : '') },
        members.map((member) => {
          const selected = selectedIds.includes(member.memberId);
          return h(
            P.Pill,
            { key: member.memberId, active: selected, onClick: () => onToggle(member.memberId) },
            (member.displayName ?? member.name ?? '成员'), member.role === 'host' ? '（主持人）' : null,
          );
        }),
        h('span', { className: 'dsh-fleet-spacer' }),
        h(P.Button, { variant: 'ghost', size: 'sm', onClick: onSelectAll }, '全选'),
        h(P.Button, { variant: 'ghost', size: 'sm', onClick: onClear }, '清空'),
      );

    const RoomComposer = ({ members, value, onChange, selectedIds, onToggle, onSelectAll, onClear, onSend, busy }) => {
      const mention = /(?:^|\s)@([^\s@]*)$/.exec(value ?? '');
      const candidates = mention
        ? members.filter((member) => String(member.displayName ?? member.name ?? '').toLowerCase().includes(mention[1].toLowerCase()))
        : [];
      const applyMention = (member) => {
        const queryLength = mention?.[1]?.length ?? 0;
        onChange((value ?? '').slice(0, (value ?? '').length - queryLength) + (member.name ?? member.displayName ?? '') + ' ');
      };
      return h(
        'div',
        { className: 'dsh-fleet-composer' },
        h('textarea', {
          className: 'dsh-fleet-composer-input', value, rows: 2, placeholder: '发送消息给选中的成员，输入 @ 可点名…',
          'aria-label': '发送消息', onChange: (event) => onChange(event.target.value),
          onKeyDown: (event) => {
            if (candidates.length === 0) return;
            if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) {
              event.preventDefault();
              applyMention(candidates[0]);
            }
          },
        }),
        candidates.length > 0
          ? h(
            'div',
            { className: 'dsh-fleet-row' },
            candidates.map((member) =>
              h(P.Pill, { key: member.memberId, onClick: () => applyMention(member) }, '@' + (member.name ?? member.displayName ?? '成员')),
            ),
          )
          : null,
        h(
          'div',
          { className: 'dsh-fleet-composer-row' },
          h(MemberChips, { members, selectedIds, onToggle, onSelectAll, onClear, className: 'dsh-fleet-composer-recipients' }),
          h(
            'button',
            {
              type: 'button', className: 'dsh-fleet-send', 'aria-label': '发送', title: '发送',
              disabled: busy || (value ?? '').trim() === '', onClick: onSend,
            },
            h(
              'svg',
              { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
              h('path', { d: 'M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z', fill: 'currentColor' }),
            ),
          ),
        ),
      );
    };

    /** Overflow menu for Room management; dangerous rows are grouped and marked. */
    const RoomManagementMenu = ({ detail, onAction, busy }) => {
      const [open, setOpen] = useState(false);
      const items = [
        { id: 'invite-code', label: '邀请码', icon: Icon('IconLinkOutlineRegular') },
        { id: 'invite-device', label: '邀请设备', icon: Icon('IconUsersOutlineRegular') },
        { type: 'separator', id: 'sep-1' },
        { id: 'archive', label: detail.archived === true ? '取消归档' : '归档', icon: Icon(detail.archived === true ? 'IconUnarchiveOutlineRegular' : 'IconArchiveOutlineRegular') },
        { id: 'coordinator', label: '设置 Coordinator' },
        { id: 'authority', label: '转移 Authority' },
        { id: 'gc', label: 'GC' },
        { type: 'separator', id: 'sep-2' },
        { id: 'remove-device', label: '移除设备', danger: true },
        { id: 'close', label: '关闭房间', danger: true },
        { id: 'delete', label: '删除 Room', danger: true, icon: Icon('IconTrashOutlineRegular') },
      ];
      return h(
        P.Menu,
        {
          open,
          items,
          onClose: () => setOpen(false),
          onSelect: (id) => onAction(id),
          anchor: h(
            P.Button,
            { variant: 'outline', size: 'sm', icon: Icon('IconEllipsisOutlineRegular'), disabled: busy, onClick: () => setOpen((value) => !value) },
            '更多操作',
          ),
        },
      );
    };

    // ---- approval inbox (sidebar trigger + modal) ---------------------------
    const POLL_MS = 2500;
    const store = { items: [], open: false, listeners: new Set() };
    let pollTimer = null;
    let polling = false;
    const notify = () => {
      for (const listener of store.listeners) listener();
    };
    const setItems = (items) => {
      const next = Array.isArray(items) ? items : [];
      // Compare the whole payload: the countdown and the reason of a pending
      // request change while its id stays the same.
      if (JSON.stringify(next) === JSON.stringify(store.items)) return;
      store.items = next;
      notify();
    };
    const startPolling = () => {
      if (polling) return () => {};
      polling = true;
      const tick = async () => {
        try {
          setItems((await getJson('/device-fleet/approvals')).approvals);
        } catch {
          setItems([]);
        }
        if (polling) pollTimer = setTimeout(tick, POLL_MS);
      };
      void tick();
      return () => {
        polling = false;
        if (pollTimer) clearTimeout(pollTimer);
        pollTimer = null;
      };
    };
    const useStore = () => {
      const [, setVersion] = useState(0);
      useEffect(() => {
        const listener = () => setVersion((value) => value + 1);
        store.listeners.add(listener);
        return () => store.listeners.delete(listener);
      }, []);
      return store;
    };
    const decideApproval = async (id, action, scope) => {
      await postJson('/device-fleet/approvals/decide', { id, action, ...(scope ? { scope } : {}) });
      store.items = store.items.filter((item) => item.id !== id);
      notify();
    };

    function Trigger({ wide }) {
      const current = useStore();
      const count = current.items.length;
      const expanded = wide !== false;
      return h(
        P.Button,
        {
          variant: count > 0 ? 'primary' : 'ghost',
          size: 'sm',
          icon: Icon('IconShieldOutlineRegular'),
          title: count > 0 ? 'Fleet 审批：' + count + ' 条待处理' : 'Fleet 审批',
          'aria-label': 'Fleet 审批' + (count > 0 ? '（' + count + ' 条待处理）' : ''),
          onClick: () => {
            store.open = !store.open;
            notify();
          },
        },
        expanded ? (count > 0 ? '审批 ' + count : '审批') : count > 0 ? String(count) : null,
      );
    }

    function Panel() {
      const current = useStore();
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      return h(
        P.Modal,
        {
          open: current.open,
          onClose: () => {
            store.open = false;
            notify();
          },
          title: 'Fleet 待审批请求',
          closeLabel: '关闭',
          contentClassName: 'dsh-fleet-modal-scroll',
        },
        h(ApprovalList, {
          items: current.items,
          deviceLabel: () => '另一台设备',
          busy: busy !== null,
          onDecide: (id, action, scope) => {
            void run(id + action + (scope ?? ''), () => decideApproval(id, action, scope)).catch((problem) => {
              report('审批失败：' + errorText(problem), 'error');
            });
          },
        }),
        h(StatusLine, { status }),
      );
    }

    function FleetIcon({ size = 20, active = false }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          'aria-hidden': true,
          style: { opacity: active ? 1 : 0.75 },
        },
        h('circle', { cx: 12, cy: 12, r: 8.5 }),
        h('ellipse', { cx: 12, cy: 12, rx: 3.6, ry: 8.5 }),
        h('path', { d: 'M3.8 12h16.4' }),
      );
    }

    /** Equal-width tabs whose indicator slides to the selection on click or arrow key. */
    function FleetTabs({ id, value, options, onChange, label, className }) {
      const selected = Math.max(0, options.findIndex((option) => option.value === value));
      const onKeyDown = (event, index) => {
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % options.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = options.length - 1;
        if (next === null) return;
        event.preventDefault();
        onChange(options[next].value);
      };
      return h(
        'div',
        {
          role: 'tablist',
          'aria-label': label,
          className: 'dsh-fleet-tabs' + (className ? ' ' + className : ''),
          style: { '--dsh-fleet-tab-count': String(options.length), '--dsh-fleet-tab-index': String(selected) },
        },
        h('span', { className: 'dsh-fleet-tabs-indicator', 'aria-hidden': true }),
        options.map((option, index) =>
          h(
            'button',
            {
              key: option.value,
              id: id + '-' + option.value,
              type: 'button',
              role: 'tab',
              'aria-selected': option.value === value,
              'aria-controls': id + '-' + option.value + '-panel',
              tabIndex: option.value === value ? 0 : -1,
              className: 'dsh-fleet-tab',
              onClick: () => { if (option.value !== value) onChange(option.value); },
              onKeyDown: (event) => onKeyDown(event, index),
            },
            option.label,
          ),
        ),
      );
    }

    // ---- room focus: any surface can ask the console to open one Room ----
    const roomFocus = { roomId: null, listeners: new Set() };
    const requestRoom = (roomId) => {
      roomFocus.roomId = roomId;
      for (const listener of roomFocus.listeners) listener();
    };
    // Several surfaces listen (the console switches tabs, the Rooms tab selects
    // the room), so only the consumer that acts on the room clears the request.
    const useRoomFocus = (onRoom, consume = false) => {
      const handler = useCallback(() => {
        const roomId = roomFocus.roomId;
        if (!roomId) return;
        if (consume) roomFocus.roomId = null;
        onRoom(roomId);
      }, [onRoom, consume]);
      useEffect(() => {
        roomFocus.listeners.add(handler);
        handler();
        return () => roomFocus.listeners.delete(handler);
      }, [handler]);
    };
    // The console is a registered main panel, so ctx.layout can select it from
    // anywhere; cross-session navigation is not exposed to plugins, which is why
    // a pick lands on the console's Room detail instead of another session.
    let layoutController = null;
    const openRoomInConsole = (roomId) => {
      requestRoom(roomId);
      try {
        layoutController?.selectPanel?.('fleet');
      } catch {
        /* panel switching is unavailable; the console still opens on next visit */
      }
    };

    /** Room quick switcher: one header control listing every Room with its state. */
    function RoomSwitcher(props) {
      const sessionId = props?.sessionId ?? props?.session?.id ?? null;
      const [rooms, setRooms] = useState([]);
      const [open, setOpen] = useState(false);

      useEffect(() => {
        ensureStyle();
        let disposed = false;
        const load = async () => {
          try {
            const data = await getJson('/device-fleet/overview');
            if (!disposed) setRooms(Array.isArray(data.rooms) ? data.rooms : []);
          } catch {
            /* keep the last known list */
          }
        };
        void load();
        const timer = setInterval(() => { void load(); }, 10_000);
        return () => {
          disposed = true;
          clearInterval(timer);
        };
      }, []);

      if (rooms.length === 0) return null;
      const current = rooms.find((room) => room.roomId === sessionId);
      const items = [
        { type: 'label', id: 'rooms', text: '房间（' + rooms.length + '）' },
        ...rooms.map((room) => ({
          id: room.roomId,
          label: h(
            'span',
            { className: 'dsh-fleet-room-pick' },
            h(
              'span',
              { className: 'dsh-fleet-room-pick-text' },
              h('span', { className: 'dsh-fleet-room-pick-title' }, room.title ?? '未命名房间'),
              h(
                'span',
                { className: 'dsh-fleet-room-pick-info' },
                room.members.length + ' 位成员 · ' + room.messageCount + ' 条消息 · ' + room.tasks + ' 个任务' + (room.roomId === sessionId ? ' · 当前会话' : ''),
              ),
            ),
          ),
        })),
      ];
      return h(P.Menu, {
        open,
        items,
        onClose: () => setOpen(false),
        onSelect: (roomId) => openRoomInConsole(roomId),
        anchor: h(
          P.Button,
          { variant: 'ghost', size: 'sm', icon: Icon('IconUsersOutlineRegular'), title: '切换房间', onClick: () => setOpen((value) => !value) },
          current ? (current.title ?? '房间') : '房间 ' + rooms.length,
        ),
      });
    }

    // ---- console tabs -------------------------------------------------------
    function DevicesTab({ overview, onRefresh }) {
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      const [inviteCode, setInviteCode] = useState('');
      const [inviteExpiresAt, setInviteExpiresAt] = useState(null);
      const [joinCode, setJoinCode] = useState('');
      const [connectHost, setConnectHost] = useState('');
      const [connectPort, setConnectPort] = useState('');
      const [confirm, setConfirm] = useState(null);
      const [resetOpen, setResetOpen] = useState(false);
      const connected = new Set(Array.isArray(overview.connected) ? overview.connected : []);
      const roster = overview.roster ?? [];
      const deviceLabel = (deviceId) => roster.find((device) => device.deviceId === deviceId)?.name ?? '另一台设备';

      const act = (key, label, action) =>
        run(key, async () => {
          try {
            const result = await action();
            report(label + '成功');
            return result;
          } catch (problem) {
            report(label + '失败：' + errorText(problem), 'error');
            return null;
          }
        });

      const createInvite = () =>
        act('invite', '生成邀请码', async () => {
          const data = await postJson('/device-fleet/pair/invite');
          setInviteCode(data.code ?? '');
          setInviteExpiresAt(data.expiresAt ?? null);
        });
      const joinFleet = () =>
        act('join', '加入 Fleet', async () => {
          if (joinCode.trim() === '') throw new Error('请先粘贴邀请码');
          await postJson('/device-fleet/pair/join', { code: joinCode.trim() });
          setJoinCode('');
          report('邀请已排队，重载插件后生效');
        });
      const connectPeer = () =>
        act('connect', '连接设备', async () => {
          const port = Number(connectPort) || overview.direct?.port || 0;
          const data = await postJson('/device-fleet/pair/connect', { host: connectHost, port });
          report('已连接 ' + String(data.result?.deviceId ?? ''));
        });

      const confirmations = {
        revoke: (member) => ({
          title: '吊销设备',
          description: '吊销 ' + (member.name ?? member.deviceId) + '？立即断开并从所有 Room 移除它的成员；以后所有握手都会被拒绝；其他已连接设备会收到提醒，需要各自确认。',
          confirmLabel: '确认吊销',
          run: () => postJson('/device-fleet/fleet/revoke-device', { deviceId: member.deviceId, reason: 'revoked from console' }),
        }),
        remove: (member) => ({
          title: '移除 Fleet 设备',
          description: '从 Fleet 移除 ' + (member.name ?? member.deviceId) + '？会级联移除其所有 Room 成员。',
          confirmLabel: '移除',
          run: () => postJson('/device-fleet/fleet/remove-device', { deviceId: member.deviceId }),
        }),
        tombstone: (member) => ({
          title: '删除记录',
          description: '删除 ' + (member.name ?? member.deviceId) + ' 的吊销记录？删除后对方可凭 Fleet key 重新被信任（TOFU）。',
          confirmLabel: '删除记录',
          run: () => postJson('/device-fleet/fleet/remove-device', { deviceId: member.deviceId }),
        }),
        fork: (member, action) => ({
          title: '处理轮换分叉',
          description: (action === 'adopt-peer' ? '采用对端分支' : '保留本机分支') + '？这会改变对 ' + (member.name ?? member.deviceId) + ' 当前公钥的信任，只有在核对过对方设备后才继续。',
          confirmLabel: action === 'adopt-peer' ? '采用对端分支' : '保留本机分支',
          run: () => postJson('/device-fleet/fleet/rotation-fork-resolve', { deviceId: member.deviceId, action }),
        }),
        checkpoint: (member) => ({
          title: '信任 checkpoint',
          description: '信任 ' + (member.name ?? member.deviceId) + ' 的 checkpoint？对端的链历史已被压缩，本机无法逐条验证，只有在核对过对方设备后才继续。',
          confirmLabel: '信任 checkpoint',
          run: () => postJson('/device-fleet/fleet/rotation-trust-checkpoint', { deviceId: member.deviceId }),
        }),
        compact: () => ({
          title: '压缩轮换链',
          description: '压缩本机轮换链？旧记录会归档到 device-fleet 目录，只保留最近 64 条；还停在旧 seq 的离线设备将无法自动补链，需要重新配对。',
          confirmLabel: '压缩到最近 64 条',
          run: () => postJson('/device-fleet/fleet/rotation-compact', { keep: 64 }),
        }),
        rotate: () => ({
          title: '轮换本机密钥',
          description: '轮换本机密钥？deviceId 不变，旧私钥签名授权新公钥；所有已连接设备必须确认，任一台失败会中止；离线设备会在重连时自动补链。',
          confirmLabel: '轮换本机密钥',
          run: () => postJson('/device-fleet/fleet/rotate-identity'),
        }),
      };

      return h(
        'div',
        { className: 'dsh-fleet-field-body' },
        h(
          'div',
          { className: 'dsh-fleet-grid' },
          h('div', { className: 'dsh-fleet-stat' }, h('span', { className: 'dsh-fleet-weak' }, '在线设备'), h('span', { className: 'dsh-fleet-stat-value' }, (overview.connected ?? []).length + ' / ' + roster.length)),
          h('div', { className: 'dsh-fleet-stat' }, h('span', { className: 'dsh-fleet-weak' }, '活跃房间'), h('span', { className: 'dsh-fleet-stat-value' }, String(overview.rooms?.length ?? 0))),
          h('div', { className: 'dsh-fleet-stat' }, h('span', { className: 'dsh-fleet-weak' }, '未读通知'), h('span', { className: 'dsh-fleet-stat-value' }, String(overview.notificationsUnread ?? 0))),
        ),
        h(
          Card,
          { title: '本机' },
          h(
            'div',
            { className: 'dsh-fleet-row' },
            h(P.StateDot, { state: overview.direct ? 'done' : 'idle' }),
            h('span', { className: 'dsh-fleet-title' }, overview.name ?? '本机'),
            h(P.Tag, { tone: 'neutral' }, '设备 ID ' + String(overview.deviceId ?? '').slice(0, 8) + '…'),
            h(P.Tag, { tone: overview.relay?.online ? 'success' : 'neutral' }, 'Relay ', overview.relay?.online ? '在线' : '离线'),
            h('span', { className: 'dsh-fleet-spacer' }),
            h(P.Button, { variant: 'ghost', size: 'sm', icon: Icon('IconRefreshOutlineRegular'), onClick: onRefresh }, '刷新'),
          ),
          h(
            'span',
            { className: 'dsh-fleet-sub' },
            '直连 ' + (overview.direct ? overview.direct.host + ':' + overview.direct.port : '未监听') + ' · 发现 ' + ((overview.discovery?.peers ?? []).length) + ' 个',
          ),
          overview.overlay
            ? h(
              'span',
              { className: 'dsh-fleet-sub' },
              'overlay: ',
              overview.overlay.tailscale?.installed
                ? h(React.Fragment, null, 'Tailscale ', (overview.overlay.tailscale.ips ?? []).join(', ') || '未登录')
                : null,
              overview.overlay.tailscale?.installed && overview.overlay.zerotier?.installed ? ' · ' : null,
              overview.overlay.zerotier?.installed
                ? h(React.Fragment, null, 'ZeroTier ', (overview.overlay.zerotier.ips ?? []).join(', ') || '未入网')
                : null,
              !overview.overlay.tailscale?.installed && !overview.overlay.zerotier?.installed ? '未检测到 Tailscale/ZeroTier' : null,
            )
            : null,
        ),
        h(
          Card,
          { title: 'Fleet 成员（' + roster.length + ' 台已配对）' },
          roster.length === 0
            ? h(EmptyState, { text: '还没有配对设备；在任一台设备上生成邀请码完成配对。' })
            : h(
              'div',
              { className: 'dsh-fleet-list' },
              roster.map((member) => {
                const revoked = member.revoked === true;
                const pending = member.revocationPending ?? null;
                const fork = member.rotationFork ?? null;
                const checkpointOffer = member.rotationCheckpointOffer ?? null;
                return h(
                  'div',
                  { key: member.deviceId, className: 'dsh-fleet-list-item' },
                  h(
                    'div',
                    { className: 'dsh-fleet-list-item-main' },
                    h(P.StateDot, { state: revoked ? 'error' : connected.has(member.deviceId) ? 'done' : 'idle' }),
                    h('span', { className: 'dsh-fleet-list-item-text' }, member.name ?? '设备'),
                    revoked ? h(P.Tag, { tone: 'danger' }, '已吊销') : connected.has(member.deviceId) ? h(P.Tag, { tone: 'success' }, '在线') : h(P.Tag, { tone: 'neutral' }, '离线'),
                    typeof member.rotationSeq === 'number' ? h(P.Tag, { tone: 'neutral' }, '密钥 seq ' + member.rotationSeq) : null,
                  ),
                  revoked
                    ? h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.tombstone(member)) }, '删除记录')
                    : h(
                      React.Fragment,
                      null,
                      h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.revoke(member)) }, '吊销'),
                      h(P.Button, { variant: 'ghost', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.remove(member)) }, '移除'),
                    ),
                  revoked && member.revocationReason ? h('span', { className: 'dsh-fleet-weak' }, '吊销原因：', member.revocationReason) : null,
                  pending
                    ? h(
                      'div',
                      { className: 'dsh-fleet-alert' },
                      h(
                        'span',
                        { className: 'dsh-fleet-sub' },
                        '由 ' + deviceLabel(pending.by) + ' 声明此设备已被吊销' + (pending.reason ? '：' + pending.reason : '') + (pending.seq !== null && pending.seq !== undefined ? '（seq ' + pending.seq + '）' : ''),
                      ),
                      h(
                        'div',
                        { className: 'dsh-fleet-row' },
                        h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.revoke(member)) }, '确认吊销'),
                        h(P.Button, { variant: 'ghost', size: 'sm', disabled: busy !== null, onClick: () => void act('dismiss', '忽略吊销提醒', () => postJson('/device-fleet/fleet/dismiss-revocation', { deviceId: member.deviceId })) }, '忽略'),
                      ),
                    )
                    : null,
                  fork
                    ? h(
                      'div',
                      { className: 'dsh-fleet-alert' },
                      h(
                        'span',
                        { className: 'dsh-fleet-sub' },
                        '轮换链分叉（seq ' + fork.seq + '）：本机 head ' + String(fork.localHead ?? '?').slice(0, 10) + '… / 对端 head ' + String(fork.remoteHead ?? '?').slice(0, 10) + '…。自动更新已暂停。',
                      ),
                      h(
                        'div',
                        { className: 'dsh-fleet-row' },
                        h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.fork(member, 'keep-local')) }, '保留本机'),
                        h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.fork(member, 'adopt-peer')) }, '采用对端'),
                      ),
                    )
                    : null,
                  checkpointOffer
                    ? h(
                      'div',
                      { className: 'dsh-fleet-alert' },
                      h('span', { className: 'dsh-fleet-sub' }, '对端链已压缩到 seq ' + checkpointOffer.seq + '，本机 pin 更旧，无法逐条验链。'),
                      h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.checkpoint(member)) }, '信任 checkpoint'),
                    )
                    : null,
                );
              }),
            ),
        ),
        (overview.relay?.list ?? []).length > 0
          ? h(
            Card,
            { title: 'Relay 候选（' + overview.relay.list.length + '）' },
            h(
              'div',
              { className: 'dsh-fleet-list' },
              overview.relay.list.map((candidate, index) =>
                h(
                  'div',
                  { key: index, className: 'dsh-fleet-list-item' },
                  h('span', { className: 'dsh-fleet-mono dsh-fleet-spacer' }, candidate.host + ':' + candidate.port),
                  candidate.online ? h(P.Tag, { tone: 'success' }, '在线') : h(P.Tag, { tone: 'neutral' }, '离线'),
                  h(P.Tag, { tone: 'neutral' }, candidate.persistent ? '已配置' : '学习'),
                  candidate.tls?.hasCa ? h(P.Tag, { tone: 'info' }, 'TLS') : null,
                  candidate.tls?.hasCert ? h(P.Tag, { tone: 'info' }, 'mTLS') : null,
                  Number.isFinite(candidate.latencyMs) ? h(P.Tag, { tone: 'neutral' }, candidate.latencyMs + 'ms') : null,
                  Number(candidate.failures ?? 0) > 0 ? h(P.Tag, { tone: 'warning' }, '失败 ' + candidate.failures) : null,
                ),
              ),
            ),
          )
          : null,
        h(
          Card,
          { title: '配对与连接' },
          h(
            'div',
            { className: 'dsh-fleet-field-body' },
            h('span', { className: 'dsh-fleet-field-label' }, '步骤 1：在本机生成邀请码'),
            h(
              'div',
              { className: 'dsh-fleet-row' },
              h(P.Button, { variant: 'primary', size: 'sm', icon: Icon('IconLinkOutlineRegular'), disabled: busy !== null, onClick: () => void createInvite() }, '生成邀请码'),
              inviteExpiresAt ? h(P.Tag, { tone: 'neutral' }, '单次使用 · ' + new Date(inviteExpiresAt).toLocaleString() + ' 到期') : null,
            ),
            inviteCode ? h('div', { className: 'dsh-fleet-code' }, inviteCode) : null,
            inviteCode ? h(CopyField, { value: inviteCode, label: '邀请码' }) : null,
          ),
          h(
            'div',
            { className: 'dsh-fleet-field-body' },
            h('span', { className: 'dsh-fleet-field-label' }, '步骤 2：在另一台设备粘贴邀请码'),
            h(
              'div',
              { className: 'dsh-fleet-row' },
              h(P.Input, { value: joinCode, placeholder: '粘贴 Fleet 邀请码加入', 'aria-label': '邀请码', className: 'dsh-fleet-spacer', onChange: (event) => setJoinCode(event.target.value) }),
              h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null || joinCode.trim() === '', onClick: () => void joinFleet() }, '加入 Fleet'),
            ),
          ),
          h(
            'div',
            { className: 'dsh-fleet-field-body' },
            h('span', { className: 'dsh-fleet-field-label' }, '步骤 3：连不上时手动连接'),
            h(
              'div',
              { className: 'dsh-fleet-row' },
              h(P.Input, { value: connectHost, placeholder: 'host', 'aria-label': '直连地址', onChange: (event) => setConnectHost(event.target.value) }),
              h(P.Input, { value: connectPort, placeholder: String(overview.direct?.port ?? 0), 'aria-label': '直连端口', inputMode: 'numeric', onChange: (event) => setConnectPort(event.target.value) }),
              h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null || connectHost.trim() === '', onClick: () => void connectPeer() }, '连接'),
            ),
          ),
          h(StatusLine, { status }),
        ),
        (overview.peerHints ?? []).length > 0
          ? h(
            Card,
            { title: '回连地址' },
            h(
              'div',
              { className: 'dsh-fleet-list' },
              overview.peerHints.map((hint, index) => h('div', { key: index, className: 'dsh-fleet-mono' }, hint.host + ':' + hint.port)),
            ),
          )
          : null,
        h(
          Card,
          { title: '危险操作' },
          h(
            'div',
            { className: 'dsh-fleet-row' },
            h(P.Button, { variant: 'outline', size: 'sm', icon: Icon('IconShieldOutlineRegular'), disabled: busy !== null, onClick: () => setConfirm(confirmations.rotate()) }, '轮换本机密钥'),
            h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => setConfirm(confirmations.compact()) }, '压缩到最近 64 条'),
            h(P.Button, { variant: 'outline', size: 'sm', icon: Icon('IconWarningOutlineRegular'), disabled: busy !== null, onClick: () => setResetOpen(true) }, '重置身份'),
          ),
          h(
            'div',
            { className: 'dsh-fleet-note' },
            h('span', null, '密钥泄露恢复'),
            h('span', null, '1. 先在其它设备上「吊销」旧 deviceId，留下墓碑'),
            h('span', null, '2. 在被泄露设备上「重置身份」，生成新的 deviceId'),
            h('span', null, '3. 新身份重新入网；Room 成员需要重新邀请'),
          ),
        ),
        h(ConfirmDialog, {
          open: confirm !== null,
          title: confirm?.title ?? '',
          description: confirm?.description ?? '',
          confirmLabel: confirm?.confirmLabel ?? '确定',
          busy: busy !== null,
          onCancel: () => setConfirm(null),
          onConfirm: () => {
            const current = confirm;
            setConfirm(null);
            if (!current) return;
            void act('confirm', current.title, current.run);
          },
        }),
        h(ResetIdentityDialog, {
          open: resetOpen,
          busy: busy !== null,
          onCancel: () => setResetOpen(false),
          onConfirm: () => {
            setResetOpen(false);
            void act('reset', '重置身份', async () => {
              const data = await postJson('/device-fleet/fleet/reset-identity', { reason: 'reset from Fleet console' });
              report('身份已重置：新 deviceId ' + String(data.result?.deviceId ?? '') + '，请重新入网并邀请 Room 成员');
            });
          },
        }),
      );
    }

    function RoomsTab({ overview, rooms }) {
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      const [selectedRoom, setSelectedRoom] = useState(null);
      const [confirm, setConfirm] = useState(null);
      useRoomFocus(useCallback((roomId) => setSelectedRoom(roomId), []), true);

      const act = (key, label, action) =>
        run(key, async () => {
          try {
            await action();
            report(label + '成功');
          } catch (problem) {
            report(label + '失败：' + errorText(problem), 'error');
          }
        });

      const archived = overview.archivedRooms ?? [];

      return h(
        'div',
        { className: 'dsh-fleet-rooms' },
        h(
          'div',
          { className: 'dsh-fleet-rooms-side' },
          h('span', { className: 'dsh-fleet-card-title' }, '房间（' + rooms.length + '）'),
          rooms.length === 0
            ? h(EmptyState, { text: '还没有房间。让 agent 在当前会话执行 room_create 升级为 Room Host。' })
            : rooms.map((room) =>
              h(
                'button',
                {
                  key: room.roomId, type: 'button', className: 'dsh-fleet-room-item', 'aria-selected': selectedRoom === room.roomId,
                  onClick: () => setSelectedRoom(room.roomId === selectedRoom ? null : room.roomId),
                },
                h('span', { className: 'dsh-fleet-room-badge' }, (room.title ?? '房').slice(0, 1)),
                h(
                  'span',
                  { className: 'dsh-fleet-field-body' },
                  h('span', { className: 'dsh-fleet-list-item-text' }, room.title ?? '未命名房间'),
                  h('span', { className: 'dsh-fleet-weak' }, room.members.length + ' 位成员 · ' + room.messageCount + ' 条消息 · ' + room.tasks + ' 个任务'),
                ),
              ),
            ),
          archived.length > 0
            ? h(
              'div',
              { className: 'dsh-fleet-field-body' },
              h('span', { className: 'dsh-fleet-card-title' }, '已归档（' + archived.length + '）'),
              archived.map((entry) =>
                h(
                  'div',
                  { key: entry.roomId, className: 'dsh-fleet-list-item' },
                  h(
                    'span',
                    { className: 'dsh-fleet-field-body dsh-fleet-spacer' },
                    h('span', { className: 'dsh-fleet-list-item-text' }, entry.title ?? '未命名房间'),
                    h('span', { className: 'dsh-fleet-weak' }, 'seq ' + entry.lastSeq + (entry.updatedAt ? ' · ' + fmtTime(entry.updatedAt) : '') + (entry.inMemory ? ' · 仍在内存' : ' · 仅本地副本')),
                  ),
                  h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => void act('restore', '恢复归档房间', async () => { await postJson('/device-fleet/room/restore', { roomId: entry.roomId }); setSelectedRoom(entry.roomId); }) }, '恢复'),
                  h(P.Button, { variant: 'ghost', size: 'sm', disabled: busy !== null, onClick: () => setConfirm({ title: '删除归档 Room', description: '删除归档 Room ' + entry.roomId + ' 的本地副本？事件日志会一并删除。', confirmLabel: '删除', run: () => postJson('/device-fleet/room/delete', { roomId: entry.roomId }) }) }, '删除'),
                ),
              ),
            )
            : null,
          h(StatusLine, { status }),
        ),
        h(
          'div',
          { className: 'dsh-fleet-rooms-main' },
          !selectedRoom
            ? h(EmptyState, { text: '选择一个房间开始群聊。' })
            : h(FleetErrorBoundary, null, h(RoomChatPane, {
              roomId: selectedRoom,
              surface: 'console',
              onGone: () => setSelectedRoom(null),
            })),
        ),
        h(ConfirmDialog, {
          open: confirm !== null,
          title: confirm?.title ?? '',
          description: confirm?.description ?? '',
          confirmLabel: confirm?.confirmLabel ?? '确定',
          busy: busy !== null,
          onCancel: () => setConfirm(null),
          onConfirm: () => {
            const current = confirm;
            setConfirm(null);
            if (!current?.run) return;
            void act('confirm', current.title, current.run);
          },
        }),
      );
    }

    function ApprovalsTab({ overview, onDecided }) {
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      const approvals = overview.approvals ?? [];
      const history = overview.approvalHistory ?? [];
      const deviceLabel = (deviceId) => (overview.roster ?? []).find((device) => device.deviceId === deviceId)?.name ?? '另一台设备';
      return h(
        'div',
        { className: 'dsh-fleet-field-body' },
        h(
          Card,
          { title: '待审批请求（' + approvals.length + '）' },
          h(ApprovalList, {
            items: approvals,
            deviceLabel,
            busy: busy !== null,
            onDecide: (id, action, scope) => {
              void run(id + action + (scope ?? ''), async () => {
                await postJson('/device-fleet/approvals/decide', { id, action, ...(scope ? { scope } : {}) });
                store.items = store.items.filter((item) => item.id !== id);
                notify();
                onDecided?.(id);
              }).catch((problem) => {
                report('审批失败：' + errorText(problem), 'error');
              });
            },
          }),
          h(StatusLine, { status }),
        ),
        h(
          Card,
          { title: '审批历史（最近 ' + history.length + ' 条）' },
          history.length === 0
            ? h(EmptyState, { text: '暂无历史' })
            : h(
              'div',
              { className: 'dsh-fleet-list' },
              history.slice(0, 20).map((item) =>
                h(
                  'div',
                  { key: item.id, className: 'dsh-fleet-list-item' },
                  h(P.Tag, { tone: item.outcome === 'approved' ? 'success' : 'neutral' }, item.outcome === 'approved' ? '允许' : '拒绝'),
                  h('span', { className: 'dsh-fleet-list-item-text dsh-fleet-spacer' }, (item.capability || 'tool') + (item.tool ? ' / ' + item.tool : '') + ' · ' + deviceLabel(item.fromDeviceId)),
                  h('span', { className: 'dsh-fleet-weak' }, fmtTime(item.resolvedAt)),
                ),
              ),
            ),
        ),
      );
    }

    function ActivityTab({ overview, onMarkRead, mode }) {
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      const [calls, setCalls] = useState([]);
      const [callsStatus, setCallsStatus] = useState('');
      const [trajectory, setTrajectory] = useState(null);
      const [trajectoryStatus, setTrajectoryStatus] = useState('');
      const [desktopNotify, setDesktopNotify] = useState(false);
      const lastNotificationId = useRef(null);

      const loadCalls = useCallback(async () => {
        try {
          setCallsStatus('加载中…');
          const data = await getJson('/device-fleet/calls');
          setCalls(Array.isArray(data.calls) ? data.calls : []);
          setCallsStatus('');
        } catch (problem) {
          setCallsStatus('加载失败：' + errorText(problem));
        }
      }, []);

      useEffect(() => {
        if (mode === 'calls') void loadCalls();
      }, [mode, loadCalls]);

      const trajectoryToken = useRef(0);
      const loadTrajectory = (call) =>
        run('trajectory', async () => {
          if (!call?.sessionId) return;
          const token = trajectoryToken.current + 1;
          trajectoryToken.current = token;
          const sessionDevice = call.direction === 'outbound' ? call.deviceId : call.reportedBy;
          try {
            setTrajectoryStatus('加载中…');
            const data = await getJson('/device-fleet/trajectory?device=' + encodeURIComponent(sessionDevice ?? '') + '&session=' + encodeURIComponent(call.sessionId));
            if (token !== trajectoryToken.current) return;
            setTrajectory({ ...data.trajectory, call });
            setTrajectoryStatus('');
          } catch (problem) {
            if (token !== trajectoryToken.current) return;
            setTrajectoryStatus('轨迹加载失败：' + errorText(problem));
          }
        });

      useEffect(() => {
        const items = overview.notifications ?? [];
        const newest = items[0];
        if (!newest || newest.id === lastNotificationId.current) return;
        const first = lastNotificationId.current === null;
        lastNotificationId.current = newest.id;
        if (first || !desktopNotify) return;
        if (typeof window === 'undefined' || typeof window.Notification !== 'function') return;
        if (window.Notification.permission !== 'granted') return;
        try {
          new window.Notification(newest.title, { body: newest.body || '' });
        } catch {
          /* delivery is best effort */
        }
      }, [overview, desktopNotify]);

      const toggleDesktopNotify = (enabled) =>
        run('notify', async () => {
          if (!enabled) {
            setDesktopNotify(false);
            return;
          }
          if (typeof window === 'undefined' || typeof window.Notification !== 'function') {
            report('当前环境不支持桌面通知', 'error');
            return;
          }
          let permission = window.Notification.permission;
          if (permission === 'default' && typeof window.Notification.requestPermission === 'function') {
            permission = await window.Notification.requestPermission();
          }
          if (permission === 'granted') {
            setDesktopNotify(true);
            report('桌面通知已开启');
          } else {
            report('桌面通知权限被拒绝', 'error');
          }
        });

      const notifications = overview.notifications ?? [];

      return h(
        'div',
        { className: 'dsh-fleet-field-body' },
        mode === 'calls'
          ? h(
            Card,
            {
              title: '跨设备调用详情',
              actions: h(P.Button, { variant: 'ghost', size: 'sm', icon: Icon('IconRefreshOutlineRegular'), disabled: busy !== null, onClick: () => void loadCalls() }, '刷新'),
            },
            callsStatus ? h('span', { className: 'dsh-fleet-weak' }, callsStatus) : null,
            calls.length === 0
              ? h(EmptyState, { text: '暂无调用记录' })
              : h(
                'div',
                { style: { overflowX: 'auto' } },
                h(
                  'table',
                  { className: 'dsh-fleet-table' },
                  h('thead', null, h('tr', null, ['时间', '方向', '设备', '能力/工具', '状态', '耗时', '参数/结果'].map((label) => h('th', { key: label }, label)))),
                  h(
                    'tbody',
                    null,
                    calls.map((call) =>
                      h(
                        'tr',
                        { key: String(call.reportedBy) + ':' + String(call.id) },
                        h('td', null, fmtTime(call.at)),
                        h('td', null, call.direction === 'inbound' ? '入站' : '出站'),
                        h('td', null, call.reportedByName ?? call.deviceId ?? '—'),
                        h('td', null, String(call.capability ?? '') + (call.tool ? ' / ' + String(call.tool) : '')),
                        h('td', null, h(P.Tag, { tone: call.status === 'error' ? 'danger' : 'success' }, call.status === 'error' ? '失败' : '成功')),
                        h('td', null, Math.round(Number(call.durationMs) || 0) + 'ms'),
                        h(
                          'td',
                          null,
                          call.status === 'error' ? (call.error ?? '') : (call.resultSummary || call.argsSummary || ''),
                          call.sessionId
                            ? h('div', { style: { marginTop: 5 } }, h(P.Button, { variant: 'ghost', size: 'sm', disabled: busy !== null, onClick: () => void loadTrajectory(call) }, '轨迹'))
                            : null,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            trajectoryStatus ? h('span', { className: 'dsh-fleet-weak' }, trajectoryStatus) : null,
            trajectory
              ? h(
                'div',
                { className: 'dsh-fleet-field-body' },
                h(
                  'div',
                  { className: 'dsh-fleet-row' },
                  h('span', { className: 'dsh-fleet-card-title' }, 'DSH 会话轨迹 · ' + String(trajectory.call?.reportedByName ?? trajectory.call?.deviceId ?? '') + ' · ' + String(trajectory.sessionId ?? '')),
                  h('span', { className: 'dsh-fleet-spacer' }),
                  h(P.Button, { variant: 'ghost', size: 'sm', onClick: () => { setTrajectory(null); setTrajectoryStatus(''); } }, '关闭'),
                ),
                (trajectory.events ?? []).length === 0
                  ? h(EmptyState, { text: '暂无轨迹事件' })
                  : h(
                    'div',
                    { className: 'dsh-fleet-list', style: { maxHeight: 420, overflow: 'auto' } },
                    (trajectory.events ?? []).map((event, index) =>
                      h(
                        'div',
                        { key: String(index), className: 'dsh-fleet-list-item' },
                        h(
                          'span',
                          { className: 'dsh-fleet-field-body dsh-fleet-spacer' },
                          h('span', { className: 'dsh-fleet-weak' }, fmtTime(event.at) + ' · ' + String(event.type ?? 'event')),
                          h('code', { className: 'dsh-fleet-mono' }, String(JSON.stringify(event.data ?? null)).slice(0, 1200)),
                        ),
                      ),
                    ),
                  ),
              )
              : null,
          )
          : h(
            Card,
            {
              title: '通知（' + notifications.length + '，未读 ' + (overview.notificationsUnread ?? 0) + '）',
              actions: h(P.Button, { variant: 'outline', size: 'sm', disabled: busy !== null, onClick: () => void run('read', onMarkRead) }, '全部已读'),
            },
            h(
              'div',
              { className: 'dsh-fleet-field' },
              h('span', { className: 'dsh-fleet-field-label' }, '桌面通知（浏览器）'),
              h(
                'div',
                { className: 'dsh-fleet-field-body' },
                h(P.Switch, { checked: desktopNotify, label: '桌面通知（浏览器）', disabled: busy !== null, onChange: (next) => void toggleDesktopNotify(next) }),
              ),
            ),
            notifications.length === 0
              ? h(EmptyState, { text: '暂无通知' })
              : h(
                'div',
                { className: 'dsh-fleet-list' },
                notifications.map((item) =>
                  h(
                    'div',
                    { key: item.id, className: 'dsh-fleet-list-item' },
                    h(P.StateDot, { state: item.read ? 'idle' : 'warning' }),
                    h(
                      'span',
                      { className: 'dsh-fleet-field-body dsh-fleet-spacer' },
                      h('span', { className: 'dsh-fleet-list-item-text' }, item.title + ' · ' + fmtTime(item.createdAt)),
                      item.body ? h('span', { className: 'dsh-fleet-weak' }, item.body) : null,
                    ),
                  ),
                ),
              ),
            h(StatusLine, { status }),
          ),
      );
    }

    function SettingsTab() {
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      const [form, setForm] = useState(null);
      const [baseline, setBaseline] = useState(null);
      const [revealed, setRevealed] = useState({});

      const load = useCallback(async (announce) => {
        try {
          const snapshot = await getJson('/device-fleet/config');
          setForm(snapshot.config ?? {});
          setBaseline(snapshot.config ?? {});
          if (announce) report('已重新加载');
        } catch (problem) {
          report('读取配置失败：' + errorText(problem), 'error');
        }
      }, [report]);

      useEffect(() => {
        if (form) return;
        void load(false);
      }, [form, load]);

      const at = (path) => path.reduce((value, key) => (value == null ? undefined : value[key]), form ?? {});
      const setField = (path, value) => {
        setForm((previous) => {
          const next = JSON.parse(JSON.stringify(previous ?? {}));
          let cursor = next;
          for (const key of path.slice(0, -1)) {
            if (cursor[key] === null || typeof cursor[key] !== 'object') cursor[key] = {};
            cursor = cursor[key];
          }
          cursor[path[path.length - 1]] = value;
          return next;
        });
      };
      const dirty = useMemo(() => {
        if (!form || !baseline) return false;
        return Object.keys(form).some((key) => JSON.stringify(form[key]) !== JSON.stringify(baseline[key]));
      }, [form, baseline]);

      const save = () =>
        run('save', async () => {
          try {
            const patch = {};
            for (const key of Object.keys(form ?? {})) {
              if (JSON.stringify(form[key]) !== JSON.stringify(baseline?.[key])) patch[key] = form[key];
            }
            if (Object.keys(patch).length === 0) {
              report('没有修改');
              return;
            }
            await postJson('/device-fleet/config', patch);
            setBaseline(form);
            report('已保存并即时生效');
          } catch (problem) {
            report('保存失败：' + errorText(problem), 'error');
          }
        });

      if (!form) return h(EmptyState, { text: status?.text ?? '加载中…' });

      const row = (label, control, hint) =>
        h(
          'div',
          { className: 'dsh-fleet-field' },
          h('span', { className: 'dsh-fleet-field-label' }, label),
          h('div', { className: 'dsh-fleet-field-body' }, control, hint ? h('span', { className: 'dsh-fleet-weak' }, hint) : null),
        );
      const textField = (label, path, options = {}) =>
        row(
          label,
          h(P.Input, {
            value: at(path) ?? '',
            placeholder: options.placeholder ?? '',
            type: options.type ?? 'text',
            inputMode: options.type === 'number' ? 'numeric' : undefined,
            'aria-label': label,
            onChange: (event) => setField(path, options.type === 'number' ? Number(event.target.value) : event.target.value),
          }),
          options.hint,
        );
      const secretField = (label, path, hint) =>
        row(
          label,
          h(
            'div',
            { className: 'dsh-fleet-row' },
            h(P.Input, {
              value: at(path) ?? '',
              type: revealed[label] === true ? 'text' : 'password',
              autoComplete: 'new-password',
              'aria-label': label,
              className: 'dsh-fleet-spacer',
              onChange: (event) => setField(path, event.target.value),
            }),
            h(P.Button, { variant: 'ghost', size: 'sm', onClick: () => setRevealed((current) => ({ ...current, [label]: current[label] !== true })) }, revealed[label] === true ? '隐藏' : '显示'),
          ),
          hint,
        );
      const switchField = (label, path, hint) =>
        row(label, h(P.Switch, { checked: at(path) === true, label, onChange: (next) => setField(path, next) }), hint);
      const selectField = (label, path, choices, hint) =>
        row(
          label,
          h(
            'select',
            { className: 'dsh-fleet-select', value: at(path) ?? choices[0]?.[0] ?? '', 'aria-label': label, onChange: (event) => setField(path, event.target.value) },
            choices.map(([value, text]) => h('option', { key: value, value }, text)),
          ),
          hint,
        );
      const CAPABILITY_MODES = [['auto', '自动'], ['ask', '询问'], ['deny', '禁止']];
      const CAPABILITIES = ['read', 'list', 'grep', 'fetch', 'write', 'run', 'tool', 'delegate'];
      const tls = at(['relay', 'tls']) ?? {};

      return h(
        'div',
        { className: 'dsh-fleet-field-body' },
        h(
          Card,
          { title: '基础' },
          textField('设备名称', ['deviceName'], { placeholder: 'desktop-ui' }),
          switchField('自动批准远程请求', ['autoApproveAsk'], '仅开发环境建议开启；关闭时按审批收件箱处理。'),
          switchField('注入 Fleet 提示词', ['promptSection']),
        ),
        h(
          Card,
          { title: '连接与发现' },
          textField('直连地址', ['direct', 'host'], { placeholder: '0.0.0.0' }),
          textField('直连端口', ['direct', 'port'], { type: 'number' }),
          switchField('启用局域网发现', ['discovery']),
          textField('Relay 地址', ['relay', 'host'], { placeholder: 'relay.example.com' }),
          textField('Relay 控制端口', ['relay', 'port'], { type: 'number' }),
          textField('Relay 数据端口', ['relay', 'dataPort'], { type: 'number' }),
          textField('TLS CA（PEM 或路径）', ['relay', 'tls', 'ca'], { placeholder: '可留空' }),
          secretField('TLS 客户端证书', ['relay', 'tls', 'cert'], 'mTLS 时填写'),
          secretField('TLS 客户端私钥', ['relay', 'tls', 'key'], 'mTLS 时填写'),
          textField('TLS servername', ['relay', 'tls', 'servername']),
          switchField('跳过证书校验（仅配置项）', ['relay', 'tls', 'rejectUnauthorized'], '开启后不再校验证书；仅开发环境使用。'),
          h('span', { className: 'dsh-fleet-weak' }, 'TLS 当前：', tls.ca ? '已配置 CA' : '未配置', tls.cert ? h(React.Fragment, null, ' · ', '已配置客户端证书') : null),
        ),
        h(
          Card,
          { title: '执行' },
          textField('工作目录', ['execution', 'cwd']),
          textField('Agent 预设', ['execution', 'agentPreset']),
          textField('Shell 工具', ['execution', 'shellTool']),
          textField('审批超时（ms）', ['execution', 'approvalTimeoutMs'], { type: 'number' }),
          textField('委派超时（ms）', ['execution', 'delegateTimeoutMs'], { type: 'number' }),
          textField('子代理提供方', ['execution', 'subagentProvider']),
        ),
        h(
          Card,
          { title: '权限策略' },
          row(
            '允许目录（每行一个）',
            h('textarea', {
              className: 'dsh-fleet-textarea',
              value: (at(['policy', 'allowedRoots']) ?? []).join('\n'),
              'aria-label': '允许目录',
              onChange: (event) => setField(['policy', 'allowedRoots'], event.target.value.split('\n').map((line) => line.trim()).filter(Boolean)),
            }),
            '直调读取/写入只允许这些目录内的路径。',
          ),
          h('span', { className: 'dsh-fleet-card-title' }, '能力策略'),
          h(
            'div',
            { className: 'dsh-fleet-list' },
            CAPABILITIES.map((capability) =>
              h(
                'div',
                { key: capability, className: 'dsh-fleet-field' },
                h('span', { className: 'dsh-fleet-field-label' }, capability),
                h(
                  'div',
                  { className: 'dsh-fleet-field-body' },
                  h(FleetTabs, {
                    id: 'fleet-capability-' + capability,
                    value: at(['policy', 'capabilities', capability]) ?? 'ask',
                    label: capability + ' 策略',
                    options: CAPABILITY_MODES.map(([value, label]) => ({ value, label })),
                    onChange: (next) => setField(['policy', 'capabilities', capability], next),
                  }),
                ),
              ),
            ),
          ),
          row(
            '允许的原始工具',
            h(P.Input, {
              value: (at(['policy', 'allowedTools']) ?? []).join(', '),
              placeholder: 'tool-a, tool-b',
              'aria-label': '允许的原始工具',
              onChange: (event) => setField(['policy', 'allowedTools'], event.target.value.split(',').map((item) => item.trim()).filter(Boolean)),
            }),
            '留空表示不限制具体工具名。',
          ),
          textField('授权 TTL（ms）', ['policy', 'approvalTtlMs'], { type: 'number' }),
        ),
        h(
          Card,
          { title: '邀请与审批' },
          textField('邀请有效期（ms）', ['invite', 'ttlMs'], { type: 'number' }),
          textField('审批 TTL（ms）', ['approvals', 'ttlMs'], { type: 'number' }),
          textField('最大待审批数', ['approvals', 'maxPending'], { type: 'number' }),
          switchField('开启审批模拟工具', ['approvals', 'simulation']),
        ),
        h(
          Card,
          { title: 'Room 与轮换' },
          selectField('Room rotationSeq 模式', ['room', 'rotationSeqMode'], [['audit', '审计（兼容历史事件）'], ['strict', '严格（必须当前 epoch）']]),
          textField('checkpoint 确认数', ['rotation', 'checkpointQuorum'], { type: 'number' }),
          textField('Room 自动压缩阈值', ['replica', 'autoCompactMinEvents'], { type: 'number' }),
        ),
        h(
          Card,
          { title: '通知' },
          textField('Webhook URL', ['notifications', 'webhook'], { placeholder: 'https://…' }),
          textField('Webhook 超时（ms）', ['notifications', 'timeoutMs'], { type: 'number' }),
        ),
        h(
          'div',
          { className: 'dsh-fleet-footer' },
          h(P.Button, { variant: 'primary', icon: Icon('IconSaveOutlineRegular'), disabled: busy !== null || !dirty, onClick: () => void save() }, '保存配置'),
          h(P.Button, { variant: 'outline', disabled: busy !== null, onClick: () => void load(true) }, '重新加载'),
          dirty ? h(P.Tag, { tone: 'warning' }, '未保存的修改') : h(P.Tag, { tone: 'neutral' }, '已同步'),
          h(StatusLine, { status }),
        ),
      );
    }

    const CONSOLE_TABS = [
      { value: 'devices', label: '设备' },
      { value: 'rooms', label: '房间' },
      { value: 'approvals', label: '审批' },
      { value: 'calls', label: '调用' },
      { value: 'notifications', label: '通知' },
      { value: 'settings', label: '设置' },
    ];

    function FleetConsole() {
      const [tab, setTab] = useState('devices');
      useRoomFocus(useCallback(() => setTab('rooms'), []), false);
      const [overview, setOverview] = useState(null);
      const [rooms, setRooms] = useState([]);
      const [error, setError] = useState('');

      useEffect(() => {
        ensureStyle();
        if (typeof window === 'undefined' || typeof window.EventSource !== 'function') return undefined;
        let source;
        try {
          source = new window.EventSource('/device-fleet/events');
        } catch {
          return undefined;
        }
        const onOverview = (event) => {
          try {
            const data = JSON.parse(event.data);
            setOverview(data);
            setRooms(Array.isArray(data.rooms) ? data.rooms : []);
            setError('');
          } catch {
            /* ignore a malformed frame */
          }
        };
        source.addEventListener('overview', onOverview);
        return () => {
          source.removeEventListener('overview', onOverview);
          source.close();
        };
      }, []);

      const refresh = useCallback(async () => {
        try {
          const data = await getJson('/device-fleet/overview');
          setOverview(data);
          setRooms(Array.isArray(data.rooms) ? data.rooms : []);
          setError('');
        } catch (problem) {
          setError(errorText(problem));
        }
      }, []);

      useEffect(() => {
        let disposed = false;
        const tick = async () => {
          if (disposed) return;
          await refresh();
        };
        void tick();
        const timer = setInterval(tick, 15000);
        return () => {
          disposed = true;
          clearInterval(timer);
        };
      }, [refresh]);

      const markNotificationsRead = async () => {
        await postJson('/device-fleet/notifications/read', { all: true });
        setOverview((previous) => (previous
          ? { ...previous, notificationsUnread: 0, notifications: (previous.notifications ?? []).map((item) => ({ ...item, read: true })) }
          : previous));
      };

      const tabOptions = CONSOLE_TABS.map((item) => {
        const badge = item.value === 'approvals'
          ? (overview?.approvals?.length ?? 0)
          : item.value === 'notifications'
            ? (overview?.notificationsUnread ?? 0)
            : 0;
        return { value: item.value, label: item.label + (badge > 0 ? ' ' + badge : '') };
      });

      return h(
        'div',
        { className: 'dsh-fleet dsh-fleet-page' },
        h(
          'div',
          { className: 'dsh-fleet-page-inner' },
          h(
            'div',
            { className: 'dsh-fleet-header' },
            h(FleetIcon, { size: 20, active: true }),
            h('h2', { className: 'dsh-fleet-title' }, '设备联邦'),
            overview ? h(P.Tag, { tone: 'neutral' }, '本机 ' + (overview.name ?? '') + ' · ' + (overview.pluginVersion ?? '')) : null,
            h('span', { className: 'dsh-fleet-spacer' }),
            h(P.Button, { variant: 'ghost', size: 'sm', icon: Icon('IconRefreshOutlineRegular'), onClick: () => void refresh() }, '刷新'),
          ),
          h(FleetTabs, {
            id: 'fleet-console',
            value: tab,
            label: '设备联邦分区',
            options: tabOptions,
            onChange: setTab,
          }),
          !overview
            ? h(EmptyState, { text: error ? '加载失败：' + error : '加载中…' })
            : h(
              'div',
              { id: 'fleet-console-' + tab + '-panel', role: 'tabpanel', 'aria-labelledby': 'fleet-console-' + tab, className: tab === 'rooms' ? 'dsh-fleet-panel-rooms' : 'dsh-fleet-panel' },
              tab === 'devices' ? h(DevicesTab, { overview, onRefresh: () => void refresh() }) : null,
              tab === 'rooms' ? h(RoomsTab, { overview, rooms }) : null,
              tab === 'approvals'
                ? h(ApprovalsTab, {
                  overview,
                  onDecided: (id) => setOverview((previous) => (previous
                    ? { ...previous, approvals: (previous.approvals ?? []).filter((item) => item.id !== id) }
                    : previous)),
                })
                : null,
              tab === 'calls' ? h(ActivityTab, { overview, mode: 'calls' }) : null,
              tab === 'notifications' ? h(ActivityTab, { overview, mode: 'notifications', onMarkRead: markNotificationsRead }) : null,
              tab === 'settings' ? h(SettingsTab) : null,
            ),
        ),
      );
    }

    // ---- Room surfaces inside the conversation -----------------------------
    const FLEET_UI_VERSION = '2.0.0';

    class FleetErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      render() {
        if (this.state.error) {
          return h(
            'div',
            { className: 'dsh-fleet dsh-fleet-dock' },
            h(P.StateDot, { state: 'error' }),
            h('span', null, 'Room 界面渲染失败（' + FLEET_UI_VERSION + '）：' + String(this.state.error?.message ?? this.state.error)),
          );
        }
        return this.props.children;
      }
    }

    const avatarKeyForId = (id) => {
      const text = String(id ?? 'member');
      let hash = 0;
      for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
      return ['host', 'worker', 'user'][hash % 3];
    };

    const avatarImg = (src, alt) =>
      h('img', { src, alt, draggable: false, className: 'dsh-fleet-avatar' });

    function RoomDock(props) {
      const sessionId = props?.sessionId ?? props?.session?.id ?? props?.session?.sessionId;
      const [room, setRoom] = useState(null);
      const [missing, setMissing] = useState(false);
      const [status, setStatus] = useState('');
      const [loadError, setLoadError] = useState('');

      const load = useCallback(async () => {
        if (!sessionId) return;
        try {
          const response = await fetch('/device-fleet/room?id=' + encodeURIComponent(sessionId), { headers: { accept: 'application/json' } });
          if (response.status === 404) {
            setRoom(null);
            setMissing(true);
            return;
          }
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const data = await response.json();
          setRoom(data.room ?? null);
          setMissing(false);
          setLoadError('');
        } catch (problem) {
          setRoom(null);
          setLoadError(errorText(problem));
        }
      }, [sessionId]);

      useEffect(() => {
        ensureStyle();
        void load();
        const timer = setInterval(() => { void load(); }, 4000);
        return () => clearInterval(timer);
      }, [load]);

      if (!sessionId) return null;

      const upgrade = async () => {
        setStatus('升级中…');
        try {
          await postJson('/device-fleet/room/upgrade', { sessionId });
          setStatus('');
          await load();
        } catch (problem) {
          setStatus('升级失败：' + errorText(problem));
        }
      };

      if (missing) {
        return h(
          'div',
          { className: 'dsh-fleet dsh-fleet-dock' },
          h(P.Tag, { tone: 'neutral' }, '普通会话'),
          status ? h('span', { className: 'dsh-fleet-weak' }, status) : null,
          h('span', { className: 'dsh-fleet-spacer' }),
          h(P.Button, { variant: 'outline', size: 'sm', onClick: () => void upgrade() }, '升级为 Room'),
        );
      }
      if (!room) {
        if (loadError) {
          return h(
            'div',
            { className: 'dsh-fleet dsh-fleet-dock' },
            h(P.StateDot, { state: 'error' }),
            h('span', null, 'Room 数据加载失败：' + loadError),
            h(P.Button, { variant: 'ghost', size: 'sm', onClick: () => void load() }, '重试'),
          );
        }
        return h('div', { className: 'dsh-fleet dsh-fleet-dock' }, h(P.StateDot, { state: 'ongoing' }), h('span', null, 'Room 载入中…'));
      }
      return h(
        'div',
        { className: 'dsh-fleet dsh-fleet-dock' },
        h(P.Tag, { tone: 'info' }, '房间'),
        h('span', null, room.members.length + ' 名成员'),
        h('span', { className: 'dsh-fleet-spacer' }),
        h('span', { className: 'dsh-fleet-weak' }, '在上方「房间」Tab 中交流'),
      );
    }

    /** Member suggestions above the composer; replaces the old floating overlay. */
    function RoomMentionDock(props) {
      const sessionId = props?.sessionId ?? props?.session?.id ?? props?.session?.sessionId;
      const [members, setMembers] = useState([]);

      const draft = (() => {
        try {
          if (typeof props?.useInput === 'function') return String(props.useInput((state) => state?.draft ?? '') ?? '');
          return String(props?.input?.draft ?? '');
        } catch {
          return String(props?.input?.draft ?? '');
        }
      })();

      useEffect(() => {
        ensureStyle();
        if (!sessionId) return undefined;
        let disposed = false;
        const load = async () => {
          try {
            const response = await fetch('/device-fleet/room?id=' + encodeURIComponent(sessionId), { headers: { accept: 'application/json' } });
            if (!response.ok) return;
            const data = await response.json();
            if (!disposed) setMembers(data.room?.members ?? []);
          } catch {
            /* not a Room session */
          }
        };
        void load();
        const timer = setInterval(() => { void load(); }, 4000);
        return () => {
          disposed = true;
          clearInterval(timer);
        };
      }, [sessionId]);

      if (!sessionId || members.length === 0) return null;

      const mention = /(?:^|\s)@([^\s@]*)$/.exec(draft);
      const query = mention ? mention[1].toLowerCase() : '';
      const candidates = mention
        ? members.filter((member) => String(member.name ?? member.displayName ?? '').toLowerCase().includes(query))
        : members;
      if (mention && candidates.length === 0) return null;

      const insert = (member) => {
        const name = member.name ?? member.displayName ?? '成员';
        const next = mention ? draft.slice(0, draft.length - query.length) + '@' + name + ' ' : draft + (draft.endsWith(' ') || draft === '' ? '' : ' ') + '@' + name + ' ';
        const actions = props?.inputActions;
        if (actions && typeof actions.setDraft === 'function') {
          actions.setDraft(next);
          return true;
        }
        return false;
      };

      return h(
        'div',
        { className: 'dsh-fleet dsh-fleet-mentions' },
        h('span', { className: 'dsh-fleet-weak' }, mention ? '点名' : '发给所有人'),
        candidates.map((member) =>
          h(
            P.Pill,
            { key: member.memberId, onClick: () => insert(member) },
            '@', (member.name ?? member.displayName ?? '成员'), member.role === 'host' ? '（主持人）' : null,
          ),
        ),
      );
    }

    /** Full-bleed scroller with the shared chat-width column inside it. */
    const roomSurfaceWith = (footer, ...children) =>
      h(
        'div',
        { className: 'dsh-fleet dsh-fleet-chat' },
        h('div', { className: 'dsh-fleet-chat-scroll' }, h('div', { className: 'dsh-fleet-chat-column' }, ...children)),
        footer
          ? h('div', { className: 'dsh-fleet-chat-footer' }, h('div', { className: 'dsh-fleet-chat-footer-inner' }, footer))
          : null,
      );
    const roomSurface = (...children) => roomSurfaceWith(null, ...children);

    function RoomChatPane({ roomId, surface = 'conversation', onGone }) {
      const isConsole = surface === 'console';
      const { busy, run } = useBusy();
      const { status, report } = useStatus();
      const [detail, setDetail] = useState(null);
      const [missing, setMissing] = useState(false);
      const [deleted, setDeleted] = useState(false);
      const [error, setError] = useState('');
      const [showBoard, setShowBoard] = useState(false);
      const [devices, setDevices] = useState([]);
      const [confirm, setConfirm] = useState(null);
      const [picker, setPicker] = useState(null);
      const [draft, setDraft] = useState('');
      const [draftTo, setDraftTo] = useState(null);
      // null means "not chosen yet" and shows the default recipients; an empty
      // array is an explicit "nobody", so clearing does not snap back.
      const memberKey = (detail?.members ?? []).map((member) => member.memberId).join('|');
      useEffect(() => {
        setDraftTo(null);
      }, [roomId, memberKey]);

      const load = useCallback(async () => {
        if (!roomId) return;
        try {
          const response = await fetch('/device-fleet/room?id=' + encodeURIComponent(roomId), { headers: { accept: 'application/json' } });
          if (response.status === 404) {
            setMissing(true);
            setDetail(null);
            return;
          }
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const data = await response.json();
          setDetail(data.room ?? null);
          setMissing(false);
          setError('');
        } catch (problem) {
          setError(errorText(problem));
        }
      }, [roomId]);

      useEffect(() => {
        ensureStyle();
        void load();
        const timer = setInterval(() => { void load(); }, 2000);
        return () => clearInterval(timer);
      }, [load]);

      useEffect(() => {
        let disposed = false;
        const loadDevices = async () => {
          try {
            const data = await getJson('/device-fleet/overview');
            const connected = Array.isArray(data.connected) ? data.connected : [];
            const roster = Array.isArray(data.roster) ? data.roster : [];
            if (!disposed) {
              setDevices(roster.filter((entry) => connected.includes(entry.deviceId)).map((entry) => ({ deviceId: entry.deviceId, name: entry.name ?? 'device' })));
            }
          } catch {
            /* keep the current device list */
          }
        };
        void loadDevices();
        const timer = setInterval(() => { void loadDevices(); }, 4000);
        return () => {
          disposed = true;
          clearInterval(timer);
        };
      }, []);

      // Only route Chat input into the Room while the conversation view is active;
      // the console renders the Room without touching the DSH composer routing.
      useEffect(() => {
        if (isConsole || !roomId) return undefined;
        let stopped = false;
        const reportFocus = (focused) => {
          if (stopped) return;
          void fetch('/device-fleet/room/focus', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roomId, focused }),
            keepalive: true,
          }).catch(() => {});
        };
        reportFocus(true);
        const timer = setInterval(() => reportFocus(true), 5000);
        return () => {
          stopped = true;
          clearInterval(timer);
          reportFocus(false);
        };
      }, [roomId, isConsole]);

      const act = (key, label, action) =>
        run(key, async () => {
          try {
            await action();
            report(label + '成功');
            await load();
          } catch (problem) {
            report(label + '失败：' + errorText(problem), 'error');
          }
        });

      if (!roomId) return null;
      if (deleted) return roomSurface(h(EmptyState, { text: '房间已删除' }));
      if (missing) {
        return roomSurface(h(EmptyState, {
          text: isConsole ? '房间不存在或已删除' : '这个会话还不是 Room。点击输入框下方的「升级为 Room」即可创建。',
        }));
      }
      if (!detail) {
        return roomSurface(h(EmptyState, { text: error ? '房间加载失败：' + error : '加载房间…' }));
      }

      const members = detail.members ?? [];
      const participantIds = members.filter((member) => !String(member.memberId).startsWith('host:')).map((member) => member.memberId);
      const defaultRecipients = participantIds.length > 0 ? participantIds : members.map((member) => member.memberId);
      const recipients = Array.isArray(draftTo) ? draftTo : defaultRecipients;
      const nameOf = (memberId) => {
        const member = members.find((entry) => entry.memberId === memberId);
        return member?.displayName ?? member?.name ?? '成员';
      };
      const memberAvatarSrc = (member) => {
        if (!member) return '/device-fleet/avatar/user';
        const key = member.avatarKey ?? avatarKeyForId(member.memberId ?? member.name ?? 'member');
        return '/device-fleet/avatar/' + key;
      };

      const messages = (detail.messages ?? []).map((message) => {
        const fromUser = message.from?.kind === 'user';
        const sender = fromUser ? null : members.find((member) => member.memberId === message.from?.memberId);
        const author = fromUser ? '你' : sender?.displayName ?? message.fromLabel ?? '成员';
        const targets = (message.to ?? []).map(nameOf).join('、');
        return h(
          'div',
          { key: message.id, className: fromUser ? 'dsh-fleet-msg dsh-fleet-msg-user' : 'dsh-fleet-msg' },
          fromUser ? null : avatarImg(memberAvatarSrc(sender), author),
          h(
            'div',
            { className: 'dsh-fleet-msg-body' },
            fromUser
              ? null
              : h(
                'div',
                { className: 'dsh-fleet-msg-meta' },
                h('span', null, author),
                targets ? h('span', null, '→ ' + targets) : null,
              ),
            h('div', { className: fromUser ? 'dsh-fleet-bubble dsh-fleet-bubble-user' : 'dsh-fleet-bubble dsh-fleet-bubble-agent' }, message.text),
            h('div', { className: 'dsh-fleet-msg-meta', style: { justifyContent: fromUser ? 'flex-end' : 'flex-start' } }, fmtTime(message.createdAt)),
          ),
          fromUser ? avatarImg('/device-fleet/avatar/user', '你') : null,
        );
      });

      const sendDraft = () =>
        act('send', '发送消息', async () => {
          if (draft.trim() === '') throw new Error('消息不能为空');
          const mentioned = [...draft.matchAll(/@([^\s@]+)/g)]
            .flatMap((match) => members.filter((member) => [member.name, member.displayName].filter(Boolean).includes(match[1])))
            .map((member) => member.memberId);
          const targets = [...new Set([...recipients, ...mentioned])];
          await postJson('/device-fleet/room/send', { roomId, to: targets.length > 0 ? targets : members.map((member) => member.memberId), text: draft });
          setDraft('');
        });

      const onMenuAction = (id) => {
        if (id === 'invite-code') {
          void act('invite', '创建邀请码', async () => {
            const data = await postJson('/device-fleet/room/invite', { roomId });
            const code = data?.result?.code ?? data?.code;
            if (!code) throw new Error('邀请码缺失');
            await navigator.clipboard?.writeText(code);
            report('邀请码已复制：' + code.slice(0, 24) + '…');
          });
          return;
        }
        if (id === 'invite-device') {
          setPicker({ title: '邀请设备', description: '选择一台已连接设备加入此房间。', confirmLabel: '邀请', action: 'add-remote' });
          return;
        }
        if (id === 'remove-device') {
          setPicker({ title: '移除设备', description: '选择要从房间移除的设备。', confirmLabel: '移除设备', action: 'remove-device' });
          return;
        }
        if (id === 'archive') {
          void act('archive', '归档 Room', () => postJson('/device-fleet/room/archive', { roomId, archived: detail.archived !== true }));
          return;
        }
        if (id === 'gc') {
          void act('gc', 'GC Room', () => postJson('/device-fleet/room/gc', { roomId, minEvents: 400 }));
          return;
        }
        if (id === 'close') {
          void act('close', '关闭房间', async () => {
            await postJson('/device-fleet/room/close', { roomId });
            onGone?.();
          });
          return;
        }
        if (id === 'delete') {
          setConfirm({ title: '删除 Room', description: '删除本地 Room 副本？会先关闭 Room，事件日志会一并删除。', confirmLabel: '删除 Room', run: () => postJson('/device-fleet/room/delete', { roomId }) });
          return;
        }
        if (id === 'authority') {
          setPicker({ title: '转移 Authority', description: '选择新的 authority 设备（当前 ' + String(detail.authorityDeviceId ?? '未设置') + '，epoch ' + String(detail.authorityEpoch ?? 0) + '）。', confirmLabel: '转移 Authority', action: 'authority' });
          return;
        }
        setPicker({ title: '设置 Coordinator', description: '选择协调者设备；协调者只负责引导同步，没有写入特权。', confirmLabel: '设置 Coordinator', action: 'coordinator' });
      };

      return roomSurfaceWith(
        isConsole
          ? h(RoomComposer, {
            members,
            value: draft,
            onChange: setDraft,
            selectedIds: recipients,
            onToggle: (memberId) => setDraftTo((current) => {
              const base = Array.isArray(current) ? current : defaultRecipients;
              return base.includes(memberId) ? base.filter((id) => id !== memberId) : [...new Set([...base, memberId])];
            }),
            onSelectAll: () => setDraftTo(members.map((member) => member.memberId)),
            onClear: () => setDraftTo([]),
            onSend: () => void sendDraft(),
            busy: busy !== null,
          })
          : null,
        h(
          'div',
          { className: 'dsh-fleet-row' },
          h('h2', { className: 'dsh-fleet-title' }, detail.title ?? '房间'),
          detail.sync
            ? h(P.Tag, { tone: detail.sync.pending > 0 ? 'warning' : 'success' }, detail.sync.role === 'authority' ? '副本 · 主设备' : detail.sync.pending > 0 ? '副本 · 待同步 ' + detail.sync.pending : '副本 · 已同步')
            : null,
          h('span', { className: 'dsh-fleet-spacer' }),
          h(P.Button, { variant: 'ghost', size: 'sm', disabled: busy !== null, onClick: () => setShowBoard((value) => !value) }, showBoard ? '收起看板' : '看板'),
          h(RoomManagementMenu, { detail, busy: busy !== null, onAction: onMenuAction }),
        ),
        h(
          'div',
          { className: 'dsh-fleet-row' },
          members.map((member) =>
            h(
              'span',
              { key: member.memberId, className: 'dsh-fleet-row', style: { gap: 5 } },
              avatarImg(memberAvatarSrc(member), member.displayName ?? member.name ?? '成员'),
              h('span', { className: 'dsh-fleet-weak' }, (member.displayName ?? member.name ?? '成员'), member.role === 'host' ? '（主持人）' : member.kind === 'remote' ? '（远程）' : null),
            ),
          ),
        ),
        detail.sync?.pendingEvents?.length
          ? h(
            'div',
            { className: 'dsh-fleet-note' },
            h('span', null, '待同步事件（' + detail.sync.pendingEvents.length + '）'),
            detail.sync.pendingEvents.map((event) => h('span', { key: event.id, className: 'dsh-fleet-mono' }, event.type + ' · ' + String(event.origin ?? '').slice(0, 10) + ' · ' + fmtTime(event.createdAt))),
          )
          : null,
        messages.length === 0 ? h(EmptyState, { text: '还没有消息' }) : h('div', { className: 'dsh-fleet-list' }, messages),
        showBoard
          ? h(
            Card,
            { title: '看板' },
            h(TaskBoard, {
              tasks: detail.tasks ?? [],
              members,
              busy: busy !== null,
              onUpdate: (id, patch) => void act('task', '更新任务', () => postJson('/device-fleet/room/task', { roomId, action: 'update', id, ...patch })),
              onAdd: ({ title, owner }) => void act('task-add', '添加任务', () => postJson('/device-fleet/room/task', { roomId, action: 'add', title, owner })),
            }),
          )
          : null,
        isConsole
          ? null
          : h('div', { className: 'dsh-fleet-note' }, h('span', null, '在下方 DSH 输入框发送：用 @成员名 点名（例如 @worker-c），不点名则发给所有人。')),
        h(StatusLine, { status }),
        h(ConfirmDialog, {
          open: confirm !== null,
          title: confirm?.title ?? '',
          description: confirm?.description ?? '',
          confirmLabel: confirm?.confirmLabel ?? '确定',
          busy: busy !== null,
          onCancel: () => setConfirm(null),
          onConfirm: () => {
            const current = confirm;
            setConfirm(null);
            if (!current) return;
            void run('confirm', async () => {
              try {
                await current.run();
                report('删除 Room 成功');
                setDeleted(true);
                onGone?.();
              } catch (problem) {
                report('删除 Room 失败：' + errorText(problem), 'error');
              }
            });
          },
        }),
        h(DevicePickerDialog, {
          open: picker !== null,
          title: picker?.title ?? '选择设备',
          description: picker?.description ?? '',
          devices,
          confirmLabel: picker?.confirmLabel ?? '确定',
          busy: busy !== null,
          onCancel: () => setPicker(null),
          onConfirm: (deviceId) => {
            const current = picker;
            setPicker(null);
            if (!current) return;
            if (current.action === 'add-remote') {
              void act('add-remote', '邀请设备', () => postJson('/device-fleet/room/add-remote', { roomId, deviceId, name: devices.find((device) => device.deviceId === deviceId)?.name }));
              return;
            }
            if (current.action === 'remove-device') {
              void act('remove-device', '移除设备', () => postJson('/device-fleet/room/remove-device', { roomId, deviceId }));
              return;
            }
            if (current.action === 'authority') {
              void act('authority', '转移 Authority', () => postJson('/device-fleet/room/authority', { roomId, authorityDeviceId: deviceId }));
              return;
            }
            void act('coordinator', '设置 Coordinator', () => postJson('/device-fleet/room/coordinator', { roomId, deviceId }));
          },
        }),
      );
    }

    function RoomView({ sessionId }) {
      return h(FleetErrorBoundary, null, h(RoomChatPane, { roomId: sessionId }));
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ensureStyle();
        layoutController = ctx.layout ?? null;
        try {
          const locale = ctx.locale;
          if (locale && typeof locale.register === 'function' && typeof locale.bind === 'function') {
            ctx.effect(() => locale.register('device-fleet-probe', { zh: { probe: 'zh' }, en: { probe: 'en' } }), 'device-fleet: locale probe');
            const translate = locale.bind('device-fleet-probe');
            localeProbe = () => translate('probe');
            if (typeof locale.subscribe === 'function') {
              ctx.effect(() => {
                const off = locale.subscribe(applyLanguage);
                return typeof off === 'function' ? off : undefined;
              }, 'device-fleet: locale subscription');
            }
          }
        } catch {
          /* the console falls back to <html lang> */
        }
        applyLanguage();
        ctx.effect(() => startPolling());
        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register({ name: 'sidebar.footer.action', id: 'fleet-approvals', order: 5, label: translateText('Fleet 审批') }, withI18n(Trigger)),
        );
        // `shell.overlay` and `main` are declared by dsh-client-ui-layout's root
        // registration, not by the shell at page start, so wait for the
        // declaration like every shipped client plugin does.
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'fleet-approvals-panel', order: 10 }, withI18n(Panel)),
        );
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: 'fleet', order: 20, label: translateText('设备联邦') }, FleetIcon),
        );
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: 'fleet' }, withI18n(FleetConsole)),
        );
        // Room member suggestions live above the composer card; the Room strip
        // stays below it.
        ctx.slots.inject('conversation.input.dock', () =>
          ctx.slots.register({ name: 'conversation.input.dock', id: 'fleet-room-mention', order: 10 }, withI18n(RoomMentionDock)),
        );
        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register({ name: 'conversation.composer.dock', id: 'fleet-room', order: 10 }, withI18n((props) =>
            h(FleetErrorBoundary, null, h(RoomDock, props)),
          )),
        );
        ctx.slots.inject('conversation.view', () =>
          ctx.slots.register({ name: 'conversation.view', id: 'room', order: 20, label: translateText('房间') }, withI18n(RoomView)),
        );
        // Room quick switcher in the session header corner: one control that
        // lists every Room and jumps to it in the console.
        ctx.slots.inject('conversation.session.header.corner', () =>
          ctx.slots.register({ name: 'conversation.session.header.corner', id: 'fleet-room-switcher', order: 10 }, withI18n(RoomSwitcher)),
        );
      },
    };
  },
});
