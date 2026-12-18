/**
 * dsh-terraform-hardener — Browser UI (Apple HIG Terraform Hardener Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-terraform-hardener",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-terraform-hardener-panel";
    const SIDE_ID = "dsh-terraform-hardener-side";
    const API_BASE = "/dsh-terraform-hardener/api";
    const STYLE_ID = "dsh-terraform-hardener-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Terraform Hardener",
        "subtitle": "0.0.0.0/0 Admin/DB · IAM * Wildcard · Public S3/RDS · No Encryption · Unsensitive Secret",
        "auditTab": "HCL Risks",
        "guardTab": "Hardened Module",
        "hits": "HCL Risks",
        "scanBtn": "Audit Terraform",
        "genBtn": "Generate Hardened .tf",
        "noScan": "Click Audit Terraform to spot open SSH/DB security groups, IAM * policies, and public buckets.",
        "cleanMsg": "Terraform manifests block public storage, encrypt data at rest, and lock down ingress."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Terraform Hardener 云基建加固",
        "subtitle": "全网开放管理/数据库口 · IAM 通配 * · 公开桶与库 · 未加密磁盘 · 明文密钥变量",
        "auditTab": "HCL 风险",
        "guardTab": "安全模块生成",
        "hits": "HCL 风险",
        "scanBtn": "审计 Terraform",
        "genBtn": "生成加固 .tf 模块",
        "noScan": "点击「审计 Terraform」，抓出 0.0.0.0/0 开放数据库端口、IAM * 通配权和公开桶。",
        "cleanMsg": "未发现全网开放端口、IAM 通配授权、公开桶或明文密钥风险！"
      }
    };

    const CSS = `
.tf-root { --tf-bg:#f5f5f7; --tf-surface:#ffffff; --tf-glass:rgba(255,255,255,0.78); --tf-fill:rgba(118,118,128,0.12); --tf-border:rgba(60,60,67,0.12); --tf-text:#1d1d1f; --tf-text-2:rgba(29,29,31,0.68); --tf-blue:#0071e3; --tf-green:#248a3d; --tf-red:#d70015; --tf-red-tint:rgba(255,59,48,0.14); --tf-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --tf-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--tf-font); color:var(--tf-text); background:var(--tf-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .tf-root,[data-theme="dark"] .tf-root,[data-color-mode="dark"] .tf-root { --tf-bg:#000000; --tf-surface:#1c1c1e; --tf-glass:rgba(28,28,30,0.78); --tf-fill:rgba(118,118,128,0.24); --tf-border:rgba(255,255,255,0.12); --tf-text:#f5f5f7; --tf-text-2:rgba(245,245,247,0.70); --tf-blue:#0a84ff; --tf-green:#30d158; --tf-red:#ff453a; --tf-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .tf-root { --tf-bg:#000000; --tf-surface:#1c1c1e; --tf-glass:rgba(28,28,30,0.78); --tf-fill:rgba(118,118,128,0.24); --tf-border:rgba(255,255,255,0.12); --tf-text:#f5f5f7; --tf-text-2:rgba(245,245,247,0.70); --tf-blue:#0a84ff; --tf-green:#30d158; --tf-red:#ff453a; --tf-red-tint:rgba(255,69,58,0.18); } }
.tf-num { font-variant-numeric:tabular-nums; }
.tf-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--tf-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--tf-border); flex-wrap:wrap; }
.tf-seg { display:inline-flex; padding:2px; gap:2px; background:var(--tf-fill); border-radius:10px; }
.tf-seg button { border:0; background:transparent; color:var(--tf-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.tf-seg button[aria-selected="true"] { background:var(--tf-surface); color:var(--tf-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.tf-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--tf-fill); color:var(--tf-text); }
.tf-btn-primary { background:var(--tf-blue); color:#fff; }
.tf-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.tf-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.tf-card { background:var(--tf-surface); border:1px solid var(--tf-border); border-radius:14px; padding:13px 15px; }
.tf-kpi-label { font-size:11px; color:var(--tf-text-2); font-weight:500; }
.tf-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.tf-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--tf-border); background:var(--tf-fill); cursor:pointer; }
.tf-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.tf-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--tf-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--tf-text); font-family:var(--tf-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M5 4L11 7.5L11 14.5L5 11L5 4M13 8.5L19 12L19 19L13 15.5L13 8.5M5 13L11 16.5L11 21L5 17.5L5 13" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "tf-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("name=ledger-prod cidr=10.20.0.0/16 dbPort=5432");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "tf-root" },
        h("div", { className: "tf-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--tf-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "tf-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "tf-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "tf-btn tf-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "tf-body" },
          h("div", { className: "tf-bento tf-num" },
            h("div", { className: "tf-card" }, h("div", { className: "tf-kpi-label" }, t.filesScanned), h("div", { className: "tf-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "tf-card" }, h("div", { className: "tf-kpi-label" }, t.hits), h("div", { className: "tf-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--tf-red)" : "var(--tf-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "tf-card" }, h("div", { className: "tf-kpi-label" }, t.critical), h("div", { className: "tf-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--tf-red)" : "var(--tf-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "tf-card" }, h("div", { className: "tf-kpi-label" }, t.liveAlerts), h("div", { className: "tf-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "tf-card", style: { color: "var(--tf-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "tf-card", style: { color: "var(--tf-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "tf-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--tf-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "tf-badge", style: { background: "var(--tf-red-tint)", color: "var(--tf-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--tf-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--tf-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "tf-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "tf-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "tf-btn tf-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--tf-mono)", fontSize: 11.5, background: "var(--tf-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "tf-pill tf-num", onClick, title: "Open Terraform Hardener" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `TF · ${c} risks` : "TF · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 94, label: () => "Terraform Hardener" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Terraform Hardener",
          guide: [{ id: "tfguide", order: 84, title: () => "Terraform Hardener", description: () => "Terraform & HCL Infrastructure Security Auditor" }],
        }), "dsh-terraform-hardener: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-terraform-hardener-hdr", order: 66 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
