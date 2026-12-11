// A tiny DOM for the tests: enough for the pages to fill elements and for d3 to build SVG.
const SVGNS = "http://www.w3.org/2000/svg";
let order = 0;
class El {
  constructor(tag, ns, doc) {
    this.tagName = tag; this.localName = tag; this.nodeName = tag; this.namespaceURI = ns || SVGNS;
    this.ownerDocument = doc; this.childNodes = []; this.parentNode = null; this.attrs = new Map(); this.nodeType = 1;
    this._style = new Map(); this._text = null; this.innerHTML = ""; this.listeners = {};
    const self = this;
    this.style = { setProperty(k, v) { self._style.set(k, v); }, removeProperty(k) { self._style.delete(k); },
                   getPropertyValue(k) { return self._style.get(k) || ""; } };
  }
  get children() { return this.childNodes; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) + 1] || null; }
  get previousSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) - 1] || null; }
  get parentElement() { return this.parentNode; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); this._text = null; return c; }
  insertBefore(c, ref) {
    if (!ref) return this.appendChild(c);
    if (c.parentNode) c.parentNode.removeChild(c);
    c.parentNode = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, c); return c;
  }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  setAttributeNS(ns, k, v) { this.setAttribute(k, v); }
  get textContent() { return this._text ?? this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._text = String(v); }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
  removeEventListener() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 600, bottom: 400, width: 600, height: 400 }; }
  get classList() { const self = this; return { add() {}, remove() {}, toggle() {}, contains: (c) => (self.getAttribute("class") || "").split(/\s+/).includes(c) }; }
  matches(sel) { return sel.split(",").some((s) => matchOne(this, s.trim())); }
  querySelectorAll(sel) { const out = []; const walk = (n) => { for (const c of n.childNodes) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  compareDocumentPosition(other) {
    const all = []; let root = this; while (root.parentNode) root = root.parentNode;
    const walk = (n) => { all.push(n); n.childNodes.forEach(walk); }; walk(root);
    return all.indexOf(other) > all.indexOf(this) ? 4 : 2;
  }
  closest() { return null; }
  createSVGPoint() { return { x: 0, y: 0, matrixTransform() { return this; } }; }
  getScreenCTM() { return null; }
}
function matchOne(el, s) {
  if (s === "*") return true;
  if (s === ":first-child") return el.parentNode && el.parentNode.childNodes[0] === el;
  const m = s.match(/^([a-zA-Z]*)((?:[.#][\w-]+)*)$/);
  if (!m) return false;
  if (m[1] && m[1] !== el.tagName) return false;
  const cls = (el.getAttribute("class") || "").split(/\s+/);
  for (const part of m[2].match(/[.#][\w-]+/g) || []) {
    if (part[0] === "." && !cls.includes(part.slice(1))) return false;
    if (part[0] === "#" && el.getAttribute("id") !== part.slice(1)) return false;
  }
  return true;
}
function makeDocument() {
  const doc = { byId: new Map() };
  doc.documentElement = new El("html", "http://www.w3.org/1999/xhtml", doc);
  doc.body = new El("body", "http://www.w3.org/1999/xhtml", doc);
  doc.documentElement.appendChild(doc.body);
  doc.createElementNS = (ns, tag) => new El(tag, ns, doc);
  doc.createElement = (tag) => new El(tag, "http://www.w3.org/1999/xhtml", doc);
  doc.getElementById = (id) => {
    if (!doc.byId.has(id)) {
      const svg = id.endsWith("-svg");
      const e = new El(svg ? "svg" : "div", svg ? SVGNS : "http://www.w3.org/1999/xhtml", doc);
      e.setAttribute("id", id);
      doc.body.appendChild(e);
      doc.byId.set(id, e);
    }
    return doc.byId.get(id);
  };
  doc.querySelector = (sel) => (sel[0] === "#" ? doc.getElementById(sel.slice(1)) : doc.documentElement.querySelector(sel));
  doc.querySelectorAll = (sel) => (/input|rect\.on/.test(sel) ? [] : doc.documentElement.querySelectorAll(sel));
  doc.addEventListener = () => {};
  doc.write = () => {};  // the pages' fallback to their own copy of D3
  return doc;
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function serialize(el) {
  const attrs = [...el.attrs].map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
  const style = el._style.size ? ` style="${esc([...el._style].map(([k, v]) => `${k}:${v}`).join(";"))}"` : "";
  const inner = el._text !== null ? esc(el._text) : el.childNodes.map(serialize).join("");
  return `<${el.tagName}${attrs}${style}>${inner}</${el.tagName}>`;
}
module.exports = { makeDocument, serialize, El };
