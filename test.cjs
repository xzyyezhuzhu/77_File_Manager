const assert = require("node:assert/strict");
const fs = require("node:fs");
const { EventEmitter } = require("node:events");
const source = fs.readFileSync("main.js", "utf8");
assert.ok(Buffer.byteLength(source) < 5000000, "Sync Standard file size limit");
const load = new Function("module", "require", "window", "KeyboardEvent", source + "\nreturn { Manager, stock, Explorer, defaults, TEXT_ID, Scratch77, SCRATCH_ID };");
function fixture(mac = false, occupied = false, mocks = {}) {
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
  const obsidian = new Proxy({...mocks,Platform: {isWin: !mac, isMacOS: mac}},
    {get: (obj, key) => obj[key] || class {}});
  const electron = {remote: {app, getCurrentWindow: () => win}};
  const { Manager, stock, Explorer, defaults, TEXT_ID, Scratch77, SCRATCH_ID } = load({}, key =>
    key === "obsidian" ? obsidian : key === "electron" ? electron : require(key), window, class {constructor(type,init){Object.assign(this,init)}});
  const manager = Object.assign(Object.create(Manager.prototype), {
    s: {winMin: true, macMin: true},
    app: {plugins: {getPlugin: () => null}},
    register(fn) { cleanup = fn; }
  });
  manager.setupWindow();
  function blocked(target, name) {
    let result = false;
    target.emit(name, {button: 0, target: {closest: sel => sel === "body > .titlebar .titlebar-button.mod-close"},
      preventDefault() { result = true; }, stopImmediatePropagation() {}});
    return result;
  }
  return {win, app, window, hooks, manager, stock, cleanup, Explorer, defaults, TEXT_ID, Scratch77, SCRATCH_ID,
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
for(const english of [true,false]) for(let topic=0;topic<8;topic++){
  const svg=makeGuide(topic,english);
  if(!svg.includes("@keyframes") || /NaN|undefined|Infinity/.test(svg)) throw Error("Invalid animation "+topic);
  if(topic===7){assert.ok(svg.includes(english?"focus icon":"对焦图标"));assert.ok(svg.includes("OSPF.md"))}
  if(topic===5||topic===6) for(const color of ["#942192","#ff9966","#0080ff","#99cc66"]){
    if(!svg.includes('tspan fill="'+color+'"'))throw Error("Missing Network color "+color);
  }
}
console.log("Eight guide animations validated in both languages");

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
  // Isolate the EXDEV simulation from concurrent filesystem tests.
  const path=require("node:path"),io=Object.create(fs.promises),transfer=require("./desktop-transfer");
  const tmp=await io.mkdtemp(path.join(require("node:os").tmpdir(),"fm77-choice-"));
  const vault=path.join(tmp,"vault"),dest=path.join(tmp,"其他 目录"),plugins=path.join(vault,".obsidian","plugins");
  const messages=[],entries=[{path:"123.txt"},{path:"目录"}];
  let canceled=true;
  const remote={getCurrentWindow:()=>({}),dialog:{showOpenDialog:async (_,options)=>{
    assert.ok(options.properties.includes("openDirectory"));
    return {canceled,filePaths:[dest]};
  }}};
  const obsidian=new Proxy({Notice:class {constructor(msg){messages.push(msg)}}},{get:(o,k)=>o[k]||class {}});
  const {Manager}=load({},k=>k==="obsidian"?obsidian:k==="electron"?{remote}:k==="fs"?{promises:io}:require(k),{});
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

{
  const env=fixture(), {manager:m,window,win,hooks,Explorer,defaults,TEXT_ID}=env;
  window.document={querySelector:()=>({})};
  assert.equal(env.click(),false);
  hooks.get(0xa1)(Buffer.from([20,0]));
  window.document.querySelector=()=>null;
  assert.equal(env.close(),false);
  win.isFocused=()=>false;
  assert.equal(env.click(),false);
  env.cleanup();
  m.s={...defaults};
  assert.equal(m.s.wrap77,true);
  const file={path:"a.txt",extension:"txt"}, updates=[];
  let type="markdown",refresh=0;
  const leaf={view:{file,wrap77:()=>refresh++},getViewState:()=>({type,pinned:true}),
    setViewState:async state=>updates.push(state)};
  const workspace=m.app.workspace={iterateAllLeaves:fn=>fn(leaf),getMostRecentLeaf:()=>leaf};
  m.syncExtension77(file,"a.md");
  assert.deepEqual(updates[0],{type:TEXT_ID,state:{file:file.path},active:false,pinned:true});
  type=TEXT_ID;
  Object.assign(file,{path:"a.py",extension:"py"});
  m.syncExtension77(file,"a.txt");
  assert.equal(refresh,1);
  Object.assign(file,{path:"a.md",extension:"md"});
  m.syncExtension77(file,"a.py");
  assert.equal(updates[1].type,"markdown");
  const img={path:"a.png",extension:"png"};
  const items=[{f:file,path:file.path}];
  const cache=m.app.metadataCache={isCacheClean:()=>true,getFileCache:()=>({embeds:[{link:img.path},{link:img.path}]}),
    getFirstLinkpathDest:()=>img,resolvedLinks:{"a.md":{"a.png":2}}};
  assert.deepEqual([...m.attachments77(items)],[img]);
  cache.resolvedLinks["b.md"]={"a.png":1};
  assert.equal(m.attachments77(items).size,0);
  delete cache.resolvedLinks["b.md"];
  cache.isCacheClean=()=>false;
  assert.equal(m.attachments77(items).size,0);

  for(const mac of [true,false]){
    const {manager,cleanup}=fixture(mac);
    class Switcher{onChooseSuggestion(hit,e){return (mac?e.metaKey:e.ctrlKey)?(e.altKey?"split":"tab"):"reuse"}}
    manager.app.internalPlugins={getEnabledPluginById:()=>({QuickSwitcherModal:Switcher})};
    let revert;
    manager.register=fn=>revert=fn;
    manager.setupSwitcher77();
    const modal=new Switcher();
    assert.equal(modal.onChooseSuggestion({type:"file"},{}),"tab");
    assert.equal(modal.onChooseSuggestion({type:"alias"},{button:0}),"tab");
    assert.equal(modal.onChooseSuggestion(null,{ctrlKey:true,metaKey:true,altKey:true}),"split");
    revert();
    assert.equal(modal.onChooseSuggestion({},{}),"reuse");
    cleanup();
  }
  const enter={preventDefault(){},stopImmediatePropagation(){}};
  const doc={body:{},defaultView:{},querySelector:()=>null};
  const host={ownerDocument:doc,isShown:()=>true,contains:()=>false,addClass(){}};
  const bodyText={closest:()=>null},row={entry:file,isShown:()=>true};
  Object.assign(leaf.view,{containerEl:{ownerDocument:doc},contentEl:{contains:t=>t===bodyText}});
  let focus=0;
  const view=Object.assign(Object.create(Explorer.prototype),{app:m.app,s:m.s,left:{},list:{},
    fileRows77:new Map([[file,row]]),register(){},keyboardFocus77:r=>{assert.equal(r,row);focus++},
    registerDomEvent(el,key,fn){if(el===doc.defaultView)doc.defaultView[key]=(doc.defaultView[key]||[]).concat(fn)}});
  view.wireKeys77(host);
  const back=target=>doc.defaultView.keydown[0]({...enter,key:"ArrowLeft",altKey:true,target});
  back(bodyText);back(doc.body);back({closest:()=>true});
  assert.equal(focus,2);
  leaf.view.file=null;
  leaf.view.getViewType=()=>"empty";
  view.left.querySelector=()=>row;
  back(doc.body);assert.equal(focus,3);
  leaf.view.getViewType=()=>"search";
  back(doc.body);assert.equal(focus,3);
  leaf.view.file=file;
  m.s.focusShortcut77=false;back(bodyText);assert.equal(focus,3);
  assert.ok(!("emptyPane77" in defaults));
  assert.equal(defaults.focusIcons77,false);
  assert.equal(defaults.focusMode77,false);
  assert.equal(defaults.fence77,"");
  assert.equal(defaults.tableBold77,true);
  console.log("Settings close, extension changes, attachment exclusions, quick switcher and keyboard return passed");
}
{
  const {manager,Explorer,defaults,window,cleanup}=fixture();
  const w=new EventEmitter(),base={},f={parent:{}},g={parent:{}};
  w.rootSplit={};
  const calls=[];
  const explorer=Object.assign(Object.create(Explorer.prototype),{
    s:{...defaults},registerEvent(){},chosen:new Set(),keyOwner77:()=>null,
    contentEl:{ownerDocument:{}},locate:file=>calls.push(file),highlight(){}
  });
  explorer.followTabs77(w,base);
  const switchTab=file=>w.emit("active-leaf-change",{getRoot:()=>w.rootSplit,view:{file}});
  switchTab(f);w.emit("file-open",f);switchTab(g);
  explorer.s.follow=false;switchTab(f);
  assert.deepEqual(calls,[f,g,f]);
  const vault=new EventEmitter();
  let render;
  window.requestAnimationFrame=fn=>{render=fn;return 1};
  w.onLayoutReady=fn=>fn();
  w.iterateRootLeaves=fn=>fn({tabHeaderEl:{closest:sel=>sel.includes(".mod-right-split"),querySelector:assert.fail}});
  w.iterateAllLeaves=assert.fail;
  Object.assign(manager,{app:{workspace:w,vault},s:defaults,registerEvent(){},register(){}});
  manager.setupTabs77();render();cleanup();
  console.log("Tab following, duplicate events and sidebar exclusions passed");
}
async function checkFolders(){
  const io=fs.promises,path=require("node:path");
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
  const temp=await io.mkdtemp(path.join(require("node:os").tmpdir(),"fm77-vault-"));
  let count=0;
  async function run(label,images,removed,{notes=["Cloud/a.md"],keep=[],shared=[],skip=false,race,fail,symlink}={}){
    const {manager:m,cleanup}=fixture();
    const base=path.join(temp,String(++count)),root=path.join(base,"vault"),trash=path.join(base,"trash");
    const full=p=>path.join(root,p),exists=p=>fs.existsSync(full(p));
    const files=new Map(),content=new Map(),refs={},folders=new Set(["."]);
    await io.mkdir(root,{recursive:true});await io.mkdir(trash);
    if(symlink){
      await io.mkdir(path.join(base,"external"));
      await io.symlink(path.join(base,"external"),full("link"),"junction");
    }
    const put=async(p,data)=>{
      let dir=path.posix.dirname(p);
      await io.mkdir(full(dir),{recursive:true});
      while(dir!=="."){folders.add(dir);dir=path.posix.dirname(dir)}
      await io.writeFile(full(p),data);
      content.set(p,data);
      const stat=await io.stat(full(p));
      files.set(p,{path:p,stat,extension:path.extname(p).slice(1)});
    };
    const gif=Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64");
    const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><circle r="1"/></svg>');
    for(const p of images)await put(p,p.endsWith(".gif")?gif:p.endsWith(".svg")?svg:png);
    for(const p of keep)await put(p,Buffer.from("keep"));
    const note=async(p,paths)=>{
      refs[p]=Object.fromEntries(paths.map(link=>[link,1]));
      await put(p,Buffer.from(paths.map(link=>"![["+link+"]]").join("\n")));
    };
    for(const p of notes)await note(p,images);
    if(shared.length)await note("Other/ref.md",shared);
    m.undoStack77=[];
    m.app.metadataCache={isCacheClean:()=>true,resolvedLinks:refs,
      getFileCache:f=>({embeds:[...content.get(f.path).toString().matchAll(/!\[\[([^\]]+)\]\]/g)].map(x=>({link:x[1]}))}),
      getFirstLinkpathDest:link=>files.get(link)};
    const trashed=[];
    m.app.vault={getRoot:()=>null,getAbstractFileByPath:p=>exists(p)&&files.get(p),
      adapter:{getFullPath:full,exists,trashSystem:async p=>{
        if(p===fail)return false;
        await io.rename(full(p),path.join(trash,String(trashed.length)));
        trashed.push(p);
        if(race&&p===images.at(-1))await put(race,Buffer.from("new"));
        return true;
      }},
      readBinary:f=>io.readFile(full(f.path)),createFolder:p=>io.mkdir(full(p)),
      createBinary:(p,data)=>io.writeFile(full(p),data,{flag:"wx"})};
    const items=notes.map(p=>({path:p,f:files.get(p)}));
    const extra=[...m.attachments77(items)].map(f=>({f,path:f.path}));
    const expected=[...notes,...(skip?[]:images.filter(p=>!shared.includes(p)))];
    if(fail)expected.splice(expected.indexOf(fail));
    const operation=m.trash77(items,skip?[]:extra);
    if(fail)await assert.rejects(operation);else await operation;
    assert.deepEqual(trashed,expected,label);
    for(const dir of folders)assert.equal(exists(dir),!removed.includes(dir),label+" "+dir);
    for(const dir of removed)assert.ok(folders.has(dir),label+" missing setup "+dir);
    for(const [p,data] of content){
      if(expected.includes(p))assert.equal(exists(p),false,label+" "+p);
      else assert.deepEqual(await io.readFile(full(p)),data,label+" retained "+p);
    }
    await m.undo77();
    assert.equal(m.undoStack77.length,0,label);
    for(const [p,data] of content)assert.deepEqual(await io.readFile(full(p)),data,label+" undo "+p);
    cleanup();
  }
  try{
    await run("original layout",["Cloud/图片/a/x.png","Cloud/图片/a/y.png"],["Cloud/图片/a","Cloud/图片"]);
    await run("custom leaf",["Cloud/截图 资源/非同名/屏幕 快照.PNG"],["Cloud/截图 资源/非同名","Cloud/截图 资源"]);
    await run("centralized",["Attachments/x.png"],["Attachments"]);
    await run("same as note",["Cloud/x.png"],[]);
    await run("one below note",["Cloud/assets/x.png"],["Cloud/assets"]);
    await run("root files",["x.png"],[],{notes:["a.md"]});
    await run("two level cap",["Media/2026/12/x.png"],["Media/2026/12","Media/2026"]);
    await run("hidden file",["Media/sub/x.png"],[],{keep:["Media/sub/.keep"]});
    await run("sibling",["Media/sub/x.png"],["Media/sub"],{keep:["Media/b/y.png"]});
    await run("other file",["Media/sub/x.png"],[],{keep:["Media/sub/readme.md"]});
    await run("shared image",["Media/sub/x.png","Media/sub/y.png"],[],{shared:["Media/sub/y.png"]});
    await run("only shared",["Media/x.png"],[],{shared:["Media/x.png"]});
    await run("several notes",["Cloud/assets/x.png","Blog/y.png","Else/z.png"],["Cloud/assets","Else"],{notes:["Cloud/a.md","Blog/b.md"]});
    await run("common parent",["M/1/x.png","M/2/y.png"],["M/1","M/2","M"]);
    await run("nested",["M/x.png","M/sub/y.png"],["M/sub","M"]);
    await run("unchecked",["M/sub/x.png"],[],{skip:true});
    await run("late file",["M/sub/x.png"],[],{race:"M/sub/new.png"});
    await run("partial trash refusal",["M/sub/x.png","M/sub/y.png"],[],{fail:"M/sub/y.png"});
    await run("linked ancestor",["link/sub/x.png"],[],{symlink:true});
    await run("mixed formats",["Attachments/other name/x.gif","Attachments/other name/y.svg","Attachments/other name/z.PNG"],["Attachments/other name","Attachments"]);
    await run("case variant note folder",["cloud/x.png"],[]);
    await run("Unicode equivalent folder",["Cafe\u0301/sub/x.png"],["Cafe\u0301/sub"],{notes:["Café/a.md"]});
    await run("note directory shared by children",["Cloud/a/x.png","Cloud/b/y.png"],["Cloud/a","Cloud/b"]);
    await run("many images",Array.from({length:120},(_,i)=>"M/"+i%6+"/"+i+".png"),["M",...Array.from({length:6},(_,i)=>"M/"+i)]);
    console.log(count,"isolated vault deletion and byte-for-byte undo scenarios passed");
  }finally{await io.rm(temp,{recursive:true,force:true})}
}
checkFolders();
async function checkScratch(){
  const {manager:m,defaults,SCRATCH_ID,Scratch77,cleanup}=fixture();
  const w={rootSplit:{}},events=[],settings={...defaults};
  const empty=()=>({view:{getViewType:()=>"empty"},getRoot:()=>w.rootSplit,
    setViewState:async state=>events.push(state.type)});
  const command={checkCallback:check=>{if(!check)w.activeLeaf=empty();return true}};
  m.app.workspace=w;m.app.commands={findCommand:()=>command};m.s=settings;
  let click,restore;
  m.registerDomEvent=(el,name,fn)=>click=fn;
  m.register=fn=>restore=fn;
  m.setupScratch77();
  command.checkCallback(false);
  assert.equal(events.length,0);
  settings.scratch77=true;
  w.activeLeaf=empty();
  command.checkCallback(true);
  assert.equal(events.length,0);
  command.checkCallback(false);
  click({target:{closest:()=>true}});
  assert.deepEqual(events,[SCRATCH_ID,SCRATCH_ID]);
  restore();command.checkCallback(false);assert.equal(events.length,2);
  let closed=0,asked=0,value;
  const view=Object.assign(Object.create(Scratch77.prototype),{leaf:{detach:()=>closed++},
    app:{saveLocalStorage:(k,v)=>value=v,loadLocalStorage:()=>value},
    area77:mockArea("你好"),state77:doc=>({doc}),id77:"a",register(){},prompt77:closing=>{if(closing)asked++}});
  await view.onOpen();view.leaf.detach();
  assert.equal(asked,1);assert.equal(closed,0);
  view.backup77();view.text77="";
  await view.setState({draft:"b"});assert.equal(view.text77,"你好");
  view.text77="";view.leaf.detach();assert.equal(closed,1);
  cleanup();
}
checkScratch().then(()=>console.log("Explicit new tabs, default off, fallback, draft and close guard passed"));
function mockArea(doc){
  return {state:{doc},setState(s){this.state=s},focus(){}};
}
async function checkSave(){
  let modal,picker,created,opened,closed=0,writes=0;
  class Modal{
    constructor(){
      modal=this;this.titleEl={setText(){}};
      this.contentEl={createEl:()=>this.path={value:"",focus(){}},
        createDiv:cls=>cls==="fm77-location"?{createSpan(){},createEl:()=>this.choose={setText(){}}}:
          {children:this.buttons=[],createEl:()=>{const b={};this.buttons.push(b);return b}}};
    }
    open(){}
    close(){this.onClose()}
  }
  class FuzzySuggestModal{
    inputEl={value:"",focus(){}};
    resultContainerEl={scrollTop:100};
    setPlaceholder(text){this.placeholder=text}
    open(){picker=this;this.updateSuggestions()}
    close(){this.closed=true}
    updateSuggestions(){this.labels=this.getItems().map(this.getItemText)}
    pick(i){this.selectSuggestion({item:this.getItems()[i]})}
  }
  class TFolder{
    constructor(name,parent){
      this.name=name;this.parent=parent;this.children=[];
      this.path=parent?.parent?parent.path+"/"+name:name;
      parent?.children.push(this);
    }
    isRoot(){return !this.parent}
  }
  const {Scratch77,cleanup}=fixture(true,false,{Modal,FuzzySuggestModal,TFolder});
  const root=new TFolder("/"),code=new TFolder("Code",root),cloud=new TFolder("Cloud",root);
  const folder=new TFolder("测试 目录",cloud),deep=new TFolder("第三层",folder);
  root.children.push({name:"file.md"});
  const all=[code,cloud,folder,deep];
  const leaf={openFile:async f=>opened=f,detach:()=>closed++};
  let exists=true;
  const app={saveLocalStorage(){},vault:{getRoot:()=>root,
    getAbstractFileByPath:p=>p==="taken.md"||all.find(f=>f.path===p&&(f!==folder||exists)),
    create:async(p,text)=>{if(p.endsWith("fail.md"))throw Error("disk full");writes++;return created={p,text}}}};
  const view=leaf.view=Object.assign(Object.create(Scratch77.prototype),{leaf,area77:mockArea("draft"),state77:doc=>({doc}),app});
  const save=async name=>{modal.path.value=name;await modal.buttons.at(-1).onclick()};
  view.prompt77(true);modal.buttons[0].onclick();
  assert.equal(view.text77,"draft");assert.equal(closed,0);
  view.prompt77(false);assert.equal(modal.path.value,"");
  for(const name of ["","   ","taken.md","../escape","/test","a//b","x:txt","NUL.txt","a.","fail"]){
    await save(name);
    assert.equal(created,undefined,name);assert.equal(view.text77,"draft");assert.ok(!modal.buttons.at(-1).disabled);
  }
  modal.choose.onclick();assert.deepEqual(picker.labels,["库根目录","Cloud","Code"]);
  picker.inputEl.value="cl";picker.pick(1);
  assert.deepEqual(picker.labels,["本目录下","↑ 返回上一级","测试 目录"]);
  assert.equal(picker.inputEl.value,"");assert.equal(picker.resultContainerEl.scrollTop,0);
  picker.pick(2);assert.ok(picker.placeholder.includes(folder.path));picker.pick(2);
  assert.deepEqual(picker.labels,["本目录下","↑ 返回上一级"]);
  picker.pick(1);picker.pick(1);picker.pick(1);assert.equal(picker.getItems()[0],root);
  picker.pick(1);picker.close();
  modal.choose.onclick();assert.equal(picker.getItems()[0],root);
  picker.pick(1);exists=false;picker.pick(2);assert.equal(picker.getItems()[0],root);
  exists=true;picker.pick(1);picker.pick(2);picker.pick(0);assert.ok(picker.closed);
  modal.choose.onclick();assert.equal(picker.getItems()[0],folder);picker.close();
  exists=false;await save("moved");assert.equal(writes,0);exists=true;
  await save("记录");assert.deepEqual(opened,{p:"Cloud/测试 目录/记录.md",text:"draft"});assert.equal(view.text77,"");
  view.text77="ok";view.prompt77(true);await save("memo.txt");
  assert.deepEqual(created,{p:"memo.txt",text:"ok"});assert.equal(closed,1);
  view.text77="discard";view.prompt77(true);modal.buttons[1].onclick();
  assert.equal(view.text77,"");assert.equal(closed,2);assert.equal(writes,2);
  view.text77="next";view.prompt77(false);modal.choose.onclick();picker.pick(1);picker.pick(0);
  await save("here.md");assert.equal(created.p,"Cloud/here.md");
  for(let n=0;n<110;n++)all.push(new TFolder("Dir"+n,code));
  view.text77="deep";view.prompt77(false);modal.choose.onclick();picker.pick(2);
  assert.equal(picker.limit,112);assert.equal(picker.labels.at(-1),"Dir109");
  picker.pick(1);picker.pick(1);picker.pick(2);picker.pick(2);picker.pick(0);
  await save("leaf");assert.equal(created.p,"Cloud/测试 目录/第三层/leaf.md");
  view.text77="root";view.prompt77(false);modal.choose.onclick();picker.pick(0);
  await save("root");assert.equal(created.p,"root.md");
  console.log("Root, current folder, descent, parent, cancel, stale folder, 110 siblings and deep save passed");
  cleanup();
}
checkSave().then(()=>console.log("Scratch filename validation, conflicts, I/O failure, folder choice, cancel, save and discard passed"));
for(const mac of [true,false]){
  const {Explorer,cleanup}=fixture(mac);
  const a={path:"中文/file name.md"},b={path:"Folder"},written=[];
  const host={contains:t=>t.inside,ownerDocument:{defaultView:{navigator:{clipboard:{writeText:async text=>written.push(text)}}}}};
  const view=Object.assign(Object.create(Explorer.prototype),{chosen:new Set(),app:{vault:{adapter:{getFullPath:p=>"/vault/"+p}}}});
  const target={inside:true,closest:sel=>sel===".fm77-row"?{entry:a}:null};
  let consumed=0;
  const fire=(args={})=>view.copyPath77({target,code:"KeyC",key:mac?"ç":"C",altKey:mac,metaKey:mac,ctrlKey:!mac,shiftKey:!mac,
    preventDefault(){consumed++},stopImmediatePropagation(){},...args},host);
  fire();view.chosen=new Set([a,b]);fire();
  for(const extra of [{isComposing:true},{ctrlKey:mac},{altKey:!mac},{shiftKey:mac},{metaKey:!mac},{code:"KeyX",key:"x"},
    {target:{inside:false}},{target:{inside:true,closest:()=>true}}])fire(extra);
  assert.equal(consumed,2);
  fire({repeat:true});
  assert.deepEqual(written,["/vault/中文/file name.md","/vault/中文/file name.md\n/vault/Folder"]);
  cleanup();
}
console.log("macOS Option-C character, Windows shortcut, multiple paths and ignored key combinations passed");
{
  const {manager,cleanup}=fixture();
  const note={path:"A/docs/n.md",extension:"md"},other={path:"B/b.md",extension:"md"};
  const photo={path:"Media/相册/x.JPG",extension:"JPG"},pdf={path:"docs/shared.pdf",extension:"pdf"};
  const files=new Map([["x.JPG",photo],["shared.pdf",pdf],["b.md",other]]);
  const cache=manager.app.metadataCache={
    isCacheClean:()=>true,
    getFileCache:()=>({embeds:["x.JPG","x.JPG","shared.pdf#page=3","missing.png","b.md"].map(link=>({link}))}),
    getFirstLinkpathDest:name=>files.get(name),
    resolvedLinks:{[note.path]:{[photo.path]:2,[pdf.path]:1,[other.path]:1},[other.path]:{[pdf.path]:1}}
  };
  const selected=[{f:note,path:note.path}];
  assert.deepEqual([...manager.attachments77(selected)],[photo]);
  assert.deepEqual([...manager.attachments77([...selected,{f:other,path:other.path}])],[photo,pdf]);
  cache.resolvedLinks["new.md"]={[photo.path]:1};
  assert.equal(manager.attachments77(selected).size,0);
  delete cache.resolvedLinks["new.md"];note.path="moved.md";
  assert.equal(manager.attachments77(selected).size,0);
  cleanup();
  console.log("Independent attachment paths, duplicate embeds, shared PDF, missing link, move and reference changes passed");
}

async function checkTables(){
  const {manager,defaults,cleanup}=fixture(false);
  manager.s={...defaults};
  assert.equal(manager.s.tables77,false);
  assert.equal(manager.s.tablePlain77,false);
  assert.equal(manager.s.tableInert77,false);
  manager.syncTables77();
  assert.ok(!manager.tables77);
  manager.app.plugins.enabledPlugins=new Set(["table-cell-copy"]);
  manager.s.tables77=true;
  manager.syncTables77();
  assert.equal(manager.s.tables77,false);
  let removed=0;
  manager.tables77={};
  manager.removeChild=()=>removed++;
  manager.syncTables77();manager.syncTables77();
  assert.equal(removed,1);
  const tables={};
  new Function("module","require",fs.readFileSync("tables.js","utf8"))(tables,key=>{
    assert.equal(key,"obsidian");
    return {};
  });
  const widths={"2":[27,73],"3":[22,46,32],"1":[100],"4":[50,50],"5":[0,10,10,40,40],
    "6":[10,10,10,10,10,10],bad:[10,90],"02":[10,90],"7":[10,10,10,10,10,10,"40"]};
  manager.app.vault={configDir:"custom",adapter:{read:async path=>{
    assert.equal(path,"custom/plugins/table-cell-copy/data.json");
    return JSON.stringify({widths,tables77:true});
  }}};
  let saved;
  manager.saveData=async data=>saved=data;
  await tables.exports.importWidths(manager);
  assert.deepEqual(saved.tableWidths77,{"2":[27,73],"3":[22,46,32]});
  assert.equal(saved.tables77,false);
  assert.equal(saved.textExt,defaults.textExt);
  assert.ok(!themeCss.includes("fm77-table-dragging"));
  cleanup();
  console.log("Table defaults, duplicate plugin guard, teardown and legacy width validation passed");
}
checkTables();

// F07: internal links must be scoped to Windows Markdown tables only.
for(const option of ["plain","inert"]){
  const prefix="body.mod-windows.fm77-table-"+option+" ";
  const selectors=themeCss.split("\n").filter(line=>line.includes("internal-link")&&line.includes("fm77-table-"+option));
  assert.deepEqual(selectors,[
    prefix+".markdown-preview-view .el-table table a.internal-link,",
    prefix+".markdown-source-view.is-live-preview .cm-table-widget :is(a.internal-link, .cm-hmd-internal-link) {"
  ]);
  const rules=themeCss.split(selectors[1])[1].split("}")[0];
  assert.equal(rules.includes("pointer-events: none"),option==="inert");
  assert.equal(rules.includes("color: inherit"),option==="plain");
}
console.log("F07 Windows-only internal link selector and switch isolation passed");

// Closing the final document acts once. Browsing must stay available afterwards.
{
  const focus={};
  new Function("module","require",fs.readFileSync("focus.js","utf8"))(focus,()=>({}));
  const flags=new Set(),file={},classes=()=>({
    toggle(k,on){if(on)flags.add(k);else flags.delete(k)},
    add:k=>flags.add(k),remove:k=>flags.delete(k)
  });
  const host={ownerDocument:{},classList:classes(),contains:()=>false};
  const view={contentEl:host,app:{workspace:{getMostRecentLeaf:()=>({view:{file}})}},
    list:{},input:{hidden:true},pages:new Map(),opened:new Set([1]),s:{focusMode77:true},
    fileRows77:new Map([[file,{classList:classes()}]]),register(){},registerDomEvent(){},searchBox(){}};
  focus.exports.sidebar(view);
  view.updateQuiet77(true);
  assert.ok(flags.has("fm77-reading")&&flags.has("fm77-quiet"));
  view.focusSide77(true);
  assert.ok(!flags.has("fm77-quiet"));
  view.syncEmpty77(true);
  assert.equal(view.opened.size,0);
  assert.ok(flags.has("fm77-blank"));
  view.opened.add(1);
  view.syncEmpty77(true);
  assert.equal(view.opened.size,1);

  assert.ok(flags.has("fm77-blank"));
  view.showSecond77();
  view.syncEmpty77(true);
  assert.ok(!flags.has("fm77-blank"));
  console.log("Focus, keyboard reveal, collapse, blank and manual reopen passed");
}

{
  let copy;
  class Menu {
    addSeparator(){}
    showAtMouseEvent(){}
    addItem(build){
      build({setTitle(title){assert.equal(title,"复制路径");return this},
        setIcon(){return this},onClick(fn){copy=fn}});
    }
  }
  const {manager,cleanup}=fixture(true,false,{Menu});
  const root={path:"/"},base="/Users/test/Documents/zhuzhu";
  manager.app.vault={getRoot:()=>root,adapter:{getBasePath:()=>base,getFullPath:path=>base+"/"+path}};
  manager.createItems=()=>{};
  const paths=[];
  const event={preventDefault(){},stopPropagation(){},view:{navigator:{clipboard:{writeText:path=>paths.push(path)}}}};
  manager.blankMenu(event,root);copy();
  manager.blankMenu(event,{path:"Postgraduate/00_笔记"},{path:"Postgraduate"});copy();
  manager.blankMenu(event,{path:"Code"});copy();
  assert.deepEqual(paths,[base,base+"/Postgraduate",base+"/Code"]);
  cleanup();
  console.log("Blank area vault and selected folder paths passed");
}

// Table header weight must not depend on the plain-link or click switches.
{
  const css=fs.readFileSync("tables.css","utf8");
  const rule=css.split("/* Rendered anchors")[1].split("}")[0];
  assert.match(rule,/\.markdown-preview-view .*\.cm-table-widget\) th :is\(a,/);
  for(const token of ["cm-link","cm-url","cm-hmd-barelink","cm-hmd-email","cm-hmd-internal-link"])assert.ok(rule.includes("."+token));
  assert.match(rule,/font-weight: var\(--fm77-header-weight\) !important/);
  assert.doesNotMatch(rule,/table-plain|table-inert|pointer-events|\btd\b/);
  assert.match(css,/fm77-table-light [^{]+ th\s*\{\s*--fm77-header-weight: 400/);
  console.log("Table header link scope and independent weight passed");
}

async function renameRegression77(mac){
  let input,button,renamed,created,closed;
  class TFolder{}
  class Modal{
    titleEl={setText(){}};
    contentEl={
      createEl:()=>input={style:{},focus(){},setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}},
      createDiv:()=>({createEl:()=>button={click(){return this.onclick()}}})
    };
    open(){}
    close(){closed=true}
  }
  const {manager:m,cleanup}=fixture(mac,false,{Modal,TFolder});
  const parent={isRoot:()=>false,path:"Lab"};
  m.app.vault={getAbstractFileByPath:path=>path==="Lab/已有.md",getRoot:()=>null,
    create:async path=>{created=path;return {extension:"md"}}};
  m.app.fileManager={renameFile:async(f,path)=>{renamed=path}};
  m.remember77=()=>{};m.openEntry=async()=>{};
  for(const [original,selection,replacement,all,expected] of [
    ["test.md","test","新名称",false,"新名称.md"],
    ["test.md","test","全选",true,"全选.md"],
    ["test.md","test","完整.md",false,"完整.md"],
    ["test.md","test","指定.txt",true,"指定.txt"],
    ["test.md","test","已有",true,null],
    ["test.md","test","",false,null],
    ["test.md","test","test",false,null],
    ["test.md","test","CON",false,null],
    ["v1.0.MD","v1.0","版本2.0",false,"版本2.0.MD"],
    ["a.excalidraw.md","a","新图",false,"新图.excalidraw.md"],
    ["a.txt","a","记录",true,"记录.txt"],
    ["LICENSE","LICENSE","说明",false,"说明"],
    ["目录.1","目录.1","目录",false,"目录"]
  ]){
    const f=Object.assign(original==="目录.1"?new TFolder():{},{name:original,parent,path:"Lab/"+original});
    renamed=null;closed=false;m.editName(f,"rename");
    assert.equal(input.value.slice(input.selectionStart,input.selectionEnd),selection);
    input.value=replacement+(all?"":input.value.slice(input.selectionEnd));
    input.selectionStart=replacement.length;
    input.onkeydown({key:"Enter",isComposing:true});assert.equal(renamed,null);
    await button.onclick();assert.equal(renamed,expected&&"Lab/"+expected,original+" "+replacement);
    assert.equal(closed,!!expected||replacement==="test");
  }
  m.editName(parent,"file");input.value="新建";await button.onclick();assert.equal(created,"Lab/新建.md");
  cleanup();
}
Promise.all([renameRegression77(true),renameRegression77(false)]).then(()=>console.log("Rename selection and extension protection passed on both platform fixtures"));
