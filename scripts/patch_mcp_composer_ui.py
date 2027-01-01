#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
给 dsh-mcp@1.19.0 的对话栏弹窗做 WorkBuddy 风格 UI 补丁。
只替换 McpComposerScope 的 CSS 与渲染层，以及 setComposerScopeApi 的数据映射，
完全保留 dsh-mcp 的 MCP 授权/连接/会话作用域后端逻辑。
幂等：可重复运行。
"""
import sys, hashlib

PATH = sys.argv[1] if len(sys.argv) > 1 else "C:/Users/zl/.dsh/profiles/desktop/node_modules/dsh-mcp/lib/client.js"
s = open(PATH, encoding="utf-8").read().replace("\r\n", "\n")
orig_sha = hashlib.sha256(s.encode("utf-8")).hexdigest()[:16]
MARK = "AGI-ERA-MCP-COMPOSER-UI-BUILD"
if MARK in s:
    print("ALREADY PATCHED", PATH, "sha=", orig_sha)
    sys.exit(0)

# ---------- 1) 追加覆盖样式（在 McpComposerScope.module.css 的 appendChild 之后） ----------
STYLE_ANCHOR = '''      document.head.appendChild(style);
    }
  }
})();
var McpComposerScope_default = { "trigger": "McpComposerScope__trigger"'''
assert STYLE_ANCHOR in s, "style anchor not found"

OVERRIDE_CSS = r''';
      var uiStyle = document.createElement("style");
      uiStyle.textContent = "/* AGI-ERA-MCP-COMPOSER-UI-BUILD: WorkBuddy-style connector popover */\n"
        + ".McpComposerScope__trigger { width: 26px; height: 26px; padding: 0; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); position: relative; justify-content: center; gap: 0; }\n"
        + ".McpComposerScope__trigger:hover, .McpComposerScope__trigger[data-open='true'] { border-color: #10b981; background: color-mix(in srgb, #10b981 10%, transparent); }\n"
        + ".McpComposerScope__count { position: absolute; right: -4px; bottom: -4px; min-width: 14px; height: 14px; padding: 0 3px; border-radius: 999px; background: #10b981; color: #fff; font-size: 9px; line-height: 14px; text-align: center; font-weight: 600; }\n"
        + ".McpComposerScope__panel { box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; width: 300px; max-height: 460px; padding: 6px; border-radius: 12px; box-shadow: 0 10px 34px rgb(0 0 0 / 18%); }\n"
        + ".McpComposerScope__panelHeader { flex: 0 0 auto; padding: 6px 8px 8px; }\n"
        + ".McpComposerScope__panelTitle { padding: 0; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n"
        + ".McpComposerScope__panelList { flex: 1 1 auto; min-height: 0; overflow-y: auto; gap: 2px; padding-right: 2px; }\n"
        + ".McpComposerScope__panelList::-webkit-scrollbar { width: 6px; }\n"
        + ".McpComposerScope__panelList::-webkit-scrollbar-thumb { background: var(--dsw-alias-border-l2); border-radius: 4px; }\n"
        + ".McpComposerScope__tags { display: flex; flex-direction: column; flex-wrap: nowrap; gap: 2px; }\n"
        + ".McpComposerScope__row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 8px; border-radius: 8px; cursor: default; border: 0; background: transparent; text-align: left; }\n"
        + ".McpComposerScope__row:hover { background: var(--dsw-alias-bg-layer-2); }\n"
        + ".McpComposerScope__thumb { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; min-width: 28px; border-radius: 50%; font-size: 15px; line-height: 1; color: #fff; box-shadow: inset 0 0 0 1px rgb(0 0 0 / 6%); }\n"
        + ".McpComposerScope__rowName { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12.5px; font-weight: 500; }\n"
        + ".McpComposerScope__status { font-size: 10.5px; white-space: nowrap; color: var(--dsw-alias-label-tertiary); }\n"
        + ".McpComposerScope__statusExpired { color: #ef4444; font-weight: 500; }\n"
        + ".McpComposerScope__statusLink { color: var(--dsw-alias-label-tertiary); cursor: pointer; background: none; border: 0; font: inherit; font-size: 10.5px; padding: 0; }\n"
        + ".McpComposerScope__statusLink:hover { color: #10b981; }\n"
        + ".McpComposerScope__switch { position: relative; width: 34px; height: 20px; min-width: 34px; padding: 0; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l2); cursor: pointer; transition: background .16s ease; }\n"
        + ".McpComposerScope__switch[data-on='true'] { background: #10b981; }\n"
        + ".McpComposerScope__knob { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / 22%); transition: transform .16s ease; }\n"
        + ".McpComposerScope__switch[data-on='true'] .McpComposerScope__knob { transform: translateX(14px); }\n"
        + ".McpComposerScope__panelFooter { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; padding: 8px 4px 2px; margin-top: 4px; border-top: 1px solid var(--dsw-alias-border-l2); }\n"
        + ".McpComposerScope__manage { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }\n"
        + ".McpComposerScope__manage:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n";
      document.head.appendChild(uiStyle);
    }
  }
})();
var McpComposerScope_default = { "trigger": "McpComposerScope__trigger"'''

s = s.replace(STYLE_ANCHOR, STYLE_ANCHOR.replace('      document.head.appendChild(style);\n    }\n  }\n})();\nvar McpComposerScope_default = { "trigger": "McpComposerScope__trigger"', OVERRIDE_CSS), 1)

# 扩展 CSS module 类名字典，补齐新增类名
OLD_DICT = '"footerHint": "McpComposerScope__footerHint" };'
NEW_DICT = ('"footerHint": "McpComposerScope__footerHint", '
            '"thumb": "McpComposerScope__thumb", '
            '"status": "McpComposerScope__status", '
            '"statusExpired": "McpComposerScope__statusExpired", '
            '"statusLink": "McpComposerScope__statusLink", '
            '"switch": "McpComposerScope__switch", '
            '"knob": "McpComposerScope__knob", '
            '"manage": "McpComposerScope__manage" };')
assert OLD_DICT in s, "dict tail not found"
s = s.replace(OLD_DICT, NEW_DICT, 1)

# ---------- 2) 替换 McpComposerScope 函数体 ----------
START = "function McpComposerScope(props) {"
END = "\n// src/client/locales.ts"
assert START in s and END in s, "composer function bounds not found"
i0 = s.index(START)
i1 = s.index(END, i0)

NEW_COMPONENT = r'''function McpComposerScope(props) {
  const sessionId = props.sessionId;
  const [servers, setServers] = (0, import_react5.useState)([]);
  const [scoped, setScoped] = (0, import_react5.useState)(null);
  const [open, setOpen] = (0, import_react5.useState)(false);
  const [anchor, setAnchor] = (0, import_react5.useState)(null);
  const button = (0, import_react5.useRef)(null);
  const read = (0, import_react5.useCallback)(async () => {
    const face2 = api;
    if (face2 === null || sessionId === void 0) return;
    const [nextServers, nextScope] = await Promise.all([
      face2.servers().catch(() => []),
      face2.scopeOf(sessionId).catch(() => null)
    ]);
    setServers(nextServers);
    setScoped(nextScope);
  }, [sessionId]);
  (0, import_react5.useEffect)(() => {
    void read();
    const timer = window.setInterval(() => {
      void read();
    }, 3e4);
    return () => window.clearInterval(timer);
  }, [read]);
  if (sessionId === void 0 || api === null) return null;
  const face = api;
  const enabled = servers.filter((server) => server.enabled);
  const active = scoped === null ? enabled.map((server) => server.serverName) : [...scoped];
  const total = enabled.length;
  const allOn = total > 0 && active.length === total;
  const place = () => {
    const rect = button.current?.getBoundingClientRect();
    if (rect === void 0) return;
    setAnchor({
      left: Math.max(8, Math.min(rect.left - 274, window.innerWidth - 300 - 8)),
      bottom: window.innerHeight - rect.top + 6
    });
  };
  const apply2 = (next) => {
    const normalized = next.length === total && total > 0 ? void 0 : next;
    setScoped(normalized === void 0 ? null : next);
    const write = normalized === void 0 ? face.setScope(sessionId) : face.setScope(sessionId, normalized);
    void write.then(
      (saved) => setScoped(saved),
      () => {
        void read();
      }
    );
  };
  const toggle = (name) => {
    apply2(active.includes(name) ? active.filter((entry) => entry !== name) : [...active, name]);
  };
  const ICONS = {
    godot: ["\u{1F991}", "#478cbf"],
    blender: ["\u{1F9CA}", "#ea7600"],
    gopeak: ["\u26F0\uFE0F", "#0ea5e9"],
    playwright: ["\u{1F3AD}", "#2ead33"],
    steam: ["\u{1F3AE}", "#1b2838"],
    unreal: ["\u2699\uFE0F", "#312e81"],
    sora: ["\u{1F3AC}", "#1e293b"],
    ludo: ["\u{1F3B2}", "#e11d48"],
    ffmpeg: ["\u{1F39E}\uFE0F", "#7c3aed"],
    rea: ["\u{1F3B5}", "#059669"]
  };
  const iconOf = (name) => ICONS[name] || [String(name || "?").slice(0, 1).toUpperCase(), "#64748b"];
  const labelOf = (name) => {
    const NAMES = {
      godot: "Godot \u6E38\u620F\u5F15\u64CE",
      blender: "Blender 3D",
      gopeak: "GoPeak",
      playwright: "Playwright \u6D4F\u89C8\u5668",
      steam: "Steam",
      unreal: "Unreal Engine",
      sora: "Sora",
      ludo: "Ludo",
      ffmpeg: "FFmpeg \u89C6\u9891",
      rea: "Rea \u97F3\u4E50"
    };
    return NAMES[name] || name;
  };
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      "button",
      {
        ref: button,
        type: "button",
        className: `${controls_default.button} ${McpComposerScope_default.trigger}`,
        "data-open": open ? "true" : void 0,
        title: face.text("label", { count: active.length, total }),
        onClick: () => {
          place();
          setOpen((value) => !value);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: McpComposerScope_default.thumb, style: { width: 20, height: 20, minWidth: 20, fontSize: 12, background: "#10b981" }, children: "\u{1F50C}" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: McpComposerScope_default.count, children: [
            active.length,
            "/",
            total
          ] })
        ]
      }
    ),
    open && anchor !== null ? (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: McpComposerScope_default.panel, style: { left: anchor.left, bottom: anchor.bottom }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: McpComposerScope_default.panelHeader, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: McpComposerScope_default.panelTitle, children: "\u8FDE\u63A5\u5668" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "button",
            {
              type: "button",
              className: `${controls_default.button} ${McpComposerScope_default.close}`,
              "aria-label": "close",
              title: "close",
              onClick: () => setOpen(false),
              children: "\xD7"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: McpComposerScope_default.panelList, children: enabled.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: McpComposerScope_default.panelEmpty, children: face.text("empty") }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: McpComposerScope_default.tags, children: enabled.map((server) => {
          const on = active.includes(server.serverName);
          const [glyph, bg] = iconOf(server.serverName);
          const expired = server.oauth === true && (server.oauthAuthorized === false || server.oauthRequired === true);
          const failed = server.phase === "failed";
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
            "div",
            {
              className: McpComposerScope_default.row,
              key: server.serverName,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: McpComposerScope_default.thumb, style: { background: bg }, children: glyph }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: McpComposerScope_default.rowName, title: server.serverName + (server.toolCount ? " \u00B7 " + server.toolCount + " \u4E2A\u5DE5\u5177" : ""), children: labelOf(server.serverName) }),
                expired ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: `${McpComposerScope_default.status} ${McpComposerScope_default.statusExpired}`, children: "\u6388\u6743\u5DF2\u8FC7\u671F" }) : server.toolCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: McpComposerScope_default.status, children: server.toolCount + " \u5DE5\u5177" }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: McpComposerScope_default.statusLink, title: failed ? "\u8FDE\u63A5\u5F02\u5E38\uFF0C\u70B9\u51FB\u7BA1\u7406" : "\u70B9\u51FB\u8FDE\u63A5", onClick: () => face.openManager?.(), children: "\u8FDE\u63A5" }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "button",
                  {
                    type: "button",
                    role: "switch",
                    "aria-checked": on,
                    "data-on": on ? "true" : "false",
                    className: McpComposerScope_default.switch,
                    title: (on ? "\u5173\u95ED " : "\u542F\u7528 ") + server.serverName,
                    onClick: () => toggle(server.serverName),
                    children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: McpComposerScope_default.knob })
                  }
                )
              ]
            },
            server.serverName
          );
        }) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: McpComposerScope_default.panelFooter, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "button",
            {
              type: "button",
              className: McpComposerScope_default.manage,
              onClick: () => face.openManager?.(),
              children: "\u2197 \u7BA1\u7406\u8FDE\u63A5\u5668"
            }
          )
        ] })
      ] }),
      document.body
    ) : null
  ] });
}
'''
s = s[:i0] + NEW_COMPONENT + s[i1:]

# ---------- 3) 扩展 setComposerScopeApi：带状态字段 + openManager ----------
OLD_MAP = '''      return servers.map((server) => ({
        serverName: server.serverName,
        enabled: server.enabled === true,
        toolCount: counts.get(server.serverName) ?? 0
      }));'''
NEW_MAP = '''      return servers.map((server) => ({
        serverName: server.serverName,
        enabled: server.enabled === true,
        toolCount: counts.get(server.serverName) ?? 0,
        oauth: server.oauth === true,
        oauthAuthorized: server.oauthAuthorized,
        oauthRequired: server.status?.oauthRequired === true,
        phase: server.status?.phase
      }));'''
assert OLD_MAP in s, "server map not found"
s = s.replace(OLD_MAP, NEW_MAP, 1)

OLD_TEXT = '''      if (key === "close") return t("scopeComposerClose");
      return t("scopeComposerEmpty");
    }
  });'''
NEW_TEXT = '''      if (key === "close") return t("scopeComposerClose");
      return t("scopeComposerEmpty");
    },
    openManager: () => {
      layout()?.selectPanel?.(PANEL_ID);
    }
  });'''
assert OLD_TEXT in s, "text fn not found"
s = s.replace(OLD_TEXT, NEW_TEXT, 1)

# 加构建标记到文件头
s = "/* " + MARK + " */\n" + s

open(PATH, "w", encoding="utf-8", newline="\n").write(s)
print("PATCHED", PATH, "orig=", orig_sha, "new=", hashlib.sha256(s.encode("utf-8")).hexdigest()[:16])
