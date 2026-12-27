const {
  useState,
  useEffect,
  useMemo
} = React;
const {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceDot,
  BarChart,
  Bar
} = Recharts;

// Dark, glass, "futuristic fintech" palette — inspired by CRED's neon-on-black
// cards and Apple's high-contrast, generous-whitespace product pages.
const C = {
  bg: "#06070C",
  panel: "linear-gradient(180deg, rgba(255,255,255,0.055), rgba(255,255,255,0.02))",
  panel2: "rgba(255,255,255,0.07)",
  panelSolid: "#12141C",
  line: "rgba(255,255,255,0.09)",
  text: "#F3F5FA",
  sub: "#9AA3B9",
  muted: "#7A84A0",
  go: "#00E5A8",
  goSoft: "rgba(0,229,168,0.14)",
  goInk: "#04150F",
  amber: "#FFB648",
  neg: "#FF6178",
  pos: "#00E5A8",
  btnText: "#04150F",
  border: "1px solid rgba(255,255,255,0.09)",
  rajanish: "#4FA8FF",
  aswini: "#B497FF"
};
const PIE = ["#4FA8FF", "#00E5A8", "#B497FF", "#FFC24E", "#6E86FF", "#FF6E8E", "#8DA0C4", "#FFB648", "#31D6C4", "#C9B8FF"];
const USERS = [["rajanish", "Rajanish"], ["aswini", "Aswini"]];
const BROKERS = [["kite", "Zerodha · Kite"], ["indmoney", "INDmoney"]];
const USER_BROKERS = {
  rajanish: ["kite", "indmoney", "manual"],
  aswini: ["kite", "indmoney", "truthifi", "manual"]
};
const ASSET_GROUPS = [{
  key: "eq",
  label: "Indian Equities",
  color: "#4FA8FF",
  match: h => !["MF", "US_STOCK", "EPF", "PPF", "NPS", "BOND", "US_401K", "ESOP"].includes(h.assetType) && (h.exchange === "NSE" || h.exchange === "BSE" || !h.assetType && h.exchange)
}, {
  key: "mf",
  label: "Mutual Funds",
  color: "#00E5A8",
  match: h => h.assetType === "MF"
}, {
  key: "us",
  label: "US Stocks & ETFs",
  color: "#B497FF",
  match: h => h.assetType === "US_STOCK"
}, {
  key: "fixed",
  label: "EPF / PPF / NPS",
  color: "#FFC24E",
  match: h => ["EPF", "PPF", "NPS"].includes(h.assetType)
}, {
  key: "bond",
  label: "Bonds",
  color: "#6E86FF",
  match: h => h.assetType === "BOND"
}, {
  key: "ret",
  label: "401k / ESOP (USD)",
  color: "#FF6E9E",
  match: h => h.assetType === "US_401K" || h.assetType === "ESOP" && h.exchange === "USD"
}, {
  key: "esopEur",
  label: "ESOP (EUR)",
  color: "#FF9F5A",
  match: h => h.assetType === "ESOP" && h.exchange === "EUR"
}, {
  key: "fd",
  label: "FCNR / FDs",
  color: "#31D6C4",
  match: h => h.assetType === "FD"
}];
function classifyHolding(h) {
  return ASSET_GROUPS.find(g => g.match(h)) || {
    key: "other",
    label: "Other",
    color: "#8492A8"
  };
}

// FCNR deposits are set aside to fund a business, not retirement, so they are
// shown on their own and left out of every total. Keep in step with server.js.
const isBusinessFund = h => h.assetType === "FD" && /\bFCNR\b/i.test(h.symbol || "");

// Snapshots from this date until the exFcnr flag counted FCNR deposits, so they
// can't be compared with the rest and are hidden from the trend chart.
const FCNR_FIRST_COUNTED = "2026-08-30";
const comparableHistory = list => (list || []).filter(x => x.exFcnr || x.date < FCNR_FIRST_COUNTED);

// Collapse several holdings of the same kind (e.g. one EPF account per
// employer) into a single summed row.
function mergeHoldings(list, symbol) {
  const sum = key => list.reduce((s, h) => s + (h[key] || 0), 0);
  const invested = sum("invested");
  const current = sum("current");
  const pnl = sum("absoluteReturn");
  const dividendEarned = sum("dividendEarned");
  const totalReturn = sum("totalReturn");
  const pnlPct = invested ? pnl / invested * 100 : null;
  const totalReturnPct = invested ? totalReturn / invested * 100 : null;
  return {
    symbol,
    exchange: symbol,
    assetType: symbol,
    broker: "",
    investmentCode: null,
    unitPrice: null,
    quantity: null,
    invested: invested || null,
    current: current || null,
    pnl,
    pnlPct,
    absoluteReturn: pnl,
    absoluteReturnPct: pnlPct,
    dividendEarned: dividendEarned || null,
    totalReturn: totalReturn || null,
    totalReturnPct,
    returnWithDividends: totalReturnPct,
    returnWithoutDividends: pnlPct,
    xirr: null,
    benchmarkXirr: null,
    cagr: null,
    source: list.map(h => h.source).filter((v, i, a) => a.indexOf(v) === i).join(",")
  };
}
const I = {
  rocket: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z",
  refresh: "M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0 1 14.85-3.36L23 10 M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  wallet: "M21 12V7H5a2 2 0 0 1 0-4h14v4 M3 5v14a2 2 0 0 0 2 2h16v-5 M18 12a2 2 0 0 0 0 4h4v-4z",
  pie: "M21.21 15.89A10 10 0 1 1 8 2.83 M22 12A10 10 0 0 0 12 2v10z",
  trend: "M23 6l-9.5 9.5-5-5L1 18",
  db: "M12 2c4.42 0 8 1.34 8 3s-3.58 3-8 3-8-1.34-8-3 3.58-3 8-3z M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5 M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3",
  layout: "M3 3h18v18H3z M3 9h18 M9 21V9",
  alert: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",
  up: "M7 17 17 7 M7 7h10v10",
  down: "M17 7 7 17 M17 17H7V7",
  chevron: "M9 18l6-6-6-6",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  heart: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
};
function Icon({
  name,
  size = 16,
  color = "currentColor",
  style
}) {
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: style
  }, I[name].split(" M").map((seg, i) => /*#__PURE__*/React.createElement("path", {
    key: i,
    d: (i ? "M" : "") + seg.trim()
  })));
}
const inr = v => "₹" + new Intl.NumberFormat("en-IN").format(Math.round(v || 0));
const cr = v => {
  const n = Math.abs(v || 0);
  if (n >= 1e7) return (v < 0 ? "-" : "") + "₹" + (Math.abs(v) / 1e7).toFixed(2) + " Cr";
  if (n >= 1e5) return (v < 0 ? "-" : "") + "₹" + (Math.abs(v) / 1e5).toFixed(2) + " L";
  return inr(v);
};
const pct = (v, d = 1) => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d) + "%";
const timeAgo = iso => {
  if (!iso) return null;
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short"
  });
};
function project(a) {
  const r = a.expectedReturn / 100,
    inf = a.inflation / 100,
    swr = a.swr / 100;
  let corpus = a.currentCorpus,
    contrib = a.monthlyInvestment * 12;
  const rows = [];
  let fiYear = null;
  for (let t = 0; t <= 50; t++) {
    const fiTarget = a.annualExpensesToday * Math.pow(1 + inf, t) / swr;
    rows.push({
      t,
      age: a.currentAge + t,
      corpus,
      fiTarget
    });
    if (fiYear === null && corpus >= fiTarget) fiYear = t;
    corpus = corpus * (1 + r) + contrib;
    contrib = contrib * (1 + a.annualStepUp / 100);
  }
  return {
    rows,
    fiYear,
    todayFI: a.annualExpensesToday / swr
  };
}

/* ─── Ambient background — soft blurred glow blobs, pure CSS ─── */
function AmbientGlow() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      overflow: "hidden",
      pointerEvents: "none",
      zIndex: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: "-18%",
      left: "-12%",
      width: 520,
      height: 520,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(0,229,168,0.20), transparent 70%)",
      filter: "blur(70px)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      bottom: "-22%",
      right: "-14%",
      width: 600,
      height: 600,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(79,168,255,0.16), transparent 70%)",
      filter: "blur(80px)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: "22%",
      right: "8%",
      width: 380,
      height: 380,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(180,151,255,0.14), transparent 70%)",
      filter: "blur(70px)"
    }
  }));
}
function Panel({
  children,
  style,
  className = ""
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl " + className,
    style: {
      background: C.panel,
      border: C.border,
      boxShadow: "0 1px 0 rgba(255,255,255,0.06) inset, 0 20px 44px -24px rgba(0,0,0,0.65)",
      backdropFilter: "blur(18px)",
      WebkitBackdropFilter: "blur(18px)",
      ...style
    }
  }, children);
}
function Eyebrow({
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "uppercase",
    style: {
      color: C.muted,
      fontSize: 10.5,
      letterSpacing: "0.14em",
      fontWeight: 700,
      ...style
    }
  }, children);
}
function Ring({
  frac,
  size = 152
}) {
  const r = size / 2 - 10,
    circ = 2 * Math.PI * r,
    f = Math.max(0, Math.min(1, frac || 0));
  const gid = "ringGrad";
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    style: {
      transform: "rotate(-90deg)",
      overflow: "visible"
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: gid,
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "100%"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0%",
    stopColor: C.go
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "100%",
    stopColor: C.rajanish
  }))), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: "rgba(255,255,255,0.08)",
    strokeWidth: 9
  }), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: `url(#${gid})`,
    strokeWidth: 9,
    strokeLinecap: "round",
    strokeDasharray: circ,
    strokeDashoffset: circ * (1 - f),
    style: {
      transition: "stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)",
      filter: "drop-shadow(0 0 10px rgba(0,229,168,0.45))"
    }
  }));
}
function ChartTip({
  active,
  payload,
  label,
  fmt
}) {
  if (!active || !payload || !payload.length) return null;
  return /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl px-3 py-2",
    style: {
      background: C.panelSolid,
      border: C.border,
      boxShadow: "0 12px 28px -12px rgba(0,0,0,0.7)",
      fontSize: 12
    }
  }, label != null && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.sub,
      marginBottom: 4
    }
  }, label), payload.map((p, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "font-mono flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 2,
      background: p.color
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.sub
    }
  }, p.name), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.text
    }
  }, fmt ? fmt(p.value) : p.value))));
}
const api = {
  status: () => fetch("/api/status").then(r => r.json()),
  connect: (u, b) => fetch(`/api/${u}/${b}/connect`, {
    method: "POST"
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  portfolio: (u, b) => fetch(`/api/${u}/${b}/portfolio`).then(r => r.json().then(j => ({
    ok: r.ok,
    status: r.status,
    ...j
  }))),
  callTool: (u, b, name, args) => fetch(`/api/${u}/${b}/tool`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name,
      arguments: args || {}
    })
  }).then(r => r.json()),
  refreshFromDrive: () => fetch("/api/drive/refresh", {
    method: "POST"
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  addManual: (u, body) => fetch(`/api/${u}/manual`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  editManual: (u, id, body) => fetch(`/api/${u}/manual/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  deleteManual: (u, id) => fetch(`/api/${u}/manual/${id}`, {
    method: "DELETE"
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  addLiability: (u, body) => fetch(`/api/${u}/liabilities`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  editLiability: (u, id, body) => fetch(`/api/${u}/liabilities/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  deleteLiability: (u, id) => fetch(`/api/${u}/liabilities/${id}`, {
    method: "DELETE"
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  setTargetAllocation: (u, targets) => fetch(`/api/${u}/target-allocation`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      targets
    })
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  addGoal: (u, body) => fetch(`/api/${u}/goals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  editGoal: (u, id, body) => fetch(`/api/${u}/goals/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  deleteGoal: (u, id) => fetch(`/api/${u}/goals/${id}`, {
    method: "DELETE"
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  editFamilyGoal: (id, body) => fetch(`/api/family-goals/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(r => r.json().then(j => ({
    ok: r.ok,
    ...j
  }))),
  benchmarks: () => fetch("/api/benchmarks").then(r => r.json())
};
function StatusDot({
  color,
  glow
}) {
  return /*#__PURE__*/React.createElement("span", {
    style: {
      width: 7,
      height: 7,
      borderRadius: 99,
      background: color,
      flexShrink: 0,
      boxShadow: glow ? `0 0 8px ${color}` : "none"
    }
  });
}
function BrokerCard({
  user,
  brokerKey,
  label,
  st,
  onConnect,
  onLoad
}) {
  const dot = st?.authed ? C.go : st?.connected ? C.amber : C.muted;
  const status = st?.error ? st.error : st?.loading ? "Working…" : st?.authed ? `${st.holdings?.length || 0} holdings loaded` : st?.fromCache ? `${st.holdings?.length || 0} holdings · last session` : st?.connected ? "Connected — finish login, then Load" : "Not connected";
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 min-w-0"
  }, /*#__PURE__*/React.createElement(StatusDot, {
    color: dot,
    glow: st?.authed
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 13.5,
      fontWeight: 600
    }
  }, label)), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 flex-shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => onConnect(user, brokerKey),
    disabled: st?.loading,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5",
    style: {
      background: st?.connected ? C.panel2 : C.go,
      color: st?.connected ? C.sub : C.btnText,
      fontSize: 12,
      fontWeight: 700,
      border: C.border,
      boxShadow: st?.connected ? "none" : "0 0 16px rgba(0,229,168,0.35)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "link",
    size: 12
  }), st?.connected ? "Re-auth" : "Connect"), /*#__PURE__*/React.createElement("button", {
    onClick: () => onLoad(user, brokerKey),
    disabled: !st?.connected || st?.loading,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5",
    style: {
      background: C.panel2,
      color: st?.connected ? C.text : C.muted,
      fontSize: 12,
      fontWeight: 700,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 12
  }), "Load"))), /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5",
    style: {
      color: st?.error ? C.neg : C.sub,
      fontSize: 11.5
    }
  }, status));
}

/* ─── Truthifi broker card (rate-limited — shows warning) ─── */
function TruthifiCard({
  user,
  st,
  onConnect,
  onLoad
}) {
  const dot = st?.authed ? C.go : st?.connected ? C.amber : C.muted;
  const status = st?.error ? st.error : st?.loading ? "Working…" : st?.authed ? `${st.holdings?.length || 0} holdings loaded` : st?.fromCache ? `${st.holdings?.length || 0} holdings · last session` : st?.connected ? "Connected — finish login, then Load" : "Not connected";
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-4",
    style: {
      borderColor: "rgba(180,151,255,0.28)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 min-w-0"
  }, /*#__PURE__*/React.createElement(StatusDot, {
    color: dot,
    glow: st?.authed
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 13.5,
      fontWeight: 600
    }
  }, "Truthifi · 401k / ESOP")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 flex-shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => onConnect(user, "truthifi"),
    disabled: st?.loading,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5",
    style: {
      background: st?.connected ? C.panel2 : C.go,
      color: st?.connected ? C.sub : C.btnText,
      fontSize: 12,
      fontWeight: 700,
      border: C.border,
      boxShadow: st?.connected ? "none" : "0 0 16px rgba(0,229,168,0.35)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "link",
    size: 12
  }), st?.connected ? "Re-auth" : "Connect"), /*#__PURE__*/React.createElement("button", {
    onClick: () => onLoad(user, "truthifi"),
    disabled: !st?.connected || st?.loading,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5",
    style: {
      background: C.panel2,
      color: st?.connected ? C.text : C.muted,
      fontSize: 12,
      fontWeight: 700,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 12
  }), "Load"))), /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5",
    style: {
      color: st?.error ? C.neg : C.sub,
      fontSize: 11.5
    }
  }, status), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 flex items-center gap-1.5 flex-wrap",
    style: {
      color: C.amber,
      fontSize: 10.5
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    size: 11,
    color: C.amber
  }), "Rate limited · 5 calls/day · 25/month — Load only when needed", st?.usdInr && /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "· 1 USD = ₹", st.usdInr, " at last sync")));
}
const EMPTY_MANUAL_FORM = {
  name: "",
  type: "ESOP",
  currency: "EUR",
  value: "",
  units: "",
  unitPrice: "",
  invested: "",
  bank: "",
  interestRate: "",
  openDate: "",
  maturityDate: "",
  asOf: "",
  note: ""
};

/* ─── Manual assets card (e.g. a foreign ESOP or FCNR deposit — no MCP server) ─── */
function ManualAssetsCard({
  user,
  st,
  onRefresh
}) {
  const [editing, setEditing] = useState(null); // null | "new" | entry id
  const [form, setForm] = useState(EMPTY_MANUAL_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const holdings = st?.holdings || [];
  const total = holdings.reduce((s, h) => s + (h.current || 0), 0);
  const rates = st?.rates || {};
  const currencySym = {
    EUR: "€",
    USD: "$"
  };
  function startAdd() {
    setForm(EMPTY_MANUAL_FORM);
    setError(null);
    setEditing("new");
  }
  function startEdit(h) {
    setForm({
      name: h.symbol || "",
      type: h.assetType || "ESOP",
      currency: h.currency || "EUR",
      value: h.nativeValue ?? "",
      units: h.quantity ?? "",
      unitPrice: h.unitPrice != null && h.fxRate ? (h.unitPrice / h.fxRate).toFixed(2) : "",
      invested: h.nativeInvested ?? "",
      bank: h.broker || "",
      interestRate: h.interestRate ?? "",
      openDate: h.openDate || "",
      maturityDate: h.maturityDate || "",
      asOf: h.asOf || "",
      note: h.note || ""
    });
    setError(null);
    setEditing(h.id);
  }
  async function submit() {
    if (!form.name || !form.value) {
      setError("Name and value are required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = editing === "new" ? await api.addManual(user, form) : await api.editManual(user, editing, form);
      if (!r.ok) throw new Error(r.error || "save failed");
      setEditing(null);
      await onRefresh();
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id) {
    setBusy(true);
    try {
      await api.deleteManual(user, id);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }
  const inputStyle = {
    background: C.panelSolid,
    border: C.border,
    color: C.text,
    fontSize: 12.5,
    width: "100%"
  };
  const isFD = form.type === "FD";
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-4",
    style: {
      borderColor: "rgba(255,159,90,0.3)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 min-w-0"
  }, /*#__PURE__*/React.createElement(StatusDot, {
    color: holdings.length ? C.go : C.muted,
    glow: holdings.length > 0
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 13.5,
      fontWeight: 600
    }
  }, "Manual assets")), /*#__PURE__*/React.createElement("button", {
    onClick: startAdd,
    disabled: busy,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 flex-shrink-0",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700,
      boxShadow: "0 0 16px rgba(0,229,168,0.35)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "link",
    size: 12
  }), "Add")), /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5",
    style: {
      color: C.sub,
      fontSize: 11.5
    }
  }, holdings.length ? `${cr(total)} · ${holdings.length} entr${holdings.length !== 1 ? "ies" : "y"}` : "No entries yet — add an ESOP or FD balance manually", rates.EUR && /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, " · 1 EUR = ₹", rates.EUR.toFixed(2)), rates.USD && /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, " · 1 USD = ₹", rates.USD.toFixed(2))), holdings.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2"
  }, holdings.map(h => /*#__PURE__*/React.createElement("div", {
    key: h.id,
    className: "flex items-center justify-between gap-2 rounded-xl px-3 py-2",
    style: {
      background: C.panel2
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 12.5,
      fontWeight: 600
    }
  }, h.symbol), /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.muted,
      fontSize: 10.5
    }
  }, currencySym[h.currency] || "", h.nativeValue?.toFixed(2), " · ", cr(h.current), h.note ? ` · ${h.note}` : "")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1.5 flex-shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => startEdit(h),
    disabled: busy,
    className: "rounded-lg p-1.5",
    style: {
      background: C.panelSolid,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 12,
    color: C.sub
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => remove(h.id),
    disabled: busy,
    className: "rounded-lg p-1.5",
    style: {
      background: C.panelSolid,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    size: 12,
    color: C.neg
  })))))), editing && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 rounded-xl p-3 space-y-2",
    style: {
      background: C.panel2,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, /*#__PURE__*/React.createElement("select", {
    value: form.type,
    onChange: e => setForm({
      ...form,
      type: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }, /*#__PURE__*/React.createElement("option", {
    value: "ESOP"
  }, "ESOP"), /*#__PURE__*/React.createElement("option", {
    value: "FD"
  }, "Fixed Deposit (e.g. FCNR)")), /*#__PURE__*/React.createElement("select", {
    value: form.currency,
    onChange: e => setForm({
      ...form,
      currency: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }, /*#__PURE__*/React.createElement("option", {
    value: "EUR"
  }, "EUR"), /*#__PURE__*/React.createElement("option", {
    value: "USD"
  }, "USD"))), /*#__PURE__*/React.createElement("input", {
    placeholder: isFD ? "Name (e.g. FCNR — ICICI Bank #1)" : "Fund name (e.g. ESOP Leverage P 2023)",
    value: form.name,
    onChange: e => setForm({
      ...form,
      name: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: `Value (${form.currency})`,
    type: "number",
    value: form.value,
    onChange: e => setForm({
      ...form,
      value: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: `Invested (${form.currency}, optional)`,
    type: "number",
    value: form.invested,
    onChange: e => setForm({
      ...form,
      invested: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), !isFD && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("input", {
    placeholder: "Units",
    type: "number",
    value: form.units,
    onChange: e => setForm({
      ...form,
      units: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: `Unit price (${form.currency})`,
    type: "number",
    value: form.unitPrice,
    onChange: e => setForm({
      ...form,
      unitPrice: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }))), isFD && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("input", {
    placeholder: "Bank (e.g. Karur Vysya Bank)",
    value: form.bank,
    onChange: e => setForm({
      ...form,
      bank: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: "Interest % p.a.",
    type: "number",
    value: form.interestRate,
    onChange: e => setForm({
      ...form,
      interestRate: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Opened (YYYY-MM-DD)",
    value: form.openDate,
    onChange: e => setForm({
      ...form,
      openDate: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Matures (YYYY-MM-DD)",
    value: form.maturityDate,
    onChange: e => setForm({
      ...form,
      maturityDate: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }))), /*#__PURE__*/React.createElement("input", {
    placeholder: "As-of date (optional, e.g. 2026-06-14)",
    value: form.asOf,
    onChange: e => setForm({
      ...form,
      asOf: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Note (optional)",
    value: form.note,
    onChange: e => setForm({
      ...form,
      note: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), error && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.neg,
      fontSize: 11.5
    }
  }, error), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditing(null),
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.panelSolid,
      color: C.sub,
      fontSize: 12,
      fontWeight: 600,
      border: C.border
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: submit,
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700
    }
  }, busy ? "Saving…" : "Save"))));
}
const EMPTY_LIABILITY_FORM = {
  name: "",
  amount: "",
  type: "",
  rate: "",
  note: ""
};

/* ─── Liabilities card — loans, credit cards, anything owed ─── */
function LiabilitiesCard({
  user,
  entries,
  onRefresh
}) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_LIABILITY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const list = entries || [];
  const total = list.reduce((s, e) => s + (e.amount || 0), 0);
  function startAdd() {
    setForm(EMPTY_LIABILITY_FORM);
    setError(null);
    setEditing("new");
  }
  function startEdit(e) {
    setForm({
      name: e.name || "",
      amount: e.amount ?? "",
      type: e.type || "",
      rate: e.rate ?? "",
      note: e.note || ""
    });
    setError(null);
    setEditing(e.id);
  }
  async function submit() {
    if (!form.name || !form.amount) {
      setError("Name and amount are required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = editing === "new" ? await api.addLiability(user, form) : await api.editLiability(user, editing, form);
      if (!r.ok) throw new Error(r.error || "save failed");
      setEditing(null);
      await onRefresh();
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id) {
    setBusy(true);
    try {
      await api.deleteLiability(user, id);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }
  const inputStyle = {
    background: C.panelSolid,
    border: C.border,
    color: C.text,
    fontSize: 12.5,
    width: "100%"
  };
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-4",
    style: {
      borderColor: "rgba(255,97,120,0.28)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 min-w-0"
  }, /*#__PURE__*/React.createElement(StatusDot, {
    color: list.length ? C.neg : C.muted
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 13.5,
      fontWeight: 600
    }
  }, "Liabilities")), /*#__PURE__*/React.createElement("button", {
    onClick: startAdd,
    disabled: busy,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 flex-shrink-0",
    style: {
      background: C.panel2,
      color: C.text,
      fontSize: 12,
      fontWeight: 700,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "link",
    size: 12
  }), "Add")), /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5",
    style: {
      color: C.sub,
      fontSize: 11.5
    }
  }, list.length ? `${cr(total)} owed · ${list.length} entr${list.length !== 1 ? "ies" : "y"}` : "No debts tracked — add a loan or credit card to see true net worth"), list.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2"
  }, list.map(e => /*#__PURE__*/React.createElement("div", {
    key: e.id,
    className: "flex items-center justify-between gap-2 rounded-xl px-3 py-2",
    style: {
      background: C.panel2
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 12.5,
      fontWeight: 600
    }
  }, e.name), /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.muted,
      fontSize: 10.5
    }
  }, [e.type, e.rate != null ? `${e.rate}% p.a.` : null, e.note].filter(Boolean).join(" · "))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5 flex-shrink-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      color: C.neg,
      fontSize: 12,
      fontWeight: 600
    }
  }, cr(e.amount)), /*#__PURE__*/React.createElement("button", {
    onClick: () => startEdit(e),
    disabled: busy,
    className: "rounded-lg p-1.5",
    style: {
      background: C.panelSolid,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 12,
    color: C.sub
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => remove(e.id),
    disabled: busy,
    className: "rounded-lg p-1.5",
    style: {
      background: C.panelSolid,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    size: 12,
    color: C.neg
  })))))), editing && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 rounded-xl p-3 space-y-2",
    style: {
      background: C.panel2,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: "Name (e.g. Home loan — HDFC)",
    value: form.name,
    onChange: e => setForm({
      ...form,
      name: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: "Outstanding amount (₹)",
    type: "number",
    value: form.amount,
    onChange: e => setForm({
      ...form,
      amount: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Interest rate % (optional)",
    type: "number",
    value: form.rate,
    onChange: e => setForm({
      ...form,
      rate: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  })), /*#__PURE__*/React.createElement("input", {
    placeholder: "Type (optional, e.g. Home loan / Credit card)",
    value: form.type,
    onChange: e => setForm({
      ...form,
      type: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Note (optional)",
    value: form.note,
    onChange: e => setForm({
      ...form,
      note: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), error && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.neg,
      fontSize: 11.5
    }
  }, error), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditing(null),
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.panelSolid,
      color: C.sub,
      fontSize: 12,
      fontWeight: 600,
      border: C.border
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: submit,
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700
    }
  }, busy ? "Saving…" : "Save"))));
}

/* ─── Overview ─── */
function Overview({
  total,
  allHoldings,
  a,
  proj,
  go,
  netWorth,
  liabilitiesTotal,
  history
}) {
  const nw = netWorth != null ? netWorth : total.current;
  const frac = proj.todayFI ? Math.min(1, nw / proj.todayFI) : 0;
  const gainPct = total.invested ? total.pnl / total.invested * 100 : 0;
  const byClass = useMemo(() => {
    const m = {};
    for (const h of allHoldings) {
      const g = classifyHolding(h);
      if (!m[g.key]) m[g.key] = {
        ...g,
        current: 0,
        invested: 0,
        pnl: 0
      };
      m[g.key].current += h.current || 0;
      m[g.key].invested += h.invested || 0;
      m[g.key].pnl += h.absoluteReturn || 0;
    }
    return Object.values(m).filter(x => x.current > 0).sort((a, b) => b.current - a.current);
  }, [allHoldings]);
  const totalCurrent = total.current || 1;
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-6 sm:p-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col sm:flex-row sm:items-center gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative flex items-center justify-center mx-auto sm:mx-0",
    style: {
      width: 152,
      height: 152,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Ring, {
    frac: frac
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.text,
      fontSize: 26,
      fontWeight: 700,
      lineHeight: 1
    }
  }, Math.round(frac * 100), "%"), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "to FI"))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0 text-center sm:text-left"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, liabilitiesTotal > 0 ? "Net worth" : "Total net worth"), /*#__PURE__*/React.createElement("div", {
    className: "mt-1 font-mono",
    style: {
      color: C.text,
      fontSize: 38,
      fontWeight: 700,
      letterSpacing: "-0.02em",
      lineHeight: 1.1
    }
  }, nw ? cr(nw) : "—"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex flex-wrap justify-center sm:justify-start gap-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Invested"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.text,
      fontSize: 15,
      fontWeight: 600
    }
  }, total.invested ? cr(total.invested) : "—")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Abs. gain"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: total.pnl >= 0 ? C.pos : C.neg,
      fontSize: 15,
      fontWeight: 600
    }
  }, total.pnl ? cr(total.pnl) : "—", " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12
    }
  }, "(", pct(gainPct), ")"))), total.dividends > 0 && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Dividends"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.pos,
      fontSize: 15,
      fontWeight: 600
    }
  }, cr(total.dividends))), liabilitiesTotal > 0 && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Liabilities"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.neg,
      fontSize: 15,
      fontWeight: 600
    }
  }, "-", cr(liabilitiesTotal)))), go && /*#__PURE__*/React.createElement("button", {
    onClick: () => go("trajectory"),
    className: "mt-4 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2",
    style: {
      background: C.go,
      color: C.btnText,
      fontWeight: 700,
      fontSize: 12.5,
      boxShadow: "0 0 20px rgba(0,229,168,0.4)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "rocket",
    size: 14
  }), " Trajectory ", proj.fiYear != null && /*#__PURE__*/React.createElement("span", {
    style: {
      opacity: 0.85
    }
  }, "· FI at age ", a.currentAge + proj.fiYear), " ", /*#__PURE__*/React.createElement(Icon, {
    name: "chevron",
    size: 14
  }))))), byClass.length > 0 && /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "By asset class"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2.5"
  }, byClass.map(g => {
    const w = g.current / totalCurrent * 100;
    const gp = g.invested ? g.pnl / g.invested * 100 : 0;
    return /*#__PURE__*/React.createElement("div", {
      key: g.key
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between mb-1 gap-2",
      style: {
        fontSize: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 min-w-0"
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 8,
        height: 8,
        borderRadius: 2,
        background: g.color,
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "truncate",
      style: {
        color: C.text,
        fontWeight: 600
      }
    }, g.label), /*#__PURE__*/React.createElement("span", {
      className: "flex-shrink-0",
      style: {
        color: C.muted
      }
    }, w.toFixed(1), "%")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3 font-mono flex-shrink-0"
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.text
      }
    }, cr(g.current)), /*#__PURE__*/React.createElement("span", {
      style: {
        color: gp >= 0 ? C.pos : C.neg,
        minWidth: 52,
        textAlign: "right"
      }
    }, pct(gp)))), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 5,
        borderRadius: 99,
        background: "rgba(255,255,255,0.07)",
        overflow: "hidden"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: "100%",
        width: `${w}%`,
        background: g.color,
        borderRadius: 99,
        transition: "width 0.8s ease",
        boxShadow: `0 0 8px ${g.color}`
      }
    })));
  }))), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Net worth over time"), history && history.length >= 2 ? /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      height: 200
    },
    className: "mt-3"
  }, /*#__PURE__*/React.createElement(ResponsiveContainer, null, /*#__PURE__*/React.createElement(LineChart, {
    data: history
  }, /*#__PURE__*/React.createElement(CartesianGrid, {
    stroke: C.line,
    vertical: false
  }), /*#__PURE__*/React.createElement(XAxis, {
    dataKey: "date",
    stroke: C.muted,
    fontSize: 10.5,
    tickFormatter: d => new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short"
    })
  }), /*#__PURE__*/React.createElement(YAxis, {
    stroke: C.muted,
    fontSize: 10.5,
    tickFormatter: cr,
    width: 64
  }), /*#__PURE__*/React.createElement(Tooltip, {
    content: /*#__PURE__*/React.createElement(ChartTip, {
      fmt: cr
    })
  }), /*#__PURE__*/React.createElement(Line, {
    type: "monotone",
    dataKey: "current",
    name: "Net worth",
    stroke: C.go,
    strokeWidth: 2.5,
    dot: false,
    isAnimationActive: false
  })))) : /*#__PURE__*/React.createElement("div", {
    className: "mt-2",
    style: {
      color: C.muted,
      fontSize: 12.5
    }
  }, "One snapshot is saved automatically each day you open this dashboard — come back tomorrow to start seeing a trend.")));
}

/* ─── Business funds (FCNR deposits) — tracked, but outside every total ─── */
function BusinessFundsPanel({
  holdings
}) {
  if (!holdings.length) return null;
  const total = holdings.reduce((s, h) => s + (h.current || 0), 0);
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-3"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Business funds"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.text,
      fontSize: 15,
      fontWeight: 700
    }
  }, cr(total))), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11.5,
      marginTop: 4
    }
  }, "FCNR deposits set aside for the business. Not counted in net worth, retirement or allocation."), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2"
  }, holdings.map((h, i) => /*#__PURE__*/React.createElement("div", {
    key: h.id || i,
    className: "flex items-start justify-between gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 12.5,
      fontWeight: 600
    }
  }, h.symbol), h.note && /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, h.note)), /*#__PURE__*/React.createElement("div", {
    className: "font-mono flex-shrink-0",
    style: {
      color: C.text,
      fontSize: 12.5
    }
  }, h.current ? cr(h.current) : "—")))));
}

/* ─── Holdings ─── */
function HoldingGroup({
  group,
  holdings
}) {
  const [open, setOpen] = useState(true);
  const total = holdings.reduce((s, h) => ({
    invested: s.invested + (h.invested || 0),
    current: s.current + (h.current || 0),
    pnl: s.pnl + (h.absoluteReturn || 0)
  }), {
    invested: 0,
    current: 0,
    pnl: 0
  });
  const gPct = total.invested ? total.pnl / total.invested * 100 : 0;
  return /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl overflow-hidden",
    style: {
      border: C.border,
      background: C.panelSolid
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setOpen(o => !o),
    className: "w-full flex items-center justify-between gap-2 px-4 py-3.5",
    style: {
      background: C.panel2,
      borderBottom: open ? C.border : "none"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2.5 min-w-0"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 2,
      background: group.color,
      flexShrink: 0,
      boxShadow: `0 0 6px ${group.color}`
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontWeight: 700,
      fontSize: 13
    }
  }, group.label), /*#__PURE__*/React.createElement("span", {
    className: "flex-shrink-0",
    style: {
      color: C.muted,
      fontSize: 12
    }
  }, holdings.length)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 font-mono flex-shrink-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.text,
      fontSize: 13,
      fontWeight: 600
    }
  }, cr(total.current)), /*#__PURE__*/React.createElement("div", {
    style: {
      color: gPct >= 0 ? C.pos : C.neg,
      fontSize: 11
    }
  }, pct(gPct))), /*#__PURE__*/React.createElement(Icon, {
    name: "chevron",
    size: 14,
    color: C.muted,
    style: {
      transform: open ? "rotate(90deg)" : "rotate(0deg)",
      transition: "transform 0.2s",
      flexShrink: 0
    }
  }))), open && /*#__PURE__*/React.createElement("div", null, holdings.map((h, i) => /*#__PURE__*/React.createElement(HoldingRow, {
    key: i,
    h: h,
    last: i === holdings.length - 1
  }))));
}
function HoldingRow({
  h,
  last
}) {
  const [exp, setExp] = useState(false);
  const up = (h.absoluteReturn || 0) >= 0;
  const tone = up ? C.pos : C.neg;
  const retPct = h.absoluteReturnPct;
  const metaBits = [h.broker, h.exchange, h.assetType && h.assetType !== h.exchange ? h.assetType : null].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  const unitsBit = h.quantity != null && h.unitPrice != null ? `${h.quantity % 1 === 0 ? h.quantity.toFixed(0) : h.quantity.toFixed(4)} × ${inr(h.unitPrice)}` : null;
  const investedBit = h.invested ? `Inv. ${cr(h.invested)}` : null;
  const subtitle = [...metaBits, unitsBit || investedBit].filter(Boolean).join(" · ");
  const hasExtra = h.xirr != null || h.cagr != null || h.dividendEarned > 0 || unitsBit && h.invested;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      borderBottom: last && !exp ? "none" : C.border
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => hasExtra && setExp(o => !o),
    className: "w-full flex items-start justify-between gap-3 px-4 py-3 text-left",
    style: {
      cursor: hasExtra ? "pointer" : "default"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0 flex-1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 13,
      fontWeight: 600
    }
  }, h.symbol), subtitle && /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.muted,
      fontSize: 11,
      marginTop: 2
    }
  }, subtitle)), /*#__PURE__*/React.createElement("div", {
    className: "text-right flex-shrink-0",
    style: {
      minWidth: 78
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.text,
      fontSize: 13,
      fontWeight: 700
    }
  }, h.current ? cr(h.current) : "—"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-end gap-1 font-mono",
    style: {
      color: tone,
      fontSize: 11
    }
  }, /*#__PURE__*/React.createElement("span", null, retPct != null ? pct(retPct) : "—")))), exp && hasExtra && /*#__PURE__*/React.createElement("div", {
    className: "px-4 pb-3 flex flex-wrap gap-x-6 gap-y-2",
    style: {
      background: "rgba(255,255,255,0.02)",
      borderTop: C.border
    }
  }, unitsBit && h.invested && /*#__PURE__*/React.createElement("div", {
    className: "pt-2"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "Invested"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.sub,
      fontSize: 12,
      fontWeight: 600
    }
  }, cr(h.invested))), h.xirr != null && /*#__PURE__*/React.createElement("div", {
    className: "pt-2"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "XIRR"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: h.xirr >= 0 ? C.pos : C.neg,
      fontSize: 12,
      fontWeight: 600
    }
  }, pct(h.xirr))), h.cagr != null && /*#__PURE__*/React.createElement("div", {
    className: "pt-2"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "CAGR"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: h.cagr >= 0 ? C.pos : C.neg,
      fontSize: 12,
      fontWeight: 600
    }
  }, pct(h.cagr))), h.dividendEarned > 0 && /*#__PURE__*/React.createElement("div", {
    className: "pt-2"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "Dividends"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.pos,
      fontSize: 12,
      fontWeight: 600
    }
  }, cr(h.dividendEarned))), h.absoluteReturn != null && /*#__PURE__*/React.createElement("div", {
    className: "pt-2"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "Gain"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: tone,
      fontSize: 12,
      fontWeight: 600
    }
  }, h.absoluteReturn >= 0 ? "+" : "", cr(h.absoluteReturn)))));
}
function Holdings({
  allHoldings,
  refreshedAt
}) {
  if (!allHoldings.length) return /*#__PURE__*/React.createElement(Panel, {
    className: "p-10 text-center"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "wallet",
    size: 28,
    color: C.muted,
    style: {
      margin: "0 auto 12px"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.sub,
      fontSize: 13.5
    }
  }, "No holdings loaded yet. Connect a broker above, finish the login, then hit Load."));
  const groups = useMemo(() => {
    const map = {};
    for (const h of allHoldings) {
      const g = classifyHolding(h);
      if (!map[g.key]) map[g.key] = {
        ...g,
        holdings: []
      };
      map[g.key].holdings.push(h);
    }
    // Multiple EPF entries (e.g. one pair per employer) are collapsed into a
    // single combined row — the per-employer breakdown isn't useful here.
    for (const g of Object.values(map)) {
      const epfs = g.holdings.filter(h => h.assetType === "EPF");
      if (epfs.length > 1) {
        const merged = mergeHoldings(epfs, "EPF");
        g.holdings = [...g.holdings.filter(h => h.assetType !== "EPF"), merged];
      }
    }
    return Object.values(map).sort((a, b) => {
      const sa = a.holdings.reduce((s, h) => s + (h.current || 0), 0);
      const sb = b.holdings.reduce((s, h) => s + (h.current || 0), 0);
      return sb - sa;
    });
  }, [allHoldings]);
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, refreshedAt && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 12
    }
  }, "Data as of ", timeAgo(refreshedAt), " · values from broker MCP"), groups.map(g => /*#__PURE__*/React.createElement(HoldingGroup, {
    key: g.key,
    group: g,
    holdings: g.holdings
  })));
}

/* ─── Allocation ─── */
function Allocation({
  allHoldings
}) {
  const [view, setView] = useState("class");
  if (!allHoldings.length) return /*#__PURE__*/React.createElement(Panel, {
    className: "p-10 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.sub,
      fontSize: 13.5
    }
  }, "Load holdings to see allocation."));
  const byClass = useMemo(() => {
    const m = {};
    for (const h of allHoldings) {
      const g = classifyHolding(h);
      if (!m[g.key]) m[g.key] = {
        name: g.label,
        value: 0,
        color: g.color
      };
      m[g.key].value += h.current || 0;
    }
    return Object.values(m).filter(x => x.value > 0).sort((a, b) => b.value - a.value);
  }, [allHoldings]);
  const byHolding = useMemo(() => {
    const sorted = [...allHoldings].filter(h => h.current > 0).sort((a, b) => b.current - a.current);
    const top = sorted.slice(0, 9).map((h, i) => ({
      name: h.symbol,
      value: h.current,
      color: PIE[i % PIE.length]
    }));
    const rest = sorted.slice(9).reduce((s, h) => s + h.current, 0);
    if (rest > 0) top.push({
      name: "Other",
      value: rest,
      color: "#8492A8"
    });
    return top;
  }, [allHoldings]);
  const data = view === "class" ? byClass : byHolding;
  const total = data.reduce((s, x) => s + x.value, 0);
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, [["class", "By asset class"], ["holding", "By holding"]].map(([v, l]) => /*#__PURE__*/React.createElement("button", {
    key: v,
    onClick: () => setView(v),
    className: "rounded-xl px-3 py-1.5",
    style: {
      fontSize: 12.5,
      fontWeight: 600,
      background: view === v ? C.go : C.panel2,
      color: view === v ? C.btnText : C.sub,
      border: C.border
    }
  }, l))), /*#__PURE__*/React.createElement("div", {
    className: "grid md:grid-cols-2 gap-4"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      height: 280
    }
  }, /*#__PURE__*/React.createElement(ResponsiveContainer, null, /*#__PURE__*/React.createElement(PieChart, null, /*#__PURE__*/React.createElement(Pie, {
    data: data,
    dataKey: "value",
    nameKey: "name",
    innerRadius: 68,
    outerRadius: 110,
    paddingAngle: 2,
    stroke: "none",
    isAnimationActive: false
  }, data.map((x, i) => /*#__PURE__*/React.createElement(Cell, {
    key: i,
    fill: x.color
  }))), /*#__PURE__*/React.createElement(Tooltip, {
    content: /*#__PURE__*/React.createElement(ChartTip, {
      fmt: cr
    })
  }))))), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, view === "class" ? "Asset class" : "Holdings", " breakdown"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2.5"
  }, data.map(x => {
    const w = x.value / total * 100;
    return /*#__PURE__*/React.createElement("div", {
      key: x.name
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 mb-1"
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 8,
        height: 8,
        borderRadius: 2,
        background: x.color,
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "flex-1 truncate",
      style: {
        color: C.sub,
        fontSize: 12.5
      }
    }, x.name), /*#__PURE__*/React.createElement("span", {
      className: "font-mono",
      style: {
        color: C.text,
        fontSize: 12.5,
        fontWeight: 600
      }
    }, cr(x.value)), /*#__PURE__*/React.createElement("span", {
      className: "font-mono",
      style: {
        color: C.muted,
        fontSize: 11,
        minWidth: 40,
        textAlign: "right"
      }
    }, w.toFixed(1), "%")), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 4,
        borderRadius: 99,
        background: "rgba(255,255,255,0.07)"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: "100%",
        width: `${w}%`,
        background: x.color,
        borderRadius: 99,
        transition: "width 0.6s ease"
      }
    })));
  })))));
}

/* ─── Health check — the analysis an advisor would run, not just the pulled data ─── */
const LIQUID_RE = /liquid|arbitrage|overnight|savings account/i;
const DIRECT_RE = /\bdirect\b/i;
const HOLDING_FLAG_PCT = 15; // any single holding above this % of net worth gets flagged
const CLASS_FLAG_PCT = 45; // any asset class above this % gets flagged
const REGULAR_DRAG_PCT = 0.75; // assumed extra annual expense-ratio cost of a Regular-plan MF vs Direct

function HealthStat({
  label,
  value,
  tone,
  sub
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, label), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: tone || C.text,
      fontSize: 20,
      fontWeight: 700,
      lineHeight: 1.2
    }
  }, value), sub && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11,
      marginTop: 2
    }
  }, sub));
}
function FlagRow({
  name,
  pct,
  value
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-3 rounded-xl px-3 py-2",
    style: {
      background: C.panel2
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 12.5,
      fontWeight: 600
    }
  }, name), /*#__PURE__*/React.createElement("span", {
    className: "font-mono flex-shrink-0",
    style: {
      color: C.amber,
      fontSize: 12,
      fontWeight: 600
    }
  }, pct.toFixed(1), "% · ", cr(value)));
}
function OkRow({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 rounded-xl px-3 py-2.5",
    style: {
      background: C.goSoft
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "up",
    size: 13,
    color: C.go
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.text,
      fontSize: 12.5
    }
  }, children));
}
function BenchmarkPanel({
  gainPct
}) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.benchmarks().then(setData).catch(() => setFailed(true));
  }, []);
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Benchmark (1-year trailing)"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex flex-wrap gap-x-8 gap-y-4"
  }, /*#__PURE__*/React.createElement(HealthStat, {
    label: "Your portfolio (absolute)",
    value: gainPct != null ? pct(gainPct) : "—",
    tone: gainPct >= 0 ? C.pos : C.neg
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "Nifty 50",
    value: data?.nifty50 ? pct(data.nifty50.returnPct) : failed ? "—" : "…",
    tone: data?.nifty50?.returnPct >= 0 ? C.pos : C.neg
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "S&P 500",
    value: data?.sp500 ? pct(data.sp500.returnPct) : failed ? "—" : "…",
    tone: data?.sp500?.returnPct >= 0 ? C.pos : C.neg
  })), /*#__PURE__*/React.createElement("div", {
    className: "mt-3",
    style: {
      color: C.muted,
      fontSize: 11,
      lineHeight: 1.5
    }
  }, "Indices are trailing 1-year from today. Your portfolio figure is absolute return since broker-reported cost basis, which spans a different window per holding — directionally useful, not a precise apples-to-apples comparison."));
}
function TargetAllocationPanel({
  allHoldings,
  netWorth,
  targetAllocation,
  user,
  onRefresh
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const byClass = useMemo(() => {
    const m = {};
    for (const h of allHoldings) {
      const g = classifyHolding(h);
      m[g.key] = m[g.key] || {
        key: g.key,
        label: g.label,
        color: g.color,
        value: 0
      };
      m[g.key].value += h.current || 0;
    }
    return Object.values(m);
  }, [allHoldings]);
  const classKeys = useMemo(() => {
    const keys = new Set(byClass.map(c => c.key));
    if (targetAllocation) Object.keys(targetAllocation).forEach(k => keys.add(k));
    return Array.from(keys);
  }, [byClass, targetAllocation]);
  function labelFor(key) {
    return byClass.find(c => c.key === key)?.label || ASSET_GROUPS.find(g => g.key === key)?.label || key;
  }
  function colorFor(key) {
    return byClass.find(c => c.key === key)?.color || ASSET_GROUPS.find(g => g.key === key)?.color || "#8492A8";
  }
  function startEdit() {
    const init = {};
    for (const key of classKeys) init[key] = targetAllocation?.[key] ?? "";
    setForm(init);
    setError(null);
    setEditing(true);
  }
  async function submit() {
    const targets = {};
    for (const [k, v] of Object.entries(form)) {
      const n = parseFloat(v);
      if (Number.isFinite(n) && n > 0) targets[k] = n;
    }
    if (Object.keys(targets).length === 0) {
      setError("Set at least one target percentage.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await api.setTargetAllocation(user, targets);
      if (!r.ok) throw new Error(r.error || "save failed");
      setEditing(false);
      await onRefresh();
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }
  const rows = useMemo(() => classKeys.map(key => {
    const value = byClass.find(c => c.key === key)?.value || 0;
    const currentPct = netWorth ? value / netWorth * 100 : 0;
    const targetPct = targetAllocation?.[key] || 0;
    const driftPct = currentPct - targetPct;
    return {
      key,
      label: labelFor(key),
      color: colorFor(key),
      value,
      currentPct,
      targetPct,
      driftPct,
      driftValue: driftPct / 100 * netWorth
    };
  }).sort((a, b) => b.currentPct - a.currentPct), [classKeys, byClass, targetAllocation, netWorth]);
  const inputStyle = {
    background: C.panelSolid,
    border: C.border,
    color: C.text,
    fontSize: 12.5,
    width: 76,
    textAlign: "right"
  };
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement(Eyebrow, {
    style: {
      margin: 0
    }
  }, "Target allocation & drift"), !editing && /*#__PURE__*/React.createElement("button", {
    onClick: startEdit,
    className: "rounded-lg px-2.5 py-1 flex-shrink-0",
    style: {
      background: C.panel2,
      color: C.sub,
      fontSize: 11,
      fontWeight: 600,
      border: C.border
    }
  }, targetAllocation ? "Edit" : "Set targets")), !editing && !targetAllocation && /*#__PURE__*/React.createElement("div", {
    className: "mt-3",
    style: {
      color: C.muted,
      fontSize: 12.5
    }
  }, "Set a target mix once (e.g. 55% equity, 30% fixed, 15% gold) to see live drift every time fresh data loads."), !editing && targetAllocation && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-3"
  }, rows.map(r => /*#__PURE__*/React.createElement("div", {
    key: r.key
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-1 gap-2",
    style: {
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 min-w-0"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 2,
      background: r.color,
      flexShrink: 0
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontWeight: 600
    }
  }, r.label)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 font-mono flex-shrink-0"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, r.currentPct.toFixed(1), "% of ", r.targetPct.toFixed(0), "%"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: Math.abs(r.driftPct) < 5 ? C.muted : r.driftPct > 0 ? C.amber : C.rajanish,
      minWidth: 96,
      textAlign: "right"
    }
  }, r.driftPct > 0 ? "+" : "", r.driftPct.toFixed(1), "% · ", cr(Math.abs(r.driftValue))))), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      height: 6,
      borderRadius: 99,
      background: "rgba(255,255,255,0.07)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      width: `${Math.min(100, r.currentPct)}%`,
      background: r.color,
      borderRadius: 99
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: -2,
      left: `${Math.min(100, r.targetPct)}%`,
      width: 2,
      height: 10,
      background: C.text,
      borderRadius: 1
    }
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10.5
    }
  }, "The thin white marker on each bar is your target — the filled bar is where you actually are.")), editing && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2"
  }, classKeys.map(key => /*#__PURE__*/React.createElement("div", {
    key: key,
    className: "flex items-center justify-between gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.sub,
      fontSize: 12.5
    }
  }, labelFor(key)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1"
  }, /*#__PURE__*/React.createElement("input", {
    type: "number",
    value: form[key] ?? "",
    onChange: e => setForm({
      ...form,
      [key]: e.target.value
    }),
    placeholder: "0",
    className: "rounded-lg px-2.5 py-1",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted,
      fontSize: 12
    }
  }, "%")))), error && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.neg,
      fontSize: 11.5
    }
  }, error), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditing(false),
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.panelSolid,
      color: C.sub,
      fontSize: 12,
      fontWeight: 600,
      border: C.border
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: submit,
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700
    }
  }, busy ? "Saving…" : "Save targets"))));
}
function Health({
  allHoldings,
  total,
  netWorth,
  liabilitiesTotal,
  annualExpensesToday,
  proj,
  targetAllocation,
  user,
  onRefresh
}) {
  if (!allHoldings.length) return /*#__PURE__*/React.createElement(Panel, {
    className: "p-10 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.sub,
      fontSize: 13.5
    }
  }, "Load holdings to run a health check."));
  const assetsTotal = total.current;
  const nw = netWorth != null ? netWorth : assetsTotal;
  const gainPct = total.invested ? total.pnl / total.invested * 100 : null;
  const concentration = useMemo(() => {
    if (!assetsTotal) return {
      holdingFlags: [],
      classFlags: []
    };
    const holdingFlags = allHoldings.filter(h => h.current && h.current / assetsTotal * 100 >= HOLDING_FLAG_PCT).map(h => ({
      name: h.symbol,
      pct: h.current / assetsTotal * 100,
      value: h.current
    })).sort((a, b) => b.pct - a.pct);
    const byClass = {};
    for (const h of allHoldings) {
      const g = classifyHolding(h);
      byClass[g.key] = byClass[g.key] || {
        name: g.label,
        value: 0
      };
      byClass[g.key].value += h.current || 0;
    }
    const classFlags = Object.values(byClass).filter(c => c.value / assetsTotal * 100 >= CLASS_FLAG_PCT).map(c => ({
      name: c.name,
      pct: c.value / assetsTotal * 100,
      value: c.value
    })).sort((a, b) => b.pct - a.pct);
    return {
      holdingFlags,
      classFlags
    };
  }, [allHoldings, assetsTotal]);
  const liquid = useMemo(() => {
    const value = allHoldings.filter(h => LIQUID_RE.test(h.symbol || "")).reduce((s, h) => s + (h.current || 0), 0);
    const monthlyExpenses = (annualExpensesToday || 0) / 12;
    const months = monthlyExpenses ? value / monthlyExpenses : null;
    return {
      value,
      monthlyExpenses,
      months
    };
  }, [allHoldings, annualExpensesToday]);
  const regularFunds = useMemo(() => {
    return allHoldings.filter(h => h.assetType === "MF" && !DIRECT_RE.test(h.symbol || "")).map(h => ({
      name: h.symbol,
      value: h.current || 0,
      drag: (h.current || 0) * (REGULAR_DRAG_PCT / 100)
    })).sort((a, b) => b.value - a.value);
  }, [allHoldings]);
  const debtRatio = assetsTotal > 0 ? (liabilitiesTotal || 0) / assetsTotal * 100 : 0;
  const emColor = liquid.months == null ? C.text : liquid.months >= 6 ? C.go : liquid.months >= 3 ? C.amber : C.neg;
  const score = useMemo(() => {
    const parts = [];
    const flagCount = concentration.holdingFlags.length + concentration.classFlags.length;
    parts.push({
      label: "Diversification",
      value: Math.max(0, 100 - flagCount * 25)
    });
    if (liquid.months != null) parts.push({
      label: "Emergency fund",
      value: Math.min(100, liquid.months / 6 * 100)
    });
    if (proj?.todayFI) parts.push({
      label: "On track for FI",
      value: Math.min(100, nw / proj.todayFI * 100)
    });
    if (assetsTotal > 0) parts.push({
      label: "Debt ratio",
      value: Math.max(0, 100 - debtRatio * 2)
    });
    parts.push({
      label: "Fund costs",
      value: Math.max(0, 100 - regularFunds.length * 20)
    });
    const overall = parts.length ? parts.reduce((s, p) => s + p.value, 0) / parts.length : 0;
    return {
      parts,
      overall
    };
  }, [concentration, liquid, proj, nw, assetsTotal, debtRatio, regularFunds]);
  const scoreColor = score.overall >= 75 ? C.go : score.overall >= 50 ? C.amber : C.neg;
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-6 sm:p-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col sm:flex-row sm:items-center gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative flex items-center justify-center mx-auto sm:mx-0",
    style: {
      width: 128,
      height: 128,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Ring, {
    frac: score.overall / 100,
    size: 128
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: scoreColor,
      fontSize: 26,
      fontWeight: 700,
      lineHeight: 1
    }
  }, Math.round(score.overall)), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10
    }
  }, "health score"))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "What it's made of"), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 space-y-1.5"
  }, score.parts.map(p => /*#__PURE__*/React.createElement("div", {
    key: p.label,
    className: "flex items-center justify-between gap-3",
    style: {
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.sub
    }
  }, p.label), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 flex-shrink-0",
    style: {
      minWidth: 120
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      height: 4,
      borderRadius: 99,
      background: "rgba(255,255,255,0.08)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      width: `${p.value}%`,
      background: p.value >= 75 ? C.go : p.value >= 50 ? C.amber : C.neg,
      borderRadius: 99
    }
  })), /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      color: C.text,
      width: 28,
      textAlign: "right"
    }
  }, Math.round(p.value))))))))), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Balance sheet"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex flex-wrap gap-x-8 gap-y-4"
  }, /*#__PURE__*/React.createElement(HealthStat, {
    label: "Assets",
    value: assetsTotal ? cr(assetsTotal) : "—"
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "Liabilities",
    value: liabilitiesTotal ? cr(liabilitiesTotal) : "₹0",
    tone: liabilitiesTotal > 0 ? C.neg : C.text
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "Net worth",
    value: nw ? cr(nw) : "—"
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "Absolute gain",
    value: gainPct != null ? pct(gainPct) : "—",
    tone: gainPct >= 0 ? C.pos : C.neg
  }), liabilitiesTotal > 0 && /*#__PURE__*/React.createElement(HealthStat, {
    label: "Debt ratio",
    value: `${debtRatio.toFixed(1)}%`,
    tone: debtRatio > 40 ? C.neg : debtRatio > 20 ? C.amber : C.go
  })), /*#__PURE__*/React.createElement("div", {
    className: "mt-3",
    style: {
      color: C.muted,
      fontSize: 11,
      lineHeight: 1.5
    }
  }, "Gain is absolute return since your brokers report cost basis — not annualized. None expose per-holding purchase dates, so a true money-weighted XIRR can't be computed honestly yet.")), /*#__PURE__*/React.createElement(BenchmarkPanel, {
    gainPct: gainPct
  }), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Diversification check"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2"
  }, concentration.holdingFlags.length === 0 && concentration.classFlags.length === 0 && /*#__PURE__*/React.createElement(OkRow, null, "No single holding above ", HOLDING_FLAG_PCT, "% or asset class above ", CLASS_FLAG_PCT, "% of net worth."), concentration.classFlags.map(c => /*#__PURE__*/React.createElement(FlagRow, {
    key: "c:" + c.name,
    ...c
  })), concentration.holdingFlags.map(h => /*#__PURE__*/React.createElement(FlagRow, {
    key: "h:" + h.name,
    ...h
  }))), (concentration.holdingFlags.length > 0 || concentration.classFlags.length > 0) && /*#__PURE__*/React.createElement("div", {
    className: "mt-3",
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Flagged: asset classes above ", CLASS_FLAG_PCT, "% or single holdings above ", HOLDING_FLAG_PCT, "% of net worth.")), /*#__PURE__*/React.createElement(TargetAllocationPanel, {
    allHoldings: allHoldings,
    netWorth: assetsTotal,
    targetAllocation: targetAllocation,
    user: user,
    onRefresh: onRefresh
  }), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Emergency fund"), annualExpensesToday ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex flex-wrap gap-x-8 gap-y-4"
  }, /*#__PURE__*/React.createElement(HealthStat, {
    label: "Liquid holdings",
    value: cr(liquid.value)
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "Monthly expenses",
    value: cr(liquid.monthlyExpenses)
  }), /*#__PURE__*/React.createElement(HealthStat, {
    label: "Coverage",
    value: liquid.months != null ? `${liquid.months.toFixed(1)} mo` : "—",
    tone: emColor
  })), /*#__PURE__*/React.createElement("div", {
    className: "mt-3",
    style: {
      height: 5,
      borderRadius: 99,
      background: "rgba(255,255,255,0.07)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      width: `${Math.min(100, (liquid.months || 0) / 6 * 100)}%`,
      background: emColor,
      borderRadius: 99,
      transition: "width 0.8s ease"
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "mt-2",
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Target 3–6 months. Counted from holdings whose name matches liquid/arbitrage/overnight funds — a heuristic, not a real cash-flag from your broker.")) : /*#__PURE__*/React.createElement("div", {
    className: "mt-2",
    style: {
      color: C.muted,
      fontSize: 12.5
    }
  }, "Set \"Annual expenses today\" on the Trajectory tab to see coverage here — it reuses the same number.")), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Fund cost check"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-2"
  }, regularFunds.length === 0 && /*#__PURE__*/React.createElement(OkRow, null, "Every mutual fund holding looks like a Direct plan — no expense-ratio drag detected."), regularFunds.map(f => /*#__PURE__*/React.createElement("div", {
    key: f.name,
    className: "flex items-center justify-between gap-3 rounded-xl px-3 py-2",
    style: {
      background: C.panel2
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 12.5,
      fontWeight: 600
    }
  }, f.name), /*#__PURE__*/React.createElement("span", {
    className: "font-mono flex-shrink-0",
    style: {
      color: C.amber,
      fontSize: 12,
      fontWeight: 600
    }
  }, "~", cr(f.drag), "/yr")))), regularFunds.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mt-3",
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "Flagged by name (no \"Direct\" in the fund name). Estimated drag assumes a ", REGULAR_DRAG_PCT, "% higher expense ratio than the Direct plan, compounding yearly.")));
}

/* ─── Trajectory ─── */
function Trajectory({
  a,
  setA,
  proj
}) {
  const fields = [["currentAge", "Current age", 1, 18, 70], ["currentCorpus", "Current corpus (₹)", 10000, 0, 100000000], ["monthlyInvestment", "Monthly investment (₹)", 1000, 0, 1000000], ["annualStepUp", "Annual step-up (%)", 1, 0, 25], ["expectedReturn", "Expected return (%)", 0.5, 1, 20], ["inflation", "Inflation (%)", 0.5, 0, 15], ["annualExpensesToday", "Annual expenses today (₹)", 10000, 0, 10000000], ["swr", "Safe withdrawal rate (%)", 0.1, 2, 6]];
  const fi = proj.rows.find(r => proj.fiYear != null && r.t === proj.fiYear);
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid md:grid-cols-3 gap-4"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-5 md:col-span-1"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Assumptions"), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-3"
  }, fields.map(([key, label, step, min, max]) => /*#__PURE__*/React.createElement("div", {
    key: key
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between",
    style: {
      fontSize: 11.5
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.sub
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      color: C.text
    }
  }, a[key])), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: min,
    max: max,
    step: step,
    value: a[key],
    onChange: e => setA({
      ...a,
      [key]: parseFloat(e.target.value)
    }),
    className: "w-full mt-1",
    style: {
      accentColor: C.go
    }
  }))))), /*#__PURE__*/React.createElement(Panel, {
    className: "p-5 md:col-span-2"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Corpus vs. the moving target"), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      height: 320
    },
    className: "mt-3"
  }, /*#__PURE__*/React.createElement(ResponsiveContainer, null, /*#__PURE__*/React.createElement(LineChart, {
    data: proj.rows
  }, /*#__PURE__*/React.createElement(CartesianGrid, {
    stroke: C.line,
    vertical: false
  }), /*#__PURE__*/React.createElement(XAxis, {
    dataKey: "age",
    stroke: C.muted,
    fontSize: 11
  }), /*#__PURE__*/React.createElement(YAxis, {
    stroke: C.muted,
    fontSize: 11,
    tickFormatter: cr,
    width: 72
  }), /*#__PURE__*/React.createElement(Tooltip, {
    content: /*#__PURE__*/React.createElement(ChartTip, {
      fmt: cr
    })
  }), /*#__PURE__*/React.createElement(Line, {
    type: "monotone",
    dataKey: "corpus",
    name: "Corpus",
    stroke: C.go,
    strokeWidth: 2.5,
    dot: false
  }), /*#__PURE__*/React.createElement(Line, {
    type: "monotone",
    dataKey: "fiTarget",
    name: "FI target",
    stroke: C.amber,
    strokeWidth: 2,
    strokeDasharray: "5 4",
    dot: false
  }), fi && /*#__PURE__*/React.createElement(ReferenceDot, {
    x: fi.age,
    y: fi.corpus,
    r: 5,
    fill: C.go,
    stroke: C.bg,
    strokeWidth: 2
  })))), /*#__PURE__*/React.createElement("div", {
    className: "mt-2",
    style: {
      color: C.sub,
      fontSize: 12.5
    }
  }, proj.fiYear != null ? /*#__PURE__*/React.createElement(React.Fragment, null, "Independence at ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: C.go
    }
  }, "age ", a.currentAge + proj.fiYear), " — corpus crosses the inflation-adjusted target of ", cr(fi.fiTarget), ".") : /*#__PURE__*/React.createElement(React.Fragment, null, "Not reached within 50 years on these assumptions.")))), /*#__PURE__*/React.createElement(Panel, {
    className: "p-4 flex gap-2",
    style: {
      color: C.muted,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    size: 15,
    color: C.go,
    style: {
      flexShrink: 0,
      marginTop: 1
    }
  }), /*#__PURE__*/React.createElement("span", null, "A model, not a promise. Assumes steady compounding; ignores tax, sequence-of-returns risk, and crashes.")));
}

/* ─── Goals — discrete funding targets (house, education...), separate from
   the retirement-only FIRE math in Trajectory ─── */
function goalProjection(g) {
  const monthlyRate = (g.expectedReturn || 0) / 100 / 12;
  const target = new Date(g.targetDate);
  const months = Math.max(0, Math.round((target - new Date()) / (1000 * 60 * 60 * 24 * 30.44)));
  let fv = g.currentAmount || 0;
  for (let i = 0; i < months; i++) fv = fv * (1 + monthlyRate) + (g.monthlyContribution || 0);
  const progressPct = g.targetAmount ? Math.min(100, (g.currentAmount || 0) / g.targetAmount * 100) : 0;
  return {
    months,
    projectedValue: fv,
    onTrack: fv >= g.targetAmount,
    progressPct,
    shortfall: Math.max(0, g.targetAmount - fv),
    yearsAway: (target - new Date()) / (1000 * 60 * 60 * 24 * 365.25)
  };
}
function GoalCard({
  goal,
  onEdit,
  onDelete,
  busy
}) {
  const p = goalProjection(goal);
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 14.5,
      fontWeight: 700
    }
  }, goal.name), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11.5,
      marginTop: 2
    }
  }, "Target ", cr(goal.targetAmount), " by ", new Date(goal.targetDate).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric"
  }), p.yearsAway > 0 && ` · ${p.yearsAway.toFixed(1)}y away`)), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1.5 flex-shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => onEdit(goal),
    disabled: busy,
    className: "rounded-lg p-1.5",
    style: {
      background: C.panel2,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 12,
    color: C.sub
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => onDelete(goal.id),
    disabled: busy,
    className: "rounded-lg p-1.5",
    style: {
      background: C.panel2,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    size: 12,
    color: C.neg
  })))), /*#__PURE__*/React.createElement("div", {
    className: "mt-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-1",
    style: {
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "Saved so far"), /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      color: C.text,
      fontWeight: 600
    }
  }, cr(goal.currentAmount || 0), " · ", p.progressPct.toFixed(0), "%")), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 6,
      borderRadius: 99,
      background: "rgba(255,255,255,0.07)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      width: `${p.progressPct}%`,
      background: C.rajanish,
      borderRadius: 99,
      transition: "width 0.8s ease"
    }
  }))), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5",
    style: {
      background: p.onTrack ? C.goSoft : "rgba(255,97,120,0.12)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: p.onTrack ? "up" : "alert",
    size: 14,
    color: p.onTrack ? C.go : C.neg
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.text,
      fontSize: 12,
      flex: 1
    }
  }, p.onTrack ? `On track — projected ${cr(p.projectedValue)} by target date.` : `Short by ~${cr(p.shortfall)} at this contribution rate.`)), /*#__PURE__*/React.createElement("div", {
    className: "mt-2",
    style: {
      color: C.muted,
      fontSize: 10.5
    }
  }, "Assumes ", cr(goal.monthlyContribution || 0), "/mo at ", goal.expectedReturn, "% annual return, compounded monthly."));
}
const EMPTY_GOAL_FORM = {
  name: "",
  targetAmount: "",
  targetDate: "",
  currentAmount: "",
  monthlyContribution: "",
  expectedReturn: "10",
  note: ""
};
function Goals({
  user,
  goals,
  onRefresh
}) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_GOAL_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  function startAdd() {
    setForm(EMPTY_GOAL_FORM);
    setError(null);
    setEditing("new");
  }
  function startEdit(g) {
    setForm({
      name: g.name,
      targetAmount: g.targetAmount,
      targetDate: g.targetDate,
      currentAmount: g.currentAmount || "",
      monthlyContribution: g.monthlyContribution || "",
      expectedReturn: g.expectedReturn ?? 10,
      note: g.note || ""
    });
    setError(null);
    setEditing(g.id);
  }
  async function submit() {
    if (!form.name || !form.targetAmount || !form.targetDate) {
      setError("Name, target amount, and target date are required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = editing === "new" ? await api.addGoal(user, form) : await api.editGoal(user, editing, form);
      if (!r.ok) throw new Error(r.error || "save failed");
      setEditing(null);
      await onRefresh();
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id) {
    setBusy(true);
    try {
      await api.deleteGoal(user, id);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }
  const inputStyle = {
    background: C.panelSolid,
    border: C.border,
    color: C.text,
    fontSize: 12.5,
    width: "100%"
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-4 flex items-center justify-between gap-3 flex-wrap"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.sub,
      fontSize: 12.5
    }
  }, "Separate from Trajectory's retirement-only FIRE math — track a house, education, or any other funding target here."), /*#__PURE__*/React.createElement("button", {
    onClick: startAdd,
    className: "rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 flex-shrink-0",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700,
      boxShadow: "0 0 16px rgba(0,229,168,0.35)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "link",
    size: 12
  }), "Add goal")), editing && /*#__PURE__*/React.createElement(Panel, {
    className: "p-5 space-y-2"
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: "Goal name (e.g. House down payment)",
    value: form.name,
    onChange: e => setForm({
      ...form,
      name: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: "Target amount (₹)",
    type: "number",
    value: form.targetAmount,
    onChange: e => setForm({
      ...form,
      targetAmount: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Target date",
    type: "date",
    value: form.targetDate,
    onChange: e => setForm({
      ...form,
      targetDate: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Saved so far (₹)",
    type: "number",
    value: form.currentAmount,
    onChange: e => setForm({
      ...form,
      currentAmount: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Monthly contribution (₹)",
    type: "number",
    value: form.monthlyContribution,
    onChange: e => setForm({
      ...form,
      monthlyContribution: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  })), /*#__PURE__*/React.createElement("input", {
    placeholder: "Expected annual return % (default 10)",
    type: "number",
    value: form.expectedReturn,
    onChange: e => setForm({
      ...form,
      expectedReturn: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Note (optional)",
    value: form.note,
    onChange: e => setForm({
      ...form,
      note: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), error && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.neg,
      fontSize: 11.5
    }
  }, error), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditing(null),
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.panelSolid,
      color: C.sub,
      fontSize: 12,
      fontWeight: 600,
      border: C.border
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: submit,
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700
    }
  }, busy ? "Saving…" : "Save"))), goals.length === 0 && !editing && /*#__PURE__*/React.createElement(Panel, {
    className: "p-10 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.sub,
      fontSize: 13.5
    }
  }, "No goals yet — add one to see if you're on track.")), goals.map(g => /*#__PURE__*/React.createElement(GoalCard, {
    key: g.id,
    goal: g,
    onEdit: startEdit,
    onDelete: remove,
    busy: busy
  })));
}

/* ─── Data Room ─── */
function DataRoom({
  user,
  brokers,
  onCall
}) {
  const [open, setOpen] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  async function run(b, name) {
    setBusy(true);
    setOpen(b + ":" + name);
    setResult(null);
    const r = await onCall(user, b, name);
    setResult(r);
    setBusy(false);
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-4 flex gap-2",
    style: {
      borderColor: "rgba(255,182,72,0.3)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    size: 15,
    color: C.amber,
    style: {
      flexShrink: 0,
      marginTop: 1
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.sub,
      fontSize: 12.5,
      lineHeight: 1.6
    }
  }, "Raw view of each broker's MCP tools. Call any tool to inspect the real field names.")), BROKERS.map(([k, label]) => {
    const tools = brokers[k]?.tools || [];
    return /*#__PURE__*/React.createElement(Panel, {
      key: k,
      className: "p-5"
    }, /*#__PURE__*/React.createElement(Eyebrow, null, label, " · tools"), !brokers[k]?.connected ? /*#__PURE__*/React.createElement("div", {
      className: "mt-2",
      style: {
        color: C.muted,
        fontSize: 12.5
      }
    }, "Connect this broker to list its tools.") : /*#__PURE__*/React.createElement("div", {
      className: "mt-3 flex flex-wrap gap-2"
    }, tools.length ? tools.map(t => /*#__PURE__*/React.createElement("button", {
      key: t,
      onClick: () => run(k, t),
      className: "rounded-xl px-3 py-1.5",
      style: {
        background: C.panel2,
        color: C.text,
        fontSize: 12,
        fontWeight: 600,
        border: C.border
      }
    }, t)) : /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted,
        fontSize: 12.5
      }
    }, "No tools reported.")));
  }), open && /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement(Eyebrow, null, "Result · ", open), /*#__PURE__*/React.createElement("pre", {
    className: "mt-3 rounded-xl p-3 overflow-auto",
    style: {
      background: "#0A0B10",
      color: C.text,
      fontSize: 12,
      maxHeight: 400
    }
  }, busy ? "Calling…" : JSON.stringify(result?.json ?? result?.text ?? result, null, 2))));
}

/* ─── Family Dashboard ─── */
/* ─── Family goal — one target spanning both profiles. "Current" is the live
   combined value of an asset group (e.g. mutual funds), not a typed-in number. ─── */
function FamilyGoalCard({
  goal,
  perUser,
  onRefresh
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // A goal can be scoped to one profile (goal.user) and can track either an
  // asset group (goal.track) or one exact asset type (goal.assetType, e.g. US_401K).
  const matches = h => goal.assetType ? h.assetType === goal.assetType : classifyHolding(h).key === goal.track;
  const shares = perUser.filter(u => !goal.user || u.uid === goal.user).map(u => ({
    uid: u.uid,
    name: u.name,
    value: u.holdings.filter(matches).reduce((s, h) => s + (h.current || 0), 0)
  }));
  const current = shares.reduce((s, x) => s + x.value, 0);
  const groupLabel = goal.trackLabel || (ASSET_GROUPS.find(g => g.key === goal.track) || {}).label || "assets";
  const todayLabel = goal.user ? `${groupLabel} today` : `Combined ${groupLabel.toLowerCase()} today`;
  const p = goalProjection({
    ...goal,
    currentAmount: current
  });
  const r = (goal.expectedReturn || 0) / 100 / 12;
  const growth = Math.pow(1 + r, p.months);
  // Monthly amount that closes the gap from today's value, with contributions at each month-end.
  const needed = p.months <= 0 ? Math.max(0, goal.targetAmount - current) : r === 0 ? Math.max(0, (goal.targetAmount - current) / p.months) : Math.max(0, (goal.targetAmount - current * growth) * r / (growth - 1));
  const hasContribution = (goal.monthlyContribution || 0) > 0;
  function startEdit() {
    setForm({
      targetAmount: goal.targetAmount,
      targetDate: goal.targetDate,
      monthlyContribution: goal.monthlyContribution || "",
      expectedReturn: goal.expectedReturn ?? 10
    });
    setError(null);
    setEditing(true);
  }
  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.editFamilyGoal(goal.id, form);
      if (!res.ok) throw new Error(res.error || "save failed");
      setEditing(false);
      await onRefresh();
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }
  const inputStyle = {
    background: C.panelSolid,
    border: C.border,
    color: C.text,
    fontSize: 12.5,
    width: "100%"
  };
  return /*#__PURE__*/React.createElement(Panel, {
    className: "p-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "heart",
    size: 14,
    color: C.go
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate",
    style: {
      color: C.text,
      fontSize: 14.5,
      fontWeight: 700
    }
  }, goal.name)), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11.5,
      marginTop: 2
    }
  }, "Target ", cr(goal.targetAmount), " by ", new Date(goal.targetDate).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric"
  }), p.yearsAway > 0 && ` · ${p.yearsAway.toFixed(1)}y away`)), /*#__PURE__*/React.createElement("button", {
    onClick: startEdit,
    disabled: busy,
    className: "rounded-lg p-1.5 flex-shrink-0",
    style: {
      background: C.panel2,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 12,
    color: C.sub
  }))), /*#__PURE__*/React.createElement("div", {
    className: "mt-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-1",
    style: {
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, todayLabel), /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      color: C.text,
      fontWeight: 600
    }
  }, cr(current), " · ", p.progressPct.toFixed(0), "%")), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 6,
      borderRadius: 99,
      background: "rgba(255,255,255,0.07)",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      width: `${p.progressPct}%`,
      background: C.go,
      borderRadius: 99,
      transition: "width 0.8s ease"
    }
  })), shares.length > 1 && /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5 flex gap-3 flex-wrap",
    style: {
      fontSize: 11,
      color: C.muted
    }
  }, shares.map(x => /*#__PURE__*/React.createElement("span", {
    key: x.uid
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C[x.uid] || C.go
    }
  }, "●"), " ", x.name, " ", /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      color: C.sub
    }
  }, cr(x.value)))))), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 rounded-xl px-3 py-2.5 space-y-1",
    style: {
      background: C.panel2
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.text,
      fontSize: 12
    }
  }, "Needs about ", /*#__PURE__*/React.createElement("span", {
    className: "font-mono",
    style: {
      fontWeight: 700
    }
  }, cr(needed)), "/mo of new investing at ", goal.expectedReturn, "% to reach the target."), hasContribution && /*#__PURE__*/React.createElement("div", {
    style: {
      color: p.onTrack ? C.go : C.neg,
      fontSize: 12
    }
  }, p.onTrack ? `At ${cr(goal.monthlyContribution)}/mo you're on track — projected ${cr(p.projectedValue)}.` : `At ${cr(goal.monthlyContribution)}/mo you'd reach ~${cr(p.projectedValue)}, short by ${cr(p.shortfall)}.`), !hasContribution && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11.5
    }
  }, "With no new money, today's holdings alone grow to ~", cr(p.projectedValue), ". Set your ", goal.user ? "monthly" : "combined monthly", " amount (pencil icon) to see if you're on track.")), editing && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 rounded-xl p-3 space-y-2",
    style: {
      background: C.panel2,
      border: C.border
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    placeholder: "Target amount (₹)",
    type: "number",
    value: form.targetAmount,
    onChange: e => setForm({
      ...form,
      targetAmount: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Target date",
    type: "date",
    value: form.targetDate,
    onChange: e => setForm({
      ...form,
      targetDate: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: goal.user ? "Monthly investing (₹)" : "Combined monthly investing (₹)",
    type: "number",
    value: form.monthlyContribution,
    onChange: e => setForm({
      ...form,
      monthlyContribution: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Expected return % p.a.",
    type: "number",
    value: form.expectedReturn,
    onChange: e => setForm({
      ...form,
      expectedReturn: e.target.value
    }),
    className: "rounded-lg px-2.5 py-1.5",
    style: inputStyle
  })), error && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.neg,
      fontSize: 11.5
    }
  }, error), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-end"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditing(false),
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.panelSolid,
      color: C.sub,
      fontSize: 12,
      fontWeight: 600,
      border: C.border
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: save,
    disabled: busy,
    className: "rounded-lg px-3 py-1.5",
    style: {
      background: C.go,
      color: C.btnText,
      fontSize: 12,
      fontWeight: 700
    }
  }, busy ? "Saving…" : "Save"))));
}
function FamilyDashboard({
  usersState,
  familyGoals,
  onRefresh
}) {
  const [tab, setTab] = useState("overview");
  const perUser = useMemo(() => {
    return USERS.map(([uid, name]) => {
      const all = Object.values(usersState[uid]?.brokers || {}).flatMap(b => b?.holdings || []);
      const holdings = all.filter(h => !isBusinessFund(h));
      const businessFunds = all.filter(isBusinessFund);
      const total = holdings.reduce((s, h) => ({
        invested: s.invested + (h.invested || 0),
        current: s.current + (h.current || 0),
        pnl: s.pnl + (h.absoluteReturn || h.pnl || 0)
      }), {
        invested: 0,
        current: 0,
        pnl: 0
      });
      const liabilitiesTotal = usersState[uid]?.liabilitiesTotal || 0;
      return {
        uid,
        name,
        holdings,
        businessFunds,
        total,
        liabilitiesTotal,
        netWorth: total.current - liabilitiesTotal
      };
    });
  }, [usersState]);
  const allHoldings = useMemo(() => perUser.flatMap(u => u.holdings), [perUser]);
  const businessFunds = useMemo(() => perUser.flatMap(u => u.businessFunds), [perUser]);
  const familyTotal = useMemo(() => perUser.reduce((s, u) => ({
    invested: s.invested + u.total.invested,
    current: s.current + u.total.current,
    pnl: s.pnl + u.total.pnl,
    liabilitiesTotal: s.liabilitiesTotal + u.liabilitiesTotal,
    netWorth: s.netWorth + u.netWorth
  }), {
    invested: 0,
    current: 0,
    pnl: 0,
    liabilitiesTotal: 0,
    netWorth: 0
  }), [perUser]);
  const NAV_FAM = [["overview", "Overview", "layout"], ["holdings", "Holdings", "wallet"], ["allocation", "Allocation", "pie"]];
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-3 gap-3"
  }, /*#__PURE__*/React.createElement(Panel, {
    className: "p-4 sm:col-span-1",
    style: {
      background: "linear-gradient(135deg, rgba(0,229,168,0.14), rgba(79,168,255,0.08))"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "heart",
    size: 14,
    color: C.go
  }), /*#__PURE__*/React.createElement(Eyebrow, {
    style: {
      margin: 0
    }
  }, "Family total")), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.text,
      fontSize: 28,
      fontWeight: 700,
      lineHeight: 1
    }
  }, familyTotal.netWorth ? cr(familyTotal.netWorth) : "—"), /*#__PURE__*/React.createElement("div", {
    className: "mt-1 font-mono",
    style: {
      color: familyTotal.pnl >= 0 ? C.pos : C.neg,
      fontSize: 12
    }
  }, familyTotal.pnl ? cr(familyTotal.pnl) : "—", " ", familyTotal.invested ? `(${pct(familyTotal.pnl / familyTotal.invested * 100)})` : ""), familyTotal.liabilitiesTotal > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11,
      marginTop: 4
    }
  }, "net of ", cr(familyTotal.liabilitiesTotal), " owed")), perUser.map(u => /*#__PURE__*/React.createElement(Panel, {
    key: u.uid,
    className: "p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 99,
      background: C[u.uid] || C.go,
      flexShrink: 0,
      boxShadow: `0 0 6px ${C[u.uid] || C.go}`
    }
  }), /*#__PURE__*/React.createElement(Eyebrow, {
    style: {
      margin: 0
    }
  }, u.name)), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.text,
      fontSize: 22,
      fontWeight: 700,
      lineHeight: 1
    }
  }, u.netWorth ? cr(u.netWorth) : "—"), /*#__PURE__*/React.createElement("div", {
    className: "mt-1 font-mono",
    style: {
      color: u.total.pnl >= 0 ? C.pos : C.neg,
      fontSize: 12
    }
  }, u.total.pnl ? cr(u.total.pnl) : "—", " ", u.total.invested ? `(${pct(u.total.pnl / u.total.invested * 100)})` : ""), /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 11,
      marginTop: 4
    }
  }, u.holdings.length, " holdings", u.liabilitiesTotal > 0 ? ` · -${cr(u.liabilitiesTotal)} owed` : "")))), /*#__PURE__*/React.createElement("nav", {
    className: "no-scrollbar flex gap-1 overflow-x-auto pb-1"
  }, NAV_FAM.map(([k, l, ic]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setTab(k),
    className: "flex items-center gap-1.5 rounded-xl px-3 py-2 whitespace-nowrap flex-shrink-0",
    style: {
      fontSize: 12.5,
      fontWeight: 600,
      background: tab === k ? C.panel2 : "transparent",
      color: tab === k ? C.text : C.sub,
      border: `1px solid ${tab === k ? "rgba(255,255,255,0.12)" : "transparent"}`
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ic,
    size: 14,
    color: tab === k ? C.go : C.muted
  }), l))), tab === "overview" && (familyGoals || []).map(g => /*#__PURE__*/React.createElement(FamilyGoalCard, {
    key: g.id,
    goal: g,
    perUser: perUser,
    onRefresh: onRefresh
  })), tab === "overview" && /*#__PURE__*/React.createElement(Overview, {
    total: familyTotal,
    netWorth: familyTotal.netWorth,
    liabilitiesTotal: familyTotal.liabilitiesTotal,
    allHoldings: allHoldings,
    a: {
      currentAge: 0
    },
    proj: {
      rows: [],
      fiYear: null,
      todayFI: 0
    },
    go: null
  }), tab === "holdings" && /*#__PURE__*/React.createElement(Holdings, {
    allHoldings: allHoldings,
    refreshedAt: null
  }), (tab === "overview" || tab === "holdings") && /*#__PURE__*/React.createElement(BusinessFundsPanel, {
    holdings: businessFunds
  }), tab === "allocation" && /*#__PURE__*/React.createElement(Allocation, {
    allHoldings: allHoldings
  }));
}

/* ─── Per-user view ─── */
const USER_NAV = [["overview", "Overview", "layout"], ["holdings", "Holdings", "wallet"], ["allocation", "Allocation", "pie"], ["health", "Health", "trend"], ["goals", "Goals", "heart"], ["trajectory", "Trajectory", "rocket"], ["data", "Data", "db"]];
function UserDashboard({
  uid,
  uLabel,
  userData,
  trackedGoals,
  onConnect,
  onLoad,
  onCall,
  onRefresh
}) {
  const brokers = userData?.brokers;
  const liabilities = userData?.liabilities || [];
  const liabilitiesTotal = userData?.liabilitiesTotal || 0;
  const targetAllocation = userData?.targetAllocation;
  const goals = userData?.goals || [];
  const history = useMemo(() => comparableHistory(userData?.history), [userData]);
  const [tab, setTab] = useState("overview");
  const [a, setA] = useState({
    currentAge: 30,
    currentCorpus: 0,
    monthlyInvestment: 50000,
    annualStepUp: 5,
    expectedReturn: 11,
    inflation: 6,
    annualExpensesToday: 600000,
    swr: 3.5
  });
  const everyHolding = useMemo(() => Object.values(brokers || {}).flatMap(b => b?.holdings || []), [brokers]);
  const allHoldings = useMemo(() => everyHolding.filter(h => !isBusinessFund(h)), [everyHolding]);
  const businessFunds = useMemo(() => everyHolding.filter(isBusinessFund), [everyHolding]);
  const total = useMemo(() => {
    let invested = 0,
      current = 0,
      pnl = 0,
      dividends = 0;
    for (const h of allHoldings) {
      invested += h.invested || 0;
      current += h.current || 0;
      pnl += h.absoluteReturn || h.pnl || 0;
      dividends += h.dividendEarned || 0;
    }
    return {
      invested,
      current,
      pnl,
      dividends,
      totalReturn: pnl + dividends
    };
  }, [allHoldings]);
  const netWorth = total.current - liabilitiesTotal;
  const refreshedAt = useMemo(() => {
    const dates = Object.values(brokers || {}).map(b => b?.cachedAt).filter(Boolean);
    return dates.sort().reverse()[0] || null;
  }, [brokers]);
  useEffect(() => {
    if (total.current && a.currentCorpus === 0) setA(x => ({
      ...x,
      currentCorpus: Math.round(total.current)
    }));
  }, [total.current]);
  const proj = useMemo(() => project(a), [a]);
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-2 gap-3"
  }, (USER_BROKERS[uid] || []).map(k => {
    if (k === "truthifi") return /*#__PURE__*/React.createElement(TruthifiCard, {
      key: k,
      user: uid,
      st: brokers?.[k],
      onConnect: onConnect,
      onLoad: onLoad
    });
    if (k === "manual") return /*#__PURE__*/React.createElement(ManualAssetsCard, {
      key: k,
      user: uid,
      st: brokers?.[k],
      onRefresh: onRefresh
    });
    const label = BROKERS.find(([bk]) => bk === k)?.[1] || k;
    return /*#__PURE__*/React.createElement(BrokerCard, {
      key: k,
      user: uid,
      brokerKey: k,
      label: label,
      st: brokers?.[k],
      onConnect: onConnect,
      onLoad: onLoad
    });
  }), /*#__PURE__*/React.createElement(LiabilitiesCard, {
    user: uid,
    entries: liabilities,
    onRefresh: onRefresh
  })), /*#__PURE__*/React.createElement("nav", {
    className: "no-scrollbar flex gap-1 overflow-x-auto pb-1"
  }, USER_NAV.map(([k, l, ic]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setTab(k),
    className: "flex items-center gap-1.5 rounded-xl px-3 py-2 whitespace-nowrap flex-shrink-0",
    style: {
      fontSize: 12.5,
      fontWeight: 600,
      background: tab === k ? C.panel2 : "transparent",
      color: tab === k ? C.text : C.sub,
      border: `1px solid ${tab === k ? "rgba(255,255,255,0.12)" : "transparent"}`
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ic,
    size: 14,
    color: tab === k ? C.go : C.muted
  }), l))), tab === "overview" && /*#__PURE__*/React.createElement(Overview, {
    total: total,
    netWorth: netWorth,
    liabilitiesTotal: liabilitiesTotal,
    allHoldings: allHoldings,
    a: a,
    proj: proj,
    go: setTab,
    history: history
  }), tab === "holdings" && /*#__PURE__*/React.createElement(Holdings, {
    allHoldings: allHoldings,
    refreshedAt: refreshedAt
  }), (tab === "overview" || tab === "holdings") && /*#__PURE__*/React.createElement(BusinessFundsPanel, {
    holdings: businessFunds
  }), tab === "allocation" && /*#__PURE__*/React.createElement(Allocation, {
    allHoldings: allHoldings
  }), tab === "health" && /*#__PURE__*/React.createElement(Health, {
    allHoldings: allHoldings,
    total: total,
    netWorth: netWorth,
    liabilitiesTotal: liabilitiesTotal,
    annualExpensesToday: a.annualExpensesToday,
    proj: proj,
    targetAllocation: targetAllocation,
    user: uid,
    onRefresh: onRefresh
  }), tab === "goals" && /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, (trackedGoals || []).filter(g => g.user === uid).map(g => /*#__PURE__*/React.createElement(FamilyGoalCard, {
    key: g.id,
    goal: g,
    perUser: [{
      uid,
      name: uLabel,
      holdings: allHoldings
    }],
    onRefresh: onRefresh
  })), /*#__PURE__*/React.createElement(Goals, {
    user: uid,
    goals: goals,
    onRefresh: onRefresh
  })), tab === "trajectory" && /*#__PURE__*/React.createElement(Trajectory, {
    a: a,
    setA: setA,
    proj: proj
  }), tab === "data" && /*#__PURE__*/React.createElement(DataRoom, {
    user: uid,
    brokers: brokers || {},
    onCall: onCall
  }));
}

/* ─── App root ─── */
function App() {
  const [userTab, setUserTab] = useState("rajanish");
  const [users, setUsers] = useState({
    rajanish: {
      brokers: {}
    },
    aswini: {
      brokers: {}
    }
  });
  const [familyGoals, setFamilyGoals] = useState([]);
  function patchBroker(user, broker, v) {
    setUsers(prev => ({
      ...prev,
      [user]: {
        ...prev[user],
        brokers: {
          ...(prev[user]?.brokers || {}),
          [broker]: {
            ...(prev[user]?.brokers?.[broker] || {}),
            ...v
          }
        }
      }
    }));
  }
  async function refreshStatus() {
    const s = await api.status();
    const next = {
      rajanish: {
        brokers: {}
      },
      aswini: {
        brokers: {}
      }
    };
    for (const [uid, uData] of Object.entries(s.users || {})) {
      if (!next[uid]) next[uid] = {
        brokers: {}
      };
      for (const [broker, info] of Object.entries(uData.brokers || {})) {
        next[uid].brokers[broker] = {
          connected: info.connected,
          authed: info.authed,
          tools: info.tools,
          loginUrl: info.loginUrl,
          usdInr: info.usdInr || null,
          rates: info.rates || null
        };
        if (info.cachedHoldings?.length) {
          next[uid].brokers[broker].holdings = info.cachedHoldings;
          next[uid].brokers[broker].fromCache = true;
          next[uid].brokers[broker].cachedAt = info.cachedAt;
        }
      }
      next[uid].liabilities = uData.liabilities?.entries || [];
      next[uid].liabilitiesTotal = uData.liabilities?.total || 0;
      next[uid].targetAllocation = uData.targetAllocation || null;
      next[uid].goals = uData.goals || [];
      next[uid].netWorth = uData.netWorth ?? null;
      next[uid].assetsTotal = uData.assetsTotal ?? null;
      next[uid].history = uData.history || [];
    }
    setUsers(next);
    setFamilyGoals(s.familyGoals || []);
  }
  useEffect(() => {
    refreshStatus().catch(() => {});
  }, []);
  const [driveRefreshing, setDriveRefreshing] = useState(false);
  const [driveError, setDriveError] = useState(null);
  async function refreshFromDrive() {
    setDriveRefreshing(true);
    setDriveError(null);
    try {
      const r = await api.refreshFromDrive();
      if (!r.ok) throw new Error(r.error || "Drive refresh failed");
      await refreshStatus();
    } catch (e) {
      setDriveError(String(e.message || e));
    } finally {
      setDriveRefreshing(false);
    }
  }
  async function connect(user, broker) {
    patchBroker(user, broker, {
      loading: true,
      error: null
    });
    try {
      const r = await api.connect(user, broker);
      if (!r.ok) throw new Error(r.error || "connect failed");
      patchBroker(user, broker, {
        connected: true,
        tools: r.tools,
        loginUrl: r.loginUrl,
        loading: false
      });
      if (r.loginUrl) window.open(r.loginUrl, "_blank", "noopener");
    } catch (e) {
      patchBroker(user, broker, {
        loading: false,
        error: String(e.message || e)
      });
    }
  }
  async function load(user, broker) {
    patchBroker(user, broker, {
      loading: true,
      error: null
    });
    try {
      const r = await api.portfolio(user, broker);
      if (r.status === 401 && r.loginUrl) {
        window.open(r.loginUrl, "_blank", "noopener");
        patchBroker(user, broker, {
          loading: false,
          error: "Login needed — finish in the new tab, then Load again."
        });
        return;
      }
      if (!r.ok) throw new Error(r.error || "load failed");
      const savedAt = r.savedAt || new Date().toISOString();
      patchBroker(user, broker, {
        authed: true,
        holdings: r.holdings || [],
        tools: r.tools || users[user]?.brokers?.[broker]?.tools || [],
        loading: false,
        fromCache: !!r.fromCache,
        cachedAt: savedAt
      });
    } catch (e) {
      patchBroker(user, broker, {
        loading: false,
        error: String(e.message || e)
      });
    }
  }
  const familyTotal = useMemo(() => {
    let current = 0,
      liabilities = 0;
    for (const u of Object.values(users)) {
      for (const b of Object.values(u.brokers || {})) {
        for (const h of b.holdings || []) if (!isBusinessFund(h)) current += h.current || 0;
      }
      liabilities += u.liabilitiesTotal || 0;
    }
    return current - liabilities;
  }, [users]);
  const USER_TABS = [["rajanish", "Rajanish", C.rajanish], ["aswini", "Aswini", C.aswini], ["family", "Family", "linear-gradient(90deg," + C.rajanish + "," + C.aswini + ")"]];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: C.bg,
      color: C.text,
      minHeight: "100vh",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("style", null, `
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        .no-scrollbar::-webkit-scrollbar{display:none}
        .no-scrollbar{scrollbar-width:none;-ms-overflow-style:none}
        input[type=range]{-webkit-appearance:none;background:rgba(255,255,255,0.09);border-radius:99px}
        input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:99px;
          background:${C.go};box-shadow:0 0 8px rgba(0,229,168,0.6);cursor:pointer}
        input[type=range]::-moz-range-thumb{width:15px;height:15px;border:none;border-radius:99px;
          background:${C.go};box-shadow:0 0 8px rgba(0,229,168,0.6);cursor:pointer}
      `), /*#__PURE__*/React.createElement(AmbientGlow, null), /*#__PURE__*/React.createElement("div", {
    className: "relative max-w-5xl mx-auto px-4 md:px-6 py-5",
    style: {
      zIndex: 1
    }
  }, /*#__PURE__*/React.createElement("header", {
    className: "flex items-center justify-between gap-3 mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2.5 min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl flex items-center justify-center flex-shrink-0",
    style: {
      width: 34,
      height: 34,
      background: C.go,
      boxShadow: "0 0 18px rgba(0,229,168,0.45)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "rocket",
    size: 17,
    color: C.btnText
  })), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      fontWeight: 700,
      fontSize: 15
    }
  }, "Wealth Trajectory"), /*#__PURE__*/React.createElement("div", {
    className: "truncate",
    style: {
      color: C.muted,
      fontSize: 11
    }
  }, "your data · your server · no middleman"))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2.5 flex-shrink-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: C.muted,
      fontSize: 10,
      textTransform: "uppercase",
      letterSpacing: "0.1em"
    }
  }, "Family"), /*#__PURE__*/React.createElement("div", {
    className: "font-mono",
    style: {
      color: C.go,
      fontSize: 15,
      fontWeight: 700
    }
  }, familyTotal ? cr(familyTotal) : "—")), /*#__PURE__*/React.createElement("button", {
    onClick: refreshFromDrive,
    disabled: driveRefreshing,
    title: driveError || "Refresh from Google Drive cache",
    className: "rounded-xl p-2 flex items-center justify-center flex-shrink-0",
    style: {
      background: C.panel2,
      border: C.border,
      color: driveError ? C.neg : C.sub
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 15,
    style: driveRefreshing ? {
      animation: "spin 1s linear infinite"
    } : {}
  })))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-3 gap-2 mb-5"
  }, USER_TABS.map(([uid, label, color]) => {
    const active = userTab === uid;
    return /*#__PURE__*/React.createElement("button", {
      key: uid,
      onClick: () => setUserTab(uid),
      className: "flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5",
      style: {
        fontWeight: 700,
        fontSize: 13,
        background: active ? uid === "family" ? "linear-gradient(90deg," + C.rajanish + " 0%," + C.aswini + " 100%)" : color : C.panel2,
        color: active ? "#04070A" : C.sub,
        border: active ? "none" : C.border,
        boxShadow: active ? `0 0 20px ${uid === "family" ? "rgba(180,151,255,0.35)" : color + "66"}` : "none",
        transition: "all 0.15s ease"
      }
    }, uid === "family" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Icon, {
      name: "heart",
      size: 14,
      color: active ? "#04070A" : C.muted
    }), label) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 7,
        height: 7,
        borderRadius: 99,
        background: active ? "rgba(4,7,10,0.5)" : color,
        flexShrink: 0
      }
    }), label));
  })), userTab === "rajanish" && /*#__PURE__*/React.createElement(UserDashboard, {
    uid: "rajanish",
    uLabel: "Rajanish",
    userData: users.rajanish,
    trackedGoals: familyGoals,
    onConnect: connect,
    onLoad: load,
    onRefresh: refreshStatus,
    onCall: (u, b, n) => api.callTool(u, b, n)
  }), userTab === "aswini" && /*#__PURE__*/React.createElement(UserDashboard, {
    uid: "aswini",
    uLabel: "Aswini",
    userData: users.aswini,
    trackedGoals: familyGoals,
    onConnect: connect,
    onLoad: load,
    onRefresh: refreshStatus,
    onCall: (u, b, n) => api.callTool(u, b, n)
  }), userTab === "family" && /*#__PURE__*/React.createElement(FamilyDashboard, {
    usersState: users,
    familyGoals: familyGoals,
    onRefresh: refreshStatus
  }), /*#__PURE__*/React.createElement("footer", {
    className: "mt-8 pt-4",
    style: {
      borderTop: C.border,
      color: C.muted,
      fontSize: 11
    }
  }, "Pulled live from your connected accounts through your own backend. Values as reported by broker MCPs — for visualisation and education, not investment advice.")));
}
try {
  if (typeof Recharts === "undefined") throw new Error("Recharts didn't load — check public/vendor/");
  ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(App, null));
} catch (e) {
  document.getElementById("root").innerHTML = '<div style="max-width:560px;margin:60px auto;font-family:system-ui;color:#F3F5FA">' + '<h3>Couldn\'t start</h3><pre style="white-space:pre-wrap;background:#12141C;padding:12px;border-radius:8px;color:#FF6178">' + (e && e.message ? e.message : e) + '</pre></div>';
}