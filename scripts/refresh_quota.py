#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""刷新 llm-token.cn 剩余额度并写入 DSH settings (llm-pi-ai.providers.llm-token.quota)。

前端 dsh-codex-model-effort-selector 通过 settings/describe() 读取该字段，
在模型选择器的「切换模型」运营商列表里显示「余 $111.95」。

用法：
  python refresh_quota.py            # 查余额 + 热写入运行态
  python refresh_quota.py --dry-run  # 只打印余额，不写 settings
"""
import os, sys, json, time, re, urllib.request, urllib.error

UPSTREAM = 'https://api.llm-token.cn'
KEY = os.environ.get('LLMTOKEN_API_KEY', '')
LOG = 'E:/work/agi-era/verify/real-desktop.log'


def fetch_quota():
    if not KEY:
        raise SystemExit('未设置 LLMTOKEN_API_KEY')
    def get(ep):
        req = urllib.request.Request(UPSTREAM + ep,
            headers={'Authorization': 'Bearer ' + KEY, 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.loads(r.read().decode('utf-8'))
    sub = get('/v1/dashboard/billing/subscription')
    usage = get('/v1/dashboard/billing/usage')
    limit = float(sub.get('soft_limit_usd') or 0)
    used = float(usage.get('total_usage') or 0) / 100.0   # 美分 -> 美元
    remaining = round(limit - used, 2)
    now = time.strftime('%Y-%m-%d %H:%M')
    return {
        'remainingUsd': remaining,
        'limitUsd': limit,
        'usedUsd': round(used, 2),
        'currency': 'USD',
        'updated': now,
        'label': '余 $%s' % (('%g' % remaining)),
        'detail': '总额 $%g · 已用 $%g · 更新 %s' % (limit, round(used, 2), now),
    }


def write_settings(quota):
    sys.path.insert(0, 'E:/work/agi-era/verify')
    import dsh_rpc as R
    R.CDP_PORT = 9451
    R.PROFILE = 'E:/work/agi-era/verify/chrome-refresh-quota'
    proc, ws = R.start()
    try:
        ops = [{'op': 'set', 'path': ['providers', 'llm-token', 'quota'], 'value': quota}]
        r = R.rpc(ws, 'settings/mutate', {'ns': 'llm-pi-ai', 'ops': ops})
        ok = (r or {}).get('result', {}).get('ok') is True
        d = R.rpc(ws, 'settings/describe', {})
        v = (d or {}).get('result', {}).get('value', {})
        readback = None
        for ns in v.get('namespaces', []):
            if 'llm-pi-ai' in str(ns.get('ns', '')):
                readback = ((ns.get('value') or {}).get('providers', {})
                            .get('llm-token', {}).get('quota'))
        return ok, readback
    finally:
        proc.terminate()


if __name__ == '__main__':
    q = fetch_quota()
    print('QUOTA:', json.dumps(q, ensure_ascii=False))
    if '--dry-run' in sys.argv:
        sys.exit(0)
    ok, rb = write_settings(q)
    print('WRITE ok=%s readback=%s' % (ok, json.dumps(rb, ensure_ascii=False)))
    if not ok or rb != q:
        sys.exit('配额写入失败')
