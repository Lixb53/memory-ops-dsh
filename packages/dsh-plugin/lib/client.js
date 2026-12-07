/**
 * @memory-ops/dsh-plugin — 浏览器半体。
 * 由 scripts/build-plugin.mjs 生成，请勿手改。
 *
 * 宿主经 combo 路由下发本文件，执行时调用 __ModuleLoader__.load：
 * id 必须等于包名，factory 收到模块表 require（react 等平台模块由宿主提供）。
 */
window.__ModuleLoader__.load({
  id: '@memory-ops/dsh-plugin',
  factory(require) {
    const module = { exports: {} };
    const exports = module.exports;
    (function (module, exports, require) {
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  PANEL_ID: () => PANEL_ID,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/register.ts
var import_react11 = require("react");

// src/client/pane-nav.ts
var import_react = require("react");
var PANEL_ID = "memory-ops";
var state = { pane: null };
var listeners = /* @__PURE__ */ new Set();
var store = {
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot() {
    return state;
  },
  set(next) {
    if (next.pane === state.pane) return;
    state = next;
    for (const listener of listeners) listener();
  }
};
function requestPane(pane) {
  store.set({ pane });
}
function consumePaneRequest() {
  const pane = store.getSnapshot().pane;
  if (pane === null) return void 0;
  store.set({ pane: null });
  return pane;
}
function usePaneRequest() {
  const [snapshot, setSnapshot] = (0, import_react.useState)(() => store.getSnapshot());
  (0, import_react.useEffect)(() => {
    let alive = true;
    const sync = () => {
      if (alive) setSnapshot(store.getSnapshot());
    };
    sync();
    const unsubscribe = store.subscribe(sync);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);
  return snapshot.pane ?? void 0;
}
function gotoPane(ctx, pane, direct) {
  requestPane(pane);
  let layout = direct;
  if (layout === void 0) {
    try {
      layout = ctx?.get?.("layout");
    } catch {
      layout = void 0;
    }
  }
  if (layout === void 0 || typeof layout.selectPanel !== "function") return false;
  try {
    layout.selectPanel(PANEL_ID);
    return true;
  } catch {
    return false;
  }
}

// src/client/v10/workbench.ts
var import_react7 = require("react");

// src/client/data.ts
var import_react2 = require("react");

// src/client/api.ts
var PREFIX = "/api/dsh-memory-ops";
var BridgeError = class extends Error {
  constructor(message, route) {
    super(message);
    this.route = route;
  }
  route;
  name = "BridgeError";
};
async function call(route, body = {}) {
  let response;
  try {
    response = await fetch(`${PREFIX}/${route}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
  } catch (error) {
    throw new BridgeError(
      `\u65E0\u6CD5\u8FDE\u63A5\u8BB0\u5FC6\u5E93\u5BBF\u4E3B\uFF08${route}\uFF09\uFF1A${error instanceof Error ? error.message : String(error)}`,
      route
    );
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new BridgeError(`\u5BBF\u4E3B\u8FD4\u56DE\u4E86\u975E JSON \u54CD\u5E94\uFF08${route}\uFF0CHTTP ${response.status}\uFF09`, route);
  }
  const record = payload;
  if (record?.ok === false) {
    throw new BridgeError(record.error ?? "\u672A\u77E5\u9519\u8BEF", route);
  }
  if (!response.ok) {
    throw new BridgeError(`HTTP ${response.status}`, route);
  }
  return payload;
}

// src/client/data.ts
function useBridge(route, body, deps = []) {
  const [phase, setPhase] = (0, import_react2.useState)("loading");
  const [data, setData] = (0, import_react2.useState)(void 0);
  const [error, setError] = (0, import_react2.useState)(void 0);
  const [nonce, setNonce] = (0, import_react2.useState)(0);
  const reload = (0, import_react2.useCallback)(() => {
    setNonce((value) => value + 1);
  }, []);
  const bodyKey = JSON.stringify(body);
  (0, import_react2.useEffect)(() => {
    let alive = true;
    setPhase("loading");
    setError(void 0);
    call(route, JSON.parse(bodyKey)).then((payload) => {
      if (!alive) return;
      setData(payload);
      setPhase("ready");
    }).catch((failure) => {
      if (!alive) return;
      setError(failure instanceof BridgeError ? failure.message : String(failure));
      setPhase("error");
    });
    return () => {
      alive = false;
    };
  }, [route, bodyKey, nonce, ...deps]);
  return { phase, data, error, reload };
}

// src/client/ui.ts
var import_react3 = require("react");
var h = import_react3.createElement;
var EMPTY = "\u2014";
function orEmpty(value) {
  if (value === void 0 || value === null) return EMPTY;
  const text = String(value).trim();
  return text === "" ? EMPTY : text;
}
function truncate(text, max = 46) {
  const chars = [...String(text ?? "")];
  if (chars.length <= max) return String(text ?? "");
  return `${chars.slice(0, max - 1).join("")}\u2026`;
}
function count(value) {
  if (value === null || value === void 0 || !Number.isFinite(value)) return EMPTY;
  return value.toLocaleString("zh-CN");
}
function SkeletonRows({ rows = 3, height = 52 }) {
  return h(
    "div",
    { "aria-busy": "true", "aria-live": "polite" },
    Array.from({ length: rows }, (_, i) => h("div", { key: i, className: "dmo-skeleton", style: { height } }))
  );
}
function Badge({ tone = "idle", children, title }) {
  return h("span", { className: `dmo-badge dmo-badge-${tone}`, title }, children);
}
function Button({ children, onClick, variant = "plain", disabled = false, title, small = false }) {
  const variantClass = variant === "primary" ? " dmo-btn-primary" : variant === "danger" ? " dmo-btn-danger" : "";
  return h("button", {
    type: "button",
    className: `dmo-btn${variantClass}${small ? " dmo-btn-sm" : ""}`,
    onClick: disabled ? void 0 : onClick,
    disabled,
    title
  }, children);
}
function ErrorState({ message, onRetry }) {
  return h(
    "div",
    { className: "dmo-error", role: "alert" },
    h("div", null, message),
    onRetry === void 0 ? null : h(
      "div",
      { style: { marginTop: "var(--s2)" } },
      h(Button, { onClick: onRetry, small: true }, "\u91CD\u8BD5")
    )
  );
}
function Skeleton({ rows = 3, height = 52 }) {
  return SkeletonRows({ rows, height });
}
function MemoryIcon({ size = 18 }) {
  return h(
    "svg",
    {
      className: "dmo-icon",
      viewBox: "0 0 20 20",
      width: size,
      height: size,
      "aria-hidden": true,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.6,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    h("rect", { x: 2.5, y: 3, width: 15, height: 11, rx: 2 }),
    h("path", { d: "M5.5 17h9" }),
    h("path", { d: "M6.5 7h7M6.5 10h4.5" })
  );
}
function Chip({ label, count: num2, active, onClick }) {
  return h(
    "button",
    {
      type: "button",
      className: "dmo-chip",
      "aria-pressed": active,
      onClick
    },
    label,
    num2 === void 0 ? null : h("span", { className: "dmo-chip-num" }, num2)
  );
}
function AnchorNote({ state: state2, children }) {
  return h("div", { className: "dmo-anchor-note", "data-state": state2, role: "note" }, children);
}

// src/client/v10/actions.ts
function classify(error) {
  const message = error instanceof Error ? error.message : String(error);
  if (/密钥|私钥|身份证|内网 IP|拒写|脱敏/.test(message)) return "privacy";
  if (/写锁超时|EEXIST|EBUSY/.test(message)) return "lock";
  if (/ENOENT|找不到|不存在/.test(message)) return "missing";
  return "unknown";
}
function hintOf(error) {
  const kind = classify(error);
  if (kind === "privacy") return "\u660E\u6587 Markdown \u4E0D\u80FD\u5B58\u5BC6\u94A5\u3002\u6362\u6210\u5360\u4F4D\u7B26\u518D\u5B58\uFF0C\u539F\u6587\u4E0D\u8981\u8FDB\u5E93\u3002";
  if (kind === "lock") return "\u53E6\u4E00\u4E2A\u8FDB\u7A0B\u6B63\u5728\u5199\u540C\u4E00\u4E2A\u6587\u4EF6\uFF0C\u7B49\u4E00\u4E24\u79D2\u518D\u8BD5\u3002";
  if (kind === "missing") return "\u76EE\u6807\u6761\u76EE\u4E0D\u5728\u5E93\u91CC\u4E86\uFF08\u53EF\u80FD\u521A\u88AB\u79FB\u52A8\u6216\u5F52\u6863\uFF09\u3002\u91CD\u53D6\u4E00\u6B21\u518D\u770B\u3002";
  return "\u5E93\u6587\u4EF6\u6CA1\u6709\u4E22\uFF0C\u8FD9\u662F\u8BFB\u53D6\u6216\u5199\u5165\u95EE\u9898\u3002";
}
async function confirmEntry(path) {
  await call("confirm", { path });
}
async function rejectEntry(path, reason) {
  const trimmed = reason.trim();
  if (trimmed === "") throw new Error("\u9A73\u56DE\u8981\u5199\u7406\u7531\uFF1A\u5426\u5219 30 \u5929\u540E\u6CA1\u4EBA\u77E5\u9053\u4E3A\u4EC0\u4E48\u5426\u6389\u5B83");
  await call("reject", { path, reason: trimmed });
}
async function undoReject(path) {
  await call("undoReject", { path });
}
async function archiveEntry(path) {
  await call("archive", { path });
}
async function deleteEntry(path, reason) {
  const trimmed = reason.trim();
  if (trimmed === "") throw new Error("\u5F7B\u5E95\u5220\u9664\u8981\u5199\u7406\u7531\uFF1A\u5220\u5B8C\u53EA\u5269\u4E8B\u4EF6\u6D41\u91CC\u90A3\u4E00\u6761\u8BB0\u5F55");
  await call("deleteEntry", { path, reason: trimmed });
}
async function createMemory(input) {
  const title = (input.title ?? "").trim();
  if (title === "") throw new Error("\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A\uFF1A\u4E00\u53E5\u8BDD\u8BF4\u6E05\u8FD9\u6761\u89C4\u5219");
  const project = (input.project ?? "").trim();
  const branch = (input.branch ?? "").trim();
  if (project !== "" && branch === "") throw new Error("\u5DE5\u4F5C\u57DF\u5FC5\u987B\u7ED9\u5206\u652F\u540D\uFF08\u8DE8\u5206\u652F\u5171\u4EAB\u8BF7\u7528 _shared\uFF09");
  await call("createMemory", {
    title,
    body: input.body ?? "",
    project,
    branch,
    knowledgeKind: input.knowledgeKind
  });
}
async function reclassifyEntry(input) {
  const project = (input.project ?? "").trim();
  const branch = (input.branch ?? "").trim();
  if (project !== "" && branch === "") throw new Error("\u5DE5\u4F5C\u57DF\u5FC5\u987B\u7ED9\u5206\u652F\u540D\uFF08\u8DE8\u5206\u652F\u5171\u4EAB\u8BF7\u7528 _shared\uFF09");
  if (branch === "_shared" && (input.knowledgeKind ?? "").trim() === "") {
    throw new Error("_shared \u53EA\u6536\u673A\u5236 / \u7EA6\u5B9A\u7C7B\uFF0C\u8BF7\u5148\u9009\u77E5\u8BC6\u7C7B\u578B");
  }
  await call("reclassifyEntry", {
    path: input.path,
    project,
    branch,
    knowledgeKind: input.knowledgeKind,
    reason: input.reason ?? "\u754C\u9762\u5F52\u7C7B"
  });
}
async function keepEntry(path) {
  await call("keep", { path });
}
async function restoreEntry(path) {
  await call("setStatus", { path, status: "confirmed" });
}
async function setPinned(path, pinned) {
  await call("setPinned", { path, pinned });
}
async function draftMiss(query) {
  await call("missDraft", { query });
}
async function dismissMiss(query) {
  await call("missDismiss", { query });
}
async function expireMiss(query) {
  await call("missExpire", { query, apply: true });
}
async function setInboxState(lineIndex, state2) {
  await call("updateInbox", { domain: "personal", lineIndex, patch: { state: state2 } });
}
async function declareParent(project, parent) {
  await call("declareParent", { project, parent, apply: true });
}
async function deferEntry(path) {
  await call("setStatus", { path, status: "stale" });
}
async function archiveMany(paths, reason = "\u8282\u5F8B\uFF1A\u5230\u671F\u9000\u5F79") {
  if (paths.length === 0) throw new Error("\u6CA1\u6709\u8981\u5F52\u6863\u7684\u6761\u76EE");
  await call("batchArchive", { paths, reason });
}
async function adoptRecall(ids, adopt, used) {
  if (ids.length === 0) return;
  await call("recallAdopt", { ids, adopt, used });
}
async function whyNotVisibleCall(cwd) {
  return call("whyNotVisible", cwd === void 0 ? {} : { cwd });
}
async function whyNotRecalledCall(query) {
  return call("whyNotRecalled", { query });
}

// src/client/v10/data.ts
var import_react5 = require("react");

// src/client/session-context.ts
var import_react4 = require("react");
function isObservable(value) {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value;
  return typeof candidate.getSnapshot === "function" && typeof candidate.subscribe === "function";
}
function useObservable(observable, fallback) {
  const [value, setValue] = (0, import_react4.useState)(() => {
    if (observable === void 0) return fallback;
    try {
      return observable.getSnapshot();
    } catch {
      return fallback;
    }
  });
  (0, import_react4.useEffect)(() => {
    if (observable === void 0) return void 0;
    let alive = true;
    const sync = () => {
      if (!alive) return;
      try {
        setValue(observable.getSnapshot());
      } catch {
      }
    };
    sync();
    const unsubscribe = observable.subscribe(sync);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [observable]);
  return value;
}
function getService(ctx, name) {
  if (ctx === void 0 || typeof ctx.get !== "function") return void 0;
  try {
    return ctx.get(name);
  } catch {
    return void 0;
  }
}
function useCurrentSessionId(ctx) {
  const uiSession = getService(ctx, "uiSession");
  const current = isObservable(uiSession?.adapter?.current) ? uiSession.adapter.current : void 0;
  const binding = useObservable(current, { key: void 0 });
  return typeof binding?.key === "string" && binding.key !== "" ? binding.key : void 0;
}
function useSessionCwd(ctx, sessionId) {
  const sessions = getService(ctx, "sessions");
  const list = isObservable(sessions?.list) ? sessions.list : void 0;
  const state2 = useObservable(list, { byId: void 0 });
  if (sessionId === void 0) return void 0;
  const cwd = state2?.byId?.[sessionId]?.cwd;
  return typeof cwd === "string" && cwd !== "" ? cwd : void 0;
}
function projectFromCwd(cwd) {
  if (cwd === void 0) return void 0;
  const parts = cwd.replace(/\/+$/, "").split("/");
  const name = parts[parts.length - 1];
  if (typeof name !== "string" || name === "") return void 0;
  if (/^v?\d+(\.\d+)*(-|$)/i.test(name)) return void 0;
  return name;
}
function useSessionProject(ctx) {
  const sessionId = useCurrentSessionId(ctx);
  const cwd = useSessionCwd(ctx, sessionId);
  return { sessionId, cwd, project: projectFromCwd(cwd) };
}
function scopeBody(cwd, project) {
  if (cwd !== void 0 && cwd.trim() !== "") return { cwd };
  if (project !== void 0 && project !== "") return { project };
  return {};
}

// src/client/v10/data.ts
function useWorkbenchData(ctx) {
  const { cwd, project } = useSessionProject(ctx);
  const scope = scopeBody(cwd, project);
  const snapshot = useBridge("snapshot", scope, [cwd, project]);
  const overview = useBridge("overview", {}, []);
  const bill = useBridge("bill", {}, []);
  const rhythm = useBridge("rhythm", {}, []);
  const inbox = useBridge("inbox", { domain: "personal" }, []);
  const misses = useBridge("misses", {}, []);
  const { reload: reloadSnapshot } = snapshot;
  const { reload: reloadOverview } = overview;
  const { reload: reloadBill } = bill;
  const { reload: reloadRhythm } = rhythm;
  const { reload: reloadInbox } = inbox;
  const { reload: reloadMisses } = misses;
  const reloadAll = (0, import_react5.useCallback)(() => {
    reloadSnapshot();
    reloadOverview();
    reloadBill();
    reloadRhythm();
    reloadInbox();
    reloadMisses();
  }, [reloadSnapshot, reloadOverview, reloadBill, reloadRhythm, reloadInbox, reloadMisses]);
  (0, import_react5.useEffect)(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const onFocus = () => {
      reloadAll();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") reloadAll();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reloadAll]);
  return { snapshot, overview, bill, rhythm, inbox, misses, scope, cwd, reloadAll };
}
function phaseOf(sources, isEmpty) {
  if (sources.some((source) => source.phase === "error")) return "error";
  if (sources.some((source) => source.data === void 0)) return "loading";
  if (isEmpty) return "empty";
  return "ready";
}

// src/client/v10/model.ts
var LEDE_MAX = 20;
function num(value) {
  if (value === null || value === void 0 || !Number.isFinite(value)) return "\u2014";
  return value.toLocaleString("zh-CN");
}
function clip(text, max = LEDE_MAX) {
  const chars = [...text];
  return chars.length <= max ? text : `${chars.slice(0, max - 1).join("")}\u2026`;
}
function pct(value) {
  if (value === null || value === void 0 || !Number.isFinite(value)) return "\u2014";
  return `${(value * 100).toFixed(1).replace(/\.0$/, "")}%`;
}
function tierOf(entry) {
  if (entry.origin === "G1") return "fact";
  if (entry.status === "confirmed" || entry.status === "reinforced") return "principle";
  return "inference";
}
function tierLabel(tier) {
  if (tier === "fact") return "\u4E8B\u5B9E";
  if (tier === "principle") return "\u539F\u5219";
  return "\u63A8\u65AD";
}
function statusLabel(status) {
  switch (status) {
    case "hypothesis":
      return "\u5019\u9009";
    case "observed":
      return "\u89C2\u5BDF\u5230";
    case "reinforced":
      return "\u5DF2\u5F3A\u5316";
    case "confirmed":
      return "\u5DF2\u786E\u8BA4";
    case "rejected":
      return "\u5DF2\u9A73\u56DE";
    case "stale":
      return "\u5F85\u590D\u6838";
    case "archived":
      return "\u5DF2\u5F52\u6863";
    case "active":
      return "\u6709\u6548";
    default:
      return status;
  }
}
function actorLabel(actor) {
  if (actor === "human") return "\u4EBA";
  if (actor === "agent") return "agent";
  return "\u7CFB\u7EDF";
}
function memoryEntries(snapshot) {
  if (snapshot === void 0) return [];
  return snapshot.entries.filter((entry) => !entry.id.endsWith(".INBOX"));
}
function openInboxRows(inbox) {
  if (inbox === void 0) return [];
  return inbox.entries.filter((row) => row.state === "open" || row.state === "todo");
}
function countsOf(input) {
  const entries = memoryEntries(input.snapshot);
  const counts = input.snapshot?.stats.counts;
  const missesCounts = input.misses?.counts;
  const rejectedSilent = (input.snapshot?.queue ?? []).filter((item) => item.status === "rejected").length;
  return {
    entries: entries.length,
    pending: entries.filter((entry) => entry.status === "hypothesis" || entry.status === "observed").length,
    rejectedSilent,
    stale: counts?.stale ?? entries.filter((entry) => entry.status === "stale").length,
    archived: counts?.archived ?? 0,
    confirmed: counts?.confirmed ?? 0,
    retire: entries.filter((entry) => entry.expiry.level === "retire" && entry.status !== "archived").length,
    unscoped: entries.filter((entry) => entry.unscoped).length,
    flow: openInboxRows(input.inbox).length,
    fillable: missesCounts?.["should-fill"] ?? 0,
    observing: missesCounts?.observing ?? 0,
    verifying: missesCounts?.verifying ?? 0,
    misses: input.misses?.total ?? 0,
    resident: input.bill?.total ?? input.overview?.kpi.residentTokens ?? null,
    injected: input.bill?.rows.find((row) => row.id === "pinned")?.tokens ?? input.overview?.resident.injectedTokens ?? null,
    pinned: input.bill?.pinnedCount ?? entries.filter((entry) => entry.pinned).length,
    frame: input.bill?.rows.find((row) => row.id === "frame")?.tokens ?? input.overview?.resident.frameTokens ?? 0,
    catalog: input.bill?.rows.find((row) => row.id === "catalog")?.tokens ?? input.overview?.resident.catalogTokens ?? 0,
    overLimit: input.snapshot?.stats.overLimit ?? 0,
    cards: input.rhythm?.cards.length ?? 0
  };
}
function todayActions(input) {
  const counts = countsOf(input);
  const items = [];
  const queue = input.snapshot?.queue ?? [];
  const entries = memoryEntries(input.snapshot);
  const firstEvidence = (item) => {
    const evidence = item.evidence[0];
    if (evidence === void 0) return item.reason;
    return evidence.excerpt ?? evidence.gate ?? item.reason;
  };
  for (const item of queue.filter((entry) => entry.kind === "confirm" && entry.status !== "rejected").slice(0, 3)) {
    const tier = tierOf({ origin: item.origin, status: item.status });
    items.push({
      id: `decide:${item.path}`,
      title: `${tier === "inference" ? "\u7CFB\u7EDF\u63A8\u65AD" : "\u89C4\u5219\u8349\u7A3F"}\u300C${clip(item.title, 22)}\u300D\u2014\u2014 \u5F85\u4F60\u786E\u8BA4`,
      meta: `\u51ED\u4EC0\u4E48\uFF1A${clip(firstEvidence(item), 40)} \xB7 \u7B49 ${num(item.days)} \u5929`,
      badges: [{ label: tierLabel(tier), cls: tier === "inference" ? "mo10-b-inf" : "mo10-b-pr" }],
      impact: "\u786E\u8BA4\u540E\u8FDB\u5165\u68C0\u7D22",
      tone: "warn",
      buttons: [
        { label: "\u67E5\u770B", kind: "open-detail", path: item.path },
        { label: "\u9A73\u56DE", kind: "reject", path: item.path },
        { label: "\u786E\u8BA4", kind: "confirm", path: item.path, primary: true }
      ]
    });
  }
  for (const item of queue.filter((entry) => entry.kind === "confirm" && entry.status === "rejected").slice(0, 2)) {
    items.push({
      id: `rejected:${item.path}`,
      title: `\u300C${clip(item.title, 22)}\u300D\u5DF2\u9A73\u56DE \xB7 30 \u5929\u9759\u9ED8\u4E2D`,
      meta: "\u9A73\u56DE\u4E0D\u7B97\u5B8C\uFF1A\u9759\u9ED8\u671F\u5185\u8FD8\u80FD\u64A4\u9500\uFF0C\u64A4\u9500\u540E\u56DE\u5230\u300C\u5DF2\u5F3A\u5316\u300D(0.7)\uFF0C\u4E0D\u662F\u539F\u72B6\u6001",
      badges: [{ label: "\u5DF2\u9A73\u56DE", cls: "mo10-b-bad" }],
      impact: "\u64A4\u9500\u53EF\u6062\u590D",
      tone: "idle",
      buttons: [
        { label: "\u67E5\u770B", kind: "open-detail", path: item.path },
        { label: "\u64A4\u9500\u9A73\u56DE", kind: "undo-reject", path: item.path, primary: true }
      ]
    });
  }
  const fillable = (input.misses?.pipeline["should-fill"] ?? []).slice(0, 2);
  for (const miss of fillable) {
    items.push({
      id: `fill:${miss.query}`,
      title: `\u7F3A\u53E3\uFF1A${clip(miss.query, 24)}\uFF08\u95EE\u8FC7 ${num(miss.count)} \u6B21 / ${num(miss.sessions)} \u4E2A\u4F1A\u8BDD\uFF09`,
      meta: "\u8349\u7A3F\u53EA\u8FDB INBOX\uFF0C\u843D\u6863\u4ECD\u9700\u4F60\u786E\u8BA4\uFF1B7 \u5929\u5185\u6709\u547D\u4E2D\u624D\u7B97\u9A8C\u8BC1\u901A\u8FC7",
      badges: [{ label: "\u672A\u547D\u4E2D\u79EF\u538B", cls: "mo10-b-bad" }],
      impact: `\u8865 1 \u6761\u53EF\u51CF\u5C11 ${num(miss.count)} \u6B21`,
      tone: "warn",
      buttons: [
        { label: "\u4E0D\u9700\u8981", kind: "dismiss", query: miss.query },
        { label: "\u5199\u8349\u7A3F", kind: "draft", query: miss.query, primary: true }
      ]
    });
  }
  if (fillable.length === 0 && counts.observing > 0) {
    items.push({
      id: "observe",
      title: `${num(counts.observing)} \u4E2A\u95EE\u9898\u53EA\u88AB\u95EE\u8FC7\u4E00\u4E24\u6B21`,
      meta: `\u6EE1 ${num(input.misses?.fillThreshold ?? 3)} \u6B21\u624D\u5EFA\u8BAE\u8865\u5E93`,
      badges: [{ label: "\u89C2\u5BDF\u4E2D", cls: "mo10-b-gray" }],
      impact: "\u73B0\u5728\u8865\u4E5F\u884C\uFF0C\u4F46\u53EF\u80FD\u4E0D\u503C\u5F97",
      tone: "idle",
      buttons: [{ label: "\u770B\u660E\u7EC6", kind: "goto-todo" }]
    });
  }
  for (const item of queue.filter((entry) => entry.kind === "retire").slice(0, 2)) {
    items.push({
      id: `retire:${item.path}`,
      title: `\u300C${clip(item.title, 20)}\u300D\u5DF2\u5230\u9000\u5F79\u7EBF\uFF0C\u4ECD\u672A\u9000\u5F79`,
      meta: `${item.reason} \xB7 \u5F52\u6863\u4E0D\u5220\u9664\uFF0C\u5386\u53F2\u4ECD\u53EF\u8FFD\u6EAF`,
      badges: [{ label: "\u5230\u671F\u9000\u5F79", cls: "mo10-b-inf" }],
      impact: `${num(item.days)} \u5929\u672A\u7528\uFF0C\u53EF\u5F52\u6863`,
      tone: "idle",
      buttons: [
        { label: "\u518D\u7559 90 \u5929", kind: "keep", path: item.path },
        { label: "\u5F52\u6863", kind: "archive", path: item.path, primary: true }
      ]
    });
  }
  for (const item of queue.filter((entry) => entry.kind === "anchor").slice(0, 2)) {
    items.push({
      id: `anchor:${item.path}`,
      title: `\u300C${clip(item.title, 20)}\u300D\u4F9D\u636E\u5931\u6548\uFF0C\u5F85\u590D\u6838`,
      meta: "\u951A\u70B9\u6307\u5411\u7684\u4EE3\u7801\u53D8\u4E86\uFF1B\u5F85\u590D\u6838\u4E0D\u7B49\u4E8E\u9519\uFF0C\u964D\u6743\u4F46\u4E0D\u6E05\u9664",
      badges: [{ label: "\u4F9D\u636E\u5931\u6548", cls: "mo10-b-bad" }],
      impact: "\u5F71\u54CD 1 \u6761",
      tone: "warn",
      buttons: [
        { label: "\u5F52\u6863", kind: "archive", path: item.path },
        { label: "\u590D\u6838\u901A\u8FC7", kind: "confirm", path: item.path, primary: true }
      ]
    });
  }
  if (counts.overLimit > 0) {
    items.push({
      id: "compact",
      title: `${num(counts.overLimit)} \u7BC7\u8D85\u8FC7 80 \u884C`,
      meta: "\u5355\u6587\u4EF6\u786C\u4E0A\u9650 80 \u884C\uFF1B\u964D\u5230\u4E0A\u9650\u5185\u624D\u80FD\u88AB\u4E00\u6B21\u8BFB\u5B8C",
      badges: [{ label: "\u53EF\u6574\u7406", cls: "mo10-b-gray" }],
      impact: "\u5F71\u54CD " + num(counts.overLimit) + " \u7BC7",
      tone: "idle",
      buttons: [{ label: "\u53BB\u5E93\u770B", kind: "goto-library" }]
    });
  }
  if (counts.unscoped > 0) {
    items.push({
      id: "unscoped",
      title: `${num(counts.unscoped)} \u6761\u8BB0\u5F55\u5C1A\u672A\u5F52\u7C7B\uFF0C\u65E0\u6CD5\u88AB\u68C0\u7D22`,
      meta: "\u672A\u5F52\u7C7B\u6761\u76EE\u4E0D\u4F1A\u51FA\u73B0\u5728\u4EFB\u4F55\u5206\u652F\u4F5C\u7528\u57DF\u89C6\u56FE\u91CC",
      badges: [{ label: "\u5C1A\u672A\u5F52\u7C7B", cls: "mo10-b-gray" }],
      impact: "\u5F71\u54CD " + num(counts.unscoped) + " \u6761",
      tone: "idle",
      buttons: entries.find((entry) => entry.unscoped)?.path === void 0 ? [{ label: "\u770B\u8BCA\u65AD", kind: "goto-library" }] : [{ label: "\u770B\u8BCA\u65AD", kind: "open-detail", path: entries.find((entry) => entry.unscoped)?.path }]
    });
  }
  if ((counts.injected ?? 0) > 0) {
    items.push({
      id: "cost",
      title: `\u6BCF\u8BF7\u6C42 ${num(counts.resident)} tokens\uFF0C\u5176\u4E2D ${num(counts.injected)} \u4F60\u80FD\u5173`,
      meta: `\u6846\u67B6 ${num(counts.frame)} \u7531\u5BBF\u4E3B\u751F\u6210 \xB7 skill ${num(counts.catalog)}`,
      badges: [{ label: "\u53EF\u964D", cls: "mo10-b-gray" }],
      impact: "\u5173\u4E00\u884C\u7ACB\u523B\u7701 " + num(counts.injected),
      tone: "idle",
      buttons: [{ label: "\u5C55\u5F00\u8D26\u672C", kind: "open-ledger", primary: true }]
    });
  }
  if (counts.flow > 0) {
    items.push({
      id: "flow",
      title: `${num(counts.flow)} \u6761\u8BB0\u4E86\u8FD8\u6CA1\u7ED3`,
      meta: "\u8D85\u8FC7 7 \u5929\u4F1A\u964D\u6743\uFF0C\u4F46\u4E0D\u4F1A\u88AB\u5220\uFF1B\u505A\u5B8C\u6807\u5B8C\u6210\uFF0C\u4E0D\u505A\u5C31\u4E22\u6389",
      badges: [{ label: "\u6D41\u8F6C\u4E2D", cls: "mo10-b-gray" }],
      impact: "\u5F71\u54CD " + num(counts.flow) + " \u6761",
      tone: "idle",
      buttons: [{ label: "\u53BB\u6D41\u8F6C", kind: "goto-todo" }]
    });
  }
  return items.slice(0, 6);
}
function boardColumns(input) {
  const queue = input.snapshot?.queue ?? [];
  const entries = memoryEntries(input.snapshot);
  const pending = queue.filter((item) => item.kind === "confirm" && item.status !== "rejected").map((item) => {
    const entry = entries.find((candidate) => candidate.path === item.path);
    return {
      id: `p:${item.path}`,
      column: "pending",
      title: item.title,
      tier: tierOf({ origin: item.origin, status: item.status }),
      status: item.status,
      domain: item.domainLabel,
      tokens: entry?.tokens ?? null,
      cites: entry?.citeCount ?? null,
      meta: `${item.reason} \xB7 \u7B49 ${num(item.days)} \u5929`,
      path: item.path,
      actions: [
        { label: "\u9A73\u56DE", kind: "reject", path: item.path },
        { label: "\u786E\u8BA4", kind: "confirm", path: item.path, primary: true }
      ],
      info: false
    };
  });
  const reviewPaths = /* @__PURE__ */ new Set();
  const review = [];
  for (const item of queue.filter((entry) => entry.kind === "anchor")) {
    if (reviewPaths.has(item.path)) continue;
    reviewPaths.add(item.path);
    const entry = entries.find((candidate) => candidate.path === item.path);
    review.push({
      id: `r:${item.path}`,
      column: "review",
      title: item.title,
      tier: tierOf({ origin: item.origin, status: item.status }),
      status: item.status,
      domain: item.domainLabel,
      tokens: entry?.tokens ?? null,
      cites: entry?.citeCount ?? null,
      meta: item.reason,
      path: item.path,
      actions: [
        { label: "\u5F52\u6863", kind: "archive", path: item.path },
        { label: "\u590D\u6838\u901A\u8FC7", kind: "keep", path: item.path, primary: true }
      ],
      info: false
    });
  }
  for (const entry of entries.filter((candidate) => candidate.status === "stale")) {
    if (reviewPaths.has(entry.path)) continue;
    reviewPaths.add(entry.path);
    review.push({
      id: `r:${entry.path}`,
      column: "review",
      title: entry.title,
      tier: tierOf(entry),
      status: entry.status,
      domain: entry.domainLabel,
      tokens: entry.tokens,
      cites: entry.citeCount,
      meta: `\u964D\u6743\u4ECD\u53EF\u68C0\u7D22 \xB7 ${num(entry.expiry.days)} \u5929\u672A\u5F15\u7528`,
      path: entry.path,
      actions: [
        { label: "\u5F52\u6863", kind: "archive", path: entry.path },
        { label: "\u590D\u6838\u901A\u8FC7", kind: "keep", path: entry.path, primary: true }
      ],
      info: false
    });
  }
  for (const item of queue.filter((entry) => entry.kind === "confirm" && entry.status === "rejected")) {
    if (reviewPaths.has(item.path)) continue;
    reviewPaths.add(item.path);
    const entry = entries.find((candidate) => candidate.path === item.path);
    review.push({
      id: `rj:${item.path}`,
      column: "review",
      title: item.title,
      tier: tierOf({ origin: item.origin, status: item.status }),
      status: item.status,
      domain: item.domainLabel,
      tokens: entry?.tokens ?? null,
      cites: entry?.citeCount ?? null,
      meta: "\u5DF2\u9A73\u56DE \xB7 30 \u5929\u9759\u9ED8\u4E2D\uFF0C\u64A4\u9500\u540E\u53EF\u6062\u590D",
      path: item.path,
      actions: [{ label: "\u64A4\u9500\u9A73\u56DE", kind: "undo-reject", path: item.path, primary: true }],
      info: false
    });
  }
  const fill = [];
  const pipeline = input.misses?.pipeline ?? {};
  const stageOf = (miss) => miss.state;
  for (const miss of [...pipeline["should-fill"] ?? [], ...pipeline.observing ?? []]) {
    fill.push({
      id: `f:${miss.query}`,
      column: "fill",
      title: `\u7F3A\u53E3\uFF1A${clip(miss.query, 28)}`,
      tier: "inference",
      status: stageOf(miss),
      domain: "\u672A\u547D\u4E2D",
      tokens: null,
      cites: miss.count,
      meta: `\u95EE\u8FC7 ${num(miss.count)} \u6B21 \xB7 ${num(miss.sessions)} \u4E2A\u4F1A\u8BDD`,
      query: miss.query,
      actions: [
        { label: "\u4E0D\u9700\u8981", kind: "dismiss", query: miss.query },
        { label: "\u5199\u8349\u7A3F", kind: "draft", query: miss.query, primary: true }
      ],
      info: true
    });
  }
  for (const miss of pipeline.verifying ?? []) {
    fill.push({
      id: `v:${miss.query}`,
      column: "fill",
      title: `\u9A8C\u8BC1\u4E2D\uFF1A${clip(miss.query, 26)}`,
      tier: "inference",
      status: "verifying",
      domain: "\u672A\u547D\u4E2D",
      tokens: null,
      cites: miss.hits,
      meta: miss.remainingDays === null ? "\u9A8C\u8BC1\u671F\u5269\u4F59\u5929\u6570\u7B97\u4E0D\u51FA\u6765" : `\u5269 ${num(miss.remainingDays)} \u5929 \xB7 \u5DF2\u547D\u4E2D ${num(miss.hits)} \u6B21`,
      query: miss.query,
      actions: miss.remainingDays === 0 ? [{ label: "\u9000\u56DE\uFF08\u8D85\u671F\u672A\u9A8C\u8BC1\uFF09", kind: "expire", query: miss.query, primary: true }] : [{ label: "\u4E0D\u9700\u8981", kind: "dismiss", query: miss.query }],
      info: true
    });
  }
  const flow = openInboxRows(input.inbox).map((row) => ({
    id: `i:${row.lineIndex}`,
    column: "flow",
    title: row.content,
    tier: "fact",
    status: row.state,
    domain: row.kind,
    tokens: null,
    cites: null,
    meta: `${row.kind} \xB7 \u8BB0\u4E8E ${row.date}`,
    lineIndex: row.lineIndex,
    actions: [
      { label: "\u4E22\u6389", kind: "drop", lineIndex: row.lineIndex },
      { label: "\u5B8C\u6210", kind: "done", lineIndex: row.lineIndex, primary: true }
    ],
    info: true
  }));
  const archived = entries.filter((entry) => entry.status === "archived").map((entry) => ({
    id: `a:${entry.path}`,
    column: "archived",
    title: entry.title,
    tier: tierOf(entry),
    status: entry.status,
    domain: entry.domainLabel,
    tokens: entry.tokens,
    cites: entry.citeCount,
    meta: `\u5DF2\u5F52\u6863 \xB7 ${num(entry.expiry.days)} \u5929\u524D\u6D3B\u8DC3`,
    path: entry.path,
    actions: [{ label: "\u6062\u590D", kind: "restore", path: entry.path, primary: true }],
    info: false
  }));
  return [
    { id: "pending", name: "\u5F85\u62CD\u677F", color: "var(--tier-inference-dot)", cards: pending, volume: pending.reduce((sum, card) => sum + (card.tokens ?? 0), 0), emptyText: "\u6CA1\u6709\u7B49\u4F60\u62CD\u677F\u7684" },
    { id: "review", name: "\u5F85\u590D\u6838", color: "var(--cost-resident)", cards: review, volume: review.reduce((sum, card) => sum + (card.tokens ?? 0), 0), emptyText: "\u6CA1\u6709\u5F85\u590D\u6838\u7684" },
    { id: "fill", name: "\u5F85\u8865\u5E93", color: "var(--status-danger-strong)", cards: fill, volume: 0, emptyText: "\u6CA1\u6709\u5F85\u8865\u5E93\u7684\u7F3A\u53E3" },
    { id: "flow", name: "\u6D41\u8F6C\u4E2D", color: "var(--interactive-primary)", cards: flow, volume: 0, emptyText: "\u8BB0\u5F55\u6D41\u91CC\u6CA1\u6709\u5F00\u7740\u7684\u6761\u76EE" },
    { id: "archived", name: "\u5DF2\u5F52\u6863", color: "var(--text-muted)", cards: archived, volume: 0, emptyText: "\u6682\u65E0\u5F52\u6863" }
  ];
}
function domainStats(entries) {
  const map = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const label = entry.domainLabel || entry.domain || "\u672A\u5F52\u7C7B";
    const current = map.get(label) ?? { domain: label, tokens: 0, cites: 0, count: 0 };
    current.tokens += entry.tokens;
    current.cites += entry.citeCount;
    current.count += 1;
    map.set(label, current);
  }
  return [...map.values()].sort((a, b) => b.tokens - a.tokens);
}
function squarify(items, width, height) {
  const total = items.reduce((sum, item) => sum + item.tokens, 0) || 1;
  const nodes = items.map((item) => ({ ...item, area: item.tokens / total * width * height }));
  const rects = [];
  let index = 0;
  let x = 0;
  let y = 0;
  let w = width;
  let h3 = height;
  const worst = (row, side) => {
    const sum = row.reduce((acc, item) => acc + item.area, 0);
    const max = Math.max(...row.map((item) => item.area));
    const min = Math.min(...row.map((item) => item.area));
    return Math.max(side * side * max / (sum * sum), sum * sum / (side * side * min));
  };
  while (index < nodes.length) {
    const side = Math.min(w, h3);
    let row = [nodes[index]];
    let cursor = index + 1;
    while (cursor < nodes.length) {
      const next = [...row, nodes[cursor]];
      if (worst(next, side) <= worst(row, side)) {
        row = next;
        cursor += 1;
      } else break;
    }
    const sum = row.reduce((acc, item) => acc + item.area, 0);
    if (w >= h3) {
      const stripW = sum / h3;
      let offsetY = y;
      for (const item of row) {
        const itemH = item.area / stripW;
        rects.push({ domain: item.domain, tokens: item.tokens, cites: item.cites, count: item.count, x, y: offsetY, w: stripW, h: itemH });
        offsetY += itemH;
      }
      x += stripW;
      w -= stripW;
    } else {
      const stripH = sum / w;
      let offsetX = x;
      for (const item of row) {
        const itemW = item.area / stripH;
        rects.push({ domain: item.domain, tokens: item.tokens, cites: item.cites, count: item.count, x: offsetX, y, w: itemW, h: stripH });
        offsetX += itemW;
      }
      y += stripH;
      h3 -= stripH;
    }
    index = cursor;
  }
  return rects;
}
function heatColor(cites, max) {
  const ratio = max <= 0 ? 0 : cites / max;
  if (ratio > 0.75) return "var(--heat-4)";
  if (ratio > 0.5) return "var(--heat-3)";
  if (ratio > 0.25) return "var(--heat-2)";
  return "var(--heat-1)";
}
function libraryRows(entries, filter, sort) {
  const query = filter.query.trim().toLowerCase();
  let rows = entries.filter((entry) => {
    if (filter.domain !== "all" && (entry.domainLabel || entry.domain) !== filter.domain) return false;
    if (filter.tier !== "all" && tierOf(entry) !== filter.tier) return false;
    if (filter.status !== "all" && entry.status !== filter.status) return false;
    if (query !== "" && !`${entry.title} ${entry.path} ${entry.domainLabel}`.toLowerCase().includes(query)) return false;
    return true;
  });
  rows = sort === "cost" ? [...rows].sort((a, b) => b.tokens - a.tokens) : [...rows].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.citeCount - a.citeCount || b.updatedAt.localeCompare(a.updatedAt));
  return rows;
}
function rhythmJudge(counts) {
  return counts.cards > 0 ? clip(`\u8FD9\u5468\u6709 ${counts.cards} \u4EF6\u8BE5\u505A\u7684\u4E8B`) : "\u8FD9\u5468\u4E0D\u7528\u7BA1";
}
function todoJudge(counts) {
  const total = counts.pending + counts.stale + counts.rejectedSilent + counts.fillable + counts.observing + counts.verifying + counts.flow;
  if (total === 0) return "\u4E09\u6BB5\u90FD\u7A7A\u4E86";
  return clip(`${total} \u4EF6\u538B\u7740\uFF0C\u5148\u6E05\u5F85\u62CD\u677F`);
}
function citeChartOf(citeWeeks, lastCitedAt) {
  if (citeWeeks === void 0 || citeWeeks.length === 0) {
    return { mode: "missing", caption: "\u8BFB\u4E0D\u5230\u5F15\u7528\u6D41\u6C34\uFF0C\u5148\u5F53\u300C\u2014\u300D\uFF0C\u4E0D\u5F53\u4E8B 0" };
  }
  const weeks = citeWeeks.length;
  const span = `${weeks} \u683C = \u8FD1 ${weeks} \u5468\uFF08\u6BCF\u683C 7 \u5929\uFF09`;
  if (citeWeeks.every((value) => value === 0)) {
    return { mode: "zero", weeks, caption: `${span} \xB7 \u4E00\u6761 cite \u90FD\u6CA1\u6709\uFF0C\u6240\u4EE5\u4E0D\u753B\u67F1` };
  }
  const recent = lastCitedAt === null || lastCitedAt === "" ? "" : ` \xB7 \u6700\u8FD1 ${lastCitedAt.slice(0, 10)}`;
  return { mode: "bars", bars: citeWeeks, caption: `${span}${recent}` };
}
function calendarOf(entries, year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const heat = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    if (entry.expiry.level === "fresh" && !entry.unscoped) continue;
    const at = Date.parse(entry.updatedAt !== "" && entry.updatedAt !== "\u2014" ? entry.updatedAt : entry.createdAt);
    if (!Number.isFinite(at)) continue;
    const date = new Date(at);
    if (date.getFullYear() !== year || date.getMonth() !== month) continue;
    const bucket = heat.get(date.getDate()) ?? { count: 0, items: [] };
    bucket.count += 1;
    if (bucket.items.length < 3) bucket.items.push(entry.title);
    heat.set(date.getDate(), bucket);
  }
  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const bucket = heat.get(day);
    const count2 = bucket?.count ?? 0;
    const level = count2 === 0 ? 0 : count2 === 1 ? 1 : count2 <= 3 ? 2 : 3;
    return { day, level, count: count2, items: bucket?.items ?? [] };
  });
}

// src/client/v10/parts.ts
var import_react6 = require("react");
var h2 = import_react6.createElement;
function TierBadge({ tier }) {
  const cls = tier === "fact" ? "mo10-b-fact" : tier === "principle" ? "mo10-b-pr" : "mo10-b-inf";
  return h2("span", { className: `mo10-badge ${cls}` }, tierLabel(tier));
}
function StatusBadge({ status }) {
  let cls = "mo10-b-gray";
  if (status === "confirmed" || status === "reinforced" || status === "active") cls = "mo10-b-ok";
  else if (status === "hypothesis" || status === "observed" || status === "stale" || status === "verifying") cls = "mo10-b-inf";
  else if (status === "rejected") cls = "mo10-b-bad";
  return h2("span", { className: `mo10-badge ${cls}` }, statusLabel(status));
}
function Badge2({ label, cls }) {
  return h2("span", { className: `mo10-badge ${cls}` }, label);
}
function Btn({ label, onClick, primary, danger, small, disabled, title }) {
  const cls = ["mo10-btn", primary === true ? "pri" : "", danger === true ? "danger" : "", small === true ? "sm" : ""].filter(Boolean).join(" ");
  return h2("button", { type: "button", className: cls, disabled: disabled === true, title, onClick: disabled === true ? void 0 : onClick }, label);
}
function ActorTag({ actor }) {
  const cls = actor === "human" ? "mo10-a-human" : actor === "agent" ? "mo10-a-agent" : "mo10-a-system";
  return h2("span", { className: `mo10-actor ${cls}` }, actorLabel(actor));
}
function Donut({ value, size = 52, color = "var(--status-ok)", label }) {
  const ratio = value === null ? 0 : Math.max(0, Math.min(1, value));
  const radius = size / 2 - 6;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * ratio;
  return h2(
    "svg",
    {
      width: size,
      height: size,
      viewBox: `0 0 ${size} ${size}`,
      role: "img",
      "aria-label": label ?? (value === null ? "\u7B97\u4E0D\u51FA\u6765" : `${Math.round(ratio * 100)}%`)
    },
    h2("circle", { cx: size / 2, cy: size / 2, r: radius, fill: "none", stroke: "var(--border-default)", strokeWidth: 7 }),
    h2("circle", {
      cx: size / 2,
      cy: size / 2,
      r: radius,
      fill: "none",
      stroke: color,
      strokeWidth: 7,
      strokeDasharray: `${dash} ${circumference}`,
      strokeLinecap: "round",
      transform: `rotate(-90 ${size / 2} ${size / 2})`
    }),
    value === null ? h2("text", { x: "50%", y: "55%", textAnchor: "middle", dominantBaseline: "middle", fill: "var(--text-muted)", fontSize: 13 }, "\u2014") : null
  );
}
function MiniBars({ values, width = 60, height = 30, color = "var(--interactive-primary)" }) {
  if (values.length === 0) return h2("span", { className: "mo10-muted" }, "\u2014");
  const max = Math.max(...values) || 1;
  const barWidth = width / values.length;
  return h2(
    "svg",
    { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" },
    values.map((value, index) => {
      const barHeight = value === 0 ? 2 : Math.max(2, value / max * (height - 2));
      return h2("rect", {
        key: index,
        x: (index * barWidth + 1).toFixed(1),
        y: (height - barHeight).toFixed(1),
        width: (barWidth - 2).toFixed(1),
        height: barHeight.toFixed(1),
        fill: color,
        fillOpacity: value === 0 ? 0.15 : 1,
        rx: 1
      });
    })
  );
}
function StackBar({ segments }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  return h2(
    "div",
    { className: "mo10-stack", role: "img", "aria-label": "\u6210\u672C\u6784\u6210" },
    segments.map((segment, index) => h2("i", {
      key: index,
      style: { width: `${segment.value / total * 100}%`, background: segment.color }
    }))
  );
}
function sizeWidth(tokens, maxTokens) {
  if (maxTokens <= 0) return "0%";
  return `${Math.max(4, Math.min(100, tokens / maxTokens * 100)).toFixed(1)}%`;
}
function KV({ label, value }) {
  return h2("div", { className: "mo10-kv" }, label, h2("b", null, value));
}

// src/client/v10/workbench.ts
var NAV = [
  { id: "today", label: "\u4ECA\u5929" },
  { id: "todo", label: "\u5F85\u529E" },
  { id: "library", label: "\u5E93" },
  { id: "rhythm", label: "\u8282\u5F8B" }
];
var COST_COLOR = {
  frame: "var(--cost-index)",
  catalog: "var(--cost-rules)",
  pinned: "var(--cost-resident)"
};
function PanelIcon({ size }) {
  return h2(MemoryIcon, { size: typeof size === "number" ? size : 18 });
}
function MemoryOpsPage(props) {
  const ctx = props.ctx;
  const data = useWorkbenchData(ctx);
  const [route, setRoute] = (0, import_react7.useState)("today");
  const [face, setFace] = (0, import_react7.useState)("content");
  const [selectedPath, setSelectedPath] = (0, import_react7.useState)("");
  const [query, setQuery] = (0, import_react7.useState)("");
  const [domain, setDomain] = (0, import_react7.useState)("all");
  const [tier, setTier] = (0, import_react7.useState)("all");
  const [status, setStatus] = (0, import_react7.useState)("all");
  const [notice, setNotice] = (0, import_react7.useState)(null);
  const [pending, setPending] = (0, import_react7.useState)(false);
  const [ledgerOpen, setLedgerOpen] = (0, import_react7.useState)(false);
  const [rejectPath, setRejectPath] = (0, import_react7.useState)("");
  const [rejectReason, setRejectReason] = (0, import_react7.useState)("");
  const [deletePath, setDeletePath] = (0, import_react7.useState)("");
  const [deleteReason, setDeleteReason] = (0, import_react7.useState)("");
  const [classifyPath, setClassifyPath] = (0, import_react7.useState)("");
  const [classifyMode, setClassifyMode] = (0, import_react7.useState)("branch");
  const [classifyProject, setClassifyProject] = (0, import_react7.useState)("");
  const [classifyBranch, setClassifyBranch] = (0, import_react7.useState)("");
  const [classifyKind, setClassifyKind] = (0, import_react7.useState)("mechanism");
  const [composeOpen, setComposeOpen] = (0, import_react7.useState)(false);
  const [composeScope, setComposeScope] = (0, import_react7.useState)("work");
  const [composeProject, setComposeProject] = (0, import_react7.useState)("");
  const [composeBranch, setComposeBranch] = (0, import_react7.useState)("main");
  const [composeKind, setComposeKind] = (0, import_react7.useState)("convention");
  const [composeTitle, setComposeTitle] = (0, import_react7.useState)("");
  const [composeBody, setComposeBody] = (0, import_react7.useState)("");
  const busy = (0, import_react7.useRef)(false);
  const requestedPane = usePaneRequest();
  (0, import_react7.useEffect)(() => {
    const next = consumePaneRequest();
    if (next === void 0) return;
    const map = { today: "today", todo: "todo", memory: "library", health: "rhythm", capture: "todo" };
    setNotice(null);
    setRoute(map[next] ?? "today");
  }, [requestedPane]);
  const run = (0, import_react7.useCallback)((action, success, undo) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    void action().then(() => {
      setNotice(success === void 0 ? null : {
        ok: true,
        text: success,
        undo: undo === void 0 ? void 0 : () => {
          void undo().then(() => {
            setNotice({ ok: true, text: "\u5DF2\u64A4\u9500" });
            data.reloadAll();
          }).catch((error) => {
            setNotice({ ok: false, text: hintOf(error) });
          });
        }
      });
      data.reloadAll();
    }).catch((error) => {
      setNotice({ ok: false, text: hintOf(error) });
    }).finally(() => {
      busy.current = false;
      setPending(false);
    });
  }, [data]);
  const act = (0, import_react7.useCallback)((button) => {
    const { kind, path, query: missQuery, lineIndex } = button;
    if (kind === "open-detail") {
      if (path !== void 0) {
        setSelectedPath(path);
        setRoute("detail");
      }
      return;
    }
    if (kind === "open-ledger") {
      setLedgerOpen(true);
      return;
    }
    if (kind === "goto-library") {
      setRoute("library");
      return;
    }
    if (kind === "goto-todo") {
      setRoute("todo");
      return;
    }
    if (kind === "goto-rhythm") {
      setRoute("rhythm");
      return;
    }
    if (kind === "confirm" && path !== void 0) {
      run(async () => {
        await confirmEntry(path);
      }, "\u5DF2\u786E\u8BA4 \xB7 \u8FDB\u5165\u68C0\u7D22\u4E0E\u63A8\u9001\u901A\u9053");
      return;
    }
    if (kind === "reject" && path !== void 0) {
      setRejectPath(path);
      setRejectReason("");
      return;
    }
    if (kind === "archive" && path !== void 0) {
      run(async () => {
        await archiveEntry(path);
      }, "\u5DF2\u5F52\u6863\uFF08\u672A\u5220\u9664\uFF0C\u53EF\u8FFD\u6EAF\uFF09");
      return;
    }
    if (kind === "keep" && path !== void 0) {
      run(async () => {
        await keepEntry(path);
      }, "\u5DF2\u518D\u7559 90 \u5929");
      return;
    }
    if (kind === "restore" && path !== void 0) {
      run(async () => {
        await restoreEntry(path);
      }, "\u5DF2\u6062\u590D\u4E3A\u5DF2\u786E\u8BA4");
      return;
    }
    if (kind === "undo-reject" && path !== void 0) {
      run(async () => {
        await undoReject(path);
      }, "\u5DF2\u64A4\u9500\u9A73\u56DE \xB7 \u56DE\u5230\u300C\u5DF2\u5F3A\u5316\u300D(0.7)");
      return;
    }
    if (kind === "draft" && missQuery !== void 0) {
      run(async () => {
        await draftMiss(missQuery);
      }, "\u8349\u7A3F\u5DF2\u5199\u8FDB INBOX \xB7 \u843D\u6863\u4ECD\u8981\u4F60\u70B9\u5934");
      return;
    }
    if (kind === "dismiss" && missQuery !== void 0) {
      run(async () => {
        await dismissMiss(missQuery);
      }, "30 \u5929\u5185\u4E0D\u518D\u51FA\u73B0\uFF08\u8BA1\u6570\u4FDD\u7559\uFF09");
      return;
    }
    if (kind === "expire" && missQuery !== void 0) {
      run(async () => {
        await expireMiss(missQuery);
      }, "\u5DF2\u9000\u56DE\u5F85\u8865\u5E93\uFF08\u9A8C\u8BC1\u8BB0\u5F55\u4FDD\u7559\uFF09");
      return;
    }
    if (kind === "done" && lineIndex !== void 0) {
      run(async () => {
        await setInboxState(lineIndex, "done");
      }, "\u5DF2\u6807\u5B8C\u6210");
      return;
    }
    if (kind === "drop" && lineIndex !== void 0) {
      run(async () => {
        await setInboxState(lineIndex, "dropped");
      }, "\u5DF2\u4E22\u6389");
      return;
    }
  }, [run]);
  const togglePin = (0, import_react7.useCallback)((path, pinned) => {
    run(
      async () => {
        await setPinned(path, pinned);
      },
      pinned ? "\u5DF2\u6253\u5F00\u7F6E\u9876\uFF08\u6BCF\u4E2A\u8BF7\u6C42\u90FD\u4F1A\u4E3A\u5B83\u4ED8\u8D39\uFF09" : "\u5DF2\u5173\u95ED\u7F6E\u9876\uFF08\u6BCF\u4E2A\u8BF7\u6C42\u5C11\u4ED8\u4E00\u6B21\uFF09",
      async () => {
        await setPinned(path, !pinned);
      }
    );
  }, [run]);
  const dropCard = (0, import_react7.useCallback)((column, path) => {
    if (column === "review") {
      run(async () => {
        await deferEntry(path);
      }, "\u5DF2\u6807\u5F85\u590D\u6838\uFF08\u964D\u6743\u4FDD\u7559\uFF09");
      return;
    }
    if (column === "archived") {
      run(async () => {
        await archiveEntry(path);
      }, "\u5DF2\u5F52\u6863\uFF08\u672A\u5220\u9664\uFF09");
      return;
    }
  }, [run]);
  const counts = countsOf({
    snapshot: data.snapshot.data,
    overview: data.overview.data,
    bill: data.bill.data,
    inbox: data.inbox.data,
    misses: data.misses.data,
    rhythm: data.rhythm.data
  });
  const filter = { domain, tier, status, query };
  const viewCtx = {
    data,
    counts,
    pending,
    act,
    run,
    openLedger: () => {
      setLedgerOpen(true);
    },
    go: (next) => {
      setNotice(null);
      setRoute(next);
    },
    openDetail: (path) => {
      setNotice(null);
      setSelectedPath(path);
      setRoute("detail");
    },
    requestReject: (path) => {
      setRejectPath(path);
      setRejectReason("");
    },
    requestDelete: (path) => {
      setDeletePath(path);
      setDeleteReason("");
    },
    requestClassify: (path, mode) => {
      const entry = memoryEntries(data.snapshot.data).find((item) => item.path === path);
      setClassifyPath(path);
      setClassifyMode(mode);
      setClassifyProject(entry?.project ?? "");
      setClassifyBranch(mode === "shared" ? "_shared" : entry?.branch ?? "main");
      setClassifyKind("mechanism");
    },
    requestCreate: () => {
      const scope = data.snapshot.data?.scope;
      const project = scope?.project ?? "";
      setComposeTitle("");
      setComposeBody("");
      setComposeKind("convention");
      setComposeProject(project);
      setComposeBranch(scope?.branch ?? "main");
      setComposeScope(project === "" ? "personal" : "work");
      setComposeOpen(true);
    },
    togglePin,
    dropCard,
    face,
    setFace,
    filter,
    setFilter: (next) => {
      setDomain(next.domain);
      setTier(next.tier);
      setStatus(next.status);
      setQuery(next.query);
    }
  };
  const openReject = rejectPath !== "";
  const submitReject = () => {
    const path = rejectPath;
    const reason = rejectReason.trim();
    if (path === "" || reason === "") return;
    setRejectPath("");
    setRejectReason("");
    run(
      async () => {
        await rejectEntry(path, reason);
      },
      "\u5DF2\u9A73\u56DE \xB7 30 \u5929\u9759\u9ED8\uFF08\u53EF\u64A4\u9500\uFF09",
      async () => {
        await undoReject(path);
      }
    );
  };
  const openDelete = deletePath !== "";
  const submitDelete = () => {
    const path = deletePath;
    const reason = deleteReason.trim();
    if (path === "" || reason === "") return;
    setDeletePath("");
    setDeleteReason("");
    run(async () => {
      await deleteEntry(path, reason);
      setNotice(null);
      setRoute("library");
      setSelectedPath("");
    }, "\u5DF2\u5F7B\u5E95\u5220\u9664 \xB7 \u53EA\u5269\u4E8B\u4EF6\u6D41\u91CC\u90A3\u6761\u8BB0\u5F55");
  };
  const openClassify = classifyPath !== "";
  const closeClassify = () => {
    setClassifyPath("");
  };
  const submitClassify = () => {
    const path = classifyPath;
    if (path === "") return;
    const project = classifyProject.trim();
    const branch = classifyMode === "shared" ? "_shared" : classifyBranch.trim();
    setClassifyPath("");
    run(async () => {
      await reclassifyEntry({
        path,
        project,
        branch,
        knowledgeKind: branch === "_shared" ? classifyKind : void 0,
        reason: `\u754C\u9762\u5F52\u7C7B\uFF1A${project === "" ? "\u4E2A\u4EBA\u57DF" : `${project}/${branch}`}`
      });
      setRoute("library");
      setSelectedPath("");
    }, "\u5DF2\u5F52\u7C7B \xB7 \u53EF\u89C1\u8303\u56F4\u6309\u65B0\u76EE\u5F55\u91CD\u7B97");
  };
  const openCompose = composeOpen;
  const submitCompose = () => {
    const title = composeTitle.trim();
    if (title === "") return;
    const project = composeScope === "work" ? composeProject.trim() : "";
    const branch = composeScope === "work" ? composeBranch.trim() : "";
    setComposeOpen(false);
    run(async () => {
      await createMemory({
        title,
        body: composeBody,
        project,
        branch,
        knowledgeKind: composeKind
      });
    }, `\u5DF2\u8BB0\u5165${project === "" ? "\u4E2A\u4EBA\u57DF" : `\u5DE5\u4F5C\u57DF \xB7 ${project}/${branch}`}`);
  };
  (0, import_react7.useEffect)(() => {
    if (!ledgerOpen) return;
    const onKey = (event) => {
      if (event.key === "Escape") setLedgerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [ledgerOpen]);
  let content;
  if (route === "todo") content = h2(TodoView, { ctx: viewCtx });
  else if (route === "library") content = h2(LibraryView, { ctx: viewCtx });
  else if (route === "rhythm") content = h2(RhythmView, { ctx: viewCtx });
  else if (route === "detail") content = h2(DetailRoute, { ctx: viewCtx, path: selectedPath });
  else content = h2(TodayView, { ctx: viewCtx });
  const activeRoute = route === "detail" ? "library" : route;
  return h2(
    "div",
    { className: "mo10", "data-route": route },
    h2(Topbar, {
      route: activeRoute,
      resident: counts.resident,
      query,
      onQuery: (value) => {
        setQuery(value);
        setRoute(value === "" ? route : "library");
      },
      onNav: (next) => {
        setNotice(null);
        setRoute(next);
      },
      onLedger: () => {
        setLedgerOpen(true);
      },
      onRefresh: data.reloadAll
    }),
    notice === null ? null : h2(
      "div",
      { className: "mo10-notice", "data-tone": notice.ok ? "ok" : "err", role: "status" },
      h2("span", null, notice.text),
      notice.undo === void 0 ? null : h2("button", { type: "button", onClick: notice.undo }, "\u64A4\u9500")
    ),
    h2("main", { className: "mo10-main", id: "mo10-pane" }, content),
    ledgerOpen ? h2(LedgerDrawer, {
      bill: data.bill.data,
      catalog: catalogFrom(data),
      pending,
      onClose: () => {
        setLedgerOpen(false);
      },
      onToggle: togglePin
    }) : null,
    openReject ? h2(RejectDialog, {
      reason: rejectReason,
      onReason: setRejectReason,
      onCancel: () => {
        setRejectPath("");
        setRejectReason("");
      },
      onConfirm: submitReject
    }) : null,
    openDelete ? h2(DeleteDialog, {
      reason: deleteReason,
      onReason: setDeleteReason,
      onCancel: () => {
        setDeletePath("");
        setDeleteReason("");
      },
      onConfirm: submitDelete
    }) : null,
    openClassify ? h2(ClassifyDialog, {
      path: classifyPath,
      mode: classifyMode,
      project: classifyProject,
      branch: classifyBranch,
      knowledgeKind: classifyKind,
      onProject: setClassifyProject,
      onBranch: setClassifyBranch,
      onKind: setClassifyKind,
      onCancel: closeClassify,
      onConfirm: submitClassify
    }) : null,
    openCompose ? h2(ComposeDialog, {
      scope: composeScope,
      project: composeProject,
      branch: composeBranch,
      kind: composeKind,
      title: composeTitle,
      body: composeBody,
      onScope: setComposeScope,
      onProject: setComposeProject,
      onBranch: setComposeBranch,
      onKind: setComposeKind,
      onTitle: setComposeTitle,
      onBody: setComposeBody,
      onCancel: () => {
        setComposeOpen(false);
      },
      onConfirm: submitCompose
    }) : null
  );
}
function Topbar({ route, resident, query, onQuery, onNav, onLedger, onRefresh }) {
  return h2(
    "header",
    { className: "mo10-topbar" },
    h2("div", { className: "mo10-brand" }, h2("span", { className: "mo10-mark", "aria-hidden": "true" }, MemoryIcon({ size: 13 })), "\u8BB0\u5FC6\u5E93"),
    h2(
      "nav",
      { className: "mo10-nav", role: "tablist", "aria-label": "\u5DE5\u4F5C\u9762" },
      NAV.map((item) => h2("button", {
        key: item.id,
        type: "button",
        role: "tab",
        className: `mo10-navbtn${route === item.id ? " on" : ""}`,
        "aria-selected": route === item.id ? "true" : "false",
        onClick: () => {
          onNav(item.id);
        }
      }, item.label))
    ),
    h2("div", { className: "mo10-grow" }),
    h2(
      "label",
      { className: "mo10-search" },
      h2("span", { "aria-hidden": "true" }, "\u2315"),
      h2("input", {
        type: "search",
        value: query,
        placeholder: "\u641C\u7D22\u8BB0\u5FC6 / \u547D\u4EE4",
        "aria-label": "\u641C\u7D22\u8BB0\u5FC6\u6216\u547D\u4EE4",
        onChange: (event) => {
          onQuery(event.target.value);
        }
      })
    ),
    h2("button", {
      type: "button",
      className: "mo10-ledgerbtn",
      onClick: onRefresh,
      title: "\u91CD\u65B0\u626B\u63CF\u78C1\u76D8\uFF0C\u53D6\u6700\u65B0\u6570\u636E\uFF08\u5207\u56DE\u672C\u9875\u65F6\u4E5F\u4F1A\u81EA\u52A8\u5237\u65B0\uFF09",
      "aria-label": "\u5237\u65B0\u8BB0\u5FC6\u5E93\u6570\u636E"
    }, "\u5237\u65B0"),
    h2("button", {
      type: "button",
      className: "mo10-ledgerbtn",
      onClick: onLedger,
      title: "\u8D26\u672C\uFF1A\u6BCF\u8BF7\u6C42\u6210\u672C\u62C6\u6210\u53EF\u5173\u7684\u884C"
    }, "\u8D26\u672C ", h2("b", null, num(resident)))
    /* 原来最右侧有个纯装饰的「我」头像按钮：没有点击行为，却占着黄金位置，已删。 */
  );
}
function StateBlock({ phase, retry, title, text }) {
  if (phase === "loading") {
    return h2(
      "div",
      { className: "mo10-skel", "aria-label": "\u8BFB\u53D6\u4E2D" },
      Array.from({ length: 5 }, (_, index) => h2("i", { key: index }))
    );
  }
  return h2(
    "div",
    { className: "mo10-state", role: phase === "error" ? "alert" : "status" },
    h2("h3", null, title),
    h2("p", null, text),
    phase === "error" ? Btn({ label: "\u91CD\u8BD5", onClick: retry }) : null
  );
}
function panel(title, note, body) {
  return h2(
    "section",
    { className: "mo10-panel" },
    h2("div", { className: "mo10-panel-h" }, h2("span", null, title), h2("span", { className: "mo10-hint" }, note)),
    body
  );
}
function badges(items) {
  return h2(
    "span",
    { style: { display: "inline-flex", gap: 6, flexWrap: "wrap" } },
    items.map((item, index) => h2(Badge2, { key: index, label: item.label, cls: item.cls }))
  );
}
function TodayView({ ctx }) {
  const { data, counts, act, openLedger, togglePin, pending } = ctx;
  const phase = phaseOf([data.snapshot, data.overview, data.bill, data.misses, data.rhythm], counts.entries === 0 && counts.flow === 0);
  const bill = data.bill.data;
  const rows = bill?.rows ?? [];
  const total = bill?.total ?? counts.resident ?? 0;
  const costStrip = h2(
    "section",
    { className: "mo10-coststrip", "aria-label": "\u6BCF\u8BF7\u6C42\u5E38\u9A7B\u6210\u672C" },
    h2(
      "div",
      null,
      h2("div", { className: "label" }, "\u6BCF\u8BF7\u6C42\u5E38\u9A7B\u6210\u672C"),
      h2("div", { className: "big" }, num(total), " ", h2("small", null, "tokens / \u8BF7\u6C42")),
      h2(
        "div",
        { className: "label" },
        counts.injected === null ? "\u7F6E\u9876\u6CE8\u5165\u6BB5\u7B97\u4E0D\u51FA\u6765\uFF08\u2014\uFF09" : `\u5176\u4E2D ${num(counts.injected)} \u5F53\u524D\u53EF\u5173`
      )
    ),
    h2(
      "div",
      null,
      StackBar({ segments: rows.map((row) => ({ value: row.tokens, color: COST_COLOR[row.id] ?? "var(--cost-index)" })) }),
      h2(
        "div",
        { className: "mo10-legend" },
        rows.map((row) => h2(
          "span",
          { key: row.id },
          h2("span", { className: "mo10-lg", style: { background: COST_COLOR[row.id] ?? "var(--cost-index)" } }),
          row.name,
          " ",
          h2("b", null, num(row.tokens))
        ))
      )
    ),
    h2("div", { className: "mo10-grow" }),
    Btn({
      label: `\u67E5\u770B\u6210\u672C\u660E\u7EC6 \xB7 ${num(bill?.closableRows ?? 0)} \u884C\u53EF\u5173 \u2192`,
      onClick: openLedger,
      primary: true
    })
  );
  if (phase === "error" || phase === "loading") {
    return StateBlock({
      phase: phase === "error" ? "error" : "loading",
      retry: data.reloadAll,
      title: phase === "error" ? "\u8BFB\u4E0D\u5230\u4ECA\u5929\u7684\u6570\u636E" : "\u6B63\u5728\u8BFB\u53D6\u4ECA\u5929\u7684\u6570\u636E",
      text: phase === "error" ? "\u6865\u6CA1\u6709\u8FD4\u56DE\u6570\u636E\u3002\u5E93\u6587\u4EF6\u8FD8\u5728\uFF0C\u91CD\u53D6\u4E00\u6B21\u5C31\u597D\u3002" : "\u6B63\u5728\u4ECE\u78C1\u76D8\u53D6\u5FEB\u7167\u3001\u603B\u89C8\u4E0E\u8D26\u672C\u3002"
    });
  }
  if (phase === "empty") {
    return h2(
      "div",
      { className: "mo10-today" },
      costStrip,
      StateBlock({
        phase: "empty",
        retry: data.reloadAll,
        title: "\u73B0\u5728\u6CA1\u6709\u538B\u7740\u7684\u4E8B",
        text: "\u5F85\u62CD\u677F 0 \u6761\u3001\u6D41\u8F6C\u4E2D 0 \u6761\u3001\u5F85\u8865\u5E93 0 \u6761\u2014\u2014\u4F46\u6BCF\u8BF7\u6C42\u6210\u672C\u7167\u4ED8\uFF0C\u89C1\u4E0A\u3002"
      })
    );
  }
  const items = todayActions({
    snapshot: data.snapshot.data,
    overview: data.overview.data,
    bill,
    inbox: data.inbox.data,
    misses: data.misses.data,
    rhythm: data.rhythm.data
  });
  const misses = data.misses.data;
  const overview = data.overview.data;
  const retireCount = counts.retire;
  const staleCount = counts.stale;
  const fillCount = counts.fillable;
  const pendingCount = counts.pending;
  const rejectedSilent = counts.rejectedSilent;
  return h2(
    "div",
    { className: "mo10-today" },
    costStrip,
    h2(
      "div",
      { className: "mo10-kpis" },
      kpi(
        "\u547D\u4E2D\u7387",
        pct(overview?.kpi.hitRate),
        "\u8FD1 30 \u5929 \xB7 \u89C2\u5BDF\u76EE\u6807",
        Donut({ value: overview?.kpi.hitRate ?? null, size: 52 })
      ),
      kpi(
        "\u8FC7\u671F\u7387",
        pct(overview?.kpi.expireRate),
        "\u9010\u6708\u4E0B\u964D\u76EE\u6807",
        Donut({ value: overview?.kpi.expireRate ?? null, size: 52, color: "var(--status-danger)" })
      ),
      kpi(
        "\u5F85\u4F60\u5904\u7406",
        `${num(pendingCount + staleCount + rejectedSilent)} \u6761`,
        "\u5F85\u62CD\u677F / \u5F85\u590D\u6838 / \u5DF2\u9A73\u56DE",
        MiniBars({ values: [pendingCount, staleCount, rejectedSilent], width: 62, height: 30 })
      ),
      kpi(
        "\u672C\u5468\u7EF4\u62A4",
        `${num(counts.cards)} \u4EF6`,
        `\u5230\u671F ${num(retireCount)} \xB7 \u8865\u5E93 ${num(fillCount)}`,
        MiniBars({ values: [retireCount, staleCount, fillCount], width: 62, height: 30, color: "var(--cost-resident)" })
      )
    ),
    h2(
      "div",
      { className: "mo10-main2" },
      panel(
        "\u4ECA\u5929\u8BE5\u505A\u4EC0\u4E48",
        "\u6BCF\u6761\u7EBF\u7D22\u90FD\u843D\u5230\u4E00\u4E2A\u52A8\u4F5C",
        h2(
          "div",
          { className: "mo10-panel-b", style: { padding: "4px 10px", overflow: "auto" } },
          items.length === 0 ? h2(
            "div",
            { className: "mo10-muted", style: { padding: 26, textAlign: "center" } },
            "\u4ECA\u5929\u6CA1\u6709\u9700\u8981\u4F60\u5904\u7406\u7684\u4E8B \u2014\u2014 \u7A7A\u6001\u8BF4\u771F\u8BDD\uFF0C\u4E0D\u51D1\u6570\u3002"
          ) : items.map((item) => actionRow(item, act))
        )
      ),
      h2(
        "div",
        { className: "mo10-rightcol" },
        panel(
          "\u6BCF\u8BF7\u6C42\u6210\u672C \xB7 \u9010\u6761\u660E\u7EC6",
          "\u53EA\u5C55\u793A\u4E0E\u5EFA\u8BAE",
          h2(
            "div",
            { className: "mo10-panel-b", style: { paddingTop: 6 } },
            ledgerRows(rows, data, pending, togglePin, openLedger)
          )
        ),
        panel(
          "\u53EC\u56DE\u5065\u5EB7",
          "\u641C\u5230 \u2260 \u7528\u5230",
          h2(
            "div",
            { className: "mo10-panel-b" },
            h2(
              "div",
              { className: "mo10-health3", style: { marginBottom: 12 } },
              Donut({ value: overview?.kpi.hitRate ?? null, size: 72 }),
              h2(
                "div",
                null,
                KV({ label: "\u547D\u4E2D\u7387", value: pct(overview?.kpi.hitRate) }),
                KV({ label: "\u672A\u547D\u4E2D\u603B\u6570", value: num(misses?.total ?? null) })
              )
            ),
            h2("div", { className: "mo10-sec", style: { marginBottom: 8 } }, "\u8FC7\u671F\u6F0F\u6597"),
            funnelRow("\u5728\u7528", counts.confirmed, Math.max(1, counts.entries), "var(--cost-index)"),
            funnelRow("\u6807\u7070", counts.stale, Math.max(1, counts.entries), "var(--status-warn)"),
            funnelRow("\u5DF2\u5F52\u6863", counts.archived, Math.max(1, counts.entries), "var(--text-muted)"),
            h2("div", { className: "mo10-sec", style: { margin: "14px 0 6px" } }, "\u672A\u547D\u4E2D\u6309\u72B6\u6001"),
            missingBars(misses)
          )
        )
      )
    )
  );
}
function kpi(label, value, sub, viz) {
  return h2(
    "div",
    { className: "mo10-kpi" },
    h2("div", { className: "label" }, label),
    h2("div", { className: "val" }, value),
    h2("div", { className: "sub" }, sub),
    h2("div", { className: "viz" }, viz)
  );
}
function actionRow(item, act) {
  const tone = item.tone === "err" ? "var(--status-danger-strong)" : item.tone === "warn" ? "var(--tier-inference-dot)" : "var(--text-muted)";
  return h2(
    "div",
    { key: item.id, className: "mo10-act" },
    h2("span", { className: "mo10-dot", style: { background: tone } }),
    h2(
      "div",
      { className: "txt" },
      h2("div", { className: "t" }, item.title),
      h2("div", { className: "m" }, badges(item.badges), h2("span", null, item.meta))
    ),
    h2("div", { className: "mo10-impact" }, item.impact),
    h2(
      "div",
      { className: "mo10-actbtns" },
      item.buttons.map((button, index) => h2(Btn, {
        key: index,
        label: button.label,
        primary: button.primary === true,
        small: true,
        onClick: () => {
          act(button);
        }
      }))
    )
  );
}
function catalogFrom(data) {
  const items = data.overview.data?.resident.items ?? [];
  const fromOverview = items.filter((item) => item.kind === "catalog").map((item) => ({ name: item.title, tokens: item.tokens }));
  const list = fromOverview.length > 0 ? fromOverview : data.bill.data?.catalogEntries ?? [];
  return [...list].sort((a, b) => b.tokens - a.tokens);
}
function ledgerRows(rows, data, pending, toggle, openLedger) {
  const bill = data.bill.data;
  const max = Math.max(1, ...rows.map((row) => row.tokens));
  const catalogEntries = catalogFrom(data);
  const maxSkill = Math.max(1, ...catalogEntries.map((entry) => entry.tokens));
  return h2(
    "div",
    null,
    rows.map((row) => h2(
      "div",
      { key: row.id, className: `mo10-lrow${row.tokens === 0 ? " mo10-off" : ""}` },
      h2("span", { className: "mo10-dot", style: { background: COST_COLOR[row.id] ?? "var(--cost-index)" } }),
      h2("span", { className: "nm", title: `${row.name} \xB7 ${row.detail}` }, row.name),
      h2(
        "div",
        { className: "bar" },
        h2(
          "div",
          { className: "mo10-tinybar" },
          h2("i", { style: { width: `${(row.tokens / max * 100).toFixed(0)}%`, background: COST_COLOR[row.id] ?? "var(--cost-index)" } })
        )
      ),
      h2("span", { className: "tk" }, num(row.tokens)),
      row.closable ? Btn({ label: "\u8D26\u672C", small: true, onClick: openLedger }) : h2("span", { className: "tk", style: { width: 26, textAlign: "center" } }, "\u2014")
    )),
    /* skill description 逐条：catalog 行通常是常驻前缀里最大的一块，只报总数看不出该关谁。 */
    catalogEntries.length > 0 ? h2(
      "div",
      null,
      h2("div", { className: "mo10-sec", style: { margin: "12px 0 4px" } }, "skill description \u660E\u7EC6 \xB7 \u505C\u7528\u5BF9\u5E94 skill \u5373\u7701"),
      catalogEntries.map((entry) => h2(
        "div",
        { key: entry.name, className: "mo10-lrow" },
        h2("span", { className: "mo10-dot", style: { background: "var(--cost-rules)" } }),
        h2("span", { className: "nm", title: entry.name }, entry.name),
        h2(
          "div",
          { className: "bar" },
          h2("div", { className: "mo10-tinybar" }, h2("i", { style: { width: `${(entry.tokens / maxSkill * 100).toFixed(0)}%`, background: "var(--cost-rules)" } }))
        ),
        h2("span", { className: "tk" }, num(entry.tokens)),
        h2("span", { className: "tk", style: { width: 26, textAlign: "center" } }, "\u2014")
      ))
    ) : null,
    bill !== void 0 && bill.pinnedEntries.length > 0 ? h2(
      "div",
      null,
      h2("div", { className: "mo10-sec", style: { margin: "12px 0 4px" } }, "\u7F6E\u9876\u9010\u6761 \xB7 \u5173\u6389\u7ACB\u523B\u7701"),
      bill.pinnedEntries.map((entry) => h2(
        "div",
        { key: entry.path, className: "mo10-lrow" },
        h2("span", { className: "mo10-dot", style: { background: "var(--cost-resident)" } }),
        h2("span", { className: "nm", title: entry.title }, entry.title),
        h2(
          "div",
          { className: "bar" },
          h2("div", { className: "mo10-tinybar" }, h2("i", { style: { width: "100%", background: "var(--cost-resident)" } }))
        ),
        h2("span", { className: "tk" }, num(entry.tokens)),
        Btn({ label: "\u5173", small: true, disabled: pending, onClick: () => {
          toggle(entry.path, false);
        } })
      ))
    ) : null,
    bill !== void 0 && rows.length > 0 ? h2(
      "p",
      { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 8, lineHeight: 1.5 } },
      "skill \u4E0E\u6846\u67B6\u8981\u7528\u6237\u53BB\u5916\u90E8\u8C03\u6574\uFF08\u5728 Plugins / skills \u91CC\u505C\u7528\u63D2\u4EF6\u6216\u7CBE\u7B80 description\uFF09\uFF1B\u7F6E\u9876\u662F\u552F\u4E00\u80FD\u5728\u672C\u9762\u677F\u76F4\u63A5\u5173\u7684\u884C\u3002"
    ) : null
  );
}
function funnelRow(label, value, denominator, color) {
  return h2(
    "div",
    { className: "mo10-fn" },
    h2("span", { className: "fl" }, label),
    h2("div", { className: "fb", style: { width: `${Math.max(4, Math.min(100, value / denominator * 100))}%`, background: color } }),
    h2("span", { className: "fv" }, num(value))
  );
}
function missingBars(misses) {
  if (misses === void 0) return h2("span", { className: "mo10-muted" }, "\u2014");
  const counts = misses.counts;
  return h2(
    "div",
    null,
    ["observing", "should-fill", "drafting", "verifying", "verified"].map((stage) => h2(
      "div",
      { key: stage, className: "mo10-brow" },
      h2("span", { className: "bl" }, stageName(stage)),
      h2("div", { className: "bt" }, h2("i", {
        style: {
          width: `${Math.min(100, (counts[stage] ?? 0) / Math.max(1, misses.total) * 100)}%`,
          background: stage === "should-fill" ? "var(--status-danger-strong)" : "var(--cost-resident)"
        }
      })),
      h2("span", { className: "bv" }, num(counts[stage] ?? 0))
    ))
  );
}
function stageName(stage) {
  if (stage === "observing") return "\u89C2\u5BDF\u4E2D";
  if (stage === "should-fill") return "\u8BE5\u8865\u4E86";
  if (stage === "drafting") return "\u8349\u7A3F";
  if (stage === "verifying") return "\u9A8C\u8BC1\u4E2D";
  return "\u5DF2\u9A8C\u8BC1";
}
function TodoView({ ctx }) {
  const { data, counts, act, dropCard, openDetail } = ctx;
  const phase = phaseOf([data.snapshot, data.inbox, data.misses], counts.pending + counts.stale + counts.rejectedSilent + counts.fillable + counts.flow === 0);
  if (phase !== "ready") {
    return StateBlock({
      phase: phase === "error" ? "error" : phase === "empty" ? "empty" : "loading",
      retry: data.reloadAll,
      title: phase === "error" ? "\u8BFB\u4E0D\u5230\u5F85\u529E" : "\u4E09\u6BB5\u90FD\u7A7A\u4E86",
      text: phase === "error" ? "\u6865\u6CA1\u6709\u8FD4\u56DE\u6570\u636E\u3002\u5F85\u529E\u4E0D\u4F1A\u6D88\u5931\u2014\u2014\u5E93\u6587\u4EF6\u8FD8\u5728\u3002" : "\u5F85\u62CD\u677F 0\u3001\u6D41\u8F6C\u4E2D 0\u3001\u5F85\u8865\u5E93 0\u3002\u7A7A\u6BB5\u4E0D\u9690\u85CF\uFF0C\u4E5F\u4E0D\u51D1\u6570\u3002"
    });
  }
  const columns = boardColumns({ snapshot: data.snapshot.data, inbox: data.inbox.data, misses: data.misses.data });
  return h2(
    "div",
    { className: "mo10-boardwrap" },
    h2(
      "div",
      { className: "mo10-subbar" },
      h2("h2", null, "\u5F85\u529E \xB7 \u6309\u72B6\u6001\u6D41\u8F6C"),
      h2("span", { className: "mo10-chip" }, "\u62D6\u62FD\u5361\u7247\u8DE8\u5217\u6D41\u8F6C\uFF08\u4E5F\u53EF\u7528\u5361\u7247\u6309\u94AE\uFF09"),
      h2("div", { className: "mo10-grow" }),
      h2("span", { className: "mo10-muted", style: { fontSize: "var(--fs-sm)" } }, todoJudge(counts))
    ),
    h2(
      "div",
      { className: "mo10-board" },
      columns.map((column) => h2(BoardColumnView, { key: column.id, column, act, dropCard, openDetail }))
    )
  );
}
function BoardColumnView({ column, act, dropCard, openDetail }) {
  const [over, setOver] = (0, import_react7.useState)(false);
  const accepts = column.id === "review" || column.id === "archived";
  return h2(
    "section",
    {
      className: `mo10-col${over ? " drop" : ""}`,
      onDragOver: (event) => {
        if (!accepts) return;
        event.preventDefault();
        setOver(true);
      },
      onDragLeave: () => {
        setOver(false);
      },
      onDrop: (event) => {
        setOver(false);
        if (!accepts) return;
        event.preventDefault();
        const path = event.dataTransfer.getData("text/mo10-path");
        if (path !== "") dropCard(column.id, path);
      }
    },
    h2(
      "div",
      { className: "mo10-col-h" },
      h2("span", { className: "nm" }, column.name),
      h2("span", { className: "cnt", style: { background: column.color } }, num(column.cards.length)),
      h2("span", { className: "vol" }, column.volume > 0 ? `${num(column.volume)} tok` : "")
    ),
    h2("div", { className: "mo10-colbar", style: { background: column.color } }),
    h2(
      "div",
      { className: "mo10-cards" },
      column.cards.length === 0 ? h2("div", { className: "mo10-bempty" }, column.emptyText) : column.cards.map((card) => h2(BoardCardView, { key: card.id, card, act, openDetail }))
    )
  );
}
function BoardCardView({ card, act, openDetail }) {
  const [dragging, setDragging] = (0, import_react7.useState)(false);
  const max = 400;
  return h2(
    "div",
    {
      className: `mo10-card${card.info ? " info" : ""}${dragging ? " dragging" : ""}`,
      draggable: !card.info && card.path !== void 0,
      onDragStart: (event) => {
        if (card.path === void 0) return;
        event.dataTransfer.setData("text/mo10-path", card.path);
        setDragging(true);
      },
      onDragEnd: () => {
        setDragging(false);
      },
      onClick: card.path === void 0 ? void 0 : () => {
        openDetail(card.path);
      }
    },
    h2(
      "div",
      { className: "mo10-bhead" },
      h2("div", { className: "bt" }, card.title),
      card.info ? null : h2("span", { className: "mo10-grip", "aria-hidden": "true", title: "\u62D6\u52A8" }, "\u283F")
    ),
    h2(
      "div",
      { className: "bmeta" },
      TierBadge({ tier: card.tier }),
      StatusBadge({ status: card.status })
    ),
    card.tokens === null ? null : h2(
      "div",
      { className: "brow2" },
      h2("span", { className: "blab" }, "\u4F53\u79EF"),
      h2("span", { className: "tb2bar" }, h2("i", { style: { width: sizeWidth(card.tokens, max) } })),
      h2("span", { className: "bnum" }, num(card.tokens))
    ),
    card.cites === null ? null : h2(
      "div",
      { className: "brow2" },
      h2("span", { className: "blab" }, card.info ? "\u6B21\u6570" : "\u5F15\u7528"),
      h2("span", { className: "bnum" }, `${num(card.cites)} ${card.info ? "\u6B21" : "\u6B21"}`)
    ),
    h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", lineHeight: 1.5 } }, card.meta),
    h2(
      "div",
      { className: "bacts", onClick: (event) => {
        event.stopPropagation();
      } },
      card.actions.map((button, index) => h2(Btn, {
        key: index,
        label: button.label,
        primary: button.primary === true,
        small: true,
        onClick: () => {
          act(button);
        }
      }))
    )
  );
}
function LibraryView({ ctx }) {
  const { data, counts, filter, setFilter, face, setFace, openDetail, togglePin, pending, requestCreate } = ctx;
  const recallLog = useBridge("recallLog", { limit: 50 }, []);
  const phase = phaseOf([data.snapshot], counts.entries === 0);
  if (phase === "error") {
    return StateBlock({ phase: "error", retry: data.reloadAll, title: "\u8BFB\u4E0D\u5230\u5E93", text: "\u6865\u6CA1\u6709\u8FD4\u56DE\u6570\u636E\u3002\u5E93\u6587\u4EF6\u8FD8\u5728\u3002" });
  }
  if (phase === "loading") {
    return StateBlock({ phase: "loading", retry: data.reloadAll, title: "\u8BFB\u53D6\u4E2D", text: "\u6B63\u5728\u626B\u63CF\u5E93\u3002" });
  }
  const entries = memoryEntries(data.snapshot.data);
  const stats = domainStats(entries);
  const rows = libraryRows(entries, filter, face === "cost" ? "cost" : "content");
  if (counts.entries === 0 && filter.query === "" && filter.domain === "all") {
    return h2(
      "div",
      { className: "mo10-lib" },
      h2(
        "div",
        { className: "mo10-subbar" },
        h2("h2", null, "\u6211\u5230\u5E95\u6709\u4EC0\u4E48\uFF1F"),
        /* 空库也要能写第一条：没有这个入口，空态就是死胡同。 */
        Btn({ label: "\uFF0B \u8BB0\u4E00\u6761", primary: true, small: true, onClick: requestCreate })
      ),
      h2(VisibilityExplainer, { ctx })
    );
  }
  return h2(
    "div",
    { className: "mo10-lib" },
    h2(
      "div",
      { className: "mo10-subbar" },
      h2("h2", null, "\u6211\u5230\u5E95\u6709\u4EC0\u4E48\uFF1F"),
      Btn({ label: "\uFF0B \u8BB0\u4E00\u6761", primary: true, small: true, onClick: requestCreate }),
      h2(
        "div",
        { className: "mo10-seg", role: "tablist", "aria-label": "\u5E93\u89C6\u56FE" },
        [["content", "\u5185\u5BB9\u9762"], ["cost", "\u6210\u672C\u9762"], ["recall", "\u53EC\u56DE\u9762"], ["compare", "\u5BF9\u7167"]].map(([id, label]) => h2("button", {
          key: id,
          type: "button",
          role: "tab",
          className: face === id ? "on" : "",
          "aria-selected": face === id ? "true" : "false",
          onClick: () => {
            setFace(id);
          }
        }, label))
      ),
      h2("span", { className: "mo10-chip" }, `${filter.domain === "all" ? "\u5168\u90E8\u57DF" : filter.domain}`),
      h2("span", { className: "mo10-chip" }, filter.tier === "all" ? "\u5168\u90E8\u5C42\u7EA7" : tierLabel(filter.tier)),
      h2("div", { className: "mo10-grow" }),
      h2("span", { className: "mo10-muted", style: { fontSize: "var(--fs-sm)" } }, `${num(rows.length)} / ${num(entries.length)} \u6761 \xB7 \u6392\u5E8F\uFF1A${face === "cost" ? "\u4F53\u79EF \u2193" : "\u5F15\u7528 \u2193"}`)
    ),
    h2(
      "div",
      { className: "mo10-libbody" },
      h2(LibraryFilters, { stats, entries, filter, onFilter: setFilter }),
      face === "recall" ? h2(RecallFace, { ctx, log: recallLog }) : face === "compare" ? h2(
        "div",
        { style: { display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: 12, minHeight: 0 } },
        h2(LibraryList, { rows, openDetail }),
        h2(
          "div",
          { className: "mo10-costpane", style: { display: "flex", flexDirection: "column", gap: 12, minHeight: 0, overflow: "auto" } },
          h2(CostMap, { stats, ctx }),
          panel(
            "\u6BCF\u8BF7\u6C42\u6210\u672C \xB7 \u9010\u6761\u660E\u7EC6",
            "\u53EA\u5C55\u793A\u4E0E\u5EFA\u8BAE",
            h2(
              "div",
              { className: "mo10-panel-b", style: { paddingTop: 6 } },
              ledgerRows(data.bill.data?.rows ?? [], data, pending, togglePin, ctx.openLedger)
            )
          )
        )
      ) : face === "cost" ? h2(
        "div",
        { className: "mo10-costpane" },
        h2(CostMap, { stats, ctx }),
        panel(
          "\u6BCF\u8BF7\u6C42\u6210\u672C \xB7 \u9010\u6761\u660E\u7EC6",
          "\u53EA\u5C55\u793A\u4E0E\u5EFA\u8BAE",
          h2(
            "div",
            { className: "mo10-panel-b", style: { paddingTop: 6 } },
            ledgerRows(data.bill.data?.rows ?? [], data, pending, togglePin, ctx.openLedger)
          )
        )
      ) : h2(LibraryList, { rows, openDetail })
    )
  );
}
function LibraryFilters({ stats, entries, filter, onFilter }) {
  const maxTokens = Math.max(1, ...stats.map((item) => item.tokens));
  const tiers = [
    { id: "all", label: "\u5168\u90E8" },
    { id: "fact", label: "\u4E8B\u5B9E" },
    { id: "principle", label: "\u539F\u5219" },
    { id: "inference", label: "\u63A8\u65AD" }
  ];
  function tierCount(id) {
    return id === "all" ? entries.length : entries.filter((entry) => tierOf(entry) === id).length;
  }
  return h2(
    "aside",
    { className: "mo10-filters" },
    h2(
      "div",
      { className: "mo10-fbox" },
      h2("div", { className: "mo10-sec" }, "\u6309\u57DF"),
      h2(
        "button",
        {
          type: "button",
          className: `mo10-fitem${filter.domain === "all" ? " on" : ""}`,
          onClick: () => {
            onFilter({ ...filter, domain: "all" });
          }
        },
        h2("span", { style: { width: 62 } }, "\u5168\u90E8"),
        h2("span", { className: "fb" }, h2("i", { style: { width: "100%" } })),
        h2("span", { className: "fc" }, num(entries.length))
      ),
      stats.map((item) => h2(
        "button",
        {
          key: item.domain,
          type: "button",
          className: `mo10-fitem${filter.domain === item.domain ? " on" : ""}`,
          onClick: () => {
            onFilter({ ...filter, domain: item.domain });
          }
        },
        h2("span", { style: { width: 62 } }, item.domain),
        h2("span", { className: "fb" }, h2("i", { style: { width: `${(item.tokens / maxTokens * 100).toFixed(0)}%` } })),
        h2("span", { className: "fc" }, num(item.count))
      ))
    ),
    h2(
      "div",
      { className: "mo10-fbox" },
      h2("div", { className: "mo10-sec" }, "\u6309\u53EF\u4FE1\u5C42\u7EA7"),
      tiers.map((item) => h2(
        "button",
        {
          key: item.id,
          type: "button",
          className: `mo10-fitem${filter.tier === item.id ? " on" : ""}`,
          onClick: () => {
            onFilter({ ...filter, tier: item.id });
          }
        },
        h2("span", { style: { width: 62 } }, item.label),
        h2("span", { className: "fb" }, h2("i", { style: { width: `${(tierCount(item.id) / Math.max(1, entries.length) * 100).toFixed(0)}%`, background: item.id === "fact" ? "var(--tier-fact-dot)" : item.id === "principle" ? "var(--tier-principle-dot)" : item.id === "inference" ? "var(--tier-inference-dot)" : "var(--interactive-primary)" } })),
        h2("span", { className: "fc" }, num(tierCount(item.id)))
      ))
    ),
    statusBox(entries, filter, onFilter)
  );
}
function statusBox(entries, filter, onFilter) {
  const rows = [
    { id: "all", label: "\u5168\u90E8" },
    { id: "confirmed", label: "\u5DF2\u786E\u8BA4" },
    { id: "stale", label: "\u5F85\u590D\u6838" },
    { id: "hypothesis", label: "\u5019\u9009" },
    { id: "archived", label: "\u5DF2\u5F52\u6863" }
  ];
  const countOf = (id) => id === "all" ? entries.length : entries.filter((entry) => entry.status === id).length;
  return h2(
    "div",
    { className: "mo10-fbox" },
    h2("div", { className: "mo10-sec" }, "\u6309\u72B6\u6001"),
    rows.map((row) => h2(
      "button",
      {
        key: row.id,
        type: "button",
        className: `mo10-fitem${filter.status === row.id ? " on" : ""}`,
        onClick: () => {
          onFilter({ ...filter, status: row.id });
        }
      },
      h2("span", { style: { width: 62 } }, row.label),
      h2("span", { className: "fb" }, h2("i", { style: { width: `${(countOf(row.id) / Math.max(1, entries.length) * 100).toFixed(0)}%` } })),
      h2("span", { className: "fc" }, num(countOf(row.id)))
    ))
  );
}
function LibraryList({ rows, openDetail }) {
  const max = Math.max(1, ...rows.map((entry) => entry.tokens));
  return h2(
    "div",
    { className: "mo10-listpanel", style: { overflow: "auto", minHeight: 0 } },
    h2(
      "div",
      { className: "mo10-panel-h", style: { borderBottom: "1px solid var(--border-default)" } },
      h2("span", null, "\u5185\u5BB9\u9762 \xB7 \u53EF\u8BFB\u6761\u76EE"),
      h2("span", { className: "mo10-hint" }, "\u70B9\u6761\u76EE\u770B\u300C\u51ED\u4EC0\u4E48\u76F8\u4FE1\u300D")
    ),
    rows.length === 0 ? h2(
      "div",
      { className: "mo10-state", style: { border: "none" } },
      h2("h3", null, "\u8FD9\u6761\u7B5B\u9009\u4E0B\u6CA1\u6709\u6761\u76EE"),
      h2("p", null, "\u6362\u4E00\u4E2A\u57DF / \u5C42\u7EA7\uFF0C\u6216\u6E05\u7A7A\u641C\u7D22\u3002\u7A7A\u4E0D\u662F\u8BFB\u4E0D\u5230\u2014\u2014\u7B5B\u9009\u6761\u4EF6\u6CA1\u6709\u5339\u914D\u5230\uFF0C\u548C\u5E93\u662F\u5426\u4E3A\u7A7A\u662F\u4E24\u4EF6\u4E8B\u3002")
    ) : rows.map((entry) => h2(
      "button",
      {
        key: entry.path,
        type: "button",
        className: "mo10-li",
        onClick: () => {
          openDetail(entry.path);
        }
      },
      h2("span", { className: "mo10-dot", style: { background: entry.origin === "G1" ? "var(--tier-fact-dot)" : entry.status === "confirmed" ? "var(--tier-principle-dot)" : "var(--tier-inference-dot)" } }),
      h2(
        "span",
        { className: "txt" },
        h2("span", { className: "t" }, entry.title),
        h2(
          "span",
          { className: "m" },
          TierBadge({ tier: tierOf(entry) }),
          StatusBadge({ status: entry.status }),
          entry.pinned ? Badge2({ label: "\u5E38\u9A7B", cls: "mo10-b-gray" }) : null,
          entry.unscoped ? Badge2({ label: "\u672A\u5F52\u7C7B", cls: "mo10-b-bad" }) : null,
          h2("span", null, `${entry.domainLabel} \xB7 \u5F15\u7528 ${num(entry.citeCount)} \u6B21`)
        )
      ),
      h2(
        "span",
        { className: "right" },
        h2(
          "span",
          { className: "sz" },
          h2("span", { className: "mo10-tinybar", style: { display: "block" } }, h2("i", { style: { width: sizeWidth(entry.tokens, max), background: entry.pinned ? "var(--cost-resident)" : void 0 } })),
          h2("span", { className: "tk" }, `${num(entry.tokens)} tok`)
        )
      )
    ))
  );
}
function CostMap({ stats, ctx }) {
  const W = 1e3;
  const H = 320;
  const rects = squarify(stats, W, H);
  const maxCites = Math.max(1, ...stats.map((item) => item.cites));
  return panel(
    "\u6210\u672C\u9762 \xB7 \u9762\u79EF = token\uFF0C\u989C\u8272 = \u5F15\u7528\u70ED\u5EA6",
    "\u70B9\u65B9\u5757 \u2192 \u7B5B\u9009\u8BE5\u57DF",
    h2(
      "div",
      { className: "mo10-panel-b" },
      rects.length === 0 ? h2("div", { className: "mo10-muted" }, "\u6CA1\u6709\u53EF\u7ED8\u5236\u7684\u57DF") : h2(
        "div",
        { className: "mo10-tmap", role: "group", "aria-label": "\u6210\u672C\u9762\u6811\u56FE\uFF1A\u9762\u79EF=token\uFF0C\u989C\u8272=\u5F15\u7528\u70ED\u5EA6" },
        rects.map((rect) => h2(
          "button",
          {
            key: rect.domain,
            type: "button",
            className: "mo10-tmblock",
            style: {
              left: `${rect.x / W * 100}%`,
              top: `${rect.y / H * 100}%`,
              width: `${rect.w / W * 100}%`,
              height: `${rect.h / H * 100}%`,
              background: heatColor(rect.cites, maxCites)
            },
            "aria-label": `${rect.domain}\uFF1A${rect.tokens} token\uFF0C\u5F15\u7528 ${rect.cites} \u6B21\uFF0C${rect.count} \u6761`,
            onClick: () => {
              ctx.setFilter({ ...ctx.filter, domain: rect.domain });
              ctx.setFace("content");
            }
          },
          h2("span", { className: "heat" }, `\u5F15\u7528 ${num(rect.cites)}`),
          rect.w > 160 && rect.h > 80 ? h2("span", { className: "nm" }, rect.domain) : null,
          rect.w > 160 && rect.h > 80 ? h2("span", { className: "tk" }, `${num(rect.tokens)} tok`) : null
        ))
      ),
      h2(
        "div",
        { className: "mo10-legend2" },
        h2("span", null, "\u5F15\u7528\u70ED\u5EA6"),
        h2(
          "div",
          { className: "mo10-heatscale" },
          h2("i", { style: { background: "var(--heat-1)" } }),
          h2("i", { style: { background: "var(--heat-2)" } }),
          h2("i", { style: { background: "var(--heat-3)" } }),
          h2("i", { style: { background: "var(--heat-4)" } })
        ),
        h2("span", null, "\u51B7 \u2192 \u70ED"),
        h2("span", { style: { marginLeft: "auto" } }, "\u70B9\u65B9\u5757 \u2192 \u7B5B\u9009\u8BE5\u57DF")
      )
    )
  );
}
function RecallFace({ ctx, log }) {
  const [selected, setSelected] = (0, import_react7.useState)(null);
  if (log.phase === "error") {
    return StateBlock({ phase: "error", retry: log.reload, title: "\u8BFB\u4E0D\u5230\u53EC\u56DE\u8BB0\u5F55", text: log.error ?? "\u6865\u6CA1\u6709\u8FD4\u56DE\u6570\u636E\u3002" });
  }
  if (log.phase === "loading" || log.data === void 0) {
    return StateBlock({ phase: "loading", retry: log.reload, title: "\u8BFB\u53D6\u4E2D", text: "\u6B63\u5728\u8BFB\u53EC\u56DE\u8BB0\u5F55\u3002" });
  }
  const records = log.data.records;
  return h2(
    "div",
    { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, minHeight: 0, overflow: "auto" } },
    h2(
      "div",
      { className: "mo10-listpanel", style: { overflow: "auto", minHeight: 0 } },
      h2(
        "div",
        { className: "mo10-panel-h", style: { borderBottom: "1px solid var(--border-default)" } },
        h2("span", null, "\u53EC\u56DE\u9762 \xB7 \u4F7F\u7528\u53F0\u8D26"),
        h2("span", { className: "mo10-hint" }, "\u641C\u5230 \u2260 \u7528\u5230")
      ),
      records.length === 0 ? h2(
        "div",
        { className: "mo10-state", style: { border: "none" } },
        h2("h3", null, "\u8FD8\u6CA1\u6709\u53EC\u56DE\u8BB0\u5F55"),
        h2("p", null, log.data.note)
      ) : records.map((record) => h2(
        "button",
        {
          key: `${record.at}:${record.session}`,
          type: "button",
          className: "mo10-li",
          onClick: () => {
            setSelected({ at: record.at, session: record.session });
          }
        },
        h2(
          "span",
          { className: "txt" },
          h2("span", { className: "t" }, record.query === "" ? "\uFF08\u65E0\u5173\u952E\u8BCD\u8BB0\u5F55\uFF09" : record.query),
          h2(
            "span",
            { className: "m" },
            h2("span", null, `\u547D\u4E2D ${num(record.hits)} \u6761`),
            h2("span", null, `\u6CE8\u5165 ${record.injectedTokens === null ? "\u2014" : `${num(record.injectedTokens)} tok`}`),
            record.t !== record.at ? Badge2({ label: `\u65F6\u70B9 ${record.t.slice(0, 10)}`, cls: "mo10-b-inf" }) : null,
            record.adoption === null ? Badge2({ label: "\u672A\u89C2\u6D4B\u5230\u91C7\u7EB3", cls: "mo10-b-gray" }) : Badge2({ label: `\u91C7\u7EB3 cited ${num(record.adoption.cited)} / human ${num(record.adoption.human)}`, cls: "mo10-b-gray" })
          )
        ),
        h2("span", { className: "right" }, h2("span", { className: "tk" }, record.at.slice(5, 16)))
      ))
    ),
    selected === null ? h2(
      "div",
      { className: "mo10-panel" },
      h2("div", { className: "mo10-panel-b" }, h2("p", { className: "mo10-muted" }, "\u70B9\u5DE6\u8FB9\u4E00\u6761\u53EC\u56DE\u8BB0\u5F55\uFF0C\u8FD9\u91CC\u51FA\u9010\u6761\u547D\u4E2D\u4E0E\u91C7\u7EB3\u3002"))
    ) : h2(RecallDetailPanel, { ctx, at: selected.at, session: selected.session })
  );
}
function RecallDetailPanel({ ctx, at, session }) {
  const detail = useBridge("recallDetail", { at, session }, [at, session]);
  const [hint, setHint] = (0, import_react7.useState)("");
  const [expanded, setExpanded] = (0, import_react7.useState)(false);
  if (detail.phase === "error") {
    return StateBlock({ phase: "error", retry: detail.reload, title: "\u8BFB\u4E0D\u5230\u8FD9\u6B21\u53EC\u56DE", text: detail.error ?? "" });
  }
  if (detail.data === void 0) {
    return StateBlock({ phase: "loading", retry: detail.reload, title: "\u8BFB\u53D6\u4E2D", text: "\u6B63\u5728\u8BFB\u9010\u6761\u547D\u4E2D\u3002" });
  }
  const data = detail.data;
  if (!data.found) {
    return h2(
      "div",
      { className: "mo10-panel" },
      h2("div", { className: "mo10-panel-b" }, h2("p", { className: "mo10-muted" }, data.reason ?? "\u8FD9\u6B21\u53EC\u56DE\u6CA1\u6709\u8BB0\u5F55\u3002"))
    );
  }
  const hitRows = data.hits.map((hit) => {
    const adoptRow = hit.adoption === "unobserved" ? h2(
      "div",
      { style: { display: "flex", gap: 6, marginTop: 6 } },
      Btn({ label: "\u7528\u4E86\u5B83", small: true, onClick: () => {
        ctx.run(async () => {
          await adoptRecall([hit.id], "human", true);
        }, "\u5DF2\u6807\uFF1A\u7528\u4E86\u5B83");
      } }),
      Btn({ label: "\u6CA1\u7528", small: true, onClick: () => {
        ctx.run(async () => {
          await adoptRecall([hit.id], "human", false);
        }, "\u5DF2\u6807\uFF1A\u6CA1\u7528");
      } })
    ) : null;
    return h2(
      "div",
      { key: hit.id, className: "mo10-lrow", style: { alignItems: "flex-start" } },
      h2("span", { className: "mo10-dot", style: { background: "var(--interactive-primary)", marginTop: 6 } }),
      h2(
        "div",
        { className: "bar" },
        h2("div", { style: { fontSize: "var(--fs-sm)", fontWeight: 600 } }, hit.id),
        h2(
          "div",
          { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 2 } },
          `\u7406\u7531 ${hit.reason} \xB7 score ${hit.score} \xB7 \u6CE8\u5165 ${num(hit.tokens)} tok \xB7 \u91C7\u7EB3 `,
          hit.adoption === "human" ? "human\uFF08\u4EBA\u5224\u65AD\uFF09" : hit.adoption === "cited" ? "cited\uFF08\u5BA2\u89C2\u5F15\u7528\uFF09" : "unobserved\uFF08\u672A\u89C2\u6D4B\uFF09"
        ),
        adoptRow
      )
    );
  });
  const excluded = data.excluded.length > 0 ? h2(
    "div",
    { style: { marginTop: 10 } },
    h2("div", { className: "mo10-sec" }, "\u88AB\u65F6\u95F4\u8F74\u6392\u9664"),
    data.excluded.map((item) => h2("div", {
      key: item.id,
      className: "mo10-muted",
      style: { fontSize: "var(--fs-xs)", margin: "4px 0" }
    }, `${item.id}\uFF1A${item.reason}`))
  ) : null;
  const explain = h2(
    "div",
    { style: { marginTop: 10 } },
    Btn({
      label: expanded ? "\u6536\u8D77\u56DB\u7C7B\u539F\u56E0" : "\u4E3A\u4EC0\u4E48\u6CA1\u6361\u56DE\u6765\uFF1F",
      small: true,
      onClick: () => {
        setExpanded((value) => !value);
        if (!expanded) {
          whyNotRecalledCall(data.query ?? "").then((result) => {
            setHint(result.reasonLabel ?? result.reason ?? (result.reasons !== void 0 && result.reasons.length > 0 ? result.reasons[0].title : "\u6CA1\u6709\u7ED3\u8BBA"));
          }).catch((error) => {
            setHint(hintOf(error));
          });
        }
      }
    }),
    expanded ? h2(
      "div",
      { style: { marginTop: 8 } },
      h2("p", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)" } }, "\u56DB\u7C7B\u539F\u56E0\uFF1A\u8BCD\u9879\u672A\u5339\u914D / \u88AB\u65F6\u95F4\u8F74\u8FC7\u6EE4 / \u88AB\u4F5C\u7528\u57DF\u8FC7\u6EE4 / \u88AB\u72B6\u6001\u6392\u9664\u3002"),
      hint === "" ? null : h2("p", { style: { fontSize: "var(--fs-xs)", color: "var(--interactive-primary)" } }, hint)
    ) : null
  );
  return h2(
    "div",
    { className: "mo10-panel", style: { overflow: "auto", minHeight: 0 } },
    h2(
      "div",
      { className: "mo10-panel-h" },
      h2("span", null, `\u53EC\u56DE\u660E\u7EC6 \xB7 ${(data.query ?? "") === "" ? "\u65E0\u5173\u952E\u8BCD" : clip(data.query ?? "", 18)}`),
      h2("span", { className: "mo10-hint" }, `${(data.at ?? "").slice(0, 16)} \xB7 \u6CE8\u5165 ${data.injectedTokens === null ? "\u2014" : num(data.injectedTokens)} tok`)
    ),
    h2(
      "div",
      { className: "mo10-panel-b" },
      hitRows,
      data.hits.length === 0 ? h2("p", { className: "mo10-muted" }, "\u8FD9\u6B21\u53EC\u56DE\u6CA1\u6709\u547D\u4E2D\u660E\u7EC6\u3002") : null,
      excluded,
      explain
    )
  );
}
function VisibilityExplainer({ ctx }) {
  const [result, setResult] = (0, import_react7.useState)(null);
  const load = () => {
    whyNotVisibleCall(ctx.data.cwd ?? void 0).then(setResult).catch(() => {
      setResult(null);
    });
  };
  (0, import_react7.useEffect)(() => {
    load();
  }, []);
  return h2(
    "div",
    { className: "mo10-panel", style: { maxWidth: 760 } },
    h2("div", { className: "mo10-panel-h" }, h2("span", null, "\u5E93\u4E3A\u4EC0\u4E48\u662F\u7A7A\u7684\uFF1F"), h2("span", { className: "mo10-hint" }, "\u4E09\u6761\u53EF\u8BCA\u65AD\u539F\u56E0")),
    h2(
      "div",
      { className: "mo10-panel-b" },
      h2(
        "p",
        { className: "mo10-muted", style: { fontSize: "var(--fs-sm)", lineHeight: 1.6 } },
        "\u8FD9\u91CC\u4E0D\u5199\u300C\u6CA1\u6709\u8BB0\u5FC6\u300D\u3002\u7A7A\u5E93\u53EF\u80FD\u662F\u4E09\u79CD\u60C5\u51B5\u4E4B\u4E00\uFF1A\u5206\u652F\u4E0D\u5339\u914D / \u7236\u5B50\u5173\u7CFB\u672A\u58F0\u660E / \u5C1A\u672A\u5F52\u7C7B\u3002"
      ),
      (result?.reasons ?? [
        { code: "branch-mismatch", title: "\u5206\u652F\u4E0D\u5339\u914D", detail: "\u6761\u76EE\u5206\u652F\u4E0E\u4F1A\u8BDD\u5206\u652F\u4E92\u4E0D\u4E3A\u524D\u7F00\u65F6\u4E0D\u53EF\u89C1\u3002", fix: { kind: "new-in-branch", label: "\u5728\u4F1A\u8BDD\u5206\u652F\u4E0B\u65B0\u5EFA" } },
        { code: "parent-undeclared", title: "\u7236\u5B50\u5173\u7CFB\u672A\u58F0\u660E", detail: "\u6761\u76EE\u5C5E\u4E8E work/A\u3001\u4F1A\u8BDD\u5728 work/B\uFF0CA \u672A\u58F0\u660E parent\u3002", fix: { kind: "declare-parent", label: "\u58F0\u660E parent\uFF08\u9700\u4EBA\u786E\u8BA4\uFF09" } },
        { code: "unscoped", title: "\u5C1A\u672A\u5F52\u7C7B", detail: "\u6761\u76EE\u8FD8\u6CA1\u843D\u5230\u5206\u652F\u76EE\u5F55\u3002", fix: { kind: "categorize", label: "\u4E00\u952E\u5F52\u7C7B" } }
      ]).map((reason) => h2(
        "div",
        { key: reason.code, style: { marginTop: 12 } },
        h2("div", { style: { fontWeight: 600, fontSize: "var(--fs-sm)" } }, reason.title),
        h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", margin: "3px 0 6px" } }, reason.detail),
        h2("span", { className: "mo10-chip" }, reason.fix.label)
      ))
    ),
    h2("button", { type: "button", className: "mo10-btn", style: { marginTop: 12 }, onClick: load }, "\u91CD\u65B0\u8BCA\u65AD")
  );
}
function RhythmView({ ctx }) {
  const { data, counts, run, go } = ctx;
  const now = /* @__PURE__ */ new Date();
  const [selectedDay, setSelectedDay] = (0, import_react7.useState)(now.getDate());
  const [confirmCard, setConfirmCard] = (0, import_react7.useState)("");
  const phase = phaseOf([data.snapshot, data.rhythm, data.overview, data.misses], counts.entries === 0);
  if (phase !== "ready") {
    return StateBlock({
      phase: phase === "error" ? "error" : phase === "empty" ? "empty" : "loading",
      retry: data.reloadAll,
      title: phase === "error" ? "\u8BFB\u4E0D\u5230\u8282\u5F8B" : "\u8FD9\u5468\u4E0D\u7528\u7BA1",
      text: phase === "error" ? "\u6865\u6CA1\u6709\u8FD4\u56DE\u6570\u636E\u3002" : "\u6CA1\u6709\u5230\u671F\u3001\u951A\u70B9\u5931\u6548\u6216\u672A\u547D\u4E2D\u79EF\u538B\u2014\u2014\u7A7A\u6001\u8BF4\u771F\u8BDD\uFF0C\u4E0D\u51D1\u6570\u3002"
    });
  }
  const rhythm = data.rhythm.data;
  const cards = rhythm?.cards ?? [];
  const maxImpact = Math.max(1, ...cards.map((card) => card.impact.entries));
  const entries = memoryEntries(data.snapshot.data);
  const days = calendarOf(entries, now.getFullYear(), now.getMonth());
  const dayInfo = days.find((day) => day.day === selectedDay);
  const overview = data.overview.data;
  const misses = data.misses.data;
  return h2(
    "div",
    { className: "mo10-rhythm" },
    h2(
      "div",
      { className: "mo10-calcol" },
      h2(
        "div",
        { className: "mo10-hero" },
        h2("div", { className: "date" }, `\u4ECA\u5929 \xB7 ${now.getFullYear()} \u5E74 ${now.getMonth() + 1} \u6708 ${now.getDate()} \u65E5`),
        h2("div", { className: "judge" }, rhythmJudge(counts)),
        h2(
          "div",
          { className: "duo" },
          Donut({ value: counts.entries === 0 ? null : (counts.pending + counts.stale) / counts.entries, size: 66, color: "var(--interactive-primary)" }),
          KV({ label: "\u5F85\u4F60\u62CD\u677F", value: `${num(counts.pending)} \u6761` }),
          KV({ label: "\u5F85\u590D\u6838", value: `${num(counts.stale)} \u6761` }),
          KV({ label: "\u5F85\u8865\u5E93", value: `${num(counts.fillable + counts.observing + counts.verifying)} \u6761` })
        )
      ),
      h2(
        "div",
        { className: "mo10-panel" },
        h2("div", { className: "mo10-panel-h" }, h2("span", null, `${now.getMonth() + 1} \u6708 ${selectedDay} \u65E5\u7684\u7EF4\u62A4`), h2("span", { className: "mo10-hint" }, "\u70B9\u65E5\u5386\u4EFB\u610F\u4E00\u5929")),
        h2(
          "div",
          { className: "mo10-panel-b" },
          dayInfo === void 0 || dayInfo.count === 0 ? h2("p", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)" } }, "\u8FD9\u5929\u65E0\u9700\u7EF4\u62A4\u3002") : h2("ul", { className: "mo10-vis" }, dayInfo.items.map((title, index) => h2("li", { key: index, className: "ok" }, title))),
          Btn({ label: "\u56DE\u4ECA\u5929\u5904\u7406", primary: true, onClick: () => {
            go("today");
          } })
        )
      )
    ),
    h2(
      "div",
      { className: "mo10-calcol" },
      h2(
        "div",
        { className: "mo10-calpanel" },
        h2(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 8 } },
          h2("span", { style: { fontSize: "var(--fs-lg)", fontWeight: 700 } }, `${now.getFullYear()} \u5E74 ${now.getMonth() + 1} \u6708 \xB7 \u7EF4\u62A4\u8D1F\u8377`),
          h2("span", { className: "mo10-chip" }, "\u989C\u8272\u8D8A\u6DF1 = \u5F53\u5929\u79EF\u4E0B\u7684\u5F85\u7EF4\u62A4\u6761\u76EE\u8D8A\u591A")
        ),
        h2("div", { className: "mo10-wk" }, ["\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u65E5"].map((label) => h2("span", { key: label }, label))),
        h2(
          "div",
          { className: "mo10-cal" },
          calendarCells(days, selectedDay, (day) => {
            setSelectedDay(day);
          })
        )
      ),
      h2(
        "div",
        { className: "mo10-three" },
        cards.length === 0 ? h2(
          "div",
          { className: "mo10-task" },
          h2("div", { className: "tag" }, "\u8FD9\u5468"),
          h2("div", { className: "tt" }, "\u8FD9\u5468\u4E0D\u7528\u7BA1"),
          h2("div", { className: "imp" }, "\u6CA1\u6709\u5230\u671F\u9000\u5F79\u3001\u951A\u70B9\u5931\u6548\u6216\u672A\u547D\u4E2D\u79EF\u538B\u3002\u7A7A\u6001\u8BF4\u771F\u8BDD\uFF0C\u4E0D\u51D1\u6570\u3002")
        ) : cards.map((card) => h2(
          "div",
          { key: card.id, className: "mo10-task" },
          h2("div", { className: "tag" }, card.tag),
          h2("div", { className: "tt" }, card.title),
          h2("div", { className: "imp" }, card.impact.summary),
          /* 一根柱只编码一个量：条数，且以三类中最多者为分母（跨卡可比）。 */
          h2("div", {
            className: "mo10-tinybar",
            style: { marginTop: 6 },
            role: "img",
            "aria-label": `\u5F71\u54CD ${card.impact.entries} \u6761\uFF08\u4E09\u7C7B\u4E2D\u6700\u591A\u7684 ${maxImpact} \u6761\uFF09`,
            title: `\u5F71\u54CD ${card.impact.entries} \u6761 \xB7 \u4E09\u7C7B\u4E2D\u6700\u591A\u7684 ${maxImpact} \u6761`
          }, h2("i", {
            style: {
              width: `${Math.max(6, card.impact.entries / maxImpact * 100).toFixed(0)}%`,
              background: "var(--cost-reclaim)"
            }
          })),
          h2("div", { className: "cost" }, card.costOfInaction),
          h2(
            "div",
            { style: { marginTop: "auto", paddingTop: 8 } },
            Btn({
              label: confirmCard === card.id ? "\u786E\u8BA4\u6267\u884C" : card.action.label,
              primary: true,
              onClick: () => {
                if (card.action.kind === "archive") {
                  if (confirmCard !== card.id) {
                    setConfirmCard(card.id);
                    return;
                  }
                  const paths = card.action.paths ?? [];
                  setConfirmCard("");
                  run(async () => {
                    await archiveMany(paths);
                  }, `\u5DF2\u5F52\u6863 ${paths.length} \u6761`);
                  return;
                }
                go(card.action.kind === "fill" ? "todo" : "todo");
              }
            })
          )
        ))
      ),
      h2(
        "div",
        { className: "mo10-panel" },
        h2("div", { className: "mo10-panel-h" }, h2("span", null, "\u7EF4\u62A4\u8D1F\u8377 \xB7 \u4E09\u6E90"), h2("span", { className: "mo10-hint" }, "\u6700\u591A 3 \u4EF6\uFF0C\u4E0D\u51D1\u6570")),
        h2(
          "div",
          { className: "mo10-panel-b" },
          cards.length === 0 ? h2("p", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)" } }, "\u8FD9\u5468\u6CA1\u6709\u79EF\u538B\uFF0C\u6240\u4EE5\u6CA1\u6709\u53EF\u6BD4\u7684\u4E09\u6E90\u3002") : h2(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: 8 } },
            cards.map((card) => h2(
              "div",
              {
                key: card.id,
                style: { display: "grid", gridTemplateColumns: "76px 1fr 52px", gap: 8, alignItems: "center", fontSize: "var(--fs-xs)" }
              },
              h2("span", { style: { color: "var(--text-secondary)" } }, card.tag),
              h2("div", { className: "mo10-tinybar", style: { height: 8 } }, h2("i", {
                style: {
                  width: `${Math.max(4, card.impact.entries / maxImpact * 100).toFixed(0)}%`,
                  background: "var(--cost-reclaim)"
                }
              })),
              h2(
                "span",
                { className: "mo10-num", style: { textAlign: "right", color: "var(--text-primary)" } },
                `${num(card.impact.entries)} \u6761`
              )
            ))
          )
        )
      )
    ),
    h2(
      "div",
      { className: "mo10-calcol" },
      h2(
        "div",
        { className: "mo10-panel" },
        h2("div", { className: "mo10-panel-h" }, h2("span", null, "\u8FC7\u671F\u7387 \xB7 \u9010\u6708\u4E0B\u964D")),
        h2(
          "div",
          { className: "mo10-panel-b" },
          h2(
            "div",
            { style: { display: "flex", gap: 20, fontSize: "var(--fs-xs)", color: "var(--text-muted)" } },
            h2("span", null, "\u672C\u6708 ", h2("b", { style: { color: "var(--text-primary)", fontFamily: "var(--font-mono)" } }, pct(overview?.kpi.expireRate))),
            h2("span", null, "\u76EE\u6807 ", h2("b", { style: { color: "var(--text-primary)" } }, "\u9010\u6708\u4E0B\u964D"))
          ),
          /*
           * 这里原来画了一条只有 1 个点的折线——不是趋势，是把「当前值」画成了线的形状，
           * 旁边还写着「没有历史序列就不画假趋势」，自相矛盾。只有一个读数就只给读数。
           */
          h2(
            "p",
            { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 10 } },
            "\u5F53\u524D\u53EA\u6709\u672C\u6708\u53E3\u5F84\uFF1A\u6CA1\u6709\u5386\u53F2\u5E8F\u5217\uFF0C\u5C31\u4E0D\u753B\u8D8B\u52BF\u7EBF\u3002"
          )
        )
      ),
      h2(
        "div",
        { className: "mo10-panel" },
        h2("div", { className: "mo10-panel-h" }, h2("span", null, "\u547D\u4E2D\u7387")),
        h2(
          "div",
          { className: "mo10-panel-b", style: { display: "flex", gap: 12, alignItems: "center" } },
          Donut({ value: overview?.kpi.hitRate ?? null, size: 64 }),
          KV({ label: "\u53E3\u5F84", value: "30 \u5929\u5185 cite \xF7 recall" })
        )
      ),
      h2(
        "div",
        { className: "mo10-panel" },
        h2("div", { className: "mo10-panel-h" }, h2("span", null, "\u672A\u547D\u4E2D \xB7 \u6309\u72B6\u6001")),
        h2("div", { className: "mo10-panel-b" }, missingBars(misses)),
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", padding: "0 14px 12px" } },
          "\u6CA1\u6709\u5F85\u529E\u65F6\u8FD9\u91CC\u5199\u300C\u8FD9\u5468\u4E0D\u7528\u7BA1\u300D\uFF0C\u7EDD\u4E0D\u51D1\u6570\u3002"
        )
      )
    )
  );
}
function calendarCells(days, selected, onSelect) {
  const first = new Date(days.length > 0 ? (/* @__PURE__ */ new Date()).getFullYear() : 0, (/* @__PURE__ */ new Date()).getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const cells = [];
  for (let index = 0; index < offset; index += 1) cells.push(h2("span", { key: `b${index}`, className: "mo10-day blank" }));
  for (const day of days) {
    cells.push(h2("button", {
      key: day.day,
      type: "button",
      className: `mo10-day${day.level > 0 ? ` h${day.level}` : ""}${selected === day.day ? " sel" : ""}`,
      "aria-label": `${day.day} \u65E5\uFF0C\u7EF4\u62A4\u8D1F\u8377 ${day.count}`,
      title: day.count === 0 ? "\u8BE5\u65E5\u65E0\u9700\u7EF4\u62A4" : day.items.join(" / "),
      onClick: () => {
        onSelect(day.day);
      }
    }, day.day));
  }
  return cells;
}
function DetailRoute({ ctx, path }) {
  if (ctx.data.snapshot.data === void 0) {
    return StateBlock({ phase: "loading", retry: ctx.data.reloadAll, title: "\u8BFB\u53D6\u4E2D", text: "\u6B63\u5728\u8BFB\u5E93\u3002" });
  }
  if (ctx.counts.entries === 0) {
    return h2("div", { style: { padding: 12 } }, h2(VisibilityExplainer, { ctx }));
  }
  return h2(DetailView, { ctx, path });
}
function DetailView({ ctx, path }) {
  const entries = memoryEntries(ctx.data.snapshot.data);
  const selected = path !== "" ? path : entries[0]?.path ?? "";
  const detail = useBridge("detail", { path: selected }, [selected]);
  const evidence = useBridge("evidence", { path: selected }, [selected]);
  const why = useBridge("whyNotVisible", { path: selected }, [selected]);
  if (selected === "") {
    return h2("div", { className: "mo10-state" }, h2("h3", null, "\u9009\u4E00\u6761\u8BB0\u5FC6"), h2("p", null, "\u5DE6\u8FB9\u70B9\u4E00\u884C\uFF0C\u8FD9\u91CC\u51FA\u6B63\u6587\u3001\u53CC\u65F6\u95F4\u8F74\u4E0E\u8BC1\u636E\u94FE\u3002"));
  }
  if (detail.phase === "error") {
    return StateBlock({ phase: "error", retry: detail.reload, title: "\u8BFB\u4E0D\u5230\u8FD9\u6761\u8BB0\u5FC6", text: detail.error ?? "" });
  }
  if (detail.data === void 0) {
    return StateBlock({ phase: "loading", retry: detail.reload, title: "\u8BFB\u53D6\u4E2D", text: "\u6B63\u5728\u8BFB\u8FD9\u6761\u8BB0\u5FC6\u3002" });
  }
  const memory = detail.data;
  const entry = memory.entry;
  const tier = tierOf(entry);
  const cites = memory.trust.citeCount;
  const cite = citeChartOf(memory.citeWeeks, memory.trust.lastCitedAt);
  const maxTokens = 600;
  const ev = evidence.data;
  const diagnosis = why.data;
  return h2(
    "div",
    { className: "mo10-detail" },
    h2(
      "div",
      { className: "mo10-crumbs" },
      Btn({ label: "\u2190 \u8FD4\u56DE\u5E93", small: true, onClick: () => {
        ctx.go("library");
      } }),
      h2("span", { className: "mo10-muted" }, `/ ${entry.domainLabel}`)
    ),
    h2(
      "div",
      { className: "mo10-dbody" },
      h2(
        "div",
        { className: "mo10-dleft" },
        entries.map((item) => h2(
          "button",
          {
            key: item.path,
            type: "button",
            className: `mo10-li${item.path === entry.path ? " sel" : ""}`,
            onClick: () => {
              ctx.openDetail(item.path);
            }
          },
          h2("span", { className: "mo10-dot", style: { background: item.origin === "G1" ? "var(--tier-fact-dot)" : item.status === "confirmed" ? "var(--tier-principle-dot)" : "var(--tier-inference-dot)" } }),
          h2(
            "span",
            { className: "txt" },
            h2("span", { className: "t" }, item.title),
            h2("span", { className: "m" }, `${item.domainLabel} \xB7 \u5F15\u7528 ${num(item.citeCount)} \u6B21`)
          )
        ))
      ),
      h2(
        "div",
        { className: "mo10-dcenter" },
        h2(
          "div",
          { className: "mo10-dhead" },
          h2("div", { className: "t" }, entry.title),
          h2(
            "div",
            { className: "meta" },
            TierBadge({ tier }),
            StatusBadge({ status: entry.status }),
            entry.pinned ? Badge2({ label: "\u5E38\u9A7B\u63A8\u9001", cls: "mo10-b-gray" }) : null,
            entry.unscoped ? Badge2({ label: "\u672A\u5F52\u7C7B", cls: "mo10-b-bad" }) : null,
            h2(
              "span",
              { className: "mo10-muted", style: { fontSize: "var(--fs-xs)" } },
              `${entry.domainLabel} \xB7 \u5F15\u7528 ${num(cites)} \u6B21`
            )
          )
        ),
        h2("div", { className: "mo10-content" }, memory.entry.body),
        doubleAxis(entry.asOf, entry.observedAt),
        evidenceBlock(ev)
      ),
      h2(
        "div",
        { className: "mo10-dright" },
        h2(
          "div",
          { className: "mo10-sbox" },
          h2("div", { className: "label" }, "\u88AB\u5F15\u7528"),
          h2("div", { className: "big" }, num(cites), " ", h2("small", null, "\u6B21")),
          citeChart(cite),
          h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 6 } }, cite.caption)
        ),
        h2(
          "div",
          { className: "mo10-sbox" },
          h2("div", { className: "label" }, "\u6210\u672C"),
          h2("div", { className: "big" }, num(entry.tokens), " ", h2("small", null, "tok / \u8BF7\u6C42")),
          h2(
            "div",
            { className: "mo10-tinybar", style: { height: 8, marginTop: 8 } },
            h2("i", { style: { width: sizeWidth(entry.tokens, maxTokens), background: entry.pinned ? "var(--cost-resident)" : "var(--interactive-primary)" } })
          ),
          h2(
            "div",
            { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 6 } },
            entry.pinned ? "\u5C5E\u300C\u5E38\u9A7B\u63A8\u9001\u300D\uFF1A\u6BCF\u4E2A\u8BF7\u6C42\u90FD\u8981\u4ED8\uFF0C\u5173\u6389\u53EF\u7701\u3002" : "\u5C5E\u300C\u6309\u9700\u6210\u672C\u300D\uFF1A\u547D\u4E2D\u624D\u8BFB\uFF0C\u4E0D\u8FDB\u5E38\u9A7B\u3002"
          )
        ),
        h2(
          "div",
          { className: "mo10-sbox" },
          h2("div", { className: "label", style: { marginBottom: 6 } }, "\u53EF\u89C1\u6027\u8BCA\u65AD"),
          visibilityList(diagnosis, entry, ctx, ev)
        ),
        h2(
          "div",
          { className: "mo10-acts" },
          entry.pinned ? Btn({ label: "\u5173\u95ED\u7F6E\u9876\uFF08\u6BCF\u8BF7\u6C42\u5C11\u4ED8\uFF09", onClick: () => {
            ctx.togglePin(entry.path, false);
          }, primary: true }) : Btn({ label: "\u786E\u8BA4\uFF08\u5199\u5165\u68C0\u7D22\uFF09", onClick: () => {
            ctx.act({ kind: "confirm", path: entry.path, label: "\u786E\u8BA4" });
          }, primary: true }),
          Btn({ label: "\u9A73\u56DE", onClick: () => {
            ctx.requestReject(entry.path);
          } }),
          /* 置顶入口：此前只有「关闭置顶」——非置顶条目在界面上根本找不到置顶的地方。 */
          entry.pinned ? null : Btn({ label: "\u7F6E\u9876\uFF08\u6BCF\u8BF7\u6C42\u6CE8\u5165\uFF09", onClick: () => {
            ctx.togglePin(entry.path, true);
          } }),
          /* 归类 / 移动：可见性诊断的治病动作，也允许主动整理。 */
          Btn({ label: "\u5F52\u7C7B / \u79FB\u52A8\u2026", onClick: () => {
            ctx.requestClassify(entry.path, "branch");
          } }),
          entry.status === "archived" ? Btn({ label: "\u6062\u590D", onClick: () => {
            ctx.act({ kind: "restore", path: entry.path, label: "\u6062\u590D" });
          } }) : Btn({ label: "\u5F52\u6863", danger: true, onClick: () => {
            ctx.act({ kind: "archive", path: entry.path, label: "\u5F52\u6863" });
          } }),
          /*
           * 彻底删除：整库里唯一能真正删掉东西的入口。
           * 归档是「移走、可恢复」，这里是「删文件、不可恢复」，所以：
           *   - 必须写理由（事件流里那条 delete 是唯一残留）；
           *   - 不做批量、不给 agent 开（否则自动整理能把库删干净）。
           */
          Btn({ label: "\u5F7B\u5E95\u5220\u9664\u2026", danger: true, onClick: () => {
            ctx.requestDelete(entry.path);
          } })
        )
      )
    )
  );
}
function citeChart(chart) {
  if (chart.mode !== "bars") {
    const text = chart.mode === "missing" ? "\u2014\uFF08\u53D6\u4E0D\u5230\u5F15\u7528\u6D41\u6C34\uFF09" : `\u8FD1 ${chart.weeks} \u5468\u6CA1\u6709\u5F15\u7528\u4E8B\u4EF6`;
    return h2(
      "div",
      { className: "mo10-chart", style: { alignItems: "center" } },
      h2("span", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", lineHeight: 1.5 } }, text)
    );
  }
  const max = Math.max(...chart.bars);
  return h2(
    "div",
    {
      className: "mo10-chart",
      role: "img",
      "aria-label": `\u8FD1 ${chart.bars.length} \u5468\u6BCF\u5468\u88AB\u5F15\u7528\u6B21\u6570\uFF08\u7531\u65E7\u5230\u65B0\uFF09\uFF1A${chart.bars.join(" / ")}`
    },
    chart.bars.map((value, index) => h2("i", {
      key: index,
      style: {
        height: `${Math.max(3, value / max * 100).toFixed(1)}%`,
        opacity: value === 0 ? 0.18 : 0.8
      }
    }))
  );
}
function doubleAxis(asOf, observedAt) {
  const today = Date.now();
  const parse = (value) => {
    const at2 = Date.parse(value);
    return Number.isFinite(at2) ? at2 : null;
  };
  const asOfMs = parse(asOf);
  const observedMs = parse(observedAt);
  const points = [asOfMs, observedMs, today].filter((value) => value !== null);
  const min = Math.min(...points) - 30 * 864e5;
  const max = Math.max(...points) + 30 * 864e5;
  const span = Math.max(1, max - min);
  const at = (value) => value === null ? 0 : Math.max(0, Math.min(100, (value - min) / span * 100));
  const todayPct = at(today);
  const asOfPct = at(asOfMs);
  const observedPct = at(observedMs);
  return h2(
    "div",
    { className: "mo10-tw" },
    h2("div", { className: "mo10-sec" }, "\u53CC\u65F6\u95F4\u8F74 \xB7 \u68C0\u7D22\u9ED8\u8BA4\u53EA\u8FD4\u56DE\u300C\u4E8B\u5B9E\u5DF2\u6210\u7ACB\u4E14\u5DF2\u5F97\u77E5\u300D"),
    axisRow("\u4E8B\u5B9E\u65F6\u95F4\uFF1A\u8FD9\u4EF6\u4E8B\u4ECE\u4F55\u65F6\u6210\u7ACB", asOf, asOfPct, todayPct, "var(--interactive-primary)"),
    axisRow("\u5F97\u77E5\u65F6\u95F4\uFF1A\u6211\u4EEC\u4F55\u65F6\u77E5\u9053\u5B83", observedAt, observedPct, todayPct, "var(--cost-resident)"),
    h2(
      "div",
      { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 8 } },
      "\u7EFF\u7EBF\uFF1D\u4ECA\u5929\u3002\u4E24\u6761\u7EBF\u90FD\u8986\u76D6\u7684\u533A\u95F4\u5185\uFF0C\u5B83\u624D\u53EF\u89C1\u3002\u65E5\u671F\u4E3A\u300C\u2014\u300D\u65F6\u4E0D\u53C2\u4E0E\u8FC7\u6EE4\uFF0C\u4E5F\u4E0D\u753B\u5047\u4F4D\u7F6E\u3002"
    )
  );
}
function axisRow(label, value, startPct, todayPct, color) {
  const unknown = Number.isNaN(Date.parse(value));
  return h2(
    "div",
    { className: "mo10-axis" },
    h2("div", { className: "lab" }, h2("span", null, label), h2("span", null, unknown ? "\u2014\uFF08\u65E5\u671F\u7F3A\u5931\uFF09" : value)),
    h2(
      "div",
      { className: "track" },
      unknown ? null : h2("i", { style: { left: `${startPct}%`, width: `${Math.max(0, 100 - startPct)}%`, background: color } }),
      unknown ? null : h2("span", { className: "mk", style: { left: `${startPct}%` } }),
      h2("span", { className: "mk", style: { left: `${todayPct}%`, background: "var(--status-ok)" } })
    )
  );
}
function evidenceBlock(ev) {
  if (ev === void 0) {
    return h2(
      "div",
      { className: "mo10-evi" },
      h2("div", { className: "mo10-evi-h" }, h2("span", null, "\u8BC1\u636E\u94FE \xB7 \u4E3A\u4EC0\u4E48\u76F8\u4FE1\u5B83"), h2("span", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)" } }, "\u53EA\u80FD\u8FFD\u52A0\uFF0C\u4E0D\u53EF\u7F16\u8F91")),
      h2("div", { style: { padding: "10px 4px" } }, h2("p", { className: "mo10-muted" }, "\u8BC1\u636E\u94FE\u8BFB\u53D6\u4E2D\uFF08\u2014\uFF09\u3002"))
    );
  }
  return h2(
    "div",
    { className: "mo10-evi" },
    h2(
      "div",
      { className: "mo10-evi-h" },
      h2("span", null, "\u8BC1\u636E\u94FE \xB7 \u4E3A\u4EC0\u4E48\u76F8\u4FE1\u5B83"),
      h2("span", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)" } }, ev.basis === "" ? "\u53EA\u80FD\u8FFD\u52A0\uFF0C\u4E0D\u53EF\u7F16\u8F91" : ev.basis)
    ),
    h2(
      "div",
      { style: { padding: "6px 0 10px 4px" } },
      ev.timeline.length === 0 ? h2("p", { className: "mo10-muted" }, "\u672A\u53D6\u8BC1\uFF1A\u8FD9\u6761\u8BB0\u5FC6\u8FD8\u6CA1\u6709\u53EF\u5C55\u793A\u7684\u6765\u6E90\u6216\u5F15\u7528\u8BB0\u5F55\u3002") : ev.timeline.map((item, index) => h2(
        "div",
        { key: index, className: "mo10-ev" },
        h2("i", { className: "rail" }),
        h2("span", { className: "kd" }),
        h2(
          "div",
          { className: "bd" },
          h2("div", { className: "r1" }, ActorTag({ actor: item.actor }), item.text),
          h2("div", { className: "r2" }, `${item.at}${item.note === void 0 ? "" : ` \xB7 ${item.note}`}`)
        )
      ))
    ),
    ev.missing.length > 0 ? h2(
      "p",
      { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", padding: "0 0 10px 4px" } },
      `\u7F3A\u8981\u7D20\uFF1A${ev.missing.join(" / ")} \u2014\u2014 \u7F3A\u5C31\u5199\u300C\u672A\u53D6\u8BC1\u300D\uFF0C\u4E0D\u753B\u7A7A\u767D\u3002`
    ) : null
  );
}
function visibilityList(why, entry, ctx, ev) {
  const row = (key, tone, textNode, action) => h2(
    "li",
    { key, className: tone },
    h2("span", { className: "txt" }, textNode),
    action === void 0 ? null : h2("span", { className: "act" }, action)
  );
  const items = [];
  if (why === void 0) {
    items.push(row("load", "mo10-muted", "\u8BFB\u53D6\u4E2D\uFF08\u2014\uFF09"));
  } else if (why.visible) {
    items.push(row("ok", "ok", h2("span", null, "\u5F53\u524D\u4F5C\u7528\u57DF\uFF1A", h2("b", null, "\u5DF2\u53EF\u89C1"))));
  } else {
    for (const reason of why.reasons) {
      const payload = reason.fix.payload ?? {};
      let action = h2("span", { className: "mo10-chip" }, reason.fix.label);
      if (reason.fix.kind === "declare-parent" && payload.project !== void 0) {
        action = Btn({
          label: "\u58F0\u660E parent",
          small: true,
          onClick: () => {
            ctx.run(async () => {
              await declareParent(payload.project ?? "", payload.parent ?? "");
            }, "\u5DF2\u58F0\u660E\u7236\u9879\u76EE");
          }
        });
      } else if (reason.fix.kind === "categorize") {
        action = Btn({ label: "\u5F52\u7C7B\u2026", small: true, onClick: () => {
          ctx.requestClassify(entry.path, "branch");
        } });
      } else if (reason.fix.kind === "move-shared") {
        action = Btn({ label: "\u79FB\u5230 _shared\u2026", small: true, onClick: () => {
          ctx.requestClassify(entry.path, "shared");
        } });
      }
      items.push(row(reason.code, "bad", reason.title, action));
    }
  }
  const listedUnscoped = why !== void 0 && why.reasons.some((reason) => reason.code === "unscoped");
  if (!listedUnscoped) {
    items.push(row(
      "unscoped",
      entry.unscoped ? "bad" : "ok",
      h2("span", null, "\u5F52\u7C7B\uFF1A", h2("b", null, entry.unscoped ? "\u5C1A\u672A\u5F52\u7C7B" : "\u5DF2\u5F52\u7C7B")),
      entry.unscoped ? Btn({ label: "\u5F52\u7C7B\u2026", small: true, onClick: () => {
        ctx.requestClassify(entry.path, "branch");
      } }) : void 0
    ));
  }
  if (ev?.completeness.evidence === false) {
    items.push(row("evidence", "bad", h2("span", null, "\u8BC1\u636E\uFF1A", h2("b", null, "\u672A\u53D6\u8BC1"))));
  }
  return h2("ul", { className: "mo10-vis" }, items);
}
function LedgerDrawer({ bill, catalog, pending, onClose, onToggle }) {
  const rows = bill?.rows ?? [];
  const max = Math.max(1, ...rows.map((row) => row.tokens));
  return h2(
    "div",
    { className: "mo10-overlay", onClick: onClose, role: "presentation" },
    h2(
      "aside",
      {
        className: "mo10-drawer",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "\u6BCF\u8BF7\u6C42\u6210\u672C\u8D26\u672C",
        onClick: (event) => {
          event.stopPropagation();
        }
      },
      h2(
        "div",
        { className: "mo10-drawer-h" },
        h2("h3", null, "\u8D26\u672C \xB7 \u6BCF\u8BF7\u6C42\u6210\u672C"),
        h2(
          "div",
          { style: { display: "flex", gap: 8, alignItems: "center" } },
          h2(
            "span",
            { className: "mo10-muted", style: { fontSize: "var(--fs-sm)", fontFamily: "var(--font-mono)" } },
            `${num(bill?.total ?? null)} tok / \u8BF7\u6C42`
          ),
          Btn({ label: "\u5173", small: true, onClick: onClose })
        )
      ),
      h2(
        "div",
        { className: "mo10-drawer-b" },
        rows.map((row) => h2(
          "div",
          { key: row.id, className: "mo10-drow big" },
          h2(
            "div",
            { className: "top" },
            h2("span", { className: "mo10-dot", style: { background: COST_COLOR[row.id] ?? "var(--cost-index)" } }),
            h2("span", { className: "nm" }, row.name),
            h2("span", { className: "tk" }, num(row.tokens)),
            row.closable ? Badge2({ label: "\u53EF\u5173", cls: "mo10-b-ok" }) : Badge2({ label: "\u4E0D\u53EF\u5173", cls: "mo10-b-gray" })
          ),
          h2("div", { className: "mo10-tinybar" }, h2("i", { style: { width: `${(row.tokens / max * 100).toFixed(0)}%`, background: COST_COLOR[row.id] ?? "var(--cost-index)" } })),
          h2(
            "div",
            { className: "meta" },
            h2("span", null, row.note),
            h2("span", null, row.detail),
            h2("span", null, `30 \u5929\u88AB\u5F15\u7528\uFF1A${row.cites === null ? "\u2014\uFF08\u4E0D\u9002\u7528\uFF09" : num(row.cites)}`)
          )
        )),
        catalog.length > 0 ? h2(
          "div",
          null,
          h2("div", { className: "mo10-sec", style: { marginTop: 4 } }, "skill description \u660E\u7EC6 \xB7 \u505C\u7528\u5BF9\u5E94 skill \u5373\u7701"),
          catalog.map((entry) => h2(
            "div",
            { key: entry.name, className: "mo10-drow" },
            h2(
              "div",
              { className: "top" },
              h2("span", { className: "mo10-dot", style: { background: "var(--cost-rules)" } }),
              h2("span", { className: "nm", title: entry.name }, entry.name),
              h2("span", { className: "tk" }, num(entry.tokens))
            ),
            h2(
              "div",
              { className: "meta" },
              h2("span", null, "\u5728 Plugins / skills \u91CC\u505C\u7528\u8FD9\u4E2A skill \u6216\u7CBE\u7B80\u5B83\u7684 description\uFF0C\u5373\u53EF\u7701\u4E0B\u8FD9\u4E9B tokens")
            )
          ))
        ) : null,
        bill !== void 0 && bill.pinnedEntries.length > 0 ? h2(
          "div",
          null,
          h2("div", { className: "mo10-sec", style: { marginTop: 4 } }, "\u7F6E\u9876\u9010\u6761 \xB7 \u5173\u6389\u7ACB\u523B\u7701"),
          bill.pinnedEntries.map((entry) => h2(
            "div",
            { key: entry.path, className: "mo10-drow" },
            h2(
              "div",
              { className: "top" },
              h2("span", { className: "nm", title: entry.title }, entry.title),
              h2("span", { className: "tk" }, num(entry.tokens)),
              Btn({ label: "\u5173", small: true, disabled: pending, onClick: () => {
                onToggle(entry.path, false);
              } })
            ),
            h2(
              "div",
              { className: "meta" },
              h2("span", null, `30 \u5929\u88AB\u5F15\u7528 ${num(entry.cites)} \u6B21`),
              entry.cites === 0 ? h2("span", { style: { color: "var(--status-warn)" } }, "0 \u5F15\u7528\uFF1A\u5EFA\u8BAE\u79FB\u51FA\u7F6E\u9876") : null
            )
          ))
        ) : h2("p", { className: "mo10-muted" }, "\u5F53\u524D\u6CA1\u6709\u7F6E\u9876\u6761\u76EE\uFF1A\u7F6E\u9876\u6CE8\u5165\u6BB5\u4E3A 0\u3002"),
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", lineHeight: 1.6, marginTop: 8 } },
          "\u7B2C\u4E00\u6307\u6807\u4ECD\u662F\u5E38\u9A7B\u524D\u7F00\uFF08\u6BCF\u8BF7\u6C42\u4ED8\u8D39\uFF09\u3002\u8D26\u672C\u53EA\u662F\u628A\u5B83\u62C6\u5F00\uFF0C\u4E0D\u5F15\u5165\u7B2C\u4E8C\u4E2A\u4E3B\u8981\u6210\u672C\u6570\u5B57\uFF1B\u6708\u8D26\u5355\u662F\u5047\u7CBE\u786E\uFF0C\u4E0D\u505A\u3002"
        )
      )
    )
  );
}
function RejectDialog({ reason, onReason, onCancel, onConfirm }) {
  return h2(
    "div",
    { className: "mo10-overlay", onClick: onCancel, role: "presentation" },
    h2(
      "aside",
      {
        className: "mo10-drawer",
        style: { width: "min(420px,92vw)" },
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "\u9A73\u56DE\u7406\u7531",
        onClick: (event) => {
          event.stopPropagation();
        }
      },
      h2("div", { className: "mo10-drawer-h" }, h2("h3", null, "\u9A73\u56DE\u8981\u5199\u7406\u7531"), Btn({ label: "\u53D6\u6D88", small: true, onClick: onCancel })),
      h2(
        "div",
        { className: "mo10-drawer-b" },
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-sm)" } },
          "\u7406\u7531\u4F1A\u5199\u8FDB 30 \u5929\u9759\u9ED8\u8BB0\u5F55\uFF1B\u5426\u5219 30 \u5929\u540E\u6CA1\u4EBA\u77E5\u9053\u4E3A\u4EC0\u4E48\u5426\u6389\u5B83\u3002"
        ),
        h2("input", {
          type: "text",
          value: reason,
          "aria-label": "\u9A73\u56DE\u7406\u7531",
          placeholder: "\u4F8B\uFF1A\u8FD9\u6761\u53EA\u9002\u7528\u4E8E\u65E7\u5206\u652F\uFF0C\u5DF2\u4E0D\u6210\u7ACB",
          style: { width: "100%", height: 36, borderRadius: 8, border: "1px solid var(--border-default)", background: "var(--bg-canvas)", color: "var(--text-primary)", padding: "0 10px", fontFamily: "inherit" },
          onChange: (event) => {
            onReason(event.target.value);
          },
          onKeyDown: (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onConfirm();
            }
          }
        }),
        h2(
          "div",
          { style: { marginTop: 10, display: "flex", gap: 8 } },
          Btn({ label: "\u53D6\u6D88", onClick: onCancel }),
          Btn({ label: "\u786E\u8BA4\u9A73\u56DE", danger: true, onClick: onConfirm })
        )
      )
    )
  );
}
function DeleteDialog({ reason, onReason, onCancel, onConfirm }) {
  const ready = reason.trim() !== "";
  return h2(
    "div",
    { className: "mo10-overlay", onClick: onCancel, role: "presentation" },
    h2(
      "aside",
      {
        className: "mo10-drawer",
        style: { width: "min(440px,92vw)" },
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "\u5F7B\u5E95\u5220\u9664\u786E\u8BA4",
        onClick: (event) => {
          event.stopPropagation();
        }
      },
      h2("div", { className: "mo10-drawer-h" }, h2("h3", null, "\u5F7B\u5E95\u5220\u9664 \xB7 \u4E0D\u53EF\u6062\u590D"), Btn({ label: "\u53D6\u6D88", small: true, onClick: onCancel })),
      h2(
        "div",
        { className: "mo10-drawer-b" },
        h2(
          "p",
          { style: { fontSize: "var(--fs-sm)", lineHeight: 1.6, marginTop: 0 } },
          "\u8FD9\u6761\u8BB0\u5FC6\u7684\u6587\u4EF6\u4F1A\u88AB\u771F\u7684\u5220\u6389\uFF1A\u68C0\u7D22\u3001\u7F6E\u9876\u6CE8\u5165\u3001\u8BC1\u636E\u94FE\u90FD\u4E0D\u518D\u627E\u5F97\u5230\u5B83\uFF0C\u53EA\u5269\u4E8B\u4EF6\u6D41\u91CC\u4E00\u6761 ",
          h2("code", null, "delete"),
          "\uFF08\u542B id\u3001\u7406\u7531\u3001\u65F6\u95F4\uFF09\u3002"
        ),
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-sm)", lineHeight: 1.6 } },
          "\u53EA\u662F\u60F3\u8BA9\u5B83\u522B\u518D\u51FA\u73B0\uFF1F\u7528\u300C\u5F52\u6863\u300D\u2014\u2014\u79FB\u8FDB archive/\u3001\u53EF\u6062\u590D\u3001\u53EF\u8FFD\u6EAF\u3002"
        ),
        h2(
          "div",
          { style: { marginTop: 10 } },
          h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 6 } }, "\u5220\u9664\u7406\u7531\uFF08\u5FC5\u586B\uFF0C\u5199\u6E05\u4E3A\u4EC0\u4E48\u8FD9\u6761\u4E0D\u8BE5\u518D\u7559\u7740\uFF09"),
          h2("input", {
            type: "text",
            value: reason,
            "aria-label": "\u5220\u9664\u7406\u7531",
            placeholder: "\u4F8B\uFF1A\u4E0E\u73B0\u72B6\u51B2\u7A81\u4E14\u65E0\u6CD5\u4FEE\u6B63\uFF0C\u91CD\u5199\u540E\u4F1A\u53E6\u7ACB\u4E00\u6761",
            style: { width: "100%", height: 36, borderRadius: 8, border: "1px solid var(--border-default)", background: "var(--bg-canvas)", color: "var(--text-primary)", padding: "0 10px", fontFamily: "inherit" },
            onChange: (event) => {
              onReason(event.target.value);
            },
            onKeyDown: (event) => {
              if (event.key === "Enter" && ready) {
                event.preventDefault();
                onConfirm();
              }
            }
          })
        ),
        h2(
          "div",
          { style: { marginTop: 12, display: "flex", gap: 8 } },
          Btn({ label: "\u53D6\u6D88\uFF08\u6539\u4E3A\u5F52\u6863\uFF09", onClick: onCancel }),
          Btn({ label: "\u786E\u8BA4\u5F7B\u5E95\u5220\u9664", danger: true, disabled: !ready, onClick: onConfirm })
        )
      )
    )
  );
}
var FIELD_STYLE = {
  width: "100%",
  height: 36,
  borderRadius: 8,
  border: "1px solid var(--border-default)",
  background: "var(--bg-canvas)",
  color: "var(--text-primary)",
  padding: "0 10px",
  fontFamily: "inherit"
};
function ClassifyDialog({ path, mode, project, branch, knowledgeKind, onProject, onBranch, onKind, onCancel, onConfirm }) {
  const shared = mode === "shared";
  const isPersonal = project.trim() === "";
  const ready = shared ? project.trim() !== "" : isPersonal || branch.trim() !== "";
  const folderName = path.split("/").pop() ?? path;
  const target = isPersonal ? `personal/${folderName}` : `work/${project.trim()}/${shared ? "_shared" : branch.trim() || "\u2026"}/${folderName}`;
  return h2(
    "div",
    { className: "mo10-overlay", onClick: onCancel, role: "presentation" },
    h2(
      "aside",
      {
        className: "mo10-drawer",
        style: { width: "min(460px,92vw)" },
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "\u5F52\u7C7B / \u79FB\u52A8",
        onClick: (event) => {
          event.stopPropagation();
        }
      },
      h2(
        "div",
        { className: "mo10-drawer-h" },
        h2("h3", null, shared ? "\u79FB\u5230 _shared\uFF08\u8DE8\u5206\u652F\u5171\u4EAB\uFF09" : "\u5F52\u7C7B\u5230\u5206\u652F\u76EE\u5F55"),
        Btn({ label: "\u53D6\u6D88", small: true, onClick: onCancel })
      ),
      h2(
        "div",
        { className: "mo10-drawer-b" },
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", lineHeight: 1.6, marginTop: 0 } },
          "\u5F53\u524D\u6587\u4EF6\uFF1A",
          h2("code", null, path)
        ),
        shared ? h2(
          "p",
          { style: { fontSize: "var(--fs-sm)", lineHeight: 1.6 } },
          "_shared \u53EA\u6536\u673A\u5236 / \u7EA6\u5B9A\u7C7B\u77E5\u8BC6\uFF1B\u67B6\u6784\u3001\u6620\u5C04\u3001\u5951\u7EA6\u968F\u7248\u672C\u53D8\uFF0C\u5FC5\u987B\u843D\u5230\u5177\u4F53\u5206\u652F\u3002"
        ) : h2(
          "p",
          { style: { fontSize: "var(--fs-sm)", lineHeight: 1.6 } },
          "\u4F5C\u7528\u57DF\u662F\u4ECE\u76EE\u5F55\u63A8\u51FA\u6765\u7684\uFF1A\u6CA1\u6709\u5206\u652F\u5C42\u7684\u6761\u76EE\u5728\u4EFB\u4F55\u5206\u652F\u89C6\u56FE\u91CC\u90FD\u770B\u4E0D\u89C1\u3002"
        ),
        h2(
          "div",
          { style: { marginTop: 10, display: "flex", flexDirection: "column", gap: 10 } },
          h2(
            "label",
            null,
            h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u9879\u76EE\uFF08\u7559\u7A7A = \u4E2A\u4EBA\u57DF\uFF09"),
            h2("input", {
              type: "text",
              value: project,
              "aria-label": "\u9879\u76EE\u540D",
              placeholder: "\u4F8B\uFF1Amemory-ops-dsh",
              style: FIELD_STYLE,
              onChange: (event) => {
                onProject(event.target.value);
              }
            })
          ),
          isPersonal ? null : h2(
            "label",
            null,
            h2(
              "div",
              { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } },
              shared ? "\u5206\u652F\uFF08\u56FA\u5B9A _shared\uFF09" : "\u5206\u652F"
            ),
            h2("input", {
              type: "text",
              value: shared ? "_shared" : branch,
              "aria-label": "\u5206\u652F\u540D",
              placeholder: "\u4F8B\uFF1Amain / V2.1.25-dev",
              disabled: shared,
              style: { ...FIELD_STYLE, opacity: shared ? 0.7 : 1 },
              onChange: (event) => {
                onBranch(event.target.value);
              }
            })
          ),
          shared ? h2(
            "label",
            null,
            h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u77E5\u8BC6\u7C7B\u578B\uFF08\u51C6\u5165\u95F8\u95E8\u8981\u770B\u5B83\uFF09"),
            h2(
              "select",
              {
                value: knowledgeKind,
                "aria-label": "\u77E5\u8BC6\u7C7B\u578B",
                style: { ...FIELD_STYLE, height: 34 },
                onChange: (event) => {
                  onKind(event.target.value);
                }
              },
              h2("option", { value: "mechanism" }, "mechanism \xB7 \u673A\u5236"),
              h2("option", { value: "convention" }, "convention \xB7 \u7EA6\u5B9A")
            )
          ) : null
        ),
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 10, overflowWrap: "anywhere" } },
          "\u5C06\u79FB\u52A8\u5230\uFF1A",
          h2("code", null, target)
        ),
        h2(
          "div",
          { style: { marginTop: 12, display: "flex", gap: 8 } },
          Btn({ label: "\u53D6\u6D88", onClick: onCancel }),
          Btn({ label: "\u786E\u8BA4\u5F52\u7C7B", primary: true, disabled: !ready, onClick: onConfirm })
        )
      )
    )
  );
}
function ComposeDialog({ scope, project, branch, kind, title, body, onScope, onProject, onBranch, onKind, onTitle, onBody, onCancel, onConfirm }) {
  const work = scope === "work";
  const ready = title.trim() !== "" && (!work || project.trim() !== "" && branch.trim() !== "");
  const dir = work ? `work/${project.trim() === "" ? "\u2026" : project.trim()}/${branch.trim() === "" ? "\u2026" : branch.trim()}` : "personal/notes";
  return h2(
    "div",
    { className: "mo10-overlay", onClick: onCancel, role: "presentation" },
    h2(
      "aside",
      {
        className: "mo10-drawer",
        style: { width: "min(520px,94vw)" },
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "\u8BB0\u4E00\u6761",
        onClick: (event) => {
          event.stopPropagation();
        }
      },
      h2("div", { className: "mo10-drawer-h" }, h2("h3", null, "\u8BB0\u4E00\u6761"), Btn({ label: "\u53D6\u6D88", small: true, onClick: onCancel })),
      h2(
        "div",
        { className: "mo10-drawer-b" },
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-sm)", lineHeight: 1.6 } },
          "\u76F4\u63A5\u843D\u6210\u6863\u6848\uFF08\u5DF2\u786E\u8BA4\uFF09\uFF0C\u4E0D\u662F\u5199\u8FDB INBOX \u8BB0\u5F55\u6D41\u3002\u843D\u70B9\u7531\u4F5C\u7528\u57DF\u51B3\u5B9A\u2014\u2014\u5199\u9519\u76EE\u5F55\uFF0C\u5B83\u5728\u5F53\u524D\u4F1A\u8BDD\u91CC\u5C31\u770B\u4E0D\u89C1\u3002"
        ),
        h2(
          "div",
          { style: { marginTop: 10, display: "flex", flexDirection: "column", gap: 10 } },
          h2(
            "label",
            null,
            h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u6807\u9898\uFF08\u4F1A\u53D8\u6210\u6587\u4EF6\u540D\uFF09"),
            h2("input", {
              type: "text",
              value: title,
              "aria-label": "\u6807\u9898",
              placeholder: "\u4F8B\uFF1A\u63D0\u4EA4\u524D\u5148\u8DD1 pnpm typecheck",
              style: FIELD_STYLE,
              onChange: (event) => {
                onTitle(event.target.value);
              }
            })
          ),
          h2(
            "label",
            null,
            h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u4F5C\u7528\u57DF"),
            h2(
              "select",
              {
                value: scope,
                "aria-label": "\u4F5C\u7528\u57DF",
                style: { ...FIELD_STYLE, height: 34 },
                onChange: (event) => {
                  onScope(event.target.value);
                }
              },
              h2("option", { value: "work" }, "\u672C\u5DE5\u4F5C\u57DF\uFF08\u9879\u76EE / \u5206\u652F\uFF09"),
              h2("option", { value: "personal" }, "\u4E2A\u4EBA\u57DF")
            )
          ),
          work ? h2(
            "div",
            { style: { display: "flex", gap: 10 } },
            h2(
              "label",
              { style: { flex: 1 } },
              h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u9879\u76EE"),
              h2("input", {
                type: "text",
                value: project,
                "aria-label": "\u9879\u76EE\u540D",
                placeholder: "\u4F8B\uFF1Amemory-ops-dsh",
                style: FIELD_STYLE,
                onChange: (event) => {
                  onProject(event.target.value);
                }
              })
            ),
            h2(
              "label",
              { style: { flex: 1 } },
              h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u5206\u652F"),
              h2("input", {
                type: "text",
                value: branch,
                "aria-label": "\u5206\u652F\u540D",
                placeholder: "\u4F8B\uFF1Amain",
                style: FIELD_STYLE,
                onChange: (event) => {
                  onBranch(event.target.value);
                }
              })
            )
          ) : null,
          h2(
            "label",
            null,
            h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u77E5\u8BC6\u7C7B\u578B\uFF08\u8FDB _shared \u65F6\u8981\u770B\u5B83\uFF09"),
            h2(
              "select",
              {
                value: kind,
                "aria-label": "\u77E5\u8BC6\u7C7B\u578B",
                style: { ...FIELD_STYLE, height: 34 },
                onChange: (event) => {
                  onKind(event.target.value);
                }
              },
              h2("option", { value: "convention" }, "convention \xB7 \u7EA6\u5B9A / \u89C4\u5219"),
              h2("option", { value: "mechanism" }, "mechanism \xB7 \u673A\u5236"),
              h2("option", { value: "architecture" }, "architecture \xB7 \u67B6\u6784"),
              h2("option", { value: "mapping" }, "mapping \xB7 \u6620\u5C04"),
              h2("option", { value: "contract" }, "contract \xB7 \u5951\u7EA6")
            )
          ),
          h2(
            "label",
            null,
            h2("div", { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginBottom: 5 } }, "\u6B63\u6587\uFF08\u53EF\u9009\uFF09"),
            h2("textarea", {
              value: body,
              "aria-label": "\u6B63\u6587",
              rows: 5,
              placeholder: "\u5199\u6E05\u695A\u300C\u505A\u4EC0\u4E48 / \u4E3A\u4EC0\u4E48 / \u4F8B\u5916\u300D\uFF1B\u7A7A\u7740\u4E5F\u80FD\u5148\u8BB0\u6807\u9898\u3002",
              style: { ...FIELD_STYLE, height: "auto", minHeight: 96, padding: "8px 10px", resize: "vertical" },
              onChange: (event) => {
                onBody(event.target.value);
              }
            })
          )
        ),
        h2(
          "p",
          { className: "mo10-muted", style: { fontSize: "var(--fs-xs)", marginTop: 10, overflowWrap: "anywhere" } },
          "\u5C06\u5199\u5165\uFF1A",
          h2("code", null, `${dir}/<\u6807\u9898>.md`)
        ),
        h2(
          "div",
          { style: { marginTop: 12, display: "flex", gap: 8 } },
          Btn({ label: "\u53D6\u6D88", onClick: onCancel }),
          Btn({ label: "\u8BB0\u4E0B\u6765", primary: true, disabled: !ready, onClick: onConfirm })
        )
      )
    )
  );
}

// src/client/session-view.ts
var import_react8 = require("react");
function SessionMemoryView(props) {
  const onGotoMisses = typeof props.onGotoMisses === "function" ? props.onGotoMisses : void 0;
  const ctx = props.ctx;
  const sessionId = typeof props.sessionId === "string" ? props.sessionId : void 0;
  const { cwd, project } = useSessionProject(ctx);
  const [busy, setBusy] = (0, import_react8.useState)(false);
  const [toast, setToast] = (0, import_react8.useState)(null);
  const { phase, data, error, reload } = useBridge(
    "sessionMemory",
    { sessionId, ...scopeBody(cwd, project) },
    [sessionId, cwd, project]
  );
  function goMisses(viaSidebar = false) {
    if (onGotoMisses !== void 0) {
      onGotoMisses();
      return;
    }
    const ok = gotoPane(ctx, "todo");
    if (ok) return;
    setToast({
      ok: false,
      text: viaSidebar ? "\u5DF2\u8BB0\u4E0B\u76EE\u6807\u5206\u533A\uFF0C\u4F46\u4FA7\u680F\u300C\u8BB0\u5FC6\u5E93\u300D\u9762\u677F\u6CA1\u6709\u6253\u5F00\uFF08\u53EF\u4ECE\u5DE6\u4FA7\u680F\u624B\u52A8\u6253\u5F00\uFF09\u3002" : "\u6253\u4E0D\u5F00\u8BB0\u5FC6\u9762\u677F\uFF1A\u5F53\u524D\u5BBF\u4E3B\u6CA1\u6709\u63D0\u4F9B layout \u670D\u52A1\uFF08\u53EF\u4ECE\u5DE6\u4FA7\u680F\u300C\u8BB0\u5FC6\u5E93\u300D\u624B\u52A8\u8FDB\u5165\uFF09\u3002"
    });
  }
  function draftFromMiss(query) {
    setBusy(true);
    setToast(null);
    void call("missDraft", { query, type: "\u95EE\u9898" }).then(() => {
      setToast({ ok: true, text: `\u300C${truncate(query, 20)}\u300D\u5DF2\u8F6C\u8349\u7A3F\u3002` });
      reload();
    }).catch((failure) => {
      setToast({ ok: false, text: failure instanceof Error ? failure.message : String(failure) });
    }).finally(() => {
      setBusy(false);
    });
  }
  if (phase === "loading") return (0, import_react8.createElement)(Skeleton, { rows: 2, height: 60 });
  if (phase === "error") return (0, import_react8.createElement)(ErrorState, { message: `\u8BFB\u53D6\u4F1A\u8BDD\u8BB0\u5FC6\u5931\u8D25\uFF1A${orEmpty(error)}`, onRetry: reload });
  if (data === void 0) return (0, import_react8.createElement)(Skeleton, { rows: 1 });
  const resolution = data.resolution;
  const unknownProject = resolution !== null && resolution.project === null;
  const noCwd = resolution === null && data.project === null;
  return (0, import_react8.createElement)(
    "div",
    { className: "dmo-session" },
    /**
     * 项目归属必须写在顶上。
     *
     * 早先这一栏没有项目信息，用户看到一个空 tab 时完全不知道
     * 「是没注入」还是「是没认出项目」——两种情况的下一步动作完全不同。
     */
    (0, import_react8.createElement)(
      "div",
      { className: "dmo-row-sub", style: { marginBottom: 6 } },
      data.project === null ? "\u9879\u76EE\uFF1A\u672A\u89E3\u6790" : `\u9879\u76EE\uFF1A${data.project}`,
      resolution?.matchedBy === "alias" ? ` \xB7 \u7531\u522B\u540D ${orEmpty(resolution.matchedAlias)} \u63A8\u65AD` : resolution?.matchedBy === "name" ? " \xB7 \u76EE\u5F55\u540D\u4E0E\u9879\u76EE\u540C\u540D" : "",
      resolution?.matchedBy === "prefix" ? ` \xB7 \u7531\u524D\u7F00 ${orEmpty(resolution.matchedAlias)} \u63A8\u65AD` : ""
    ),
    (0, import_react8.createElement)(
      "div",
      { className: "dmo-session-kpis" },
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-session-kpi" },
        (0, import_react8.createElement)("b", null, count(data.injected)),
        (0, import_react8.createElement)("span", null, "\u672C\u6B21\u7528\u5230")
      ),
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-session-kpi" },
        (0, import_react8.createElement)("b", null, count(data.cited)),
        (0, import_react8.createElement)("span", null, "\u5F15\u7528")
      ),
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-session-kpi" },
        (0, import_react8.createElement)("b", null, count(data.missed)),
        (0, import_react8.createElement)("span", null, "\u672A\u547D\u4E2D")
      )
    ),
    unknownProject ? (0, import_react8.createElement)(
      "div",
      { className: "dmo-degrade" },
      `\u6CA1\u80FD\u4ECE\u5F53\u524D\u76EE\u5F55\u8BA4\u51FA\u9879\u76EE\uFF1A${orEmpty(resolution.reason)}`,
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-row-sub" },
        `\u5F53\u524D\u76EE\u5F55\uFF1A${orEmpty(resolution.cwd)}`,
        resolution.knownProjects.length === 0 ? "" : ` \xB7 \u5DF2\u77E5\u9879\u76EE\uFF1A${resolution.knownProjects.join(" / ")}`
      )
    ) : noCwd ? (0, import_react8.createElement)(
      "div",
      { className: "dmo-degrade" },
      "\u6CA1\u62FF\u5230\u5F53\u524D\u76EE\u5F55\uFF0C\u65E0\u6CD5\u5224\u5B9A\u9879\u76EE\uFF08\u8FD9\u4E0D\u4F1A\u5F71\u54CD\u4EFB\u52A1\uFF0C\u53EA\u662F\u8FD9\u4E00\u680F\u6CA1\u6CD5\u6309\u9879\u76EE\u8FC7\u6EE4\uFF09\u3002"
    ) : null,
    toast === null ? null : (0, import_react8.createElement)("div", {
      className: `dmo-toast ${toast.ok ? "dmo-toast-ok" : "dmo-toast-err"}`,
      role: "status"
    }, toast.text),
    // 为什么注入
    (0, import_react8.createElement)("div", { className: "dmo-lane-head" }, "\u4E3A\u4EC0\u4E48\u6CE8\u5165"),
    data.reasons.length === 0 ? (0, import_react8.createElement)(
      "div",
      { className: "dmo-note" },
      data.recalled === 0 ? "\u672C\u4F1A\u8BDD\u8FD8\u6CA1\u6709\u68C0\u7D22\u8BB0\u5F55\u3002\u8BB0\u5FC6\u53EA\u5728\u88AB\u68C0\u7D22\u65F6\u624D\u6CE8\u5165\u2014\u2014\u8FD9\u662F\u6210\u672C\u8BBE\u8BA1\uFF0C\u4E0D\u662F\u7F3A\u9677\u3002" : `\u672C\u4F1A\u8BDD\u6709 ${count(data.recalled)} \u6B21\u68C0\u7D22\uFF0C\u4F46\u4E8B\u4EF6\u91CC\u6CA1\u6709\u53EF\u56DE\u6307\u7684\u6761\u76EE id\uFF08\u53EF\u80FD\u662F\u65E7\u7248\u672C\u5199\u5165\u7684\u8BB0\u5F55\uFF09\u3002`
    ) : data.reasons.map((reason) => (0, import_react8.createElement)(
      "div",
      { key: reason.id, className: "dmo-card" },
      (0, import_react8.createElement)("div", { className: "dmo-card-title" }, truncate(reason.title, 46)),
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-card-meta" },
        (0, import_react8.createElement)(Badge, { tone: "brand" }, reason.why),
        (0, import_react8.createElement)("span", null, `${count(reason.tokens)} tokens`),
        reason.at === "" ? null : (0, import_react8.createElement)("span", null, orEmpty(reason.at.slice(0, 19).replace("T", " "))),
        reason.anchor === null ? null : (0, import_react8.createElement)(
          AnchorNote,
          { state: reason.anchorState === "stale" ? "stale" : "fresh" },
          reason.anchorState === "stale" ? "\u951A\u70B9\u5931\u6548" : "\u951A\u70B9\u6709\u6548",
          (0, import_react8.createElement)(
            "div",
            { className: "dmo-row-sub" },
            `${orEmpty(reason.anchor.path)}${reason.anchor.symbol === void 0 ? "" : ` \xB7 ${reason.anchor.symbol}`}`,
            reason.anchor.hash === void 0 ? "" : ` \xB7 hash ${reason.anchor.hash.slice(0, 8)}`
          )
        )
      )
    )),
    // 未命中转草稿
    (0, import_react8.createElement)("div", { className: "dmo-lane-head", style: { marginTop: 4 } }, "\u672A\u547D\u4E2D"),
    data.recentMisses.length === 0 ? (0, import_react8.createElement)("div", { className: "dmo-note" }, "\u672C\u4F1A\u8BDD\u6CA1\u6709\u672A\u547D\u4E2D\u3002") : data.recentMisses.map((miss, index) => (0, import_react8.createElement)(
      "div",
      {
        key: `${miss.at}-${index}`,
        className: "dmo-row-item"
      },
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-row-main" },
        (0, import_react8.createElement)("div", { className: "dmo-row-text" }, truncate(miss.query ?? "", 40)),
        (0, import_react8.createElement)("div", { className: "dmo-row-sub" }, orEmpty(miss.at.slice(0, 19).replace("T", " ")))
      ),
      (0, import_react8.createElement)(Button, {
        small: true,
        disabled: busy,
        onClick: () => {
          draftFromMiss(miss.query ?? "");
        }
      }, "\u8F6C\u8349\u7A3F")
    )),
    data.recentMisses.length === 0 ? null : (0, import_react8.createElement)(
      "div",
      { className: "dmo-anchor-note", "data-state": "stale" },
      (0, import_react8.createElement)("span", null, "\u8FD9\u4E9B\u68C0\u7D22\u843D\u7A7A\u4E86"),
      (0, import_react8.createElement)(
        "div",
        { className: "dmo-row-sub" },
        "\u540C\u4E00\u4E2A\u95EE\u9898\u6EE1 3 \u6B21\u4F1A\u81EA\u52A8\u8FDB\u300C\u8BE5\u8865\u4E86\u300D\uFF0C\u4E5F\u53EF\u4EE5\u73B0\u5728\u5C31\u8865\u3002"
      )
    ),
    (0, import_react8.createElement)(
      "div",
      { className: "dmo-hrow", style: { marginTop: 4 } },
      (0, import_react8.createElement)(Button, { small: true, onClick: reload }, "\u5237\u65B0"),
      (0, import_react8.createElement)(Button, { small: true, onClick: () => {
        goMisses(true);
      } }, "\u53BB\u672A\u547D\u4E2D\u5DE5\u4F5C\u53F0")
    )
  );
}

// src/client/capture-tab.ts
var import_react9 = require("react");
var CAPTURE_KIND = "memory-ops";
var KINDS = ["\u60F3\u6CD5", "\u8BA1\u5212", "\u95EE\u9898", "\u5F85\u529E", "\u51B3\u7B56"];
function CapturePane() {
  const [text, setText] = (0, import_react9.useState)("");
  const [kind, setKind] = (0, import_react9.useState)("\u60F3\u6CD5");
  const [busy, setBusy] = (0, import_react9.useState)(false);
  const [result, setResult] = (0, import_react9.useState)(null);
  const [undo, setUndo] = (0, import_react9.useState)(null);
  const [recent, setRecent] = (0, import_react9.useState)([]);
  (0, import_react9.useEffect)(() => {
    void call("inbox", { domain: "personal" }).then((list) => {
      setRecent([...list.entries].reverse().slice(0, 5).map((entry) => ({
        content: entry.content,
        kind: entry.kind,
        at: entry.date
      })));
    }).catch(() => {
    });
  }, []);
  const [seconds, setSeconds] = (0, import_react9.useState)(0);
  (0, import_react9.useEffect)(() => {
    if (undo === null) {
      setSeconds(0);
      return void 0;
    }
    setSeconds(30);
    const timer = setInterval(() => {
      setSeconds((value) => {
        if (value <= 1) {
          clearInterval(timer);
          setUndo(null);
          return 0;
        }
        return value - 1;
      });
    }, 1e3);
    return () => {
      clearInterval(timer);
    };
  }, [undo]);
  function submit() {
    const content = text.trim();
    if (content === "" || busy) return;
    setBusy(true);
    setResult(null);
    const lines = content.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1) {
      void call(
        "captureBatch",
        { text: content, kind }
      ).then((payload) => {
        const accepted = payload.accepted?.length ?? 0;
        const blocked = payload.blocked ?? [];
        if (blocked.length === 0) {
          setResult({
            ok: true,
            captured: { path: `\u5DF2\u5B58\u5165 ${accepted} \u6761` }
          });
        } else {
          setResult({
            ok: false,
            reason: `${accepted} \u6761\u5DF2\u5B58\u5165\uFF0C${blocked.length} \u6761\u88AB\u62E6\u622A\uFF1A${blocked[0]?.reason ?? ""}`
          });
        }
        if (accepted > 0) {
          setText("");
          const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
          setRecent((current) => [
            ...lines.map((line) => ({ content: line, kind, at: stamp })),
            ...current
          ].slice(0, 5));
        }
      }).catch((failure) => {
        setResult({ ok: false, reason: failure instanceof Error ? failure.message : String(failure) });
      }).finally(() => {
        setBusy(false);
      });
      return;
    }
    void call("capture", { content, kind }).then((payload) => {
      setResult(payload);
      if (payload.ok) {
        setText("");
        setUndo({ path: payload.captured?.path ?? "", content, lineIndex: -1 });
        const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
        setRecent((current) => [{ content, kind, at: stamp }, ...current].slice(0, 5));
      }
    }).catch((failure) => {
      setResult({
        ok: false,
        reason: failure instanceof Error ? failure.message : String(failure)
      });
    }).finally(() => {
      setBusy(false);
    });
  }
  function undoLast() {
    if (undo === null) return;
    setBusy(true);
    void call("inbox", { domain: "personal" }).then((list) => {
      const match = [...list.entries].reverse().find((entry) => entry.content === undo.content);
      if (match === void 0) throw new Error("\u627E\u4E0D\u5230\u521A\u5B58\u5165\u7684\u90A3\u4E00\u6761\uFF08\u53EF\u80FD\u5DF2\u88AB\u5904\u7406\uFF09");
      return call("deleteInbox", { domain: "personal", lineIndexes: [match.lineIndex] });
    }).then(() => {
      setResult({ ok: true, captured: { path: "\u5DF2\u64A4\u9500" } });
      setUndo(null);
    }).catch((failure) => {
      setResult({ ok: false, reason: failure instanceof Error ? failure.message : String(failure) });
    }).finally(() => {
      setBusy(false);
    });
  }
  return (0, import_react9.createElement)(
    "div",
    { className: "dmo-capture-pane" },
    // 输入卡：类型签 + 输入框 + 提示 + 动作，单独收在一张卡里；
    // 「刚刚捕获」与底部说明是卡外的兄弟节点，靠 pane 的 flex gap 排版。
    // ⚠️ 外层必须是 .dmo-capture-pane：尺寸/颜色令牌（--s*、--t*、--r-*、--accent）
    // 只在 :where(.dmo-root, .dmo-session, .dmo-capture-pane, ...) 上定义。
    // 早先直接以 .dmo-capture 作为根，令牌全部解析失败 → 间距塌成 0、
    // 药丸退化成连排文字、按钮没了内边距，整块面板「乱糟糟」。
    (0, import_react9.createElement)(
      "div",
      { className: "dmo-capture" },
      // 类型药丸：比下拉少一次点击，且五个类型常驻可见
      (0, import_react9.createElement)(
        "div",
        { className: "dmo-types", role: "group", "aria-label": "\u8BB0\u5F55\u7C7B\u578B" },
        KINDS.map((item) => (0, import_react9.createElement)(Chip, {
          key: item,
          label: item,
          active: kind === item,
          onClick: () => {
            setKind(item);
          }
        }))
      ),
      (0, import_react9.createElement)("textarea", {
        className: "dmo-textarea dmo-capture-input",
        placeholder: "\u4E00\u53E5\u8BDD\u8D76\u7D27\u5B58\u4E86\uFF08\u2318/Ctrl + Enter \u63D0\u4EA4\uFF09",
        value: text,
        "aria-label": "\u6355\u83B7\u5185\u5BB9",
        onChange: (event) => {
          setText(event.target.value);
        },
        onKeyDown: (event) => {
          if (event.key === "Enter" && (event.metaKey === true || event.ctrlKey === true)) {
            event.preventDefault();
            submit();
          }
        }
      }),
      (0, import_react9.createElement)(
        "div",
        { className: "dmo-capture-hint" },
        "\u2318/Ctrl + Enter \u5B58\u5165 \xB7 \u591A\u884C\u4F1A\u9010\u6761\u62C6\u5F00 \xB7 30 \u79D2\u5185\u53EF\u64A4\u9500"
      ),
      (0, import_react9.createElement)(
        "div",
        { className: "dmo-capture-foot" },
        (0, import_react9.createElement)(Button, {
          variant: "primary",
          disabled: busy || text.trim() === "",
          onClick: submit
        }, busy ? "\u5B58\u5165\u4E2D\u2026" : "\u8BB0\u4E00\u6761"),
        undo === null ? (0, import_react9.createElement)(
          "span",
          { className: "dmo-row-sub", style: { marginTop: 0 } },
          `${count(text.length)} \u5B57`
        ) : (0, import_react9.createElement)(Button, { small: true, disabled: busy, onClick: undoLast }, `\u64A4\u9500 ${seconds}s`)
      )
    ),
    // 结果反馈：隐私拦截必须解释清楚「为什么拒」，并给脱敏后的可用文本
    result === null ? null : result.ok ? (0, import_react9.createElement)(
      "div",
      { className: "dmo-toast dmo-toast-ok", role: "status" },
      `\u5DF2\u5B58\u5165 ${orEmpty(result.captured?.path)}`
    ) : (0, import_react9.createElement)(
      "div",
      { className: "dmo-toast dmo-toast-err", role: "alert" },
      (0, import_react9.createElement)("div", null, orEmpty(result.reason)),
      result.blocked === true && result.masked !== void 0 ? (0, import_react9.createElement)(
        "div",
        { style: { marginTop: 6 } },
        (0, import_react9.createElement)("div", { className: "dmo-label" }, "\u8131\u654F\u540E\u53EF\u7528\uFF1A"),
        (0, import_react9.createElement)("div", { style: { wordBreak: "break-all" } }, truncate(result.masked, 120)),
        (0, import_react9.createElement)(
          "div",
          { style: { marginTop: 6 } },
          (0, import_react9.createElement)(Button, {
            small: true,
            onClick: () => {
              setText(result.masked ?? "");
            }
          }, "\u586B\u5165\u8131\u654F\u6587\u672C")
        )
      ) : null
    ),
    recent.length === 0 ? null : (0, import_react9.createElement)(
      "div",
      { style: { marginTop: 10 } },
      (0, import_react9.createElement)(
        "div",
        { className: "dmo-group-head" },
        (0, import_react9.createElement)("h3", { className: "dmo-group-title" }, "\u521A\u521A\u6355\u83B7"),
        (0, import_react9.createElement)("span", { className: "dmo-group-count" }, `${recent.length} \u6761`)
      ),
      recent.map((item, index) => (0, import_react9.createElement)(
        "div",
        { key: `${item.at}-${index}`, className: "dmo-recent-row" },
        (0, import_react9.createElement)("span", { className: "dmo-recent-main" }, truncate(item.content, 42)),
        (0, import_react9.createElement)("span", { className: "dmo-recent-time" }, `${item.kind} \xB7 ${item.at.slice(5)}`)
      ))
    ),
    (0, import_react9.createElement)(
      "div",
      { className: "dmo-note" },
      "\u6355\u83B7\u524D\u8FC7\u9690\u79C1\u95F8\u95E8\uFF1A\u5BC6\u94A5 / \u79C1\u94A5 / \u8EAB\u4EFD\u8BC1 / \u5185\u7F51 IP \u4F1A\u88AB\u62D2\u5199\u5E76\u7559\u5BA1\u8BA1\u3002"
    ),
    (0, import_react9.createElement)(
      "div",
      { className: "dmo-card-meta" },
      (0, import_react9.createElement)(Badge, { tone: "idle" }, "INBOX \u4E94\u5217"),
      (0, import_react9.createElement)(Badge, { tone: "idle" }, "\u539F\u5B50\u5199")
    )
  );
}

// src/client/remember.ts
var import_react10 = require("react");
var import_react_dom = require("react-dom");

// src/client/remember-logic.ts
var COMMAND_NAME = "remember";
var KINDS2 = ["\u60F3\u6CD5", "\u8BA1\u5212", "\u95EE\u9898", "\u5F85\u529E", "\u51B3\u7B56"];
var STORES = /* @__PURE__ */ new Map();
function rememberStoreOf(sessionId) {
  const existing = STORES.get(sessionId);
  if (existing !== void 0) return existing;
  let state2 = { open: false, content: "", toast: null };
  const listeners2 = /* @__PURE__ */ new Set();
  const store2 = {
    subscribe(listener) {
      listeners2.add(listener);
      return () => {
        listeners2.delete(listener);
      };
    },
    getSnapshot() {
      return state2;
    },
    set(next) {
      if (next.open === state2.open && next.content === state2.content && next.toast === state2.toast) return;
      state2 = next;
      for (const listener of listeners2) listener();
    }
  };
  STORES.set(sessionId, store2);
  return store2;
}
function openRememberDialog(sessionId, content = "") {
  const store2 = rememberStoreOf(sessionId);
  store2.set({ ...store2.getSnapshot(), open: true, content });
}
function closeRememberDialog(sessionId) {
  const store2 = rememberStoreOf(sessionId);
  store2.set({ ...store2.getSnapshot(), open: false, content: "" });
}
function setRememberToast(sessionId, toast) {
  const store2 = rememberStoreOf(sessionId);
  store2.set({ ...store2.getSnapshot(), toast });
}
function parseRememberLine(line) {
  const text = String(line ?? "").trim();
  const match = /^\/remember(?:\s+([\s\S]*))?$/.exec(text);
  if (match === null) return { matched: false, content: "" };
  return { matched: true, content: (match[1] ?? "").trim() };
}

// src/client/remember.ts
var HANDLED = "handled";
function registerRemember(ctx) {
  const disposers = [];
  try {
    disposers.push(ctx.slots.inject("conversation.input.overlay", () => ctx.slots.register({
      name: "conversation.input.overlay",
      id: "memory-ops-remember",
      order: 20,
      // 浮层是 session 作用域：宿主把 sessionId 传给 inject，
      // 返回的 hooks 会变成组件的 useXxx 钩子（与 dsh-context 同构）。
      inject: (sessionId) => ({
        hooks: { remember: rememberStoreOf(typeof sessionId === "string" && sessionId !== "" ? sessionId : "default") },
        warm: true
      })
    }, RememberOverlay)));
  } catch (error) {
    console.error("[memory-ops] /remember \u6D6E\u5C42\u6CE8\u518C\u5931\u8D25\uFF1A", error);
  }
  try {
    const dispose = ctx.inject(["inputTriggers"], (triggerCtx) => {
      const inputTriggers = triggerCtx.inputTriggers;
      if (inputTriggers === void 0 || typeof inputTriggers.registerSource !== "function") return;
      return inputTriggers.registerSource({
        trigger: "/",
        name: COMMAND_NAME,
        order: 40,
        async candidates(_session, req) {
          const query = String(req?.query ?? "").trim().toLowerCase();
          if (req?.position !== "leading") return [];
          if (query !== "" && !COMMAND_NAME.startsWith(query)) return [];
          return [{
            name: COMMAND_NAME,
            label: "/remember",
            description: "\u6253\u5F00\u8BB0\u5FC6\u5E93\u6355\u83B7\u5BF9\u8BDD\u6846\uFF0C\u628A\u4E00\u53E5\u8BDD\u5B58\u8FDB\u8BB0\u5F55\u6D41",
            section: "\u8BB0\u5FC6\u5E93"
          }];
        },
        onPick(pick) {
          openRememberDialog(pick.session?.sessionId ?? "default");
          return HANDLED;
        },
        async matchEnter(session, line, _signal, envelope) {
          const parsed = parseRememberLine(line);
          if (!parsed.matched) return void 0;
          if (envelope.attachments > 0) return void 0;
          openRememberDialog(session.sessionId ?? "default", parsed.content);
          return HANDLED;
        }
      });
    });
    if (typeof dispose === "function") disposers.push(dispose);
  } catch (error) {
    console.error("[memory-ops] /remember \u89E6\u53D1\u6E90\u6CE8\u518C\u5931\u8D25\uFF1A", error);
  }
  return () => {
    for (const dispose of disposers) dispose();
  };
}
function RememberOverlay(props) {
  const useRemember = props.useRemember;
  const state2 = typeof useRemember === "function" ? useRemember((snapshot) => snapshot) : { open: false, content: "", toast: null };
  const [text, setText] = (0, import_react10.useState)("");
  const [kind, setKind] = (0, import_react10.useState)("\u60F3\u6CD5");
  const [busy, setBusy] = (0, import_react10.useState)(false);
  const [error, setError] = (0, import_react10.useState)(null);
  const [blocked, setBlocked] = (0, import_react10.useState)(null);
  const inputRef = (0, import_react10.useRef)(null);
  const sessionId = typeof props.sessionId === "string" ? props.sessionId : "default";
  (0, import_react10.useEffect)(() => {
    if (!state2.open) return;
    setText(state2.content);
    setError(null);
    setBlocked(null);
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [state2.open, state2.content]);
  (0, import_react10.useEffect)(() => {
    if (state2.toast === null) return void 0;
    const lingerMs = state2.toast.savedContent === void 0 ? 5e3 : 3e4;
    const timer = setTimeout(() => {
      setRememberToast(sessionId, null);
    }, lingerMs);
    return () => {
      clearTimeout(timer);
    };
  }, [state2.toast, sessionId]);
  function close() {
    closeRememberDialog(sessionId);
  }
  function submit() {
    const content = text.trim();
    if (content === "" || busy) return;
    setBusy(true);
    setError(null);
    setBlocked(null);
    void call("capture", { content, kind }).then((result) => {
      if (result.ok) {
        closeRememberDialog(sessionId);
        setRememberToast(sessionId, {
          text: `\u5DF2\u5B58\u5165\u8BB0\u5F55\u6D41 ${orEmpty(result.captured?.path)}`,
          ok: true,
          savedContent: content,
          savedAt: Date.now()
        });
        return;
      }
      if (result.blocked === true) {
        setBlocked({ reason: result.reason ?? "\u7591\u4F3C\u654F\u611F\u4FE1\u606F", masked: result.masked ?? "" });
        return;
      }
      setError(result.reason ?? result.error ?? "\u672A\u77E5\u9519\u8BEF");
    }).catch((failure) => {
      setError(failure instanceof Error ? failure.message : String(failure));
    }).finally(() => {
      setBusy(false);
    });
  }
  function undo() {
    const saved = state2.toast?.savedContent ?? "";
    if (saved === "") return;
    setBusy(true);
    void call("inbox", { domain: "personal" }).then((list) => {
      const rows = list.entries ?? [];
      const target = [...rows].reverse().find((row) => row.content === saved);
      if (target === void 0) throw new Error("\u627E\u4E0D\u5230\u521A\u5B58\u5165\u7684\u90A3\u4E00\u6761\uFF08\u53EF\u80FD\u5DF2\u88AB\u5904\u7406\uFF09");
      return call("deleteInbox", { domain: "personal", lineIndexes: [target.lineIndex] });
    }).then(() => {
      setRememberToast(sessionId, { text: "\u5DF2\u64A4\u9500", ok: true });
    }).catch((failure) => {
      setRememberToast(sessionId, {
        text: `\u64A4\u9500\u5931\u8D25\uFF1A${failure instanceof Error ? failure.message : String(failure)}`,
        ok: false
      });
    }).finally(() => {
      setBusy(false);
    });
  }
  if (!state2.open) {
    if (state2.toast === null) return null;
    if (typeof document === "undefined") return null;
    return (0, import_react_dom.createPortal)((0, import_react10.createElement)(
      "div",
      {
        className: `dmo-remember-toast ${state2.toast.ok ? "dmo-toast-ok" : "dmo-toast-err"}`,
        role: "status",
        "aria-live": "polite"
      },
      (0, import_react10.createElement)("span", null, state2.toast.text),
      state2.toast.savedContent === void 0 ? null : (0, import_react10.createElement)("button", {
        type: "button",
        className: "dmo-remember-undo",
        disabled: busy,
        onClick: undo
      }, "\u64A4\u9500"),
      (0, import_react10.createElement)("button", {
        type: "button",
        className: "dmo-remember-dismiss",
        "aria-label": "\u5173\u95ED\u63D0\u793A",
        onClick: () => {
          setRememberToast(sessionId, null);
        }
      }, "\xD7")
    ), document.body);
  }
  if (typeof document === "undefined") return null;
  const foot = (0, import_react10.createElement)(
    "div",
    { className: "dmo-remember-foot" },
    (0, import_react10.createElement)(
      "span",
      { className: "dmo-row-sub", style: { marginTop: 0 } },
      "\u5148\u8FDB INBOX\uFF1B\u786E\u8BA4\u540E\u624D\u8FDB\u68C0\u7D22\u300230 \u79D2\u5185\u53EF\u64A4\u9500\u3002"
    ),
    (0, import_react10.createElement)(
      "div",
      { className: "dmo-hrow", style: { flex: "0 0 auto" } },
      (0, import_react10.createElement)(Button, { onClick: close }, "\u53D6\u6D88"),
      (0, import_react10.createElement)(Button, {
        variant: "primary",
        disabled: busy || text.trim() === "",
        onClick: submit
      }, busy ? "\u5B58\u5165\u4E2D\u2026" : "\u5B58\u4E00\u6761")
    )
  );
  const blockedBlock = blocked === null ? null : (0, import_react10.createElement)(
    "div",
    { className: "dmo-toast dmo-toast-err", role: "alert" },
    (0, import_react10.createElement)("div", null, blocked.reason),
    (0, import_react10.createElement)("div", { className: "dmo-label", style: { marginTop: 6 } }, "\u8131\u654F\u540E\u53EF\u7528\uFF1A"),
    (0, import_react10.createElement)("div", { style: { wordBreak: "break-all" } }, truncate(blocked.masked, 120)),
    (0, import_react10.createElement)(
      "div",
      { style: { marginTop: 6 } },
      (0, import_react10.createElement)(Button, {
        small: true,
        onClick: () => {
          setText(blocked.masked);
          setBlocked(null);
        }
      }, "\u586B\u5165\u8131\u654F\u6587\u672C")
    )
  );
  const body = (0, import_react10.createElement)(
    "div",
    { className: "dmo-remember-body" },
    (0, import_react10.createElement)(
      "div",
      { className: "dmo-hrow" },
      (0, import_react10.createElement)("select", {
        className: "dmo-select",
        value: kind,
        "aria-label": "\u8BB0\u5F55\u7C7B\u578B",
        onChange: (event) => {
          setKind(event.target.value);
        }
      }, KINDS2.map((item) => (0, import_react10.createElement)("option", { key: item, value: item }, item)))
    ),
    (0, import_react10.createElement)("textarea", {
      ref: inputRef,
      className: "dmo-textarea dmo-remember-input",
      value: text,
      placeholder: "\u4E00\u53E5\u8BDD\u8D76\u7D27\u5B58\u4E86\uFF08\u2318/Ctrl + Enter \u63D0\u4EA4\uFF0CEsc \u53D6\u6D88\uFF09",
      "aria-label": "\u6355\u83B7\u5185\u5BB9",
      onChange: (event) => {
        setText(event.target.value);
      }
    }),
    blockedBlock,
    error === null ? null : (0, import_react10.createElement)("div", { className: "dmo-toast dmo-toast-err", role: "alert" }, error),
    foot
  );
  const card = (0, import_react10.createElement)(
    "div",
    {
      className: "dmo-remember-card",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "\u8BB0\u4E00\u6761\uFF08\u8FDB\u8BB0\u5F55\u6D41\uFF09",
      onClick: (event) => {
        event.stopPropagation();
      },
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        if (event.key === "Enter" && (event.metaKey === true || event.ctrlKey === true)) {
          event.preventDefault();
          submit();
        }
      }
    },
    (0, import_react10.createElement)(
      "div",
      { className: "dmo-remember-head" },
      (0, import_react10.createElement)("span", { className: "dmo-remember-title" }, "\u8BB0\u4E00\u6761 \xB7 \u8FDB\u8BB0\u5F55\u6D41"),
      (0, import_react10.createElement)("button", {
        type: "button",
        className: "dmo-remember-close",
        "aria-label": "\u5173\u95ED",
        onClick: close
      }, "\xD7")
    ),
    body
  );
  const backdrop = (0, import_react10.createElement)("div", {
    className: "dmo-remember-backdrop",
    // 点遮罩关闭；卡片内的点击不冒泡上来
    onClick: close,
    role: "presentation"
  }, card);
  return (0, import_react_dom.createPortal)(backdrop, document.body);
}

// src/client/register.ts
function safe(label, run) {
  try {
    const result = run();
    return typeof result === "function" ? result : () => {
    };
  } catch (error) {
    console.error(`[memory-ops] \u8868\u9762\u300C${label}\u300D\u6CE8\u518C\u5931\u8D25\uFF1A`, error);
    return () => {
    };
  }
}
function registerMemoryPanel(ctx) {
  const disposers = [];
  disposers.push(safe("sidebar.panellist", () => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: PANEL_ID,
    order: 30,
    label: () => "\u8BB0\u5FC6\u5E93"
  }, PanelIcon))));
  disposers.push(safe("main", () => ctx.slots.inject("main", () => ctx.slots.register({
    name: "main",
    key: PANEL_ID,
    inject: () => ({ ctx })
  }, MemoryOpsPage))));
  return () => {
    for (const dispose of disposers) dispose();
  };
}
function registerSessionView(ctx) {
  let layoutService;
  const disposeWait = ctx.inject?.(["layout"], (child) => {
    const service = child.get?.("layout");
    if (service !== void 0 && typeof service.selectPanel === "function") layoutService = service;
    return () => {
      layoutService = void 0;
    };
  });
  const disposeView = safe("conversation.view", () => ctx.slots.inject("conversation.view", () => ctx.slots.register({
    name: "conversation.view",
    id: PANEL_ID,
    order: 40,
    label: () => "\u8BB0\u5FC6",
    inject: () => ({
      ctx,
      onGotoMisses: () => {
        gotoPane(ctx, "todo", layoutService);
      }
    })
  }, SessionMemoryView)));
  return () => {
    disposeView();
    disposeWait?.();
  };
}
function registerCaptureTab(ctx) {
  const disposers = [];
  disposers.push(safe("sidebarRightTabs", () => {
    const service = ctx.get("sidebarRightTabs");
    if (service === void 0 || typeof service.register !== "function") return () => {
    };
    return service.register({
      id: PANEL_ID,
      kind: CAPTURE_KIND,
      title: () => "\u5FEB\u901F\u6355\u83B7",
      guide: [{
        id: "capture",
        order: 40,
        title: () => "\u5FEB\u901F\u6355\u83B7",
        description: () => "\u4E00\u53E5\u8BDD\u8D76\u7D27\u5B58\u4E86\uFF0C\u4E0D\u79BB\u5F00\u804A\u5929\u3002"
      }]
    });
  }));
  disposers.push(safe("sidebar.right.pane.tab", () => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    name: "sidebar.right.pane.tab",
    key: PANEL_ID,
    inject: () => ({ ctx })
  }, CapturePane))));
  disposers.push(safe("sidebar.right.pane.tab.title", () => ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
    name: "sidebar.right.pane.tab.title",
    key: PANEL_ID
  }, () => (0, import_react11.createElement)("span", null, "\u5FEB\u901F\u6355\u83B7")))));
  return () => {
    for (const dispose of disposers) dispose();
  };
}
function registerRememberCommand(ctx) {
  return safe("inputTriggers + overlay", () => registerRemember(ctx));
}

// src/client/styles.ts
var STYLE_ID = "dsh-memory-ops-style";
var CSS = `
/* \u2014\u2014 \u8BBE\u8BA1\u4EE4\u724C\uFF1A\u5C3A\u5BF8\u672C\u5730\u5B9A\u4E49\uFF0C\u989C\u8272\u4E00\u5F8B\u7528\u5BBF\u4E3B token \u2014\u2014
 *
 * \u26A0\uFE0F \u4EE4\u724C\u5FC5\u987B\u6302\u5728**\u6240\u6709\u63D2\u4EF6\u6839**\u4E0A\uFF0C\u4E0D\u80FD\u53EA\u6302 .dmo-root\uFF1A
 * \u4F1A\u8BDD tab\uFF08.dmo-session\uFF09\u4E0E /remember \u6D6E\u5C42\uFF08portal \u5230 document.body\uFF09
 * \u90FD\u4E0D\u5728 .dmo-root \u5B50\u6811\u91CC\uFF0C\u53EA\u6302 .dmo-root \u65F6\u90A3\u4E9B\u6811\u91CC\u7684 var(--s4)\u3001
 * var(--accent)\u3001var(--r-overlay) \u5168\u90E8\u89E3\u6790\u5931\u8D25\u2014\u2014\u5F39\u7A97\u5373\u4FBF\u7C7B\u540D\u8865\u56DE\u6765\u4E86\uFF0C
 * \u5185\u8FB9\u8DDD\u4E0E\u5706\u89D2\u4E5F\u662F\u574F\u7684\u3002:where() \u96F6\u7279\u5F02\u6027\uFF0C\u81EA\u5B9A\u4E49\u5C5E\u6027\u9760\u7EE7\u627F\u751F\u6548\u3002 */
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) {
  --t1: 24px;  --t1-lh: 32px;
  --t2: 20px;  --t2-lh: 28px;
  --t3: 16px;  --t3-lh: 24px;
  --t4: 14px;  --t4-lh: 22px;
  --t5: 12px;  --t5-lh: 18px;
  --s1: 4px;  --s2: 8px;  --s3: 12px;
  --s4: 16px; --s5: 24px; --s6: 32px;
  --r-row: 0;
  --r-control: 6px;
  --r-container: 8px;
  --r-overlay: 12px;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --ease: cubic-bezier(0.2, 0, 0, 1);
  --dur: 120ms;
  --dur-overlay: 180ms;
  --accent: var(--dsw-alias-state-business-primary);
  --accent-soft: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);
  --accent-line: color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, transparent);
}

.dmo-root {
  display: flex; flex-direction: column; height: 100%; min-height: 0;
  font-size: var(--t4); line-height: var(--t4-lh);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base));
}
/*
 * \u6240\u6709\u63D2\u4EF6\u6839\u90FD\u8981 border-box \u2014\u2014 \u5305\u62EC **portal \u5230 body \u7684\u6D6E\u5C42**\u3002
 *
 * \u65E9\u5148\u53EA\u5199\u4E86 .dmo-root *\uFF1A/remember \u7684\u906E\u7F69\u662F portal \u5230 body \u7684\uFF0C\u4E0D\u5728 .dmo-root \u5B50\u6811\u91CC\uFF0C
 * \u4E8E\u662F\u5361\u7247\u4E0E\u8F93\u5165\u6846\u9000\u56DE\u6D4F\u89C8\u5668\u9ED8\u8BA4\u7684 content-box \u2014\u2014
 * width:100% \u52A0\u4E0A padding/border \u4F1A\u6BD4\u7236\u5BB9\u5668\u5BBD\u51FA 16px\uFF0C
 * .dmo-remember-body \u53C8\u662F overflow-y:auto\uFF08\u53E6\u4E00\u8F74\u968F\u4E4B\u53D8 auto\uFF09\uFF0C
 * \u7ED3\u679C\u5F39\u7A97\u5E95\u90E8\u591A\u51FA\u4E00\u6761\u6A2A\u5411\u6EDA\u52A8\u6761\uFF08\u622A\u56FE 2026-11-30\uFF09\u3002
 * \u5C3A\u5BF8\u4EE4\u724C\u5F53\u521D\u5C31\u662F\u56E0\u4E3A\u540C\u4E00\u4E2A\u539F\u56E0\u6302\u5728\u300C\u6240\u6709\u6839\u300D\u4E0A\uFF0Cbox-sizing \u6F0F\u4E86\u540C\u4E00\u8BFE\u3002
 */
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) *,
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) *::before,
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) *::after {
  box-sizing: border-box;
}
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) button,
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) input,
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) textarea,
:where(.dmo-root, .dmo-session, .dmo-capture-pane, .dmo-overlay, .dmo-remember-backdrop, .dmo-remember-toast) select {
  font: inherit; color: inherit;
}

/* ============ \u9762\u677F\u5916\u58F3 ============ */
.dmo-head { flex: 0 0 auto; padding: var(--s3) var(--s3) 0; overflow: hidden; }
.dmo-head-row { display: flex; align-items: baseline; gap: var(--s2); margin-bottom: var(--s2); }
.dmo-app-name {
  font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600;
  letter-spacing: 0.02em; margin: 0;
}
.dmo-scope {
  font-family: var(--mono); font-size: var(--t5); line-height: var(--t5-lh);
  color: var(--dsw-alias-label-secondary); margin-left: auto;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 55%;
}

/* v6 \u5BFC\u822A\uFF1A\u5206\u6BB5\u63A7\u4EF6\u3002\u8F68\u9053 = module \u5E95 + \u63CF\u8FB9\uFF1B\u9009\u4E2D = \u767D\u5E95\u6D6E\u8D77 + \u52A0\u7C97\u3002
   \u8BA1\u6570\u7528\u84DD\u5B57\uFF08v4 \u7684\u7070\u5B57\u5728\u6DF1\u8272\u4E0B\u51E0\u4E4E\u4E0D\u53EF\u89C1\uFF09\u3002 */
.dmo-nav {
  display: flex; gap: var(--s1);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--r-container);
  padding: var(--s1); margin-bottom: var(--s3);
  overflow-x: auto; scrollbar-width: none;
}
.dmo-nav::-webkit-scrollbar { display: none; }
.dmo-nav-item {
  appearance: none; border: 1px solid transparent; background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: var(--t5); line-height: var(--t5-lh);
  padding: var(--s1) var(--s2);
  border-radius: var(--r-control);
  cursor: pointer; white-space: nowrap; flex: 1 0 auto; text-align: center;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease),
              border-color var(--dur) var(--ease);
}
.dmo-nav-item:hover { color: var(--dsw-alias-label-primary); }
.dmo-nav-item:active { background: var(--dsw-alias-interactive-bg-hover); }
.dmo-nav-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.dmo-nav-item[aria-selected="true"] {
  background: var(--dsw-alias-bg-base);
  border-color: var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-primary); font-weight: 600;
}
.dmo-nav-count {
  font-family: var(--mono); font-size: var(--t5); font-weight: 600;
  color: var(--accent); margin-left: var(--s1);
  font-variant-numeric: tabular-nums;
}

.dmo-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: var(--s3); display: flex; flex-direction: column; gap: var(--s3); }

/* \u5206\u533A\u6839\uFF1A\u9762\u677F\u4F53\u662F flex\uFF0C\u4F46\u5404\u5206\u533A\u8FD4\u56DE\u5355\u4E2A wrapper div\u2014\u2014
   \u6CA1\u6709\u8FD9\u4E2A\u7C7B\u7684\u8BDD s3 \u95F4\u8DDD\u4F20\u4E0D\u8FDB\u53BB\uFF0C\u533A\u5757\u4F1A\u6324\u6210\u4E00\u5768\uFF08\u8BC4\u5BA1 P0-1 \u7684\u6392\u7248\u534A\u8FB9\uFF09\u3002 */
.dmo-pane { display: flex; flex-direction: column; gap: var(--s3); }

/* ============ \u6392\u7248\u539F\u8BED ============ */
.dmo-lede {
  font-size: var(--t1); line-height: var(--t1-lh); font-weight: 600;
  letter-spacing: -0.01em; margin: 0 0 var(--s1); word-break: break-word;
}
.dmo-lede-sub {
  font-size: var(--t4); line-height: var(--t4-lh);
  color: var(--dsw-alias-label-secondary); margin: 0;
}
.dmo-page-name {
  font-size: var(--t5); line-height: var(--t5-lh); font-weight: 600;
  letter-spacing: 0.06em; margin: 0 0 var(--s1);
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
}

.dmo-section-head {
  display: flex; align-items: baseline; gap: var(--s2);
  border-top: 1px solid var(--dsw-alias-border-l2);
  padding-top: var(--s2);
}
.dmo-section-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; letter-spacing: 0.02em; margin: 0; }
.dmo-section-count { font-family: var(--mono); font-size: var(--t5); color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }

/* \u5143\u4FE1\u606F\uFF1A\u7B49\u5BBD + \u6B21\u8981\u8272\uFF08\u7B2C\u4E8C\u5B57\u4F53\u8EAB\u4EFD\uFF09 */
.dmo-meta {
  font-family: var(--mono); font-size: var(--t5); line-height: var(--t5-lh);
  color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums;
}
.dmo-meta-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--s1) var(--s2); margin-top: 2px; }
.dmo-note { font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-secondary); margin: var(--s2) 0 0; }

/* ============ \u72B6\u6001\u7B7E\uFF08v6\uFF1Atint \u5E95 + \u65B9\u70B9 + \u6587\u5B57\uFF1B\u5706\u89D2 0\uFF09 ============ */
/* \u6587\u5B57\u4E00\u5F8B label-primary\u2014\u2014\u5F69\u8272\u53EA\u51FA\u73B0\u5728\u5E95\u4E0E\u65B9\u70B9\u4E0A\uFF08\u65B9\u5411\u5361 \xA7\u4E03-2 \u5BF9\u6BD4\u5EA6\u88C1\u51B3\uFF09\u3002 */
.dmo-tag {
  display: inline-flex; align-items: center; gap: var(--s1);
  font-family: var(--mono); font-size: var(--t5); line-height: var(--t5-lh);
  padding: 0 var(--s1); border-radius: var(--r-row);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
  white-space: nowrap;
}
.dmo-tag::before {
  content: ""; flex: 0 0 auto; width: 6px; height: 6px;
  background: var(--dsw-alias-state-idle-primary);
}
.dmo-tag[data-tone="warn"] { background: var(--dsw-alias-state-warn-tertiary, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent)); }
.dmo-tag[data-tone="warn"]::before { background: var(--dsw-alias-state-warn-primary); }
.dmo-tag[data-tone="ok"] { background: var(--dsw-alias-state-success-tertiary, color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent)); }
.dmo-tag[data-tone="ok"]::before { background: var(--dsw-alias-state-success-primary); }
.dmo-tag[data-tone="err"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
.dmo-tag[data-tone="err"]::before { background: var(--dsw-alias-state-error-primary); }
.dmo-tag[data-tone="live"] { background: var(--accent-soft); }
.dmo-tag[data-tone="live"]::before { background: var(--accent); }

/* ============ \u5EFA\u8BAE\u5361 ============ */
.dmo-suggest {
  border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--r-container);
  padding: var(--s3);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  display: flex; flex-direction: column; gap: var(--s1);
}
.dmo-suggest-label {
  font-family: var(--mono); font-size: var(--t5); line-height: var(--t5-lh);
  color: var(--dsw-alias-label-secondary); margin: 0;
}
.dmo-suggest-title { font-size: var(--t3); line-height: var(--t3-lh); font-weight: 600; margin: 0; word-break: break-word; }
.dmo-suggest-body { font-size: var(--t4); line-height: var(--t4-lh); margin: 0; word-break: break-word; }
.dmo-suggest-actions { display: flex; align-items: center; gap: var(--s2); flex-wrap: wrap; margin-top: var(--s2); }

/* ============ \u6309\u94AE\uFF1A\u4E3B\u6309\u94AE = \u4E1A\u52A1\u84DD\u5B9E\u5E95\uFF08\u6BCF\u5C4F \u22641\uFF09 ============ */
.dmo-btn {
  appearance: none; border: 1px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
  border-radius: var(--r-control); padding: var(--s1) var(--s3);
  font-size: var(--t4); line-height: var(--t4-lh); cursor: pointer;
  transition: background var(--dur) var(--ease), border-color var(--dur) var(--ease),
              filter var(--dur) var(--ease);
}
.dmo-btn:hover:not(:disabled):not(.dmo-btn-primary) { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); }
.dmo-btn:active:not(:disabled):not(.dmo-btn-primary) { background: var(--dsw-alias-interactive-bg-active); }
.dmo-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.dmo-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.dmo-btn-primary {
  background: var(--dsw-alias-button-info-fill, var(--accent));
  border-color: var(--dsw-alias-button-info-fill, var(--accent));
  /* v6 \u8BC4\u5BA1 P1-4\uFF1Alabel-on-color \u4E24\u5957\u4E3B\u9898\u90FD\u662F\u767D\u8272\uFF08\u5BBF\u4E3B\u5B9E\u6D4B\uFF09\uFF0C
     \u6DF1\u8272\u4E0B\u767D\u5B57 on deepseek-400 \u53EA\u6709 \u22482.3:1\u3002\u6587\u5B57\u6539\u7528 bg-base\u2014\u2014
     \u6D45=\u767D\uFF08on deepseek-500 \u22484.6:1\uFF09\uFF0C\u6DF1=\u8FD1\u9ED1\uFF08on deepseek-400 \u22489:1\uFF09\u3002 */
  color: var(--dsw-alias-bg-base);
  font-weight: 600;
}
.dmo-btn-primary:hover:not(:disabled) {
  /* \u4E0D\u5207 info-hover\uFF08\u6D45\u8272\u4E0B\u5B83\u66F4\u4EAE\uFF0C\u767D\u5B57\u5BF9\u6BD4\u53CD\u800C\u8DCC\uFF09\uFF1B\u6309\u52A8\u4F5C\u538B\u6697\uFF0C\u4E24\u4E3B\u9898\u5BF9\u6BD4\u53EA\u5347\u4E0D\u964D */
  filter: brightness(0.92);
}
.dmo-btn-primary:active:not(:disabled) { filter: brightness(0.86); }
.dmo-btn-sm { padding: 0 var(--s2); font-size: var(--t5); line-height: var(--t5-lh); }
.dmo-btn-quiet {
  border-color: transparent; background: transparent;
  color: var(--dsw-alias-label-secondary); padding-left: var(--s2); padding-right: var(--s2);
}
.dmo-btn-quiet:hover:not(:disabled) {
  background: transparent; color: var(--dsw-alias-label-primary);
  text-decoration: underline; text-underline-offset: 2px;
}
.dmo-btn-danger {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.dmo-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }

.dmo-textlink {
  appearance: none; border: 0; background: none; padding: 0;
  color: var(--dsw-alias-link, var(--accent));
  font-size: var(--t5); line-height: var(--t5-lh); cursor: pointer;
  text-decoration: underline; text-underline-offset: 2px;
  text-decoration-color: color-mix(in srgb, var(--dsw-alias-link, var(--accent)) 40%, transparent);
  transition: text-decoration-color var(--dur) var(--ease);
}
.dmo-textlink:hover { text-decoration-color: currentColor; }
.dmo-textlink:active { text-decoration-color: currentColor; }
.dmo-textlink:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: var(--r-control); }

/* ============ \u8F93\u5165\u4E0E\u6355\u83B7 ============ */
.dmo-capture {
  border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--r-container);
  background: var(--dsw-alias-bg-base); padding: var(--s2);
  transition: border-color var(--dur) var(--ease);
}
/* \u987A\u5E8F\u5373\u4F18\u5148\u7EA7\uFF1Afocus > active > hover\uFF08\u540C\u7279\u5F02\u6027\uFF0C\u540E\u5199\u80DC\u51FA\uFF09\u3002
   \u7126\u70B9\u73AF\u8C41\u514D\uFF08\u65B9\u5411\u5361 \xA7\u4E03-1 \u8F93\u5165\u7C7B\u4F8B\u5916\uFF09\uFF1A\u6574\u5757\u662F\u8F93\u5165\u533A\u65F6\uFF0C
   \u7126\u70B9\u7531\u5BB9\u5668\u8FB9\u6846\u53D8\u84DD\u8868\u8FBE\uFF08accent \u5B9E\u8272\u8FB9\uFF0C\u975E 2px outline\u2014\u2014\u4E24\u5C42\u73AF\u4F1A
   \u770B\u7740\u50CF\u63A7\u4EF6\u5957\u63A7\u4EF6\uFF09\uFF0C\u5185\u5C42\u7ED9\u4E00\u5C42\u6D45\u5E95\u8272\u4F5C\u4E3A\u843D\u70B9\u3002v6 \u8BC4\u5BA1 Quick-win 2
   \u8D28\u7591\u8FC7\u8FD9\u91CC\u6CA1\u6709 outline\uFF1B\u88C1\u51B3\uFF1A\u8FB9\u6846\u53D8\u84DD + \u5185\u5C42\u5E95\u8272\u5373\u6EE1\u8DB3
   \u300C\u952E\u76D8\u7528\u6237\u6709\u53EF\u89C1\u843D\u70B9\u300D\uFF0C\u4E0D\u8865\u7B2C\u4E8C\u5C42\u73AF\u3002 */
.dmo-capture:hover { border-color: var(--dsw-alias-border-l4); }
.dmo-capture:active { border-color: var(--dsw-alias-label-secondary); }
.dmo-capture:focus-within { border-color: var(--accent); }
.dmo-capture-input {
  width: 100%; border: 0; background: transparent; resize: vertical;
  min-height: 40px; font-size: var(--t4); line-height: var(--t4-lh);
  padding: var(--s1); outline: none; border-radius: var(--r-control);
  transition: background var(--dur) var(--ease);
}
.dmo-capture-input::placeholder { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dmo-capture-input:focus-visible { background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1)); }
.dmo-capture-foot { display: flex; align-items: center; gap: var(--s2); padding: var(--s1) var(--s1) 0; }
.dmo-capture-hint { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); }

.dmo-input {
  width: 100%; border: 1px solid var(--dsw-alias-border-l3);
  border-radius: var(--r-control); background: var(--dsw-alias-bg-base);
  padding: var(--s1) var(--s2); font-size: var(--t4); line-height: var(--t4-lh);
  transition: border-color var(--dur) var(--ease);
}
.dmo-input::placeholder { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dmo-input:hover { border-color: var(--dsw-alias-border-l4); }
.dmo-input:focus { outline: 2px solid var(--accent); outline-offset: -1px; border-color: var(--accent); }

.dmo-toolbar { display: flex; gap: var(--s2); }
.dmo-toolbar > .dmo-input { flex: 1 1 auto; min-width: 0; }

/* \u7C7B\u578B/\u7B5B\u9009\u7B7E\uFF1A\u9009\u4E2D = \u84DD\u7EBF + \u84DD\u5B57 + \u84DD tint\uFF08v6\uFF09 */
.dmo-kindrow { display: flex; flex-wrap: wrap; gap: var(--s1); }
.dmo-kindbtn {
  appearance: none; border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary);
  border-radius: var(--r-control); padding: 0 var(--s2);
  font-size: var(--t5); line-height: var(--t5-lh); cursor: pointer;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease),
              border-color var(--dur) var(--ease);
}
.dmo-kindbtn:hover { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.dmo-kindbtn:active { background: var(--dsw-alias-interactive-bg-active); }
.dmo-kindbtn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.dmo-kindbtn[aria-pressed="true"] {
  border-color: var(--accent-line); color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  font-weight: 600;
}

/* ============ \u53F0\u8D26\u884C\uFF1A36px \u5BC6\u6392\uFF08v6 \u6838\u5FC3\u8282\u594F\uFF09 ============ */
.dmo-list { list-style: none; margin: 0; padding: 0; }
.dmo-row { padding: var(--s2); border-bottom: 1px solid var(--dsw-alias-border-l1); min-height: 36px; }
.dmo-row:last-child { border-bottom: 0; }

/* \u6A2A\u5411\u6309\u94AE/\u63A7\u4EF6\u884C\u3002v4 \u66FE\u628A\u4E24\u79CD\u8BED\u4E49\u5171\u7528 .dmo-row\uFF08\u540E\u5199\u7684 display:flex
   \u8986\u76D6\u4E86\u53F0\u8D26\u884C\u5E03\u5C40\uFF09\uFF1Bv6 \u62C6\u5F00\uFF1A\u53F0\u8D26\u884C\u5F52 .dmo-row\uFF0C\u6A2A\u6392\u5F52 .dmo-hrow\u3002 */
.dmo-hrow { display: flex; gap: var(--s2); align-items: center; }
.dmo-hrow > * { min-width: 0; }
.dmo-list-clickable .dmo-row {
  margin: 0 calc(var(--s2) * -1); padding-left: var(--s2); padding-right: var(--s2);
  border-radius: var(--r-row);
  transition: background var(--dur) var(--ease);
}
.dmo-list-clickable .dmo-row:hover { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-1)); }
.dmo-row-title { font-size: var(--t4); line-height: var(--t4-lh); margin: 0; word-break: break-word; }
.dmo-row-button {
  appearance: none; border: 0; background: none; padding: 0; text-align: left;
  width: 100%; color: inherit; cursor: pointer;
  font-size: var(--t4); line-height: var(--t4-lh); word-break: break-word;
  transition: color var(--dur) var(--ease);
}
.dmo-row-button:hover { color: var(--dsw-alias-link, var(--accent)); }
.dmo-row-button:active { color: var(--dsw-alias-link, var(--accent)); }
.dmo-row-button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: var(--r-control); }
.dmo-row-actions { display: flex; align-items: center; gap: var(--s2); margin-top: var(--s2); flex-wrap: wrap; }

/* ============ \u56DB\u6001 ============ */
.dmo-skeleton {
  background: var(--dsw-alias-bg-skeleton, var(--dsw-alias-bg-layer-1));
  border-radius: var(--r-control);
  animation: dmo-breathe 1.2s ease-in-out infinite; margin-bottom: var(--s2);
}
@keyframes dmo-breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }

.dmo-empty { padding: var(--s5) var(--s3); text-align: center; }
.dmo-empty-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; margin: 0 0 var(--s1); }
.dmo-empty-body { font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-secondary); margin: 0 0 var(--s4); }
.dmo-empty-actions { display: flex; gap: var(--s2); justify-content: center; flex-wrap: wrap; }

/* \u9519\u8BEF\u6001\uFF1Atint \u5E95 + \u53EF\u89C1\u7EA2\u8FB9\uFF1B\u6807\u9898 primary\uFF0C\u8BF4\u6E05\u600E\u4E48\u89E3\u51B3 */
.dmo-alert {
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  border-radius: var(--r-container); padding: var(--s3);
}
.dmo-alert-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; color: var(--dsw-alias-label-primary); margin: 0 0 var(--s1); }
.dmo-alert-body { font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-secondary); margin: 0 0 var(--s3); }
.dmo-alert-actions { display: flex; gap: var(--s2); flex-wrap: wrap; }

/* \u63D0\u793A\u6761\uFF1Atint \u5E95 + \u65B9\u70B9\u4FE1\u53F7\uFF0C\u4E0D\u7528\u5DE6\u4FA7\u5F69\u8FB9 */
.dmo-notice {
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--r-container);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1));
  padding: var(--s2) var(--s3);
}
.dmo-notice-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; margin: 0 0 var(--s1); }
.dmo-notice-text { font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-secondary); margin: 0; }
.dmo-notice[data-tone="warn"] {
  background: var(--dsw-alias-state-warn-tertiary, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent));
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);
}
.dmo-notice[data-tone="err"] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
}

/* \u5C31\u5730\u53CD\u9988\uFF1Atint \u5E95\u6761\uFF0C\u6587\u672C\u7EE7\u627F\u5BB9\u5668\u8272 */
.dmo-inline-done {
  display: flex; align-items: center; gap: var(--s2); flex-wrap: wrap;
  font-size: var(--t4); line-height: var(--t4-lh);
  padding: var(--s2); border-radius: var(--r-control);
  background: var(--dsw-alias-state-success-tertiary, color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent));
  color: var(--dsw-alias-label-primary);
  margin-top: var(--s2);
  animation: dmo-fade var(--dur) var(--ease);
}
@keyframes dmo-fade { from { opacity: 0; } to { opacity: 1; } }
.dmo-inline-done[data-tone="err"] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
}
.dmo-inline-done-text { color: inherit; }

/* ============ \u4ECA\u5929\u9875\uFF1AKPI \u8D26\u5E26\uFF08v6\uFF1A\u5355\u6761 4 \u683C\uFF0C\u6570\u5B57\u53F3\u5BF9\u9F50\u57FA\u7EBF\uFF09 ============ */
.dmo-trail {
  display: grid; grid-template-columns: repeat(4, 1fr);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: var(--r-container); overflow: hidden;
}
.dmo-trail-line {
  display: flex; flex-direction: column; align-items: flex-end; gap: 0;
  padding: var(--s2) var(--s1);
  border: 0; border-left: 1px solid var(--dsw-alias-border-l1);
  appearance: none; background: transparent;
  cursor: pointer; color: var(--dsw-alias-label-primary);
  text-align: right; min-width: 0;
  transition: background var(--dur) var(--ease);
}
.dmo-trail-line:first-child { border-left: 0; align-items: flex-start; text-align: left; padding-left: var(--s3); }
.dmo-trail-line:hover { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); }
.dmo-trail-line:active { background: var(--dsw-alias-interactive-bg-active); }
.dmo-trail-line:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.dmo-trail-num {
  font-family: var(--mono); font-size: var(--t2); line-height: var(--t2-lh);
  font-weight: 600; font-variant-numeric: tabular-nums;
}
.dmo-trail-line:first-child .dmo-trail-num { color: var(--accent); }
.dmo-trail-text {
  font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
}

/* ============ \u8BE6\u60C5 ============ */
.dmo-back { margin-bottom: var(--s2); }
.dmo-detail-title { font-size: var(--t3); line-height: var(--t3-lh); font-weight: 600; margin: 0 0 var(--s1); word-break: break-word; }
.dmo-evidence {
  border-left: 2px solid var(--dsw-alias-border-l3); padding-left: var(--s2);
  margin: var(--s2) 0; font-size: var(--t4); line-height: var(--t4-lh);
  color: var(--dsw-alias-label-primary);
}
.dmo-body-block {
  font-size: var(--t4); line-height: var(--t4-lh); white-space: pre-wrap;
  word-break: break-word; margin: var(--s2) 0; max-height: 220px; overflow-y: auto;
  background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--r-control); padding: var(--s2) var(--s3);
}
.dmo-more { margin-top: var(--s2); }
.dmo-more > summary {
  cursor: pointer; font-family: var(--mono); font-size: var(--t5); line-height: var(--t5-lh);
  color: var(--dsw-alias-label-secondary); list-style: none;
  display: inline-flex; align-items: center; gap: var(--s1); padding: 0;
  transition: color var(--dur) var(--ease);
}
.dmo-more > summary::-webkit-details-marker { display: none; }
.dmo-more > summary::before { content: "\u25B8"; display: inline-block; font-size: var(--t5); transition: transform var(--dur) var(--ease); }
.dmo-more[open] > summary::before { transform: rotate(90deg); }
.dmo-more[open] > summary { margin-bottom: var(--s2); }
.dmo-more > summary:hover { color: var(--dsw-alias-label-primary); }
.dmo-more > summary:active { color: var(--dsw-alias-label-primary); text-decoration: underline; }
.dmo-more > summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: var(--r-control); }
.dmo-more-body { padding: var(--s2) var(--s3); display: flex; flex-direction: column; gap: var(--s2); background: var(--dsw-alias-bg-module-platform, transparent); border-radius: var(--r-control); }

/* ============ \u6210\u672C\u884C\uFF08\u5E93\u5065\u5EB7\uFF09\uFF1A\u6570\u5B57\u53F3\u5BF9\u9F50\u540C\u4E00\u57FA\u7EBF ============ */
.dmo-cost { padding-top: var(--s1); }
.dmo-cost-row { display: flex; align-items: baseline; gap: var(--s2); padding: var(--s1) 0; }
.dmo-cost-name { font-size: var(--t4); line-height: var(--t4-lh); }
.dmo-cost-num {
  margin-left: auto; font-family: var(--mono); font-size: var(--t2); line-height: var(--t2-lh);
  font-weight: 600; font-variant-numeric: tabular-nums;
}
.dmo-cost-note { font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-secondary); margin: 0 0 var(--s2); }
.dmo-jobs { display: flex; flex-wrap: wrap; gap: var(--s1); margin-top: var(--s2); }

/* ============ \u6742\u9879 ============ */
.dmo-degrade {
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);
  border-radius: var(--r-container);
  background: var(--dsw-alias-state-warn-tertiary, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent));
  padding: var(--s2) var(--s3); margin-bottom: var(--s2);
}
.dmo-error {
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  border-radius: var(--r-container);
  padding: var(--s3); font-size: var(--t4); line-height: var(--t4-lh);
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
}
.dmo-row-sub { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); margin-top: var(--s1); }
.dmo-row-item { display: flex; gap: var(--s2); align-items: flex-start; padding: var(--s2) 0; border-bottom: 1px solid var(--dsw-alias-border-l1); min-height: 36px; }
.dmo-row-item:last-child { border-bottom: 0; }
.dmo-row-main { flex: 1 1 auto; min-width: 0; }
.dmo-row-text { font-size: var(--t4); line-height: var(--t4-lh); word-break: break-word; }
.dmo-check { flex: 0 0 auto; margin-top: 3px; accent-color: var(--accent); }
.dmo-quote { margin: 0; font-size: var(--t4); line-height: var(--t4-lh); }
.dmo-quote::before { content: "\u300C"; }
.dmo-quote::after { content: "\u300D"; }
.dmo-mono { font-family: var(--mono); font-size: var(--t5); }

/* ============ \u6D6E\u5C42\uFF1A\u552F\u4E00\u6709\u9634\u5F71\u7684\u5730\u65B9 ============ */
.dmo-overlay {
  position: fixed; inset: 0; z-index: 40;
  display: flex; align-items: center; justify-content: center;
  background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.45));
  animation: dmo-fade var(--dur-overlay) var(--ease);
}
.dmo-overlay-card {
  width: min(400px, calc(100vw - 32px));
  background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--r-overlay);
  padding: var(--s4);
  box-shadow: 0 12px 32px var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.4));
}
.dmo-overlay-title { font-size: var(--t3); line-height: var(--t3-lh); font-weight: 600; margin: 0 0 var(--s2); }
.dmo-overlay-body { font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-secondary); margin: 0 0 var(--s3); }
.dmo-overlay-actions { display: flex; gap: var(--s2); justify-content: flex-end; }

/* ============ /remember \u6D6E\u5C42\uFF08v4 \u91CD\u5199\u65F6\u88AB\u6574\u6BB5\u5220\u9664 \u2192 \u5F39\u7A97\u4E0D\u53EF\u89C1\u7684 bug \u6839\u56E0\uFF1B
   \u672C\u6BB5\u662F\u56DE\u5F52\u951A\u70B9\uFF0C\u4EFB\u4F55\u6837\u5F0F\u91CD\u6784\u90FD\u5FC5\u987B\u4FDD\u7559\u8FD9\u4E9B\u7C7B\uFF09 ============ */
.dmo-remember-backdrop {
  position: fixed; inset: 0; z-index: 200;
  display: flex; align-items: center; justify-content: center;
  background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.45));
  animation: dmo-fade var(--dur-overlay) var(--ease);
}
.dmo-remember-card {
  width: min(480px, calc(100% - 32px));
  max-height: min(78vh, 620px);
  display: flex; flex-direction: column; gap: var(--s2);
  padding: var(--s4);
  border-radius: var(--r-overlay);
  border: 1px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 12px 32px var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.4));
}
.dmo-remember-head { display: flex; align-items: baseline; gap: var(--s2); }
.dmo-remember-title { font-size: var(--t4); font-weight: 600; }
.dmo-remember-close {
  margin-left: auto; appearance: none; border: 0; background: transparent;
  color: var(--dsw-alias-label-secondary); font-size: var(--t3); line-height: 1;
  padding: var(--s1) var(--s2); border-radius: var(--r-control); cursor: pointer;
  font-family: inherit;
}
.dmo-remember-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); }
.dmo-remember-close:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.dmo-remember-body { display: flex; flex-direction: column; gap: var(--s2); min-height: 0; min-width: 0; overflow-y: auto; overflow-x: hidden; }
.dmo-remember-input { min-height: 96px; max-width: 100%; }
.dmo-remember-foot { display: flex; align-items: center; justify-content: space-between; gap: var(--s2); }
.dmo-remember-toast {
  position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%);
  z-index: 190; display: flex; align-items: center; gap: var(--s2);
  padding: var(--s2) var(--s3); border-radius: var(--r-overlay);
  font-size: var(--t4); line-height: var(--t4-lh);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base);
  box-shadow: 0 4px 14px var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.28));
  max-width: min(560px, calc(100vw - 32px));
}
.dmo-remember-undo {
  appearance: none; border: 1px solid var(--dsw-alias-border-l3);
  background: transparent; color: var(--accent);
  border-radius: var(--r-control); padding: 0 var(--s2);
  font-size: var(--t5); cursor: pointer; font-family: inherit;
}
.dmo-remember-undo:hover:not(:disabled) { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); }
.dmo-remember-undo:disabled { opacity: 0.45; cursor: not-allowed; }
.dmo-remember-dismiss {
  appearance: none; border: 0; background: transparent;
  color: var(--dsw-alias-label-secondary); cursor: pointer;
  font-size: var(--t4); line-height: 1; padding: 0 var(--s1); font-family: inherit;
}
.dmo-remember-dismiss:hover { color: var(--dsw-alias-label-primary); }

/* ============ \u65E7\u8868\u9762\uFF08\u4F1A\u8BDD tab / \u53F3\u4FA7\u6355\u83B7\uFF09\u6CBF\u7528 v6 \u8BED\u8A00 ============ */
.dmo-session { padding: var(--s3); display: flex; flex-direction: column; gap: var(--s2); }
.dmo-session-kpis { display: flex; gap: var(--s2); }
.dmo-session-kpi {
  flex: 1 1 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--r-container);
  padding: var(--s2); text-align: center;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dmo-session-kpi b { display: block; font-family: var(--mono); font-size: var(--t2); font-variant-numeric: tabular-nums; font-weight: 600; }
.dmo-session-kpi span { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); }
.dmo-capture-pane { display: flex; flex-direction: column; gap: var(--s2); padding: var(--s3); }
.dmo-recent-row { display: flex; align-items: baseline; gap: var(--s2); padding: var(--s1) 0; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: var(--t5); line-height: var(--t5-lh); }
.dmo-recent-row:last-child { border-bottom: 0; }
.dmo-recent-main { flex: 1 1 auto; min-width: 0; word-break: break-word; }
.dmo-recent-time { flex: 0 0 auto; font-size: var(--t5); color: var(--dsw-alias-label-secondary); font-family: var(--mono); }
.dmo-toast { font-size: var(--t4); line-height: var(--t4-lh); padding: var(--s2); border-radius: var(--r-control); }
.dmo-toast-ok { background: var(--dsw-alias-state-success-tertiary, color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent)); color: var(--dsw-alias-label-primary); }
.dmo-toast-err { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-label-primary); }
.dmo-lane-head { display: flex; align-items: center; gap: var(--s2); font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; margin-bottom: var(--s1); }
.dmo-lane-count { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); font-weight: 400; font-family: var(--mono); }
.dmo-budget {
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--r-container);
  padding: var(--s2) var(--s3); margin-bottom: var(--s2);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dmo-budget-row { display: flex; align-items: center; gap: var(--s2); padding: var(--s1) 0; font-size: var(--t5); line-height: var(--t5-lh); }
.dmo-budget-name { flex: 0 0 58px; color: var(--dsw-alias-label-secondary); }
.dmo-budget-bar { flex: 1 1 auto; height: 6px; border-radius: 3px; background: var(--dsw-alias-bg-skeleton, var(--dsw-alias-bg-layer-2)); overflow: hidden; }
.dmo-budget-fill { height: 100%; border-radius: 3px; background: var(--accent); }
.dmo-budget-fill-over { background: var(--dsw-alias-state-warn-primary); }
.dmo-budget-num { flex: 0 0 auto; font-family: var(--mono); font-variant-numeric: tabular-nums; font-weight: 600; }
.dmo-budget-item { padding: var(--s2) 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dmo-budget-item:last-child { border-bottom: 0; padding-bottom: 0; }
.dmo-budget-head { display: flex; align-items: center; gap: var(--s2); flex-wrap: wrap; margin-bottom: var(--s1); }
.dmo-badge {
  display: inline-flex; align-items: center; gap: var(--s1); padding: 0 var(--s1);
  border-radius: var(--r-row); font-family: var(--mono);
  font-size: var(--t5); font-weight: 600; line-height: var(--t5-lh);
  white-space: nowrap; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.dmo-badge::before { content: ""; flex: 0 0 auto; width: 6px; height: 6px; background: var(--dsw-alias-state-idle-primary); }
.dmo-badge-ok { background: var(--dsw-alias-state-success-tertiary, color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent)); }
.dmo-badge-ok::before { background: var(--dsw-alias-state-success-primary); }
.dmo-badge-warn { background: var(--dsw-alias-state-warn-tertiary, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent)); }
.dmo-badge-warn::before { background: var(--dsw-alias-state-warn-primary); }
.dmo-badge-err { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
.dmo-badge-err::before { background: var(--dsw-alias-state-error-primary); }
.dmo-badge-idle { background: var(--dsw-alias-interactive-bg-hover); }
.dmo-badge-idle::before { background: var(--dsw-alias-state-idle-primary); }
.dmo-badge-brand { background: var(--accent-soft); }
.dmo-badge-brand::before { background: var(--accent); }
.dmo-stepper { display: flex; align-items: center; gap: 3px; margin: var(--s2) 0; }
.dmo-step { flex: 1 1 0; height: 4px; border-radius: 2px; background: var(--dsw-alias-bg-skeleton, var(--dsw-alias-bg-layer-2)); }
.dmo-step-on { background: var(--dsw-alias-state-success-primary); }
.dmo-step-now { background: var(--accent); }
.dmo-evidence-src { color: var(--dsw-alias-label-secondary); font-size: var(--t5); line-height: var(--t5-lh); font-family: var(--mono); }
.dmo-anchor-note {
  display: flex; gap: var(--s2); align-items: flex-start;
  padding: var(--s2) var(--s3); border-radius: var(--r-control);
  font-size: var(--t4); line-height: var(--t4-lh); margin: var(--s2) 0;
}
.dmo-anchor-note[data-state="stale"] {
  background: var(--dsw-alias-state-warn-tertiary, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent));
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);
}
.dmo-anchor-note[data-state="fresh"] {
  background: var(--dsw-alias-state-success-tertiary, color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, transparent));
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, transparent);
}
.dmo-anchor-note code, .dmo-mono { font-family: var(--mono); font-size: var(--t5); }
.dmo-resident-row { display: flex; gap: var(--s2); align-items: flex-start; padding: var(--s1) 0 var(--s1) var(--s2); border-left: 2px solid var(--dsw-alias-border-l2); }
.dmo-resident-main { flex: 1 1 auto; min-width: 0; }
.dmo-row-text-link { color: var(--dsw-alias-label-primary); cursor: pointer; }
.dmo-row-text-link:hover { color: var(--dsw-alias-link, var(--accent)); text-decoration: underline; text-underline-offset: 2px; }
.dmo-link { color: var(--dsw-alias-link, var(--accent)); cursor: pointer; }
.dmo-link:hover { text-decoration: underline; text-underline-offset: 2px; }
.dmo-bulk {
  display: flex; align-items: center; gap: var(--s2); flex-wrap: wrap;
  padding: var(--s2) var(--s3); margin-bottom: var(--s2); border-radius: var(--r-container);
  background: var(--accent-soft); border: 1px solid var(--accent-line);
}
.dmo-chips { display: flex; flex-wrap: wrap; gap: var(--s1); }
.dmo-chip {
  appearance: none; border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary);
  border-radius: var(--r-control); padding: 0 var(--s2);
  font-size: var(--t5); line-height: var(--t5-lh);
  cursor: pointer; display: inline-flex; align-items: center; gap: var(--s1);
}
.dmo-chip:hover { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.dmo-chip[aria-pressed="true"] { border-color: var(--accent-line); color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, transparent); font-weight: 600; }
.dmo-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.dmo-chip-num { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.dmo-band { display: grid; grid-template-columns: repeat(5, 1fr); gap: var(--s1); }
.dmo-band-cell {
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--r-control);
  padding: var(--s2) var(--s1); text-align: center; min-width: 0;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dmo-band-cell[data-active="true"] { border-color: var(--accent-line); background: var(--accent-soft); }
.dmo-band-v { font-size: var(--t3); line-height: var(--t3-lh); font-weight: 600; font-variant-numeric: tabular-nums; font-family: var(--mono); }
.dmo-band-l { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dmo-band-cell[data-tone="warn"] .dmo-band-v { color: var(--dsw-alias-state-warn-primary); }
.dmo-band-cell[data-tone="ok"] .dmo-band-v { color: var(--dsw-alias-state-success-primary); }
.dmo-group { margin-bottom: var(--s3); }
.dmo-group-head { display: flex; align-items: center; gap: var(--s2); margin-bottom: var(--s1); }
.dmo-group-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; margin: 0; }
.dmo-group-count { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); font-weight: 400; font-family: var(--mono); }
.dmo-skeleton-old {
  height: 52px; border-radius: var(--r-control); margin-bottom: var(--s2);
  background: var(--dsw-alias-bg-skeleton, var(--dsw-alias-bg-layer-1));
  animation: dmo-breathe 1.2s ease-in-out infinite;
}
.dmo-error-old { border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent); border-radius: var(--r-container); padding: var(--s2) var(--s3); font-size: var(--t4); line-height: var(--t4-lh); color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
.dmo-capture-inline { margin-bottom: var(--s2); }
.dmo-capture-inline .dmo-textarea { min-height: 46px; }
.dmo-textarea {
  width: 100%; font: inherit; font-size: var(--t4); line-height: var(--t4-lh);
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--r-control);
  padding: var(--s1) var(--s2); min-height: 70px; resize: vertical;
  font-family: var(--mono);
}
.dmo-textarea:focus { outline: 2px solid var(--accent); outline-offset: -1px; border-color: var(--accent); }
.dmo-label { display: block; font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); margin-bottom: var(--s1); }
.dmo-select {
  width: 100%; font: inherit; font-size: var(--t4); line-height: var(--t4-lh);
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--r-control);
  padding: var(--s1) var(--s2);
}
.dmo-select:focus { outline: 2px solid var(--accent); outline-offset: -1px; border-color: var(--accent); }
.dmo-toolbar > .dmo-select { width: auto; flex: 0 0 auto; }
.dmo-field { margin-bottom: var(--s2); }
.dmo-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: var(--s2); }
.dmo-kpi {
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--r-container);
  padding: var(--s2); min-width: 0;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dmo-kpi-label { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dmo-kpi-value { font-family: var(--mono); font-size: var(--t2); line-height: var(--t2-lh); font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 1px; }
.dmo-kpi-note { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); }
.dmo-kpi-btn { appearance: none; text-align: left; cursor: pointer; font: inherit; color: inherit; }
.dmo-kpi-btn:hover { background: var(--dsw-alias-card-fill-hover, var(--dsw-alias-bg-layer-2)); border-color: var(--dsw-alias-border-l3); }
.dmo-kpi-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.dmo-kpi-more { float: right; font-size: var(--t5); line-height: var(--t5-lh); color: var(--accent); font-weight: 600; }
.dmo-resident-group { margin: var(--s2) 0; }
.dmo-resident-head { display: flex; align-items: center; gap: var(--s2); margin-bottom: 3px; }
.dmo-card {
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--r-container);
  padding: var(--s2) var(--s3); margin-bottom: var(--s2);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}

/* ============ v6 \u5BB9\u5668\uFF08\u8BC4\u5BA1 P0-1\uFF09 ============
   \u63D2\u4EF6\u7AEF\u66FE\u628A\u53F0\u8D26\u88F8\u94FA\u5728\u9762\u677F\u5E95\u4E0A\uFF0C\u884C\u95F4\u53EA\u9760 border-l1\uFF08\u6D45\u8272 4% \u9ED1\uFF0C\u8089\u773C\u4E0D\u53EF\u89C1\uFF09
   \u5206\u9694\u2014\u2014\u8FD9\u6B63\u662F\u65B9\u5411\u5361 \xA7\u96F6\u70B9\u540D\u7684 v5\u300C\u592A\u7D20\u300D\u6839\u56E0\uFF0C\u800C\u4E14\u8BA9\u5DF2\u901A\u8FC7\u622A\u56FE\u8BC4\u5BA1\u7684
   \u539F\u578B\u4E0E\u5B9E\u9645\u4EA4\u4ED8\u7684\u63D2\u4EF6\u53D8\u6210\u4E24\u5957\u754C\u9762\u3002\u89C4\u5219\uFF1A\u5217\u8868/\u6210\u672C\u533A\u5FC5\u987B\u88C5\u8FDB\u5BB9\u5668\uFF0C
   border-l1 \u53EA\u5141\u8BB8\u51FA\u73B0\u5728\u5BB9\u5668\u5185\u90E8\u3002
   .dmo-card-heavy = \u91CD\u5361\uFF08card-fill + l3\uFF09\uFF0C\u6BCF\u5C4F \u22641\uFF1B.dmo-card-quiet = \u9759\u5361\u3002 */
.dmo-card-heavy {
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: var(--r-container);
  padding: var(--s3);
  display: flex; flex-direction: column; gap: var(--s2);
}
.dmo-card-quiet {
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--r-container);
  padding: var(--s3);
  display: flex; flex-direction: column; gap: var(--s2);
}
.dmo-card-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; word-break: break-word; }
.dmo-card-meta { display: flex; flex-wrap: wrap; gap: var(--s2); align-items: center; margin-top: var(--s1); font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); font-family: var(--mono); }
.dmo-card-body { margin-top: var(--s2); font-size: var(--t4); line-height: var(--t4-lh); white-space: pre-wrap; word-break: break-word; }
.dmo-card-actions { display: flex; flex-wrap: wrap; gap: var(--s2); margin-top: var(--s2); }
.dmo-lane { margin-bottom: var(--s2); }
.dmo-types { display: flex; flex-wrap: wrap; gap: var(--s1); }
.dmo-recent-wrap { margin-top: var(--s3); }
.dmo-recent-head { display: flex; align-items: center; gap: var(--s2); margin-bottom: var(--s1); }
.dmo-recent-title { font-size: var(--t4); line-height: var(--t4-lh); font-weight: 600; margin: 0; }
.dmo-recent-count { font-size: var(--t5); line-height: var(--t5-lh); color: var(--dsw-alias-label-secondary); font-family: var(--mono); }
.dmo-icon { display: block; }

/* v6 \u8BC4\u5BA1 P1-1\uFF1A/remember \u6D6E\u5C42 portal \u5230 document.body\uFF0C\u4E0D\u5728 .dmo-root \u5B50\u6811\u91CC\uFF0C
   \u53EA\u5199 .dmo-root * \u4F1A\u6F0F\u6389\u5B83\u3002\u964D\u7EA7\u8303\u56F4\u5FC5\u987B\u8986\u76D6\u5168\u90E8\u63D2\u4EF6\u6839\u3002 */
@media (prefers-reduced-motion: reduce) {
  .dmo-root *, .dmo-root *::before, .dmo-root *::after,
  .dmo-remember-backdrop, .dmo-remember-backdrop *,
  .dmo-remember-toast, .dmo-overlay, .dmo-overlay * {
    animation: none !important; transition: none !important;
  }
}
`;
function installStyles() {
  if (typeof document === "undefined") return () => {
  };
  const existing = document.getElementById(STYLE_ID);
  if (existing !== null) return () => {
  };
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.append(style);
  return () => {
    style.remove();
  };
}

// src/client/v10/styles.ts
var STYLE_ID2 = "dsh-memory-ops-v10-style";
var V10_CSS = `
.mo10{
  --graphite-950:#0B0E11; --graphite-900:#0E1114; --graphite-850:#121820;
  --graphite-800:#151A20; --graphite-700:#1B222B; --graphite-600:#26303A;
  --graphite-500:#3A4652; --graphite-400:#566472; --graphite-300:#7A8794;
  --graphite-200:#9AA6B2; --graphite-100:#C7D0D9; --graphite-50:#E8ECF0;
  --teal-600:#1F8C7E; --teal-500:#2FA593; --teal-400:#35B7A6; --teal-300:#5FD0BE;
  --green-400:#45C08A; --green-300:#6FE0B0;
  --blue-400:#5B8DEF; --blue-300:#8FB4FF;
  --amber-500:#C98A22; --amber-400:#E0A53C; --amber-300:#F0C36A;
  --red-500:#C0453A; --red-400:#E2654A; --red-300:#F08A75;
  /* \u2500\u2500 \u4EAE\u8272\uFF08\u9ED8\u8BA4\uFF09\u2500\u2500 \u5BBF\u4E3B\u6CA1\u6302 data-ds-dark-theme \u5C31\u662F\u4EAE\u8272 */
  --bg-canvas:#F4F6F8; --bg-panel:#FFFFFF; --bg-raised:#F0F3F6;
  --border-default:#DDE3E9; --border-subtle:#EAEEF2; --border-strong:#C4CDD6;
  --text-primary:#101519; --text-secondary:#48535E; --text-muted:#6B7681;
  --text-inverse:#FFFFFF;
  --interactive-primary:#1F8C7E; --interactive-hover:#166F64; --on-primary:#FFFFFF; --focus-ring:#1F8C7E;
  --tier-fact-fg:#1C7A52; --tier-fact-dot:#2E9E6B; --tier-fact-soft:rgba(46,158,107,.14);
  --tier-principle-fg:#2F5FB5; --tier-principle-dot:#4A78E0; --tier-principle-soft:rgba(74,120,224,.12);
  --tier-inference-fg:#8A5D0E; --tier-inference-dot:#C98A22; --tier-inference-soft:rgba(201,138,34,.16);
  --status-ok:#1C7A52; --status-warn:#8A5D0E; --status-danger:#B03A2E; --status-danger-strong:#93301F;
  --cost-index:#1F8C7E; --cost-resident:#2F5FB5; --cost-rules:#2E9E6B; --cost-reclaim:#A26A12;
  /* \u6811\u56FE\u70ED\u5EA6\uFF1A\u4EAE\u8272\u4E0B\u7528\u6D45\u5E95 + \u6DF1\u5B57\uFF08\u6DF1\u5E95\u6D45\u5B57\u5728\u767D\u5E95\u4E0A\u4F1A\u7CCA\u6210\u4E00\u56E2\uFF09 */
  --heat-1:#EDF6F4; --heat-2:#C9E4DF; --heat-3:#8FCBC0; --heat-4:#4FAE9E;
  --on-heat:#04201C; --heat-badge-bg:rgba(255,255,255,.78); --heat-badge-fg:#04201C;
  --heat-focus:inset 0 0 0 2px #04201C,inset 0 0 0 4px rgba(255,255,255,.9);
  /* \u65E5\u5386\u70ED\u529B\uFF1A\u7425\u73C0\u8272\u5E95\uFF0C\u6700\u6DF1\u4E00\u6863\u914D\u767D\u5B57 */
  --heat-day-1:rgba(201,138,34,.16); --heat-day-2:rgba(201,138,34,.34); --heat-day-3:rgba(201,138,34,.62);
  --on-heat-day:#FFFFFF;
  --scrim:rgba(15,23,32,.38);
  color-scheme:light;
  --font-sans:Inter,'Segoe UI','Microsoft YaHei',system-ui,sans-serif;
  --font-mono:'JetBrains Mono','Consolas','Microsoft YaHei',monospace;
  --fs-xs:11px; --fs-sm:12px; --fs-md:13px; --fs-body:14px; --fs-lg:16px; --fs-xl:20px; --fs-2xl:26px; --fs-3xl:32px;
  --lh-tight:1.2; --lh-normal:1.5; --lh-relaxed:1.7;
  --fw-regular:400; --fw-medium:500; --fw-semibold:600; --fw-bold:700; --fw-black:800;
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:20px; --sp-6:24px; --sp-8:32px;
  --r-xs:3px; --r-sm:6px; --r-md:8px; --r-lg:10px; --r-xl:14px; --r-pill:999px;
  --size-touch:24px; --size-control:32px; --size-row:44px; --size-topbar:54px;
  --shadow-sm:0 1px 2px rgba(15,23,32,.08); --shadow-md:0 6px 20px rgba(15,23,32,.16);
  --shadow-focus:0 0 0 2px var(--bg-canvas),0 0 0 4px var(--focus-ring);
  --motion-fast:120ms; --motion-base:200ms; --motion-slow:320ms;
  --ease:cubic-bezier(.2,.6,.2,1); --ease-emphasis:cubic-bezier(.34,1.3,.5,1);
  --badge-h:20px; --badge-pad-x:8px; --badge-r:999px;
  --btn-h:var(--size-control); --btn-pad-x:12px; --btn-r:var(--r-md);
  --ledger-bar-h:14px; --treemap-r:var(--r-sm);
  height:100%; min-height:520px; display:flex; flex-direction:column; overflow:hidden;
  background:var(--bg-canvas); color:var(--text-primary); font-family:var(--font-sans);
  font-size:var(--fs-body); line-height:var(--lh-normal); -webkit-font-smoothing:antialiased;
}
/* \u2500\u2500 \u6697\u8272\uFF1A\u5BBF\u4E3B\u5728 body \u4E0A\u6302 data-ds-dark-theme\uFF08\u4E0E design-platform.css \u540C\u4E00\u4FE1\u53F7\uFF09\u2500\u2500
   \u540C\u540D\u8986\u76D6\uFF0C\u7F3A\u4E00\u9879\u5C31\u662F\u300C\u6697\u8272\u4E0B\u90A3\u5757\u4E0D\u6362\u8272\u300D\uFF0C\u6240\u4EE5\u4E24\u5957\u5FC5\u987B\u4E00\u4E00\u5BF9\u5E94\u3002 */
body[data-ds-dark-theme] .mo10{
  color-scheme:dark;
  --bg-canvas:var(--graphite-900); --bg-panel:var(--graphite-800); --bg-raised:var(--graphite-700);
  --border-default:var(--graphite-600); --border-subtle:var(--graphite-850); --border-strong:var(--graphite-500);
  --text-primary:var(--graphite-50); --text-secondary:var(--graphite-200); --text-muted:var(--graphite-300);
  --text-inverse:var(--graphite-950);
  --interactive-primary:var(--teal-400); --interactive-hover:var(--teal-300); --on-primary:var(--graphite-950);
  --focus-ring:var(--teal-300);
  --tier-fact-fg:var(--green-300); --tier-fact-dot:var(--green-400); --tier-fact-soft:rgba(111,224,176,.15);
  --tier-principle-fg:var(--blue-300); --tier-principle-dot:var(--blue-400); --tier-principle-soft:rgba(143,180,255,.15);
  --tier-inference-fg:var(--amber-300); --tier-inference-dot:var(--amber-400); --tier-inference-soft:rgba(240,195,106,.15);
  --status-ok:var(--green-300); --status-warn:var(--amber-300); --status-danger:var(--red-300); --status-danger-strong:var(--red-400);
  --cost-index:var(--teal-500); --cost-resident:var(--blue-400); --cost-rules:var(--green-400); --cost-reclaim:var(--amber-400);
  --heat-1:#63B5A4; --heat-2:#3FA892; --heat-3:var(--teal-400); --heat-4:var(--teal-500);
  --on-heat:#FFFFFF; --heat-badge-bg:rgba(0,0,0,.28); --heat-badge-fg:#FFFFFF;
  --heat-focus:inset 0 0 0 2px #FFFFFF,inset 0 0 0 4px rgba(0,0,0,.55);
  --heat-day-1:rgba(224,165,60,.20); --heat-day-2:rgba(224,165,60,.46); --heat-day-3:rgba(201,138,34,.80);
  --on-heat-day:#1A1206;
  --shadow-sm:0 1px 2px rgba(0,0,0,.35); --shadow-md:0 6px 20px rgba(0,0,0,.45);
  --scrim:rgba(0,0,0,.5);
}
.mo10 *{box-sizing:border-box}
.mo10 button{font-family:inherit;cursor:pointer}
.mo10 :focus-visible{outline:none;box-shadow:var(--shadow-focus);border-radius:var(--r-sm)}
.mo10 .mo10-grow{flex:1}
.mo10 .mo10-muted{color:var(--text-muted)}
.mo10 .mo10-num{font-family:var(--font-mono)}

/* \u2500\u2500 topbar \u2500\u2500 */
.mo10-topbar{height:var(--size-topbar);flex:0 0 auto;display:flex;align-items:center;gap:var(--sp-4);
  padding:0 var(--sp-5);border-bottom:1px solid var(--border-default);background:var(--bg-panel)}
.mo10-brand{display:flex;align-items:center;gap:var(--sp-2);font-weight:var(--fw-bold);font-size:var(--fs-lg)}
.mo10-mark{width:20px;height:20px;border-radius:6px;background:var(--interactive-primary);color:var(--on-primary);display:grid;place-items:center;flex:0 0 auto;box-shadow:0 0 0 3px color-mix(in srgb, var(--interactive-primary) 18%, transparent)}
.mo10-nav{display:flex;gap:3px}
.mo10-navbtn{background:none;border:none;color:var(--text-secondary);font-size:var(--fs-md);padding:7px 13px;border-radius:var(--r-sm);font-weight:var(--fw-medium)}
.mo10-navbtn:hover{background:var(--bg-raised);color:var(--text-primary)}
.mo10-navbtn.on{background:color-mix(in srgb, var(--interactive-primary) 14%, transparent);color:var(--text-primary);font-weight:var(--fw-semibold)}
.mo10-search{display:flex;align-items:center;gap:7px;background:var(--bg-canvas);border:1px solid var(--border-default);
  border-radius:var(--r-sm);padding:7px 11px;color:var(--text-muted);font-size:var(--fs-sm);width:220px}
.mo10-search input{background:none;border:none;color:var(--text-primary);font-family:inherit;font-size:var(--fs-sm);width:100%;outline:none}
.mo10-ledgerbtn{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 11px;border-radius:var(--r-sm);
  border:1px solid var(--border-default);background:var(--bg-raised);color:var(--text-primary);font-size:var(--fs-sm)}
.mo10-ledgerbtn b{font-family:var(--font-mono);color:var(--interactive-primary)}

/* \u2500\u2500 main \u2500\u2500 */
.mo10-main{flex:1;min-height:0;overflow:auto;padding:var(--sp-4) var(--sp-5)}
.mo10-notice{flex:0 0 auto;display:flex;align-items:center;gap:8px;margin:0 var(--sp-5);margin-top:var(--sp-3);
  padding:8px 12px;border-radius:var(--r-md);font-size:var(--fs-sm);border:1px solid var(--border-default);background:var(--bg-raised)}
.mo10-notice[data-tone="ok"]{border-color:color-mix(in srgb, var(--status-ok) 40%, transparent)}
.mo10-notice[data-tone="err"]{border-color:var(--status-danger-strong);color:var(--status-danger)}
.mo10-notice button{margin-left:auto;background:none;border:none;color:var(--interactive-primary);font-size:var(--fs-sm);font-weight:var(--fw-semibold)}

/* \u2500\u2500 generic \u2500\u2500 */
.mo10-panel{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);display:flex;flex-direction:column;overflow:hidden}
.mo10-panel-h{padding:11px 14px;border-bottom:1px solid var(--border-default);font-size:var(--fs-md);font-weight:var(--fw-semibold);display:flex;align-items:center;justify-content:space-between;gap:8px;flex:0 0 auto}
.mo10-panel-h .mo10-hint{font-size:var(--fs-xs);font-weight:var(--fw-regular);color:var(--text-muted)}
.mo10-panel-b{padding:12px 14px;overflow:hidden}
.mo10-btn{border:1px solid var(--border-default);background:var(--bg-raised);color:var(--text-primary);
  border-radius:var(--r-md);padding:0 var(--sp-3);height:var(--size-control);font-size:var(--fs-sm);
  display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;
  transition:background var(--motion-fast) var(--ease),border-color var(--motion-fast) var(--ease)}
.mo10-btn:hover{background:var(--border-default)}
.mo10-btn.pri{background:var(--interactive-primary);border-color:var(--interactive-primary);color:var(--on-primary);font-weight:var(--fw-semibold)}
.mo10-btn.pri:hover{background:var(--interactive-hover);border-color:var(--interactive-hover)}
.mo10-btn.danger{color:var(--status-danger)}
.mo10-btn.sm{height:26px;padding:0 9px;font-size:var(--fs-xs)}
.mo10-btn:disabled{opacity:.5;cursor:not-allowed}
.mo10-badge{display:inline-flex;align-items:center;gap:5px;height:var(--badge-h);padding:0 var(--badge-pad-x);border-radius:var(--badge-r);font-size:var(--fs-xs);font-weight:var(--fw-semibold);white-space:nowrap}
.mo10-b-fact{background:var(--tier-fact-soft);color:var(--tier-fact-fg)}
.mo10-b-pr{background:var(--tier-principle-soft);color:var(--tier-principle-fg)}
.mo10-b-inf{background:var(--tier-inference-soft);color:var(--tier-inference-fg)}
.mo10-b-gray{background:var(--bg-raised);color:var(--text-muted)}
.mo10-b-bad{background:color-mix(in srgb, var(--status-danger-strong) 15%, transparent);color:var(--status-danger)}
.mo10-b-ok{background:color-mix(in srgb, var(--status-ok) 14%, transparent);color:var(--status-ok)}
.mo10-dot{width:8px;height:8px;border-radius:50%;flex:0 0 auto}
.mo10-chip{font-size:var(--fs-xs);padding:4px 9px;border-radius:var(--r-sm);background:var(--bg-canvas);border:1px solid var(--border-default);color:var(--text-muted)}
.mo10-chip.on{background:color-mix(in srgb, var(--interactive-primary) 14%, transparent);border-color:transparent;color:var(--text-primary);font-weight:var(--fw-semibold)}
.mo10-sec{font-size:var(--fs-xs);font-weight:var(--fw-bold);letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)}
.mo10-tinybar{height:6px;border-radius:3px;background:var(--border-default);overflow:hidden}
.mo10-tinybar i{display:block;height:100%;border-radius:3px;background:var(--interactive-primary);transition:width var(--motion-slow) var(--ease)}

/* \u2500\u2500 today \u2500\u2500 */
.mo10-today{display:flex;flex-direction:column;gap:12px}
.mo10-coststrip{display:flex;align-items:center;gap:22px;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px 18px;flex-wrap:wrap}
.mo10-coststrip .label{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-coststrip .big{font-size:var(--fs-2xl);font-weight:var(--fw-black);line-height:1.1;font-family:var(--font-mono)}
.mo10-coststrip .big small{font-size:var(--fs-sm);font-weight:var(--fw-semibold);color:var(--text-muted);font-family:var(--font-sans)}
.mo10-stack{display:flex;height:var(--ledger-bar-h);border-radius:5px;overflow:hidden;width:330px;background:var(--border-default)}
.mo10-stack i{height:100%;transition:width var(--motion-slow) var(--ease)}
.mo10-legend{display:flex;gap:14px;font-size:var(--fs-xs);color:var(--text-muted);margin-top:7px;flex-wrap:wrap}
.mo10-legend b{color:var(--text-primary);font-weight:var(--fw-semibold);font-family:var(--font-mono)}
.mo10-lg{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:middle}
.mo10-kpis{display:flex;gap:12px}
.mo10-kpi{flex:1;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px 14px;position:relative;overflow:hidden}
.mo10-kpi .label{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-kpi .val{font-size:var(--fs-xl);font-weight:var(--fw-black);margin:3px 0 2px;font-family:var(--font-mono)}
.mo10-kpi .val small{font-size:var(--fs-sm);font-weight:var(--fw-semibold);color:var(--text-muted);font-family:var(--font-sans)}
.mo10-kpi .sub{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-kpi .viz{position:absolute;right:12px;top:12px}
.mo10-main2{display:grid;grid-template-columns:1.55fr 1fr;gap:12px;min-height:0}
.mo10-rightcol{display:flex;flex-direction:column;gap:12px;min-width:0}
.mo10-act{display:flex;align-items:center;gap:12px;padding:11px 10px;border-bottom:1px solid var(--border-subtle)}
.mo10-act:last-child{border-bottom:none}
.mo10-act .txt{flex:1;min-width:0}
.mo10-act .txt .t{font-size:var(--fs-md);font-weight:var(--fw-semibold);line-height:1.35}
.mo10-act .txt .m{font-size:var(--fs-xs);color:var(--text-muted);margin-top:4px;display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.mo10-impact{font-size:var(--fs-xs);color:var(--text-muted);text-align:right;white-space:nowrap;line-height:1.4}
.mo10-impact b{color:var(--interactive-primary);font-weight:var(--fw-bold);font-family:var(--font-mono)}
.mo10-actbtns{display:flex;gap:6px;flex-wrap:wrap}
.mo10-lrow{display:flex;align-items:center;gap:9px;padding:8px 0;border-bottom:1px dashed var(--border-subtle)}
.mo10-lrow:last-child{border-bottom:none}
.mo10-lrow .nm{width:118px;font-size:var(--fs-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mo10-lrow .bar{flex:1}
.mo10-lrow .tk{width:52px;text-align:right;font-size:var(--fs-xs);color:var(--text-muted);font-family:var(--font-mono)}
.mo10-off{opacity:.45;text-decoration:line-through}
.mo10-health3{display:flex;gap:14px;align-items:center}
.mo10-kv{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-kv b{display:block;font-size:var(--fs-lg);color:var(--text-primary);font-weight:var(--fw-bold);font-family:var(--font-mono)}
.mo10-fn{display:flex;align-items:center;gap:8px;font-size:var(--fs-xs);margin:6px 0}
.mo10-fn .fl{width:56px;color:var(--text-muted)}
.mo10-fn .fb{height:14px;border-radius:4px}
.mo10-fn .fv{width:40px;text-align:right;font-family:var(--font-mono);font-weight:var(--fw-semibold)}
.mo10-brow{display:flex;align-items:center;gap:8px;font-size:var(--fs-xs);margin:7px 0}
.mo10-brow .bl{width:56px;color:var(--text-muted)}
.mo10-brow .bt{flex:1;height:8px;background:var(--border-default);border-radius:4px;overflow:hidden}
.mo10-brow .bt i{display:block;height:100%;border-radius:4px}
.mo10-brow .bv{width:20px;text-align:right;font-family:var(--font-mono);font-weight:var(--fw-semibold)}

/* \u2500\u2500 board \u2500\u2500 */
.mo10-boardwrap{display:flex;flex-direction:column;gap:14px;height:100%}
.mo10-subbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.mo10-subbar h2{font-size:var(--fs-2xl);font-weight:var(--fw-black);letter-spacing:-.01em;margin:0}
.mo10-board{display:flex;gap:11px;flex:1;min-height:0;overflow:auto}
.mo10-col{flex:1;min-width:198px;display:flex;flex-direction:column;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);overflow:hidden}
.mo10-col.drop{outline:2px dashed var(--interactive-primary);outline-offset:-4px;background:color-mix(in srgb, var(--interactive-primary) 6%, transparent)}
.mo10-col-h{padding:10px 12px;display:flex;align-items:center;gap:8px;border-bottom:2px solid var(--border-default)}
.mo10-col-h .nm{font-size:var(--fs-md);font-weight:var(--fw-bold)}
.mo10-col-h .cnt{font-size:var(--fs-xs);font-weight:var(--fw-bold);color:var(--on-primary);border-radius:20px;padding:1px 8px}
.mo10-col-h .vol{margin-left:auto;font-size:var(--fs-xs);color:var(--text-muted);font-family:var(--font-mono)}
.mo10-colbar{height:3px;opacity:.55}
.mo10-cards{flex:1;overflow:auto;padding:9px;display:flex;flex-direction:column;gap:9px}
.mo10-card{background:var(--bg-raised);border:1px solid var(--border-default);border-radius:var(--r-md);padding:10px 11px;cursor:grab}
.mo10-card:active{cursor:grabbing}
.mo10-card.dragging{opacity:.45}
.mo10-card .bt{font-size:var(--fs-sm);font-weight:var(--fw-semibold);line-height:1.4;margin-bottom:6px}
.mo10-card .bmeta{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
.mo10-card .brow2{display:flex;align-items:center;gap:7px;margin:6px 0;font-size:var(--fs-xs)}
.mo10-card .brow2 .blab{width:26px;color:var(--text-muted);flex:0 0 auto}
.mo10-card .brow2 .tb2bar{flex:1;height:5px;background:var(--border-default);border-radius:3px;overflow:hidden}
.mo10-card .brow2 .tb2bar i{display:block;height:100%;background:var(--interactive-primary);border-radius:3px}
.mo10-card .brow2 .bnum{font-family:var(--font-mono);color:var(--text-muted)}
.mo10-card .bacts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
.mo10-card .bacts .mo10-btn{flex:1}
.mo10-card.info{background:var(--bg-canvas);cursor:default}
.mo10-bempty{font-size:var(--fs-xs);color:var(--text-muted);padding:16px 6px;text-align:center}
.mo10-bhead{display:flex;gap:6px;align-items:flex-start}
.mo10-bhead .bt{flex:1;margin-bottom:0}
.mo10-grip{cursor:grab;color:var(--text-muted);font-size:15px;line-height:1;padding:1px 2px;touch-action:none;user-select:none}

/* \u2500\u2500 library \u2500\u2500 */
.mo10-lib{display:flex;flex-direction:column;gap:14px;height:100%}
.mo10-seg{display:flex;background:var(--bg-raised);border-radius:var(--r-md);padding:3px}
.mo10-seg button{background:none;border:none;color:var(--text-muted);font-size:var(--fs-sm);font-weight:var(--fw-semibold);padding:6px 14px;border-radius:6px}
.mo10-seg button.on{background:var(--bg-panel);color:var(--text-primary);box-shadow:var(--shadow-sm)}
.mo10-libbody{display:grid;grid-template-columns:210px 1fr;gap:14px;flex:1;min-height:0}
.mo10-filters{display:flex;flex-direction:column;gap:12px;overflow:auto}
.mo10-fbox{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:11px 12px}
.mo10-fbox .mo10-sec{margin-bottom:9px}
.mo10-fitem{display:flex;align-items:center;gap:8px;font-size:var(--fs-sm);padding:5px 6px;border-radius:6px;color:var(--text-primary);background:none;border:none;width:100%;text-align:left}
.mo10-fitem:hover{background:var(--bg-raised)}
.mo10-fitem.on{background:color-mix(in srgb, var(--interactive-primary) 12%, transparent)}
.mo10-fitem .fb{height:6px;border-radius:3px;background:var(--border-default);flex:1;overflow:hidden}
.mo10-fitem .fb i{display:block;height:100%;background:var(--interactive-primary)}
.mo10-fitem .fc{width:26px;text-align:right;color:var(--text-muted);font-size:var(--fs-xs);font-family:var(--font-mono)}
.mo10-contentpane,.mo10-costpane{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto}
/* \u6210\u672C\u9762/\u5BF9\u7167\u53F3\u680F\u91CC\u7684\u5361\u7247\u5FC5\u987B\u6309\u5185\u5BB9\u6491\u9AD8\uFF0C\u4E0D\u80FD\u4F5C\u4E3A flex \u5B50\u9879\u88AB\u538B\u6241\u3002
   \u5426\u5219 .mo10-panel \u88AB shrink \u5230\u5269\u4F59\u9AD8\u5EA6\uFF0C\u91CC\u9762\u7684\u9010\u6761\u660E\u7EC6\uFF08\u542B\u7F6E\u9876\u884C\uFF09
   \u88AB .mo10-panel{overflow:hidden} \u76F4\u63A5\u88C1\u6389\uFF0C\u6EDA\u4E5F\u6EDA\u4E0D\u5230\u2014\u2014\u622A\u56FE 2026-12-03
   \u300C\u6700\u4E0B\u65B9\u5185\u5BB9\u770B\u4E0D\u5168\u300D\u3002\u5BB9\u5668\u5DF2\u662F overflow:auto\uFF0C\u6491\u9AD8\u540E\u7531\u5B83\u6EDA\u52A8\u5373\u53EF\u3002 */
.mo10-costpane > *{flex:0 0 auto}
.mo10-listpanel{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);overflow:hidden}
.mo10-li{display:flex;align-items:center;gap:11px;padding:12px 14px;border-bottom:1px solid var(--border-subtle);cursor:pointer;background:none;border-left:none;border-right:none;border-top:none;width:100%;text-align:left;color:inherit}
.mo10-li:last-child{border-bottom:none}
.mo10-li:hover{background:var(--bg-raised)}
.mo10-li.sel{background:color-mix(in srgb, var(--interactive-primary) 12%, transparent);box-shadow:inset 2px 0 0 var(--interactive-primary)}
.mo10-li .txt{flex:1;min-width:0;display:block}
.mo10-li .t{font-size:var(--fs-md);font-weight:var(--fw-semibold)}
.mo10-li .m{font-size:var(--fs-xs);color:var(--text-muted);margin-top:3px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.mo10-li .right{display:flex;align-items:center;gap:10px;flex:0 0 auto}
.mo10-li .sz{width:64px;text-align:right}
.mo10-li .sz .tk{font-size:var(--fs-xs);color:var(--text-muted);font-family:var(--font-mono)}
.mo10-tmap{position:relative;height:240px;background:var(--bg-raised);border-radius:var(--r-sm);overflow:hidden}
.mo10-tmblock{position:absolute;border:none;border-radius:6px;padding:8px 9px;display:flex;flex-direction:column;justify-content:space-between;color:var(--on-heat);cursor:pointer;overflow:hidden;text-align:left;font-family:inherit;transition:filter var(--motion-fast)}
.mo10-tmblock:hover{filter:brightness(1.08)}
.mo10-tmblock:focus-visible{outline:none;box-shadow:var(--heat-focus)}
.mo10-tmblock .nm{font-size:var(--fs-sm);font-weight:var(--fw-bold);line-height:1.2}
.mo10-tmblock .tk{font-size:var(--fs-xs);opacity:.92;font-family:var(--font-mono)}
.mo10-tmblock .heat{position:absolute;right:7px;top:7px;font-size:9.5px;background:var(--heat-badge-bg);color:var(--heat-badge-fg);padding:1px 5px;border-radius:5px}
.mo10-legend2{display:flex;align-items:center;gap:10px;font-size:var(--fs-xs);color:var(--text-muted);margin-top:8px;flex-wrap:wrap}
.mo10-heatscale{display:flex;gap:3px}
.mo10-heatscale i{width:14px;height:8px;border-radius:2px}

/* \u2500\u2500 detail \u2500\u2500 */
.mo10-detail{display:flex;flex-direction:column;gap:12px;height:100%}
.mo10-crumbs{display:flex;align-items:center;gap:8px;font-size:var(--fs-sm)}
.mo10-dbody{display:grid;grid-template-columns:250px 1fr 280px;gap:12px;flex:1;min-height:0}
.mo10-dleft{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);overflow:auto}
.mo10-dcenter{display:flex;flex-direction:column;gap:12px;overflow:auto;padding-right:2px;min-width:0}
.mo10-dright{display:flex;flex-direction:column;gap:12px;overflow:auto}
.mo10-dhead .t{font-size:var(--fs-2xl);font-weight:var(--fw-black);line-height:1.25;letter-spacing:-.01em}
.mo10-dhead .meta{display:flex;gap:8px;align-items:center;margin-top:9px;flex-wrap:wrap}
.mo10-content{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:14px 16px;font-size:var(--fs-body);line-height:var(--lh-relaxed);white-space:pre-wrap;word-break:break-word}
.mo10-tw{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:13px 16px}
.mo10-tw .mo10-sec{margin-bottom:11px}
.mo10-axis{margin-bottom:12px}
.mo10-axis .lab{font-size:var(--fs-xs);color:var(--text-muted);margin-bottom:5px;display:flex;justify-content:space-between;gap:8px}
.mo10-axis .track{height:12px;border-radius:6px;background:var(--bg-raised);position:relative;overflow:hidden}
.mo10-axis .track i{position:absolute;top:0;height:100%;border-radius:6px}
.mo10-axis .track .mk{position:absolute;top:-2px;width:2px;height:16px;background:var(--text-primary)}
.mo10-evi{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:4px 16px}
.mo10-evi-h{padding:11px 0;border-bottom:1px solid var(--border-default);font-size:var(--fs-md);font-weight:var(--fw-bold);display:flex;justify-content:space-between;align-items:center;gap:8px}
.mo10-ev{display:flex;gap:11px;padding:8px 0;position:relative}
.mo10-ev .rail{width:2px;background:var(--border-default);position:absolute;left:5px;top:16px;bottom:-8px}
.mo10-ev:last-child .rail{display:none}
.mo10-ev .kd{width:12px;height:12px;border-radius:50%;border:2px solid var(--interactive-primary);background:var(--bg-panel);margin-top:2px;flex:0 0 auto;z-index:1}
.mo10-ev .bd{flex:1;min-width:0}
.mo10-ev .r1{font-size:var(--fs-sm);font-weight:var(--fw-semibold)}
.mo10-ev .r2{font-size:var(--fs-xs);color:var(--text-muted);margin-top:2px;line-height:1.5}
.mo10-actor{font-size:9.5px;padding:1px 6px;border-radius:4px;font-weight:var(--fw-bold);margin-right:6px}
.mo10-a-human{background:var(--tier-fact-soft);color:var(--tier-fact-fg)}
.mo10-a-agent{background:var(--tier-principle-soft);color:var(--tier-principle-fg)}
.mo10-a-system{background:var(--tier-inference-soft);color:var(--tier-inference-fg)}
.mo10-sbox{border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px 14px;background:var(--bg-panel)}
.mo10-sbox .label{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-sbox .big{font-size:var(--fs-xl);font-weight:var(--fw-black);margin:3px 0;font-family:var(--font-mono)}
.mo10-sbox .big small{font-size:var(--fs-sm);color:var(--text-muted);font-family:var(--font-sans);font-weight:var(--fw-semibold)}
.mo10-chart{display:flex;align-items:flex-end;gap:5px;height:44px;margin-top:8px}
.mo10-chart i{flex:1;background:var(--interactive-primary);border-radius:2px 2px 0 0;opacity:.8}
.mo10-vis{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.mo10-vis li{font-size:var(--fs-xs);color:var(--text-muted);padding-left:12px;position:relative;line-height:1.55}
.mo10-vis li::before{content:"\xB7";position:absolute;left:2px;color:var(--interactive-primary);font-weight:800}
.mo10-vis li.ok b{color:var(--status-ok)}
.mo10-vis li.bad{color:var(--status-danger)}
/* \u6587\u5B57\u4E0E\u52A8\u4F5C\u5404\u5360\u4E00\u884C\uFF1A\u53F3\u680F\u53EA\u6709 360px\uFF0C\u6324\u5728\u540C\u4E00\u884C\u4F1A\u4E92\u76F8\u538B\u4F4F\uFF08\u622A\u56FE 2026-11-30\uFF09 */
.mo10-vis li .txt{display:block;overflow-wrap:anywhere}
.mo10-vis li .act{display:block;margin-top:5px}
.mo10-vis li .act .mo10-chip{white-space:normal;height:auto;line-height:1.45;padding:3px 8px;text-align:left;max-width:100%}
.mo10-acts{display:flex;flex-direction:column;gap:8px;margin-top:auto}
.mo10-acts .mo10-btn{height:36px;width:100%}

/* \u2500\u2500 rhythm \u2500\u2500 */
.mo10-rhythm{display:grid;grid-template-columns:280px 1fr 260px;gap:12px;height:100%;min-height:0}
.mo10-calcol{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto}
.mo10-hero{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:16px}
.mo10-hero .date{font-size:var(--fs-xs);color:var(--text-muted);letter-spacing:.03em}
.mo10-hero .judge{font-size:var(--fs-xl);font-weight:var(--fw-black);line-height:1.35;margin:8px 0 14px}
.mo10-hero .judge b{color:var(--interactive-primary)}
.mo10-duo{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.mo10-calpanel{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:14px}
.mo10-wk{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;font-size:var(--fs-xs);color:var(--text-muted);text-align:center;margin-bottom:5px}
.mo10-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.mo10-day{height:40px;border-radius:6px;display:flex;align-items:flex-start;justify-content:flex-end;padding:4px 6px;font-size:var(--fs-xs);color:var(--text-secondary);border:none;cursor:pointer;font-family:inherit;background:var(--bg-raised);transition:outline var(--motion-fast)}
.mo10-day.blank{background:transparent;cursor:default}
.mo10-day.h1{background:var(--heat-day-1);color:var(--tier-inference-fg)}
.mo10-day.h2{background:var(--heat-day-2);color:var(--on-heat-day);font-weight:700}
.mo10-day.h3{background:var(--heat-day-3);color:var(--on-heat-day);font-weight:800}
.mo10-day.sel{outline:2px solid var(--interactive-primary);outline-offset:-2px}
.mo10-three{display:flex;gap:12px}
.mo10-task{flex:1;min-width:0;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px;display:flex;flex-direction:column;gap:8px}
.mo10-task .tt{font-size:var(--fs-md);font-weight:var(--fw-bold);line-height:1.4}
.mo10-task .imp{font-size:var(--fs-xs);color:var(--text-secondary);line-height:1.6}
.mo10-task .imp b{color:var(--text-primary)}
.mo10-task .cost{font-size:var(--fs-xs);color:var(--status-danger);background:color-mix(in srgb, var(--status-danger-strong) 10%, transparent);border-radius:6px;padding:5px 8px}
.mo10-task .tag{font-size:var(--fs-xs);font-weight:var(--fw-bold);letter-spacing:.06em;color:var(--interactive-primary)}

/* \u2500\u2500 ledger drawer \u2500\u2500 */
/* \u9876\u90E8\u8BA9\u5F00\u5BBF\u4E3B\u6807\u9898\u680F\uFF1AWindows/macOS \u7684\u6700\u5C0F\u5316/\u5173\u95ED\u6309\u94AE\u5728\u53F3\u4E0A\u89D2\uFF0C\u6D6E\u5C42\u4ECE 0 \u5F00\u59CB\u4F1A\u88AB\u538B\u4F4F\u3002 */
.mo10-overlay{position:fixed;inset:var(--dsh-frame-overlay-top, 0px) 0 0 0;background:var(--scrim);z-index:9000;display:flex;justify-content:flex-end}
.mo10-drawer{width:min(460px,92vw);height:100%;background:var(--bg-panel);border-left:1px solid var(--border-strong);display:flex;flex-direction:column;overflow:hidden;box-shadow:var(--shadow-md)}
.mo10-drawer-h{padding:14px 16px;border-bottom:1px solid var(--border-default);display:flex;align-items:center;justify-content:space-between;gap:10px}
.mo10-drawer-h h3{margin:0;font-size:var(--fs-lg);font-weight:var(--fw-bold)}
.mo10-drawer-b{padding:14px 16px;overflow:auto;display:flex;flex-direction:column;gap:10px}
.mo10-drow{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-bottom:1px dashed var(--border-subtle)}
.mo10-drow:last-child{border-bottom:none}
.mo10-drow .top{display:flex;align-items:center;gap:8px}
.mo10-drow .nm{flex:1;font-size:var(--fs-sm);font-weight:var(--fw-semibold)}
.mo10-drow .tk{font-family:var(--font-mono);font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-drow .meta{font-size:var(--fs-xs);color:var(--text-muted);display:flex;gap:10px;flex-wrap:wrap}
.mo10-drow.big .nm{font-size:var(--fs-md)}
.mo10-drow .mo10-tinybar{height:8px}

/* \u2500\u2500 state blocks \u2500\u2500 */
.mo10-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:40px 20px;text-align:center;border:1px dashed var(--border-default);border-radius:var(--r-lg);background:var(--bg-panel)}
.mo10-state h3{margin:0;font-size:var(--fs-lg);font-weight:var(--fw-bold)}
.mo10-state p{margin:0;font-size:var(--fs-sm);color:var(--text-muted);max-width:560px;line-height:1.6}
.mo10-state .hint{font-family:var(--font-mono);font-size:var(--fs-xs)}
.mo10-skel{display:flex;flex-direction:column;gap:8px}
.mo10-skel i{display:block;height:44px;border-radius:var(--r-md);background:linear-gradient(90deg,var(--bg-raised),var(--border-default),var(--bg-raised));background-size:200% 100%;animation:mo10-shimmer 1.4s infinite}
@keyframes mo10-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}

/* \u2500\u2500 responsive \u2500\u2500 */
@media (max-width:1100px){
  .mo10-main2{grid-template-columns:1fr}
  .mo10-dbody{grid-template-columns:1fr}
  .mo10-libbody{grid-template-columns:1fr}
  .mo10-rhythm{grid-template-columns:1fr}
  .mo10-board{flex-wrap:wrap}
  .mo10-col{flex-basis:46%}
}
@media (max-width:768px){
  .mo10-search{display:none}
  .mo10-main{padding:12px}
  .mo10-kpis{flex-wrap:wrap}
  .mo10-kpi{flex-basis:45%}
  .mo10-subbar h2{font-size:var(--fs-xl)}
  .mo10-board{flex-direction:column;flex-wrap:nowrap;overflow:auto}
  .mo10-col{flex:0 0 auto;min-width:100%;max-height:none}
  .mo10-three{flex-direction:column}
  .mo10-rhythm{grid-template-columns:1fr}
}
@media (prefers-reduced-motion: reduce){
  .mo10 *{transition:none !important;animation:none !important}
}
`;
function installV10Styles() {
  if (typeof document === "undefined") return () => {
  };
  const existing = document.getElementById(STYLE_ID2);
  if (existing !== null) return () => {
  };
  const style = document.createElement("style");
  style.id = STYLE_ID2;
  style.textContent = V10_CSS;
  document.head.append(style);
  return () => {
    style.remove();
  };
}

// src/client/index.ts
var inject = ["slots"];
function apply(ctx) {
  const disposers = [];
  disposers.push(installV10Styles());
  disposers.push(installStyles());
  disposers.push(registerMemoryPanel(ctx));
  disposers.push(registerSessionView(ctx));
  disposers.push(registerCaptureTab(ctx));
  disposers.push(registerRememberCommand(ctx));
  ctx.effect(() => () => {
    for (const dispose of disposers) dispose();
  }, "dsh-memory-ops: 4 surfaces");
}

    })(module, exports, require);
    return module.exports;
  },
});
