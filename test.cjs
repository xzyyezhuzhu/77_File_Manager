const assert = require("node:assert/strict");
const fs = require("node:fs");
const { EventEmitter } = require("node:events");
const source = fs.readFileSync("main.js", "utf8");
assert.ok(Buffer.byteLength(source) < 5000000, "Sync Standard file size limit");
const load = new Function("module", "require", "window", source + "\nreturn { Manager, stock };");
function fixture(mac = false, occupied = false) {
  const win = new EventEmitter(), app = new EventEmitter(), window = new EventEmitter();
  window.addEventListener = window.on;
  window.removeEventListener = window.off;
  let minimized = false, cleanup;
  const hooks = new Map();
  if (occupied) hooks.set(0xa1, "another plugin");
  Object.assign(win, {
    isDestroyed: () => false,
    isMinimized: () => minimized,
    minimize() { minimized = true; },
    restore() { minimized = false; },
    isWindowMessageHooked: code => hooks.has(code),
    hookWindowMessage: (code, cb) => hooks.set(code, cb),
    unhookWindowMessage: code => hooks.delete(code),
    close() { win.emit("close", {preventDefault: assert.fail}); }
  });
  const obsidian = new Proxy({Platform: {isWin: !mac, isMacOS: mac}},
    {get: (obj, key) => obj[key] || class {}});
  const electron = {remote: {app, getCurrentWindow: () => win}};
  const { Manager, stock } = load({}, key =>
    key === "obsidian" ? obsidian : key === "electron" ? electron : require(key), window);
  const manager = Object.assign(Object.create(Manager.prototype), {
    s: {winMin: true, macMin: true},
    app: {plugins: {getPlugin: () => null}},
    register(fn) { cleanup = fn; }
  });
  manager.setupWindow();
  function blocked(target, name) {
    let result = false;
    target.emit(name, {button: 0, target: {closest: sel => sel === ".titlebar-button.mod-close"},
      preventDefault() { result = true; }, stopImmediatePropagation() {}});
    return result;
  }
  return {win, app, window, hooks, manager, stock, cleanup,
    close: () => blocked(win, "close"), click: () => blocked(window, "click"),
    unload: () => blocked(window, "beforeunload")};
}
const w = fixture();
assert.equal(w.close(), false); // taskbar or Alt+F4 with the window visible
assert.equal(w.click(), true);
assert.equal(w.win.isMinimized(), true);
assert.equal(w.close(), false); // taskbar after minimizing
assert.equal(w.unload(), false);
w.win.restore();
w.hooks.get(0xa1)(Buffer.from([20, 0, 0, 0]));
assert.equal(w.close(), true);
assert.equal(w.win.isMinimized(), true);
assert.equal(w.close(), false);
assert.equal(w.unload(), false);
w.win.restore();
w.manager.s.winMin = false;
assert.equal(w.click(), false);
assert.equal(w.close(), false);
w.manager.s.winMin = true;
w.manager.closeNow();
w.cleanup();
assert.equal(w.hooks.size, 0);
assert.equal(w.window.listenerCount("click"), 0);
assert.equal(w.win.listenerCount("close"), 0);
const other = fixture(false, true);
other.app.emit("before-quit");
assert.equal(other.click(), false);
assert.equal(other.close(), false);
other.cleanup();
assert.equal(other.hooks.get(0xa1), "another plugin");
const mac = fixture(true);
assert.equal(mac.close(), true);
assert.equal(mac.unload(), true);
mac.app.emit("before-quit");
assert.equal(mac.close(), false);
mac.cleanup();
console.log("Window event simulations passed");
const icons = {};
for (let i = 1; i <= 10; i++) Object.assign(icons, require("./icons-" + i + ".json"));
const paths = Object.keys(icons);
assert.equal(paths.length, 1794);
for (const path of paths) assert.equal(w.stock[path], icons[path], path);
for (const path of paths.reverse()) assert.equal(w.stock[path], icons[path], path);
console.log(paths.length, "SVGs verified in both directions", Buffer.byteLength(source), "bytes");

const syntax=require("./syntax");
for(const [ext,mode,line] of [
 ["PY","python","def hello(x): return 1"],["h","c","int size = 32;"],
 ["cpp","cpp","class Book {};"],["java","java","public class Book {}"],
 ["jsonl","json",'{"ok":true}'],["yaml","yaml","level: 1"],["sh","shell","echo 'ok'"],
 ["js","javascript","let count = 1"],["ts","typescript","const level: number = 2"],
 ["cfg","vrp","interface GE0/0/1"],["ios","cisco","configure terminal"],
 ["log","network","10.0.0.1 down"],["securecrt","network","GE0/0/0 up"]
]){
 assert.equal(syntax.language("auto",ext),mode);
 const parts=syntax.tokens(mode,null,[])(line);
 assert.ok(parts.length>0,mode);
 let end=0;
 for(const [a,b,k] of parts){
   assert.ok(a>=end&&a<b&&b<=line.length&&k>=0&&k<11);
   end=b;
 }
}
assert.equal(syntax.language("cisco","py"),"cisco");
assert.equal(syntax.language("auto","txt"),"plain");
assert.equal(syntax.language("auto","constructor"),"plain");
assert.deepEqual(syntax.tokens("network")("1".repeat(20000)),[]);
console.log("Language selection and token boundaries passed");
