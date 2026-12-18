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
   assert.ok(a>=end&&a<b&&b<=line.length&&k>=0&&k<15);
   end=b;
 }
}
assert.equal(syntax.language("cisco","py"),"cisco");
assert.equal(syntax.language("auto","txt"),"plain");
assert.equal(syntax.language("auto","constructor"),"plain");
assert.deepEqual(syntax.tokens("network")("1".repeat(20000)),[]);
console.log("Language selection and token boundaries passed");
const sample77="192.168.0.1/24 2001:db8::1/64 ::1 00aa-bbcc-ddee 01:02:03:04:05:06 77 undo shutdown GigabitEthernet0/0/1 Bridge-Aggregation12 BGP OSPFv3 tcp vpn-instance UP connected enabled Established success not connected";
const net77=syntax.tokens("network")(sample77);
assert.deepEqual(net77.map(x=>x[2]),[11,11,11,11,11,12,12,12,12,12,13,13,13,13,14,14,14,14,14,12]);
assert.deepEqual(syntax.tokens("network")("setup backup startup update"),[]);
async function checkSystemTrash(){
  const instance=fixture().manager;
  instance.undoStack77=[];
  const f={path:"sample.txt",stat:{size:3,mtime:1,ctime:1}};
  let calls=0;
  const adapter={trashSystem:async path=>{calls++;assert.equal(path,f.path);return false}};
  instance.app.vault={adapter,getRoot:()=>null,getAbstractFileByPath:()=>f,readBinary:async()=>new ArrayBuffer(3)};
  const items=[{f,path:f.path}];
  await assert.rejects(instance.trash77(items));
  assert.equal(calls,1);
  assert.equal(instance.undoStack77.length,0);
  adapter.trashSystem=async()=>true;
  await instance.trash77(items);
  assert.equal(instance.undoStack77[0][0].bytes.byteLength,3);
  f.stat.size=17*1024*1024;
  await instance.trash77(items);
  assert.equal(instance.undoStack77.length,2);
  assert.equal(instance.undoStack77[1][0].systemOnly,true);
}
checkSystemTrash().then(()=>console.log("System trash refusal and undo limits passed"));
const networkPalette = ["942192","ff9966","0080ff","99cc66"];
const themeCss = fs.readFileSync("styles.css","utf8");
networkPalette.forEach((hex,slot) => {
  const matches=themeCss.split("\n").filter(line=>line.includes(".vrp77-"+(slot+11)+"{"));
  assert.equal(matches.length,1,"Network palette should not drift between themes");
  assert.ok(matches[0].includes("color:#"+hex));
});
const colorLine="Bridge-Aggregation1 GigabitEthernet1/0/1 direct BGP-1 TFTP radius warnings unassigned";
assert.deepEqual(syntax.tokens("network")(colorLine).map(x=>x[2]),[12,12,13,13,13,13,12,12]);
console.log("Network palette and interface groups passed");
assert.deepEqual(syntax.tokens("network")("Bri12 BRIDGE-Aggregation 5 bri1/2 Bri Bridge-Aggregation").map(t=>t[2]),[12,12,12,12,12]);
