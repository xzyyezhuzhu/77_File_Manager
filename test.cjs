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

const makeGuide = require("./demo");
for(const english of [true,false]) for(let topic=0;topic<7;topic++){
  const svg=makeGuide(topic,english);
  if(!svg.includes("@keyframes") || /NaN|undefined|Infinity/.test(svg)) throw Error("Invalid animation "+topic);
  if(topic>=5) for(const color of ["#942192","#ff9966","#0080ff","#99cc66"]){
    if(!svg.includes('tspan fill="'+color+'"'))throw Error("Missing Network color "+color);
  }
}
console.log("Seven guide animations validated in both languages");

// Exercise real filesystem transfers using disposable fixtures only.
async function testDesktopTransfer(){
  const path=require("node:path"), fsp=fs.promises;
  const transfer=require("./desktop-transfer");
  const tmp=await fsp.mkdtemp(path.join(require("node:os").tmpdir(),"fm77-transfer-"));
  const vault=path.join(tmp,"vault"),outside=path.join(tmp,"desktop");
  try{
    await fsp.mkdir(vault);await fsp.mkdir(outside);
    const name="中文 空格.txt",src=path.join(outside,name),target=path.join(vault,name);
    const folder=path.join(outside,"Folder"),inner=path.join(vault,"Folder");
    await fsp.mkdir(folder);await fsp.mkdir(path.join(folder,"empty"));
    await fsp.writeFile(src,"external");await fsp.writeFile(target,"existing");
    await fsp.writeFile(path.join(folder,"child.txt"),"nested");
    await assert.rejects(transfer(vault,[folder,src],vault,false,false),{code:"EEXIST"});
    assert.equal(await fsp.readFile(target,"utf8"),"existing");
    assert.ok(fs.existsSync(folder)&&!fs.existsSync(inner));
    await assert.rejects(transfer(vault,[src],outside,false,false),{code:"EINVAL"});
    await assert.rejects(transfer(vault,[vault],outside,true,false),{code:"EINVAL"});
    await assert.rejects(transfer(vault,[tmp],vault,false,false),{code:"EINVAL"});
    await assert.rejects(transfer(vault,[folder,path.join(folder,"child.txt")],vault,false,false),{code:"EINVAL"});
    await fsp.unlink(target);
    assert.equal(await transfer(vault,[src,folder],vault,false,false),2);
    assert.ok(!fs.existsSync(src)&&!fs.existsSync(folder)&&fs.existsSync(path.join(inner,"empty")));
    await transfer(vault,[inner,target],outside,true,true);
    assert.equal(await fsp.readFile(path.join(folder,"child.txt"),"utf8"),"nested");
    assert.ok(fs.existsSync(target)&&fs.existsSync(src));
    await assert.rejects(transfer(vault,[target],outside,true,false),{code:"EEXIST"});
    await fsp.unlink(src);
    await transfer(vault,[target],outside,true,false);
    assert.ok(!fs.existsSync(target)&&fs.existsSync(src));
    if(process.platform!=="win32"){
      const alias=path.join(outside,"link");
      await fsp.symlink(src,alias);
      await assert.rejects(transfer(vault,[alias],vault,false,false),{code:"EINVAL"});
    }
    console.log("Desktop transfers, collisions, nested folders and path guards passed");
  }finally{await fsp.rm(tmp,{recursive:true,force:true})}
}

async function testTransferNotices(){
  const path=require("node:path"), fsp=fs.promises;
  const tmp=await fsp.mkdtemp(path.join(require("node:os").tmpdir(),"fm77-notices-"));
  const base=path.join(tmp,"vault"), desktop=path.join(tmp,"desktop");
  const notices=[];
  const obsidian=new Proxy({Notice:class {constructor(text){notices.push(text)}}},
    {get:(obj,k)=>obj[k]||class {}});
  const {Manager}=load({},k=>k==="obsidian"?obsidian:require(k),{});
  const manager=Object.assign(Object.create(Manager.prototype),{
    s:{desktopPrompt77:false},
    app:{vault:{adapter:{getBasePath:()=>base}}}
  });
  try{
    await fsp.mkdir(base);await fsp.mkdir(desktop);
    const src=path.join(base,"sample.txt"),dest=path.join(desktop,"sample.txt");
    await fsp.writeFile(src,"first");
    await manager.confirmTransfer77([src],desktop,true);
    assert.equal(await fsp.readFile(dest,"utf8"),"first");
    assert.equal(notices.length,0);
    manager.s.desktopPrompt77=true;
    await manager.confirmTransfer77([dest],base,false);
    assert.equal(notices.length,0);
    manager.s.desktopPrompt77=false;
    await manager.confirmTransfer77([src],desktop,true);
    assert.equal(notices.length,0);
    await fsp.writeFile(src,"second");
    await manager.confirmTransfer77([src],desktop,true);
    assert.equal(notices.length,1);
    assert.equal(await fsp.readFile(dest,"utf8"),"first");
    assert.equal(await fsp.readFile(src,"utf8"),"second");
    console.log("Silent desktop moves, imports and conflict notifications passed");
  }finally{await fsp.rm(tmp,{recursive:true,force:true})}
}
testTransferNotices().then(testDesktopTransfer).then(testFolderChoice).catch(err=>{console.error(err);process.exitCode=1});

async function testFolderChoice(){
  const path=require("node:path"),io=fs.promises,transfer=require("./desktop-transfer");
  const tmp=await io.mkdtemp(path.join(require("node:os").tmpdir(),"fm77-choice-"));
  const vault=path.join(tmp,"vault"),dest=path.join(tmp,"其他 目录"),plugins=path.join(vault,".obsidian","plugins");
  const messages=[],entries=[{path:"123.txt"},{path:"目录"}];
  let canceled=true;
  const remote={getCurrentWindow:()=>({}),dialog:{showOpenDialog:async (_,options)=>{
    assert.ok(options.properties.includes("openDirectory"));
    return {canceled,filePaths:[dest]};
  }}};
  const obsidian=new Proxy({Notice:class {constructor(msg){messages.push(msg)}}},{get:(o,k)=>o[k]||class {}});
  const {Manager}=load({},k=>k==="obsidian"?obsidian:k==="electron"?{remote}:require(k),{});
  const adapter={getFullPath:p=>path.join(vault,p),getBasePath:()=>vault};
  const manager=Object.assign(Object.create(Manager.prototype),{s:{desktopPrompt77:true},
    app:{vault:{adapter,getAbstractFileByPath:p=>entries.find(f=>f.path===p)}}});
  try{
    await io.mkdir(plugins,{recursive:true}); await io.mkdir(dest);
    const file=adapter.getFullPath("123.txt"),folder=adapter.getFullPath("目录");
    await io.mkdir(folder);await io.writeFile(path.join(folder,"child.txt"),"child");await io.writeFile(file,"unique");
    await manager.moveOutside77(entries);
    assert.deepEqual(await io.readdir(dest),[]);assert.equal(messages.length,0);
    canceled=false;
    const collision=path.join(dest,"目录");
    await io.mkdir(collision);await manager.moveOutside77(entries);
    assert.ok(fs.existsSync(file)&&fs.existsSync(folder));assert.equal(messages.length,1);
    await io.rmdir(collision);
    const rename=io.rename;
    try{
      io.rename=async()=>{throw Object.assign(Error(),{code:"EXDEV"})};
      await manager.moveOutside77(entries);
      assert.ok(fs.existsSync(file)&&fs.existsSync(folder));assert.deepEqual(await io.readdir(dest),[]);
      assert.match(messages.at(-1),/跨盘|volumes/);
    }finally{io.rename=rename}
    manager.s.desktopPrompt77=false;
    await manager.moveOutside77(entries);
    assert.equal(messages.length,2);
    assert.equal(await io.readFile(path.join(dest,"123.txt"),"utf8"),"unique");
    assert.equal(await io.readFile(path.join(collision,"child.txt"),"utf8"),"child");
    assert.ok(!fs.existsSync(file)&&!fs.existsSync(folder));
    const loose=path.join(plugins,"未命名.txt"),pkg=path.join(plugins,"installed"),ordinary=path.join(plugins,"普通文件夹");
    await io.writeFile(loose,"");await io.mkdir(pkg);await io.mkdir(ordinary);
    await io.writeFile(path.join(ordinary,"笔记.md"),"abc");
    await io.writeFile(path.join(pkg,"manifest.json"),"{}");
    for(const f of [pkg,path.join(pkg,"manifest.json"),plugins]){
      await assert.rejects(transfer(vault,[loose,f],vault,false,false),{code:"ECONFIG"});
      assert.ok(fs.existsSync(loose)&&fs.existsSync(f));
    }
    await manager.confirmTransfer77([loose,ordinary],vault,false);
    assert.equal((await io.stat(path.join(vault,"未命名.txt"))).size,0);
    assert.equal(await io.readFile(path.join(vault,"普通文件夹","笔记.md"),"utf8"),"abc");
    assert.ok(!fs.existsSync(loose)&&!fs.existsSync(ordinary));
    console.log("Folder choice, cancel, conflict, simulated EXDEV, actual moves and protected plugins passed");
  }finally{await io.rm(tmp,{recursive:true,force:true})}
}
