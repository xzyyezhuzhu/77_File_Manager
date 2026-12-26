var { Plugin, TextFileView, ItemView, PluginSettingTab, Setting, Notice, Menu, Modal, Platform, getIcon, setIcon, TFolder } = require("obsidian");
var ID = "zhuzhu";
var NAME = "77 File Manager";
var swatches = ["#4083d3", "#166cae", "#9657c9", "#e75f74", "#b68446", "#11aa99", "#7b89a2", "#cc538c", "#6270d6", "#de872d", "#66a04d", "#298da8"];
function autoColor(name) {
  const n = Array.from(name).reduceRight((n2, c) => (n2 * 11 + c.codePointAt(0)) % swatches.length, 0);
  return swatches[n];
}
function openPath(folder, root) {
  const path = /* @__PURE__ */ new Set();
  for (let p = folder; p && p !== root && !p.isRoot(); p = p.parent) path.add(p);
  return path;
}
var recommended = { cloud: "77-mdi/cloud.svg", datacom: "77-mdi/lan.svg", temporary: "77-mdi/folder-clock.svg", excalidraw: "myicons/excalidraw.svg", learn: "77-mdi/book-open-page-variant.svg", postgraduate: "77-mdi/school.svg" };
var english77 = false;
var tr77 = (zh, en) => english77 ? en : zh;
var NATIVE77 = ":system-app:";
var TEXT_ID = "fm77-plain-text";
var protectedExt = new Set("md markdown canvas base pdf doc docx docm dot dotx rtf odt xls xlsx xlsm ppt pptx epub pages numbers key jpg jpeg gif png bmp webp svg ico avif heic wav webm mp3 mp4 mov m4a ogg flac zip rar gz 7z tar exe dll bin wasm pcap pcapng".split(" "));
function parseExtensions(text) {
  const extensions = [], bad = [];
  for (const token of text.toLowerCase().split(/[\s,，;；、]+/).filter(Boolean)) {
    const ext = token.replace(/^\./, "");
    if (!/^[a-z0-9][a-z0-9_+-]{0,31}$/.test(ext) || protectedExt.has(ext)) bad.push(token);
    else if (!extensions.includes(ext)) extensions.push(ext);
  }
  return { extensions, bad };
}
var { EditorView, Decoration, ViewPlugin, lineNumbers, keymap, highlightActiveLine, highlightActiveLineGutter } = require("@codemirror/view");
var { EditorState, Compartment } = require("@codemirror/state");
var { history, historyKeymap, defaultKeymap, indentWithTab } = require("@codemirror/commands");
var tm = require("vscode-textmate");
var onig = require("vscode-oniguruma");
var scopes = require("./scopes.json").concat(["net.address","net.action","net.protocol","net.success"]);
var marks = new Map(scopes.map((s, i) => [s, Decoration.mark({ class: "vrp77-" + i })]));
async function grammar77() {
  const bytes = require("vscode-oniguruma/release/onig.wasm");
  await onig.loadWASM(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const grammar = require("./vrp.tmLanguage.json");
  const variants = await Promise.all([0, 1, 2, 3].map(async (mask) => {
    const copy = JSON.parse(JSON.stringify(grammar));
    for (const rule of copy.repository.keywords.patterns) {
      if (!(mask & 1)) rule.match = rule.match.replace("|[^(](.*)\\sdown", "");
      if (!(mask & 2)) rule.match = rule.match.replace("|(.*)\\sDown", "");
    }
    const registry = new tm.Registry({ onigLib: Promise.resolve(onig), loadGrammar: async (s) => s === copy.scopeName ? copy : null });
    return registry.loadGrammar(copy.scopeName);
  }));
  return { tokenizeLine(text, ...args) {
    const mask = (/[\s\p{White_Space}]down/u.test(text) ? 1 : 0) | (/[\s\p{White_Space}]Down/u.test(text) ? 2 : 0);
    return variants[mask].tokenizeLine(text, ...args);
  } };
}
const syntax = require("./syntax");
const netGroups77=[
  [13,"协议与服务","Protocols and services",[...syntax.rules[1],"pop"].sort()],
  [11,"地址","Addresses",["ipv4-address","ipv6-address","mac-address"]],
  [12,"数字、接口与状态","Numbers, interfaces and states",["numbers","interfaces",...[...syntax.rules[0]].sort()]],
  [14,"正常与成功状态","Positive states",[...syntax.rules[2]].sort()]
];
const netKeys77=new Set(netGroups77.flatMap(g=>g[3]));
function netKey77(text,k){
  const w=text.toLowerCase();
  if(k===11)return /^(?:[a-f\d]{2}[:-]){5}|^(?:[a-f\d]{4}[.:-]){2}[a-f\d]{4}$/.test(w)?"mac-address":w.includes(":")?"ipv6-address":"ipv4-address";
  if(k===12&&/^\d+$/.test(w))return "numbers";
  if(k===12&&(/\d/.test(w)||w==="bri"||w==="bridge-aggregation"))return "interfaces";
  if(k===13)return w.replace(/-\d+$/,"").replace(/^pop\d$/,"pop");
  return w==="link down"?"down":w.split(/\s/)[0];
}
function netStyle77(p){
  const style=document.head.createEl("style");
  p.register(()=>style.remove());
  p.applyNetwork77=()=>{
    const selectors=p.s.netOff77.filter(k=>netKeys77.has(k)).map(k=>".fm77-key-"+k);
    style.textContent=selectors.length?selectors.join(",")+"{color:inherit!important}":"";
  };
  p.applyNetwork77();
}
function networkPanel77(host,p){
  const details=host.createEl("details",{cls:"fm77-net"});
  details.createEl("summary",{text:tr77("Network 高亮设置","Network highlighting")});
  const panel=details.createDiv();
  const names={"ipv4-address":"IPv4","ipv6-address":"IPv6","mac-address":"MAC",numbers:tr77("数字","Numbers"),interfaces:tr77("接口（含 Bri）","Interfaces incl. Bri")};
  details.ontoggle=()=>{
    if(!details.open||panel.childElementCount)return;
    panel.createEl("p",{text:tr77("点击关键词可单独关闭或恢复颜色。关闭 ip 只影响单词，不影响 IP 地址。","Click a keyword to toggle its color. The word ip is separate from IP addresses.")});
    const bar=panel.createDiv("fm77-net-bar");
    const search=bar.createEl("input",{type:"search",placeholder:tr77("搜索关键词","Find a keyword")});
    const reset=bar.createEl("button",{text:tr77("恢复默认","Reset")});
    const off=new Set(p.s.netOff77),refresh=[];
    const save=()=>{
      p.s.netOff77=[...off];
      p.applyNetwork77();
      refresh.forEach(f=>f());
      p.saveData(p.s).catch(err=>new Notice(err.message));
    };
    reset.onclick=()=>{off.clear();save()};
    for(const [k,zh,en,words] of netGroups77){
      const section=panel.createDiv("fm77-net-group");
      section.style.setProperty("--net-tone",["#942192","#ff9966","#0080ff","#99cc66"][k-11]);
      const title=section.createDiv("fm77-net-bar");
      const label=title.createEl("strong");
      const all=title.createEl("button");
      all.onclick=()=>{
        const enable=words.some(w=>off.has(w));
        for(const w of words)enable?off.delete(w):off.add(w);
        save();
      };
      const chips=section.createDiv("fm77-net-chips");
      const buttons=words.map(w=>{
        const b=chips.createEl("button",{text:names[w]||w,attr:{"data-word":w}});
        b.onclick=()=>{if(off.has(w))off.delete(w);else off.add(w);save()};
        return b;
      });
      refresh.push(()=>{
        const on=words.filter(w=>!off.has(w)).length;
        label.setText(tr77(zh,en)+" · "+on+"/"+words.length);
        all.setText(on===words.length?tr77("关闭整组","Disable group"):tr77("开启整组","Enable group"));
        const q=search.value.trim().toLowerCase();
        let shown=0;
        buttons.forEach((b,i)=>{
          b.setAttribute("aria-pressed",String(!off.has(words[i])));
          b.hidden=!(words[i]+" "+b.textContent.toLowerCase()).includes(q);
          if(!b.hidden)shown++;
        });
        section.hidden=!shown;
      });
    }
    search.oninput=()=>refresh.forEach(f=>f());
    search.oninput();
  };
}


function networkMarks77(Dec,prefix){
  const cache=new Map();
  return (k,word)=>{
    const id=netKey77(word,k);
    const key=k+"-"+id;
    if(!cache.has(key))cache.set(key,Dec.mark({class:prefix+"vrp77-"+k+" fm77-key-"+id}));
    return cache.get(key);
  };
}
const plainMark77=networkMarks77(Decoration,"");
const paints77 = (kind,g) => syntax.tokens(kind,g,scopes);
function visible77(view, kind, grammar) {
  const ranges = [], doc = view.state.doc;
  let last = 0;
  for (const {from,to} of view.visibleRanges) {
    const end = doc.lineAt(to).number, start=Math.max(last+1,doc.lineAt(from).number);
    const paint=paints77(kind,grammar);
    for(let i=Math.max(last+1,start-24);i<=end;i++){
      last=i;
      const line=doc.line(i);
      if(line.length>16384||i<start&&["vrp","network","cisco"].includes(kind))continue;
      const parts=paint(line.text);
      if(i>=start)for(const [a,b,k] of parts)ranges.push((k>=11?plainMark77(k,line.text.slice(a,b)):marks.get(scopes[k])).range(line.from+a,line.from+b));
    }
  }
  return Decoration.set(ranges);
}
function highlight77(kind,grammar) {
  return ViewPlugin.fromClass(class {
    constructor(view){this.decorations=visible77(view,kind,grammar)}
    update(u){if(u.docChanged||u.viewportChanged)this.decorations=visible77(u.view,kind,grammar)}
  },{decorations:v=>v.decorations});
}
function markdown77(p){
  const modes=new Set(["vrp","cisco","network","securecrt","ios"]);
  if(!Object.hasOwn(syntax.labels,p.s.fence77))p.s.fence77="";
  async function render(kind,source,code){
    const pre=code.parentElement;
    pre.addClass("fm77-code");
    if(!pre.querySelector(".copy-code-button")){
      const button=pre.createEl("button",{cls:"copy-code-button",text:tr77("复制","Copy"),attr:{type:"button"}});
      button.onclick=async e=>{
        e.preventDefault();e.stopPropagation();
        try{
          await pre.ownerDocument.defaultView.navigator.clipboard.writeText(source);
          button.setText(tr77("已复制","Copied"));
          setTimeout(()=>button.setText(tr77("复制","Copy")),1200);
        }catch{new Notice(tr77("复制失败","Copy failed"))}
      };
    }
    if(source.length>180000)return;
    const paint=paints77(kind,kind==="vrp"?await p.ensureGrammar77():null);
    const frag=code.ownerDocument.createDocumentFragment();
    let count=0;
    for(const [i,line] of source.split("\n").entries()){
      if(i)frag.append("\n");
      let pos=0;
      for(const [a,b,k] of paint(line)){
        if(++count>12000)return;
        const span=code.ownerDocument.createElement("span");
        span.className="vrp77-"+k+(k>=11?" fm77-key-"+netKey77(line.slice(a,b),k):"");
        span.textContent=line.slice(a,b);
        frag.append(line.slice(pos,a),span);
        pos=b;
      }
      frag.append(line.slice(pos));
    }
    code.replaceChildren(frag);
  }
  for(const tag of modes)p.registerMarkdownCodeBlockProcessor(tag,(source,el)=>{
    const code=el.createEl("pre").createEl("code");
    code.setText(source);
    return render(syntax.language("auto",tag),source,code);
  });
  p.registerMarkdownPostProcessor(async el=>{
    if(!p.s.fence77)return;
    for(const code of el.querySelectorAll("pre:not(.fm77-code) > code")){
      const pre=code.parentElement;
      if(/(?:^|\s)(?:language|lang)-\S+/.test(pre.className+" "+code.className))continue;
      await render(p.s.fence77,code.textContent,code);
    }
  });
  // Obsidian Markdown editors require the host's own CodeMirror classes.
  const hostModule="@codemirror/view";
  const cm=require(hostModule);
  const liveMark=networkMarks77(cm.Decoration,"fm77-live ");
  const marks=scopes.map((_,i)=>cm.Decoration.mark({class:"fm77-live vrp77-"+i}));
  p.registerEditorExtension(cm.ViewPlugin.fromClass(class {
    constructor(view){
      this.blocks=new Map([[1,null]]);
      this.draw(view);
    }
    update(u){
      if(u.docChanged){
        let first=Infinity;
        u.changes.iterChangedRanges((a,b,c,d)=>{
          const old=u.startState.doc.lineAt(a),next=u.state.doc.lineAt(c);
          if(b>old.to||d>next.to||/^ {0,3}[`~]/.test(old.text)||/^ {0,3}[`~]/.test(next.text))first=Math.min(first,old.number);
        });
        if(first!==Infinity)for(const i of this.blocks.keys())if(i>first)this.blocks.delete(i);
      }
      const changed=this.fallback!==p.s.fence77;
      if(changed)this.blocks=new Map([[1,null]]);
      if(changed||u.docChanged||u.viewportChanged||this.grammar!==p.grammar77)this.draw(u.view);
    }
    draw(view){
      const out=[],doc=view.state.doc;
      this.fallback=p.s.fence77;
      this.grammar=p.grammar77;
      let last=0;
      for(const range of view.visibleRanges){
        const start=Math.max(last+1,doc.lineAt(range.from).number),end=doc.lineAt(range.to).number;
        if(start>end)continue;
        let n=start-(start-1)%128;
        while(n>1&&!this.blocks.has(n))n-=128;
        let block=this.blocks.get(n);
        if(block)block={...block};
        for(;n<=end;n++){
          if(n%128===1)this.blocks.set(n,block?{ch:block.ch,len:block.len,kind:block.kind}:null);
          const l=doc.line(n);
          if(l.length>16384)continue;
          const text=l.text,m=/^ {0,3}(`{3,}|~{3,})\s*([^\s]*)/.exec(text);
          if(m){
            if(!block){
              const tag=m[2].toLowerCase();
              block={ch:m[1][0],len:m[1].length,kind:tag?(modes.has(tag)?syntax.language("auto",tag):null):this.fallback};
              continue;
            }
            if(m[1][0]===block.ch&&m[1].length>=block.len&&text.trim()===m[1]){block=null;continue}
          }
          if(n<start||!block?.kind)continue;
          if(block.kind==="vrp"&&!p.grammar77&&!p.loading77)p.ensureGrammar77().then(()=>{if(view.dom.isConnected)view.dispatch({})});
          if(!block.paint||block.grammar!==p.grammar77){
            block.paint=paints77(block.kind,p.grammar77);
            block.grammar=p.grammar77;
          }
          for(const [a,b,k] of block.paint(text))out.push((k>=11?liveMark(k,text.slice(a,b)):marks[k]).range(l.from+a,l.from+b));
        }
        last=end;
      }
      this.decorations=cm.Decoration.set(out);
    }
  },{decorations:v=>v.decorations}));
}

var SCRATCH_ID="fm77-scratch";
function editorLeaves77(app){
  return [...app.workspace.getLeavesOfType(TEXT_ID),...app.workspace.getLeavesOfType(SCRATCH_ID)];
}
const editor77=Base=>class extends Base{
  constructor(leaf, owner) {
    super(leaf);
    this.owner77 = owner;
    this.contentEl.addClass("fm77-text");
    const bar=this.contentEl.createDiv("fm77-lang");
    if(this.getViewType()===SCRATCH_ID){
      this.saveButton77=bar.createEl("button",{text:tr77("另存为…","Save as…")});
      this.saveButton77.onclick=()=>this.prompt77(false);
    }
    this.lang77=bar.createEl("select",{cls:"dropdown"});
    this.lang77.onchange=()=>{
      if(this.saveButton77){
        this.language77=this.lang77.value;
        this.wrap77();
        this.app.workspace.requestSaveLayout();
        return;
      }
      owner.s.lang77=this.lang77.value;
      for(const l of editorLeaves77(this.app))l.view.wrap77?.();
      owner.saveData(owner.s);
    };
    this.label77=this.contentEl.createSpan({text:tr77("纯文本编辑器","Plain text editor")});
    this.label77.hidden=true;
    this.label77.id="fm77-label-"+crypto.randomUUID();
    this.options77 = new Compartment();
    this.area77 = new EditorView({ parent: this.contentEl, state: this.state77("") });
    this.register(() => this.area77.destroy());
  }
  options() {
    const p = this.owner77;
    const choice=this.language77??p.s.lang77;
    const kind=syntax.language(choice,this.file?.extension);
    const plain=tr77("纯文本","Plain text");
    this.lang77.empty();
    this.lang77.setAttribute("aria-label",tr77("语法高亮","Syntax highlighting"));
    const auto=syntax.language("auto",this.file?.extension);
    for(const [value,text] of Object.entries({auto:tr77("按后缀","Auto")+" · "+(syntax.labels[auto]||plain),plain,...syntax.labels})){
      this.lang77.createEl("option",{text,value});
    }
    this.lang77.value=choice;
    if(kind==="vrp")p.ensureGrammar77();
    return [p.s.wrap77 ? EditorView.lineWrapping : EditorView.editorAttributes.of({class:"fm77-nowrap"}), kind!=="plain" ? highlight77(kind,p.grammar77) : []];
  }
  state77(doc) {
    return EditorState.create({ doc, extensions: [
      this.options77.of(this.options()),
      lineNumbers(),
      history(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      EditorState.readOnly.of(!!this.unsafe77),
      EditorView.editable.of(!this.unsafe77),
      EditorView.contentAttributes.of({ "aria-labelledby": this.label77.id, spellcheck: "false", autocapitalize: "off", autocomplete: "off", autocorrect: "off" }),
      keymap.of([{ key: "Mod-s", run: () => {
        if(this.saveButton77)this.prompt77(false);
        else if (!this.unsafe77) this.save().catch((err) => new Notice(err.message));
        return true;
      } }, ...historyKeymap, ...defaultKeymap, indentWithTab]),
      EditorView.updateListener.of((u) => {
        if (u.docChanged && !this.unsafe77) {
          if(this.saveButton77)this.scheduleBackup77();
          else if (this.owner77.s.autoSave77) this.requestSave();
          else this.dirty = true;
        }
      })
    ] });
  }
  wrap77() {
    this.area77.dispatch({ effects: this.options77.reconfigure(this.options()) });
  }
};
var Scratch77=class extends editor77(ItemView){
  constructor(leaf,owner){
    super(leaf,owner);
    this.id77=crypto.randomUUID();
    this.scope=new (require("obsidian").Scope)(this.app.scope);
    this.scope.register(["Mod"],"s",()=>{this.prompt77(false);return false});
    this.registerDomEvent(this.contentEl.ownerDocument.defaultView,"beforeunload",()=>this.backup77());
  }
  scheduleBackup77(){
    clearTimeout(this.timer77);
    this.timer77=setTimeout(()=>this.backup77(),400);
  }
  get text77(){return this.area77.state.doc.toString()}
  set text77(text){this.area77.setState(this.state77(text))}
  getViewType(){return SCRATCH_ID}
  getDisplayText(){return tr77("临时笔记","Scratch note")}
  getIcon(){return "notebook-pen"}
  getState(){return {draft:this.id77,language:this.language77}}
  async setState(state){
    if(state.draft && state.draft!==this.id77){
      this.id77=state.draft;
      this.language77=state.language;
      this.text77=this.app.loadLocalStorage(SCRATCH_ID+this.id77)||"";
    }
  }
  backup77(){
    clearTimeout(this.timer77);
    this.app.saveLocalStorage(SCRATCH_ID+this.id77,this.text77);
  }
  async onOpen(){
    const leaf=this.leaf,detach=leaf.detach;
    const close=()=>{
      if(this.area77.state.doc.length)this.prompt77(true);
      else detach.call(leaf);
    };
    leaf.detach=close;
    this.register(()=>{if(leaf.detach===close)leaf.detach=detach});
  }
  async onClose(){
    this.backup77();
    // A file can replace this view without going through the tab close button.
    if(this.area77.state.doc.length&&!this.dialog77)this.prompt77(true);
  }
  prompt77(closing){
    if(this.dialog77)return;
    const {app,leaf}=this;
    const modal=this.dialog77=new Modal(app);
    modal.titleEl.setText(closing?tr77("保存临时笔记？","Save scratch note?"):tr77("保存为","Save as"));
    const path=modal.contentEl.createEl("input",{cls:"fm77-save-path",attr:{type:"text",placeholder:tr77("文件名（无后缀时保存为 .md）","File name (.md by default)")}});
    let folder=app.vault.getRoot();
    const label=f=>f.isRoot()?tr77("库根目录","Vault root"):f.path;
    const location=modal.contentEl.createDiv("fm77-location");
    location.createSpan({text:tr77("保存位置","Location")});
    const choose=location.createEl("button",{text:label(folder)});
    choose.onclick=()=>{
      const picker=new (require("obsidian").FuzzySuggestModal)(app);
      const root=app.vault.getRoot();
      const valid=f=>f===root||app.vault.getAbstractFileByPath(f.path)===f;
      let current=valid(folder)?folder:root,rows;
      const refresh=()=>{
        const children=current.children.filter(dir).sort((a,b)=>cmp(a.name,b.name));
        rows=current===root?[root,...children]:[current,current.parent,...children];
        picker.limit=rows.length;
        picker.setPlaceholder(label(current)+tr77(" · 搜索本层文件夹"," · Search this level"));
        picker.inputEl.value="";
      };
      picker.getItems=()=>rows;
      picker.getItemText=f=>f===current?(f===root?label(root):tr77("本目录下","Save here")):
        f===current.parent?tr77("↑ 返回上一级","↑ Parent folder"):f.name;
      // Keep the same prompt open while descending. Only the current row commits.
      picker.selectSuggestion=({item:f})=>{
        if(!valid(f)){
          new Notice(tr77("文件夹已变更，请重新选择","Folder changed. Select again."));
          current=root;
        }else if(f===current){
          folder=f;choose.setText(label(f));picker.close();path.focus();return;
        }else current=f;
        refresh();
        picker.updateSuggestions();
        picker.resultContainerEl.scrollTop=0;
        picker.inputEl.focus();
      };
      refresh();
      picker.open();
    };
    const buttons=modal.contentEl.createDiv("modal-button-container");
    const cancel=buttons.createEl("button",{text:tr77("取消","Cancel")});
    cancel.onclick=()=>modal.close();
    let finished=false;
    const finish=file=>{
      finished=true;
      clearTimeout(this.timer77);
      app.saveLocalStorage(SCRATCH_ID+this.id77,null);
      if(leaf.view===this)this.text77="";
      modal.close();
      if(leaf.view!==this)return;
      if(closing)leaf.detach();
      else leaf.openFile(file,{active:true}).catch(err=>new Notice(err.message));
    };
    if(closing)buttons.createEl("button",{text:tr77("不保存","Discard"),cls:"mod-warning"}).onclick=()=>finish();
    const save=buttons.createEl("button",{text:tr77("保存","Save"),cls:"mod-cta"});
    save.onclick=async()=>{
      let name=path.value.trim();
      if(!name||name.split("/").some(part=>!part||part.startsWith(".")||/[. ]$|[\\:*?"<>|\x00-\x1f]/.test(part)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part)))
        return new Notice(tr77("请输入有效的库内路径","Enter a valid vault path"));
      if(!name.split("/").pop().includes("."))name+=".md";
      if(folder!==app.vault.getRoot()){
        if(app.vault.getAbstractFileByPath(folder.path)!==folder)
          return new Notice(tr77("请重新选择保存位置","Select the folder again"));
        name=folder.path+"/"+name;
      }
      if(app.vault.getAbstractFileByPath(name))return new Notice(tr77("同名文件已存在","File already exists"));
      modal.canDismiss=()=>false;
      for(const b of buttons.children)b.disabled=true;
      try{finish(await app.vault.create(name,this.text77))}
      catch(err){
        modal.canDismiss=()=>true;
        for(const b of buttons.children)b.disabled=false;
        new Notice(err.message);
      }
    };
    path.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();save.click()}};
    modal.onClose=()=>{
      this.dialog77=null;
      if(finished)return;
      if(leaf.view===this)this.area77.focus();
      else if(this.text77){
        const next=app.workspace.getLeaf("tab");
        next.setViewState({type:SCRATCH_ID,active:true}).then(()=>{
          if(next.view instanceof Scratch77){
            next.view.language77=this.language77;
            next.view.text77=this.text77;
            next.view.backup77();
            app.saveLocalStorage(SCRATCH_ID+this.id77,null);
            next.view.area77.focus();
          }
        }).catch(err=>new Notice(err.message));
      }
    };
    modal.open();
    path.focus();
  }
};

var Plain77 = class extends editor77(TextFileView) {
  constructor(leaf,owner){
    super(leaf,owner);
    this.warning77=this.contentEl.createDiv("fm77-warning");
    this.warning77.hidden=true;
  }
  getViewType() {
    return TEXT_ID;
  }
  getIcon() {
    return "file-text";
  }
  getDisplayText() {
    return this.file?.name || tr77("\u7EAF\u6587\u672C", "Plain text");
  }
  updateWarning77(unsafe = this.unsafe77) {
    this.warning77.hidden = !unsafe;
    this.warning77.setText(unsafe ? tr77("\u6587\u4EF6\u53EF\u80FD\u4E3A\u4E8C\u8FDB\u5236\u6216\u975E UTF-8 \u7F16\u7801\uFF0C\u5DF2\u7528\u53EA\u8BFB\u6A21\u5F0F\u6253\u5F00\u3002", "This file may be binary or use a different encoding. Opened as read-only.") : "");
  }
  // Obsidian can strip UTF-8 BOM on read. Check only the current file at write time.
  async writeData(file, text, previous) {
    let bom;
    try {
      const adapter = this.app.vault.adapter;
      const handle = await require("fs").promises.open(adapter.getFullPath(file.path), "r");
      try {
        const head = new Uint8Array(3);
        const { bytesRead } = await handle.read(head, 0, 3, 0);
        bom = bytesRead === 3 && head[0] === 239 && head[1] === 187 && head[2] === 191;
      } finally {
        await handle.close();
      }
    } catch (err) {
      this.lastSavedData = previous;
      this.dirty = true;
      new Notice(tr77("无法检查文件编码，未保存", "Cannot check file encoding. File not saved.") + " · " + file.path, 0);
      throw err;
    }
    return super.writeData(file, bom && !text.startsWith("\uFEFF") ? "\uFEFF" + text : text, previous);
  }
  setViewData(value, clear) {
    this.original77 = value;
    this.initial77 = value.replace(/\r\n?/g, "\n");
    this.eol77 = value.match(/\r\n|\n|\r/)?.[0] || "\n";
    const unsafe = value.includes("\0") || value.includes("\uFFFD");
    this.updateWarning77(unsafe);
    if (clear || unsafe !== this.unsafe77 || this.area77.state.doc.toString() !== this.initial77) {
      this.unsafe77 = unsafe;
      this.area77.setState(this.state77(this.initial77));
      this.area77.scrollDOM.scrollTop = 0;
    }
  }
  getViewData() {
    const text = this.area77.state.doc.toString();
    if (this.unsafe77 || text === this.initial77) return this.original77 ?? "";
    return this.eol77 === "\n" ? text : text.replace(/\n/g, this.eol77);
  }
  clear() {
    this.setViewData("", true);
  }
};
var isDrawing = (f) => /\.excalidraw(?:\.md)?$/i.test(f.name);
var fileType = (f) => isDrawing(f) ? "excalidraw" : f.extension.toLowerCase();
var visibleName = (f, suffix) => suffix ? f.name.replace(/(\.excalidraw)\.md$/i, "$1") : /\.excalidraw\.md$/i.test(f.name) ? f.basename.replace(/\.excalidraw$/i, "") : f.basename;
async function launch77(app, file, relative) {
  if (file.path !== relative || app.vault.getAbstractFileByPath(relative) !== file) {
    new Notice(tr77("\u6587\u4EF6\u5DF2\u66F4\u6539\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9", "The file changed. Select it again."));
    return false;
  }
  try {
    const absolute = app.vault.adapter.getFullPath(relative);
    const error = await require("electron").shell.openPath(absolute);
    if (error) throw Error(error);
    return true;
  } catch {
    new Notice(tr77("\u65E0\u6CD5\u6253\u5F00\u300C", "Could not open \u201C") + file.name + tr77("\u300D\uFF0C\u8BF7\u68C0\u67E5\u7CFB\u7EDF\u9ED8\u8BA4\u5E94\u7528\u548C\u6587\u4EF6\u6743\u9650\u3002", "\u201D. Check the default app and file permissions."));
    return false;
  }
}
async function applicationInfo77(path) {
  if (Platform.isMacOS) {
    return new Promise((resolve) => require("child_process").execFile("/usr/bin/osascript", ["-l", "JavaScript", "-e", "ObjC.import('AppKit');\nfunction run(argv){\n const ws=$.NSWorkspace.sharedWorkspace;\n const url=ws.URLForApplicationToOpenURL($.NSURL.fileURLWithPath(argv[0]));\n if(!url.path)return '{}';\n const info={name:ObjC.unwrap($.NSFileManager.defaultManager.displayNameAtPath(url.path)).replace(/\\.app$/i,'')};\n try{\n  const icon=ws.iconForFile(url.path);\n  const thumb=$.NSImage.alloc.initWithSize($.NSMakeSize(64,64)); thumb.lockFocus; icon.drawInRect($.NSMakeRect(0,0,64,64)); thumb.unlockFocus;\n  const png=$.NSBitmapImageRep.imageRepWithData(thumb.TIFFRepresentation).representationUsingTypeProperties(4,$.NSDictionary.dictionary);\n  info.png=ObjC.unwrap(png.base64EncodedStringWithOptions(0));\n }catch(e){}\n return JSON.stringify(info);\n}\n", path], { timeout: 2600, maxBuffer: 512 * 1024 }, (err, out) => {
      try {
        resolve(err ? {} : JSON.parse(out));
      } catch {
        resolve({});
      }
    }));
  }
  let info = {};
  const sysRoot = process.env?.SystemRoot || process.env?.SYSTEMROOT;
  if (process.platform === "win32" && sysRoot) {
    const nodePath = require("path");
    const ps = nodePath.join(sysRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    info = await new Promise((resolve) => require("child_process").execFile(ps, ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", `$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$ext = [Environment]::GetEnvironmentVariable('FM77_FILE_EXT')
if ($ext -notmatch '^\\.[^\\\\/\\x00-\\x1f]+$') { exit 1 }
$choice = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey("Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\FileExts\\$ext\\UserChoice")
if ($choice) { $id = $choice.GetValue('ProgId') }
$root = [Microsoft.Win32.Registry]::ClassesRoot
if (!$id) {
  $type = $root.OpenSubKey($ext)
  if (!$type) { exit 1 }
  $id = $type.GetValue('')
}
if (!$id) { exit 1 }
$appKey = $root.OpenSubKey("$id\\Application")
if ($appKey) { $aumid = $appKey.GetValue("AppUserModelID") }
if ($aumid -and $id -like "AppX*") {
  # Packaged apps can register DelegateExecute without an executable command.
  $result = @{}
  $label = $appKey.GetValue("ApplicationName")
  if ($label -and !$label.StartsWith("@")) { $result.name = $label }
} else {
  $open = $root.OpenSubKey("$id\\shell\\open\\command")
  if (!$open) { exit 1 }
  $command = $open.GetValue('')
  if ($command -notmatch '^\\s*"?([a-zA-Z]:\\\\[^"]+?\\.exe)(?:"|\\s|$)') { exit 1 }
  $exe = $Matches[1]
  if (![IO.File]::Exists($exe)) { exit 1 }
  $label = [Diagnostics.FileVersionInfo]::GetVersionInfo($exe).ProductName
  if (!$label) { $label = [IO.Path]::GetFileNameWithoutExtension($exe) }
  $result = @{name=$label;exe=$exe}
}
# Ask the local shell for a large executable icon, without starting the associated app.
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $storage = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
  $thumbType = [Windows.Storage.FileProperties.StorageItemThumbnail,Windows.Storage,ContentType=WindowsRuntime]
  $mode = [Windows.Storage.FileProperties.ThumbnailMode,Windows.Storage,ContentType=WindowsRuntime]::SingleItem
  $asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  } | Select-Object -First 1
  function Read-IconTask($op, $type) {
    $task=$asTask.MakeGenericMethod($type).Invoke($null,@($op))
    if (!$task.Wait(650)) { throw 'timeout' }
    return $task.GetAwaiter().GetResult()
  }
  if ($result.exe) {
    $file=Read-IconTask ($storage::GetFileFromPathAsync($exe)) $storage
    $thumb=Read-IconTask ($file.GetThumbnailAsync($mode,128)) $thumbType
  } else {
    $display=[Windows.ApplicationModel.AppInfo,Windows.ApplicationModel,ContentType=WindowsRuntime]::GetFromAppUserModelId($aumid).DisplayInfo
    if ($display.DisplayName) { $result.name=$display.DisplayName }
    $logo=$display.GetLogo([Windows.Foundation.Size]::new(128,128))
    $streamType=[Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]
    $thumb=Read-IconTask ($logo.OpenReadAsync()) $streamType
  }
  if ($thumb -and $thumb.Size -gt 0 -and $thumb.Size -le 524288) {
    $stream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($thumb)
    Add-Type -AssemblyName System.Drawing
    $bitmap=[System.Drawing.Image]::FromStream($stream)
    if ($bitmap.Width -ge 16 -and $bitmap.Height -ge 16 -and $bitmap.Width -le 512 -and $bitmap.Height -le 512) {
      # Some legacy shell thumbnails contain a tiny icon inside a large frame.
      # Ignore the outside edge and sample the band around the center.
      if ($result.exe -and $bitmap.Width -ge 96) {
        $filled = $false
        for ($i=2; $i -le 14 -and !$filled; $i++) {
          foreach ($j in 3,4,12,13) {
            if ($bitmap.GetPixel([int]($i*$bitmap.Width/16),[int]($j*$bitmap.Height/16)).A -gt 32 -or
                $bitmap.GetPixel([int]($j*$bitmap.Width/16),[int]($i*$bitmap.Height/16)).A -gt 32) { $filled=$true; break }
          }
        }
        if (!$filled) { throw "Use the native shell icon" }
      }
      $buf=[System.IO.MemoryStream]::new()
      $bitmap.Save($buf,[System.Drawing.Imaging.ImageFormat]::Png)
      if ($buf.Length -le 262144) { $result.png=[Convert]::ToBase64String($buf.ToArray()) }
    }
  }
} catch {} finally {
  foreach ($resource in @($buf,$bitmap,$stream,$thumb)) {
    if ($resource -is [IDisposable]) { $resource.Dispose() }
  }
}
$result | ConvertTo-Json -Compress
`], {
      env: { ...process.env, FM77_FILE_EXT: nodePath.extname(path) },
      windowsHide: true,
      timeout: 3e3,
      maxBuffer: 524288
    }, (err, out) => {
      try {
        resolve(err ? {} : JSON.parse(out));
      } catch {
        resolve({});
      }
    }));
  }
  try {
    if (process.platform === "win32" && info.png && !info.exe) {
      // Store logos may reserve most of a square tile for transparent padding.
      const logo = require("electron").nativeImage.createFromBuffer(Buffer.from(info.png, "base64"));
      const { width, height } = logo.getSize();
      if (width === height && width > 32 && width <= 512) {
        const bgra = logo.toBitmap();
        let inset = Math.floor(width / 2);
        for (let y = 0; y < height && inset; y++) {
          for (let x = 0; x < width; x++) {
            if (bgra[(y * width + x) * 4 + 3] > 8)
              inset = Math.min(inset, x, y, width - 1 - x, height - 1 - y);
          }
        }
        if (inset > width / 6 && width - 2 * inset >= 16) {
          const pad = inset - Math.ceil((width - 2 * inset) / 16);
          const side = width - 2 * pad;
          info.png = logo.crop({ x: pad, y: pad, width: side, height: side }).toPNG().toString("base64");
        }
      }
    }
    if (info.png || (process.platform === "win32" && !info.name)) return info;
    const image = await require("electron").remote?.app?.getFileIcon(info.exe || path, { size: "large" });
    if (image) info.png = image.toPNG().toString("base64");
  } catch {
  }
  return info;
}
function confirmExternal77(owner, file) {
  const app = owner.app, relative = file.path;
  const modal = new Modal(app);
  modal.modalEl.addClass("fm77-open");
  const box = modal.contentEl;
  const icon = box.createDiv("fm77-appicon");
  // Keep the icon slot at its final size while the system resolves the handler.
  const current = () => box.isConnected && file.path === relative && !owner.nativeDisposed77;
  const fallback = () => {
    if (!current()) return;
    icon.addClass("fm77-app-fallback");
    setIcon(icon, "layout-grid");
  };
  const title = box.createEl("h2", { text: tr77("\u7528\u7CFB\u7EDF\u9ED8\u8BA4\u5E94\u7528\u6253\u5F00\uFF1F", "Open with the default app?") });
  box.createDiv({ cls: "fm77-doc", text: file.name, attr: { title: relative } });
  box.createDiv({ cls: "fm77-hint", text: tr77("\u6587\u4EF6\u5C06\u5728 Obsidian \u5916\u6253\u5F00\u3002\u8BF7\u786E\u8BA4\u4F60\u4FE1\u4EFB\u6587\u4EF6\u6765\u6E90\u3002", "This file will open outside Obsidian. Only open files you trust.") });
  const buttons = box.createDiv("fm77-open-actions");
  const cancel = buttons.createEl("button", { text: tr77("\u53D6\u6D88", "Cancel") });
  const open = buttons.createEl("button", { text: tr77("\u6253\u5F00", "Open"), cls: "mod-cta" });
  cancel.onclick = () => modal.close();
  open.onclick = async () => {
    if (open.disabled) return;
    open.disabled = true;
    if (await launch77(app, file, relative)) modal.close();
    else open.disabled = false;
  };
  // Scope navigation to this modal. Holding an arrow must not launch an app.
  modal.containerEl.addEventListener("keydown", (event) => {
    if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const key = event.key;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    if (key === "ArrowLeft") cancel.focus();
    else if (key === "ArrowRight") open.focus();
    else if (key === "ArrowDown") modal.close();
    else if (box.ownerDocument.activeElement === open) open.click();
    else cancel.click();
  }, true);
  modal.open();
  cancel.focus();
  owner.application77(file, true).then(({ name, png }) => {
    if (!current()) return;
    if (name) title.setText(tr77("\u7528 ", "Open with ") + name + tr77(" \u6253\u5F00\uFF1F", "?"));
    if (!name || !png) return fallback();
    const img = icon.ownerDocument.createElement("img");
    img.alt = "";
    img.onerror = fallback;
    img.onload = () => {
      if (!current()) return;
      const scale = icon.ownerDocument.defaultView?.devicePixelRatio || 1;
      const pixels = Math.min(img.naturalWidth, img.naturalHeight);
      const size = Platform.isWin ? Math.min(64, Math.max(48, Math.floor(pixels / scale))) : Math.min(64, Math.floor(pixels / scale));
      if (size < 16) return fallback();
      if (size < 48) icon.addClass("fm77-app-small");
      img.style.width = img.style.height = size+"px";
      if (Platform.isWin && pixels <= 48 && scale >= 2) img.style.imageRendering = "pixelated";
      icon.replaceChildren(img);
    };
    img.src = "data:image/png;base64," + png;
  }).catch(fallback);
}
var iconKey = (f) => dir(f) ? "folder" : "ext:" + fileType(f);
var iconLabel = (f) => dir(f) ? tr77("\u5168\u90E8\u4E8C\u7EA7\u53CA\u4EE5\u4E0B\u6587\u4EF6\u5939", "All nested folders") : f.extension ? tr77("\u6240\u6709 .", "All .") + fileType(f) + tr77(" \u6587\u4EF6", " files") : tr77("\u5168\u90E8\u65E0\u540E\u7F00\u6587\u4EF6", "All files without an extension");
var defaults = { focusMode77:false,focusIcons77:false,tableBold77:true,fence77:"", tables77:false,tablePlain77:false,tableInert77:false,scratch77:false, focusShortcut77:true, lang77:'auto', desktopPrompt77:true, tabIcons77: true, locale77: "zh", external77: true, typeIcons: {}, textEnabled: true, autoSave77: true, wrap77: true, textExt: "txt json jsonl xml xsd yaml yml log conf cfg ini vrp py c h cpp hpp java js ts sh cisco ios network", mode: "custom", customMap: {}, single: true, colors: {}, order: [], width: 40, height: 34, icons: true, suffix: true, marks: true, lines: true, code: true, macMin: true, winMin: false };
var cmp = new Intl.Collator("zh-CN", { numeric: true, sensitivity: "base" }).compare;
var dir = (f) => f instanceof TFolder;
function compare(a, b) {
  const grouping = Number(dir(a)) - Number(dir(b));
  if (grouping) return grouping;
  if (!dir(a)) {
    const n = cmp(fileType(a), fileType(b));
    if (n) return n;
  }
  return cmp(a.name, b.name) || cmp(a.path, b.path);
}
function action(host, icon, label, fn) {
  const el = host.createDiv({ cls: "clickable-icon", attr: { "aria-label": label, role: "button", tabindex: "0" } });
  setIcon(el, icon);
  el.onclick = fn;
  el.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      el.click();
    }
  };
  return el;
}
var Manager = class extends Plugin {
  ensureGrammar77(){
    return this.loading77 ||= grammar77().then(g=>{
      this.grammar77=g;
      for(const l of editorLeaves77(this.app))l.view.wrap77?.();
      return g;
    }).catch(err=>{console.error(err);new Notice(tr77("VRP 高亮加载失败","VRP highlighting unavailable"));return null});
  }
  syncExtension77(file,old){
    const type=this.asText(file)?TEXT_ID:file.extension.toLowerCase()==="md"?"markdown":null;
    if(!type)return;
    this.app.workspace.iterateAllLeaves(leaf=>{
      if(leaf.view.file!==file&&!leaf.isDeferred)return;
      const state=leaf.getViewState();
      if(leaf.view.file!==file && !(leaf.isDeferred && [old,file.path].includes(state.state?.file)))return;
      if(state.type===type){leaf.view.wrap77?.();return}
      if(!["markdown",TEXT_ID].includes(state.type))return;
      leaf.setViewState({type,state:{file:file.path},pinned:state.pinned,active:false})
        .catch(err=>new Notice(err.message));
    });
  }
  setupSwitcher77(){
    // Obsidian's keymap can confirm before a window keydown listener runs.
    const proto=this.app.internalPlugins?.getEnabledPluginById?.("switcher")?.QuickSwitcherModal?.prototype;
    const original=proto?.onChooseSuggestion;
    if(!original)return;
    let enabled=true;
    function choose(hit,e){
      if(enabled&&!e?.ctrlKey&&!e?.metaKey&&!e?.altKey&&!e?.shiftKey)
        e=new KeyboardEvent("keydown",Platform.isMacOS?{metaKey:true}:{ctrlKey:true});
      return original.call(this,hit,e);
    }
    proto.onChooseSuggestion=choose;
    this.register(()=>{enabled=false;if(proto.onChooseSuggestion===choose)proto.onChooseSuggestion=original});
  }
  setupScratch77(){
    const w=this.app.workspace,command=this.app.commands.findCommand?.("workspace:new-tab");
    let enabled=true;
    const convert=leaf=>{
      if(enabled&&this.s.scratch77&&leaf?.getRoot()===w.rootSplit&&leaf.view.getViewType()==="empty")
        leaf.setViewState({type:SCRATCH_ID,active:true}).then(()=>leaf.view.area77?.focus()).catch(err=>new Notice(err.message));
    };
    const create=command?.checkCallback;
    if(create){
      const run=checking=>{
        const before=w.activeLeaf,result=create.call(command,checking);
        if(!checking&&result&&w.activeLeaf!==before)convert(w.activeLeaf);
        return result;
      };
      command.checkCallback=run;
      this.register(()=>{enabled=false;if(command.checkCallback===run)command.checkCallback=create});
    }
    // The + button creates its own leaf synchronously, without running the command.
    this.registerDomEvent(window,"click",e=>{
      if(this.s.scratch77&&e.target.closest?.(".workspace-tab-header-new-tab .clickable-icon"))convert(w.activeLeaf);
    });
  }
  setupNavigation77(){
    const w=this.app.workspace;
    const plainClick=e=>e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey;
    // The header is a contenteditable rename field. A focus/blur cycle can
    // rename plain text files before a click reaches the explorer.
    const resolve=e=>{
      if(!plainClick(e))return;
      const target=e.target.closest?.(".view-header-breadcrumb, .view-header-title");
      const header=target?.closest(".view-header");
      if(!header)return;
      let file;
      w.iterateAllLeaves(l=>{
        if(l.view.file&&l.view.containerEl.contains(header))file=l.view.file;
      });
      if(!file)return;
      if(target.matches(".view-header-title")){
        if(target.ownerDocument.activeElement===target)return;
        return {file,target};
      }
      const parents=[];
      for(let f=file.parent;f&&!f.isRoot();f=f.parent)parents.unshift(f);
      const crumbs=[...header.querySelectorAll(".view-header-breadcrumb")];
      const folder=parents[parents.length-crumbs.length+crumbs.indexOf(target)];
      if(folder&&folder.name===target.textContent.trim())return {file,folder,target};
    };
    const preventRename=e=>{
      if(!e.target.closest?.(".view-header-title"))return;
      if(!resolve(e))return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    this.registerDomEvent(window,"pointerdown",preventRename,true);
    this.registerDomEvent(window,"mousedown",preventRename,true);
    this.registerDomEvent(window,"click",async e=>{
      const hit=resolve(e);
      if(!hit)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.detail>1)return;
      const {file,folder}=hit;
      try{
        const visible=w.getLeavesOfType(ID).find(l=>l.view.list?.isShown());
        const view=visible?.view||await this.openView();
        if(folder)return view.jump77(folder);
        view.chosen.clear();
        view.locate(file);
        view.highlight(file);
        const row=[...view.contentEl.querySelectorAll(".fm77-file.is-active")].find(r=>r.entry===file);
        if(row){
          row.scrollIntoView({block:"center"});
          row.focus({preventScroll:true});
          if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            row.animate([{outline:"2px solid var(--interactive-accent)"},{outline:"2px solid transparent"}],{duration:800});
        }
      }catch(err){new Notice(err.message)}
    },true);
  }
  remember77(batch){
    if(!batch.length)return;
    this.undoStack77.push(batch);
    const total=()=>this.undoStack77.reduce((sum,group)=>sum+group.reduce((n,o)=>n+(o.bytes?.byteLength||0),0),0);
    while(total()>16*1024*1024)this.undoStack77.shift();
    if(this.undoStack77.length>30)this.undoStack77.shift();
  }
  async undo77(){
    if(this.busy77)return;
    const batch=this.undoStack77.at(-1);
    if(!batch)return new Notice(tr77("暂无可撤销的文件操作","No file operation to undo"));
    if(batch[0].systemOnly){
      this.undoStack77.pop();
      return new Notice(tr77("请从系统回收站还原该项目","Restore this item from system trash"));
    }
    const {vault,fileManager}=this.app,a=vault.adapter;
    this.busy77=true;
    try{
      while(batch.length){
        const op=batch.at(-1);
        if(op.restore){
          await op.restore();
        }else{
          if(vault.getAbstractFileByPath(op.to)||await a.exists(op.to))throw Error(tr77("已存在同名项目，未覆盖：","Name already in use: ")+op.to);
          if(op.bytes){
            await vault.createBinary(op.to,op.bytes,{mtime:op.mtime,ctime:op.ctime});
          }else{
            if(vault.getAbstractFileByPath(op.from)!==op.f)throw Error(tr77("文件已变更","File changed"));
            await fileManager.renameFile(op.f,op.to);
          }
        }
        batch.pop();
      }
      this.undoStack77.pop();
      new Notice(tr77("已撤销文件操作","File operation undone"));
    }catch(err){new Notice(err.message)}finally{this.busy77=false}
  }
  async cleanAttachmentFolders77(items,extra,batch){
    const {vault}=this.app,a=vault.adapter,fs=require("fs").promises;
    const path=require("path"),parent=p=>path.posix.dirname(p);
    const key=p=>p.normalize().toLowerCase();
    const protectedDirs=new Set(items.map(x=>key(parent(x.path))));
    const direct=new Set(extra.map(x=>parent(x.path)));
    const removed=new Set();
    let root;
    try{root=await fs.realpath(a.getFullPath(""))}catch{return}
    // Children first when several attachments share or nest their directories.
    for(const start of [...direct].sort((a,b)=>b.length-a.length)){
      let dir=start;
      for(let depth=0;depth<2;depth++,dir=parent(dir)){
        if(!dir||protectedDirs.has(key(dir))||dir.split("/").some(part=>!part||part.startsWith(".")))break;
        if(removed.has(dir))continue;
        try{
          const full=a.getFullPath(dir);
          // Skip symbolic links and redirected folders. rmdir never removes contents.
          if((await fs.realpath(full)).normalize()!==path.join(root,dir).normalize())break;
          await fs.rmdir(full);
          removed.add(dir);
          const saved=dir;
          if(batch)batch.push({restore:async()=>{
            if(!await a.exists(saved))await vault.createFolder(saved);
          }});
        }catch(err){
          if(!["ENOENT","ENOTEMPTY","EEXIST"].includes(err.code))console.warn("77",err);
          break;
        }
      }
    }
  }
  async trash77(items,extra=[]){
    if(this.busy77)return;
    const {vault}=this.app,a=vault.adapter,batch=[];
    const targets=extra.length?items.concat(extra):items;
    this.busy77=true;
    try{
      const fail=tr77("系统回收站不可用，已停止删除","System trash unavailable. Deletion stopped.");
      if(typeof a.trashSystem!=="function")throw Error(fail);
      // Never fall back to permanent deletion or vault-local trash.
      const snapshot=targets.every(({f})=>!dir(f))&&targets.reduce((n,{f})=>n+f.stat.size,0)<=16*1024*1024;
      for(const {f,path} of targets){
        const check=()=>{
          if(!f||f===vault.getRoot()||!path||path.startsWith(".")||path!==f.path||vault.getAbstractFileByPath(path)!==f)
            throw Error(tr77("目标已变化，请重新选择","Selection changed"));
        };
        check();
        const stat=f.stat&&{...f.stat};
        const bytes=snapshot?await vault.readBinary(f):null;
        check();
        if(snapshot&&(f.stat.mtime!==stat.mtime||bytes.byteLength!==stat.size))throw Error(tr77("文件已改变，请重试","File changed. Retry."));
        if(!await a.trashSystem(path))throw Error(fail);
        if(bytes)batch.push({bytes,to:path,mtime:stat.mtime,ctime:stat.ctime});
        else if(!batch.length)batch.push({systemOnly:true});
      }
      if(extra.length&&a.getFullPath)await this.cleanAttachmentFolders77(items,extra,snapshot?batch:null);
    }finally{
      this.remember77(batch);
      this.busy77=false;
    }
  }

  syncTables77(){
    if(this.tables77){
      this.removeChild(this.tables77);
      this.tables77=null;
    }
    if(!this.s.tables77)return;
    const plugins=this.app.plugins;
    if(plugins.enabledPlugins?.has("table-cell-copy")||plugins.getPlugin("table-cell-copy")){
      this.s.tables77=false;
      new Notice(tr77("请先关闭独立的「表格优化」插件","Disable the standalone table plugin first"));
      return;
    }
    this.tables77=require("./tables").start(this,tr77);
  }
  async onload() {
    const stored = await this.loadData();
    this.s = { ...defaults, ...stored, typeIcons: { ...stored?.typeIcons } };
    if(typeof stored?.tableBold77!=="boolean")this.s.tableBold77=stored?.tableLight77!==true;
    for(const key of ["tableLight77","emptyPane77","typed","filesFirst","showFiles","follow"])delete this.s[key];
    if(this.s.tableWidths77==null&&this.app.plugins.manifests?.["table-cell-copy"]){
      await require("./tables").importWidths(this);
    }
    if(typeof stored?.focusShortcut77!=="boolean")this.s.focusShortcut77=stored?.focusKey77!=="off";
    delete this.s.focusKey77;
    this.s.netOff77=Array.isArray(stored?.netOff77)?stored.netOff77.filter(w=>netKeys77.has(w)):[];
    netStyle77(this);
    if(stored?.vrp77===false)this.s.lang77="plain";
    // Keep the existing consent for direct moves when combining the two switches.
    delete this.s.transferNotice77;
    delete this.s.vrp77;
    delete this.s.sticky77;
    delete this.s.replace77;
    delete this.s.window77;
    english77 = this.s.locale77 === "en";
    if(!["auto","plain",...Object.keys(syntax.labels)].includes(this.s.lang77))this.s.lang77="auto";
    if (typeof this.s.textExt !== "string") this.s.textExt = defaults.textExt;
    if (this.s.mode !== "books" && this.s.mode !== "custom") this.s.mode = defaults.mode;
    for (const [key, lo, hi] of [["width", 22, 65], ["height", 26, 46]]) {
      const value = this.s[key];
      this.s[key] = Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : defaults[key];
    }
    this.nativeCache77 = /* @__PURE__ */ new Map();
    this.nativeQueue77 = [];
    this.nativeCount77 = 0;
    this.register(() => {
      this.nativeDisposed77 = true;
      for (const job of this.nativeQueue77.splice(0)) job.resolve({});
      this.nativeCache77.clear();
    });
    if(!stored?.lang77&&["txt json jsonl xml xsd yaml yml log conf cfg ini vrp py","txt json jsonl xml xsd yaml yml log conf cfg ini","txt json jsonl xml xsd yaml yml log conf cfg ini vrp"].includes(stored?.textExt))this.s.textExt=defaults.textExt;
    this.undoStack77=[];
    markdown77(this);
    const { vault } = this.app;
    this.s.colors = { ...this.s.colors };
    this.s.customMap = { ...this.s.customMap };
    delete this.s.books;
    this.svgCache = /* @__PURE__ */ new Map();
    this.iconDir = (this.manifest.dir || vault.configDir + "/plugins/" + this.manifest.id) + "/icons";
    let refresh;
    this.registerEvent(vault.on("raw", (path) => {
      if (typeof path !== "string" || !path.startsWith(this.iconDir + "/")) return;
      this.svgCache.delete(path.slice(this.iconDir.length + 1));
      clearTimeout(refresh);
      refresh = setTimeout(() => {
        this.refreshTabs77?.(); for (const l of this.app.workspace.getLeavesOfType(ID)) l.view.render77?.();
      }, 300);
    }));
    this.register(() => clearTimeout(refresh));
    this.s.order = Array.isArray(this.s.order) ? [...new Set(this.s.order)] : [];
    delete this.s.inheritIcons;
    delete this.s.rootFiles;
    this.s.sort77 = { ...stored?.sort77 };
    this.s.manual77 = { ...stored?.manual77 };
    const migrate77 = (from,to) => {
      let dirty=false;
      const old="/"+from, next=to?"/"+to:"";
      const i=old.lastIndexOf("/"),parent=old.slice(0,i),names=this.s.manual77[parent];
      if(Array.isArray(names)&&names.includes(old.slice(i+1))){
        const same=next && next.slice(0,next.lastIndexOf("/"))===parent;
        this.s.manual77[parent]=names.flatMap(n=>n!==old.slice(i+1)?[n]:same?[next.slice(i+1)]:[]);
        dirty=true;
      }
      for(const map of [this.s.sort77,this.s.manual77])for(const k of Object.keys(map)){
        if(k!==old&&!k.startsWith(old+"/"))continue;
        if(next && next!==old)map[next+k.slice(old.length)]=map[k];
        if(next!==old)delete map[k];
        dirty=true;
      }
      if(dirty)this.saveData(this.s);
    };
    const transfer = (from, to) => {
      const key = "/" + from;
      const idx = this.s.order.indexOf(from);
      if (idx >= 0) this.s.order.splice(idx, 1, ...to && !to.includes("/") ? [to] : []);
      const mapped = Object.hasOwn(this.s.customMap, key);
      if (mapped) {
        if (to) this.s.customMap["/" + to] = this.s.customMap[key];
        delete this.s.customMap[key];
      }
      if (!Object.hasOwn(this.s.colors, key)) {
        if (idx >= 0 || mapped) this.saveData(this.s);
        return;
      }
      if (to) this.s.colors["/" + to] = this.s.colors[key];
      delete this.s.colors[key];
      this.saveData(this.s);
    };
    this.registerEvent(vault.on("rename", (f, old) => {
      migrate77(old,f.path);
      if (dir(f)) transfer(old, f.path);
      else if (old.split("/").pop().split(".").pop() !== f.extension)
        this.syncExtension77(f,old);
    }));
    this.registerEvent(vault.on("delete", (f) => {
      if (this.clip77?.files.includes(f)) {
        this.clip77=null;
        this.markCuts77();
      }
      migrate77(f.path);
      if (dir(f)) transfer(f.path);
    }));
    await this.readIcons();
    this.labels77 = [];
    this.command77("undo-file","撤销文件操作","Undo file operation",{callback:()=>this.undo77()});
    this.command77("refresh-icons", "\u91CD\u65B0\u8BFB\u53D6\u56FE\u6807\u5E93", "Reload icon library", { callback: async () => {
      this.nativeCache77.clear();
      await this.readIcons();
      new Notice(this.iconStatus);
    } });
    this.registerView(SCRATCH_ID,leaf=>new Scratch77(leaf,this));
    this.registerView(TEXT_ID, (leaf) => new Plain77(leaf, this));
    if (this.s.textEnabled) for (const ext of parseExtensions(this.s.textExt).extensions) {
      try {
        this.registerExtensions([ext], TEXT_ID);
      } catch (e) {
        console.warn(tr77("77 \u5DF2\u8DF3\u8FC7\u5DF2\u5173\u8054\u540E\u7F00", "Skipped a registered extension"), ext, e);
      }
    }
    this.registerView(ID, (leaf) => new Explorer(leaf, this));
    this.addRibbonIcon("folders", NAME, () => this.openView());
    this.addSettingTab(new Preferences(this.app, this));
    this.command77("open", "\u6253\u5F00\u6587\u4EF6\u7BA1\u7406\u5668", "Open file manager", { callback: () => this.openView() });
    this.command77("locate", "\u5B9A\u4F4D\u5F53\u524D\u6587\u4EF6", "Reveal current file", { callback: async () => {
      const f = this.app.workspace.getActiveFile();
      const view = await this.openView();
      if (f) view.locate(f);
    } });
    this.command77("preferences", "\u6253\u5F00\u8BBE\u7F6E", "Open settings", { callback: () => this.preferences() });
    this.command77("close-vault-window", "\u771F\u6B63\u5173\u95ED\u5F53\u524D\u5E93\u7A97\u53E3", "Close vault window without minimizing", { callback: () => {
      const old = this.app.plugins.getPlugin("local-red-minimize");
      if (Platform.isMacOS && old) return this.app.commands.executeCommandById("local-red-minimize:close-vault-window");
      if (this.closeNow) this.closeNow();
      else new Notice(tr77("\u7A97\u53E3\u63A5\u53E3\u4E0D\u53EF\u7528\uFF0C\u8BF7\u6B63\u5E38\u9000\u51FA\u5E94\u7528", "Window controls are unavailable. Quit the app normally."));
    } });
    this.command77("search", "\u641C\u7D22\u5F53\u524D\u76EE\u5F55", "Search current folder", { callback: async () => {
      (await this.openView()).searchBox(true);
    } });
    this.command77("flatten", "\u5207\u6362\u9012\u5F52\u6587\u4EF6\u5217\u8868", "Toggle recursive file list", { callback: async () => {
      const v = await this.openView();
      v.showSecond77?.();
      v.flat = !v.flat;
      v.searchBox(false);
    } });
    this.initWidth77();
    this.setupWindow();
    this.setupTabs77();
    this.setupNavigation77();
    require("./focus").setup(this,tr77);
    this.command77("reset-column-widths","重置所有表格列宽","Reset all table column widths",{
      checkCallback:checking=>{
        if(!this.tables77)return false;
        if(!checking)this.tables77.reset();
        return true;
      }
    });
    this.app.workspace.onLayoutReady(async () => {
      this.syncTables77();
      this.setupSwitcher77();
      this.setupScratch77();
      this.warmIcons77();
      if (!stored && this.app.plugins.getPlugin(this.manifest.id)) {
        await this.openView();
        await this.saveData(this.s);
      }
    });
  }
  command77(id, zh, en, options) {
    const command = { ...options, id, name: tr77(zh, en) };
    const initial = command.name;
    const registered = this.addCommand(command);
    const target = registered && typeof registered === "object" ? registered : command;
    const prefix = target.name?.endsWith(initial) ? target.name.slice(0, -initial.length) : "";
    this.labels77.push(() => {
      target.name = prefix + tr77(zh, en);
    });
  }
  async readIcons() {
    this.svgCache.clear();
    this.library = makeLibrary();
    this.iconStatus = tr77("内置图标库已刷新", "Built-in icons refreshed");
    this.refreshTabs77?.(); for (const l of this.app.workspace.getLeavesOfType(ID)) l.view.render77?.();
  }
  asText(f) {
    const ext = f.extension.toLowerCase();
    return this.s.textEnabled && !protectedExt.has(ext) && parseExtensions(this.s.textExt).extensions.includes(ext);
  }
  initWidth77() {
    const base = this.app.vault.adapter.getBasePath?.() || this.app.appId;
    this.widthKey77 = base && "zhuzhu:left-px:" + base;
    try {
      const px = Number(this.widthKey77 && localStorage.getItem(this.widthKey77));
      if (Number.isFinite(px) && px >= 88 && px <= 2000) this.leftPx77 = px;
    } catch {}
  }
  setWidth77(px, persist = true) {
    if (!Number.isFinite(px)) return;
    this.leftPx77 = Math.min(2000, Math.max(88, Math.round(px)));
    for (const {view} of this.app.workspace.getLeavesOfType(ID))
      view.contentEl?.style.setProperty("--fm77-w", this.leftPx77+"px");
    if (persist && this.widthKey77) {
      try { localStorage.setItem(this.widthKey77, String(this.leftPx77)); } catch {}
    }
  }
  defaultWidth77() {
    const pane = this.app.workspace.getLeavesOfType(ID).find(l=>l.view.contentEl?.clientWidth);
    this.setWidth77((pane?.view.contentEl.clientWidth || 400) * 0.4);
  }
  get silentKey77() {
    const base = this.app.vault.adapter.getBasePath?.() || this.app.appId;
    return base ? "zhuzhu:no-external-confirm:" + base : null;
  }
  get silent77() {
    try {
      return !!this.silentKey77 && localStorage.getItem(this.silentKey77) === "1";
    } catch {
      return false;
    }
  }
  setSilent77(enabled) {
    try {
      const key = this.silentKey77;
      if (!key) throw Error();
      if (enabled) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    } catch {
      new Notice(tr77("\u65E0\u6CD5\u4FDD\u5B58\u672C\u673A\u7684\u5916\u90E8\u6253\u5F00\u504F\u597D", "Could not save the preference on this device."));
    }
  }
  externalOpen77(f) {
    if (typeof this.app.vault.adapter.getFullPath !== "function" || !this.s.external77 && !this.silent77)
      return this.app.openWithDefaultApp(f.path);
    if (!this.silent77) return confirmExternal77(this, f);
    return launch77(this.app, f, f.path);
  }
  async openEntry(f, newTab = false) {
    const w = this.app.workspace;
    if (!this.asText(f)) {
      const registry = this.app.viewRegistry;
      const ext = f.extension || "";
      let external = false;
      try {
        if (typeof registry?.getTypeByExtension === "function") {
          external = !registry.getTypeByExtension(ext) && !registry.getTypeByExtension(ext.toLowerCase());
        } else if (typeof registry?.isExtensionRegistered === "function") {
          external = !registry.isExtensionRegistered(ext) && !registry.isExtensionRegistered(ext.toLowerCase());
        }
      } catch {
      }
      if (external) return this.externalOpen77(f);
      return w.getLeaf(newTab ? "tab" : false).openFile(f);
    }
    const existing=w.getMostRecentLeaf();
    if (!newTab && existing?.view?.file===f&&existing.view.getViewType()===TEXT_ID)return;
    const leaf = w.getLeaf(newTab ? "tab" : false);
    await leaf.setViewState({ type: TEXT_ID, state: { file: f.path }, active: true });
    await w.revealLeaf(leaf);
    leaf.view.area77?.focus();
  }
  preferences() {
    this.app.setting.open();
    this.app.setting.openTabById(this.manifest.id);
  }
  async openView() {
    const w = this.app.workspace;
    let leaf = w.getLeavesOfType(ID)[0];
    if (!leaf) {
      leaf = w.getLeftLeaf(false);
      await leaf.setViewState({ type: ID, active: true });
    }
    await w.revealLeaf(leaf);
    return leaf.view;
  }
  changed() {
    if (english77 !== (this.s.locale77 === "en")) {
      english77 = this.s.locale77 === "en";
      for (const update of this.labels77) update();
      this.refreshFocus77?.();
      for (const { view } of editorLeaves77(this.app)) {
        view.label77?.setText(tr77("纯文本编辑器","Plain text editor"));
        view.saveButton77?.setText(tr77("另存为…","Save as…"));
        view.updateWarning77?.();view.wrap77?.();
      }
      this.readIcons();
      for (const { view } of this.app.workspace.getLeavesOfType(ID)) {
        view.settings77?.setAttribute("aria-label", tr77("77 File Manager \u8BBE\u7F6E", "77 File Manager settings"));
        view.search?.setAttribute("aria-label", tr77("\u641C\u7D22\u5F53\u524D\u76EE\u5F55\u548C\u5B50\u76EE\u5F55", "Search this folder and subfolders"));
        if (view.input) view.input.placeholder = tr77("\u641C\u7D22\u6587\u4EF6\u540D\u6216\u8DEF\u5F84\u2026", "Search by name or path\u2026");
      }
    }
    this.refreshTabs77?.(); for (const l of this.app.workspace.getLeavesOfType(ID)) l.view.render77?.();
    return this.saveData(this.s);
  }
  setupTabs77() {
    const {workspace, vault} = this.app;
    const tabs = new Map();
    let frame = 0, disposed = false, revision = 0;
    const remove = (leaf, item) => {
      item.el.remove();
      item.inner.classList.remove("fm77-has-tab-icon");
      tabs.delete(leaf);
    };
    const sync = () => {
      frame = 0;
      if (disposed) return;
      const seen = new Set();
      if (this.s.tabIcons77 && this.s.icons) workspace.iterateRootLeaves(leaf => {
        const header = leaf.tabHeaderEl;
        if (!header || header.closest(".workspace-sidedock,.mod-left-split,.mod-right-split")) return;
        const title = header.querySelector(".workspace-tab-header-inner-title");
        const inner = title?.parentElement;
        if (!inner) return;
        const view = leaf.view;
        const file = view?.file || (leaf.isDeferred && vault.getAbstractFileByPath(leaf.getViewState()?.state?.file || "/"));
        if (!file || dir(file) || typeof file.extension !== "string" || file.deleted) return;
        seen.add(leaf);
        const old = tabs.get(leaf);
        if (old && old.inner === inner && old.el.parentElement === inner && old.path === file.path && old.revision === revision) return;
        if (old) remove(leaf, old);
        // Separate node keeps the host's original icon intact, even when a leaf is reused.
        const el = inner.ownerDocument.createElement("span");
        el.className = "fm77-icon fm77-tab-icon";
        el.setAttribute("aria-hidden","true");
        this.paintIcon77(el, file, false);
        inner.insertBefore(el,title);
        inner.classList.add("fm77-has-tab-icon");
        tabs.set(leaf,{inner,el,path:file.path,revision});
      });
      for (const [leaf,item] of tabs) if (!seen.has(leaf)) remove(leaf,item);
    };
    const queue = () => {
      if (!disposed && !frame) frame = window.requestAnimationFrame(sync);
    };
    this.refreshTabs77 = () => { revision++; queue(); };
    for (const event of ["file-open","layout-change","active-leaf-change","window-open","window-close"])
      this.registerEvent(workspace.on(event,queue));
    for (const event of ["rename","delete"]) this.registerEvent(vault.on(event,queue));
    workspace.onLayoutReady(queue);
    this.register(() => {
      disposed=true;
      window.cancelAnimationFrame(frame);
      for (const [leaf,item] of tabs) remove(leaf,item);
    });
  }
  warmIcons77() {
    if (this.nativeDisposed77 || !this.s.icons) return;
    const wanted = new Set();
    for (const [key, value] of Object.entries(this.s.typeIcons)) {
      if (value === NATIVE77 && key.startsWith("ext:") && wanted.size < 8) wanted.add(key);
      else if (value && value !== NATIVE77) void this.svgFor(value);
    }
    if (!wanted.size) return;
    // Query at most one real file per selected application type, never open it.
    for (const f of this.app.vault.getFiles()) {
      if (wanted.delete(iconKey(f))) void this.application77(f);
      if (!wanted.size) break;
    }
  }
  paintIcon77(el, f, solid) {
    const choice = this.s.typeIcons[iconKey(f)];
    if (choice === NATIVE77 && !dir(f)) {
      const hit = this.nativeCache77.get(this.appKey77(f));
      if (hit?.url) {
        el.style.backgroundImage = hit.url;
        if (hit.done && hit.until <= Date.now()) void this.application77(f);
        return;
      }
      // Leave the fixed-width slot empty until the OS answers. Never paint a provisional icon.
      this.nativeIcon77(f).then(url => {
        if (url) el.style.backgroundImage = url;
        else this.defaultIcon77(el, f, solid);
      });
      return;
    }
    if (choice && choice !== NATIVE77) {
      const cached = this.svgCache.get(choice);
      if (cached) el.style.backgroundImage = cached;
      else this.svgFor(choice).then(url => {
        if (url) el.style.backgroundImage = url;
        else this.defaultIcon77(el, f, solid);
      });
      return;
    }
    this.defaultIcon77(el, f, solid);
  }
  defaultIcon77(el, f, solid) {
    if (!dir(f) && isDrawing(f)) {
      this.svgFor(recommended.excalidraw).then(url => {
        if (url) el.style.backgroundImage = url;
        else setIcon(el, "pencil");
      });
      return;
    }
    if (dir(f) && solid) {
      setIcon(el, "lucide-folder");
      el.addClass("fm77-solid");
      return;
    }
    const item = this.library.resolve(f);
    if (item.bg) el.style.backgroundImage = item.bg;
    else {
      setIcon(el, item.icon);
      if (!el.firstChild) setIcon(el, dir(f) ? "lucide-folder" : "file");
      if (item.color) el.style.color = item.color;
    }
  }
  setupWindow() {
    if (!Platform.isMacOS && !Platform.isWin) return;
    const remote = require("electron").remote;
    if (!remote?.getCurrentWindow || !remote?.app) return;
    const win = remote.getCurrentWindow();
    const app = remote.app;
    let quitting = false;
    let allowCloseUntil = 0;
    let pendingUntil = 0;
    let resetQuit = null;
    let disposed = false;
    const onQuit = () => {
      quitting = true;
      pendingUntil = 0;
      clearTimeout(resetQuit);
      resetQuit = setTimeout(() => {
        quitting = false;
      }, 15e3);
    };
    // Only the title bar X requests minimization. A generic Windows close
    // can also come from the taskbar, Alt+F4, or session shutdown.
    const WM_NCLBUTTONDOWN = 0x00a1, HTCLOSE = 20;
    let nativeXUntil = 0;
    let hooked = false;
    const canMinimize = () => !disposed && !quitting && this.s.winMin &&
      Date.now() >= allowCloseUntil && !win.isDestroyed() && !win.isMinimized() &&
      win.isFocused?.() !== false && !window.document?.querySelector(".modal-container,.prompt");
    const titleClick = (event) => {
      if (event.button !== 0 || !event.target?.closest?.("body > .titlebar .titlebar-button.mod-close") ||
          !canMinimize()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      nativeXUntil = 0;
      win.minimize();
    };
    if (Platform.isWin) {
      window.addEventListener("click", titleClick, true);
      // Native Windows frames bypass DOM clicks. Never replace another hook.
      try {
        if (win.hookWindowMessage && win.unhookWindowMessage &&
            win.isWindowMessageHooked?.(WM_NCLBUTTONDOWN) === false) {
          win.hookWindowMessage(WM_NCLBUTTONDOWN, (param) => {
            nativeXUntil = param?.[0] === HTCLOSE && param[1] === 0 && canMinimize()
              ? Date.now() + 1500 : 0;
          });
          hooked = true;
        }
      } catch { /* The custom title bar still works without native hooks. */ }
    }
    const onClose = (event) => {
      pendingUntil = 0;
      if (Platform.isWin) {
        const nativeX = Date.now() < nativeXUntil;
        nativeXUntil = 0;
        if (!nativeX || !canMinimize()) return;
      }
      if (Platform.isMacOS && (!this.s.macMin || this.app.plugins.getPlugin("local-red-minimize"))) return;
      if (disposed || quitting || Date.now() < allowCloseUntil || typeof event?.preventDefault !== "function") return;
      event.preventDefault();
      pendingUntil = Date.now() + 1e3;
      win.minimize();
    };
    const onBeforeUnload = (event) => {
      if (disposed || quitting || !pendingUntil || Date.now() > pendingUntil) return;
      pendingUntil = 0;
      event.preventDefault();
      event.returnValue = true;
      event.stopImmediatePropagation();
    };
    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      clearTimeout(resetQuit);
      window.removeEventListener("beforeunload", onBeforeUnload, true);
      window.removeEventListener("unload", cleanup);
      app.removeListener("before-quit", onQuit);
      if (Platform.isWin) window.removeEventListener("click", titleClick, true);
      if (!win.isDestroyed()) {
        win.removeListener("close", onClose);
        if (hooked) win.unhookWindowMessage(WM_NCLBUTTONDOWN);
      }
    };
    this.register(cleanup);
    window.addEventListener("unload", cleanup);
    app.on("before-quit", onQuit);
    win.on("close", onClose);
    window.addEventListener("beforeunload", onBeforeUnload, true);
    this.closeNow = () => {
      pendingUntil = 0;
      allowCloseUntil = Date.now() + 1500;
      win.close();
    };
  }
  async openCode(entry) {
    try {
      const path = this.app.vault.adapter.getFullPath(entry.path);
      const { execFile } = require("child_process");
      const run = (exe, args) => new Promise((resolve, reject) => execFile(exe, args, (err) => err ? reject(err) : resolve()));
      if (process.platform === "darwin") return await run("/usr/bin/open", ["-a", "Visual Studio Code", path]);
      const url = require("url").pathToFileURL(path);
      if (url.host) throw Error("UNC");
      const target = url.pathname.replace(/[&+']/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
      await require("electron").shell.openExternal("vscode://file" + target + (dir(entry) && !target.endsWith("/") ? "/" : ""));
    } catch (e) {
      new Notice(tr77("\u65E0\u6CD5\u6253\u5F00 VS Code\uFF0C\u8BF7\u68C0\u67E5\u5B89\u88C5\u548C\u672C\u5730\u8DEF\u5F84\u3002", "Could not open VS Code. Check the installation and local path."));
    }
  }
  codeItem(menu, f) {
    menu.addItem((i) => i.setTitle(tr77("\u7528 VS Code \u6253\u5F00", "Open in VS Code")).setIcon("code-xml").onClick(() => this.openCode(f)));
  }
  async svgFor(path) {
    if (typeof path !== "string" || !path || !/\.svg$/i.test(path) || path.split("/").some((k) => !k || k.startsWith(".") || k.includes("\\"))) return "";
    if (this.svgCache.has(path)) return this.svgCache.get(path);
    const adapter = this.app.vault.adapter;
    let raw;
    try {
      const file = this.iconDir + "/" + path;
      if (await adapter.exists(file) && (!adapter.stat || (await adapter.stat(file))?.size <= 2 * 1024 * 1024)) raw = await adapter.read(file);
    } catch {
    }
    raw = raw || stock[path];
    if (!raw || !/<svg\b/i.test(raw) || /<!DOCTYPE[^>]*\[/i.test(raw)) return "";
    const img = 'url("data:image/svg+xml,' + encodeURIComponent(raw.replace(/currentColor/g, "#8292a6")) + '")';
    if (this.svgCache.size > 240) this.svgCache.clear();
    this.svgCache.set(path, img);
    return img;
  }
  preferred(f) {
    return this.s.customMap["/" + f.path] || suggest77(f.name);
  }
  async decorate(el, path) {
    const url = await this.svgFor(path);
    if (url) {
      el.empty();
      el.style.backgroundImage = url;
    } else setIcon(el, "lucide-folder");
  }
  appKey77(f) {
    return Platform.isWin ? "ext:" + f.extension.toLowerCase() : iconKey(f);
  }
  async application77(f, dialog = false) {
    const cache = this.nativeCache77;
    if (this.nativeDisposed77) return {};
    let absolute;
    try { absolute = this.app.vault.adapter.getFullPath(f.path); } catch { return {}; }
    // macOS can override the default app per file. Reuse a list lookup only for that file.
    let key = this.appKey77(f);
    if (dialog && !Platform.isWin && cache.get(key)?.absolute !== absolute) key = "file:" + absolute;
    const hit = cache.get(key), now = Date.now();
    if (hit && (!hit.done || (hit.until > now && (!dialog || hit.fresh > now)))) return hit.promise;
    if (this.nativeQueue77.length >= 128) return {};
    const record = { absolute, url: hit?.url };
    record.promise = new Promise((resolve) => {
      this.nativeQueue77.push({ absolute, record, resolve });
    });
    if (!hit && cache.size >= 128) {
      for (const [k, r] of cache) if (r.done) {
        cache.delete(k);
        break;
      }
    }
    cache.set(key, record);
    this.pump77();
    return record.promise;
  }
  async nativeIcon77(f) {
    const { png } = await this.application77(f);
    return png ? 'url("data:image/png;base64,' + png + '")' : "";
  }
  pump77() {
    while (!this.nativeDisposed77 && this.nativeCount77 < 2 && this.nativeQueue77.length) {
      const { absolute, record, resolve } = this.nativeQueue77.shift();
      this.nativeCount77++;
      applicationInfo77(absolute).catch(() => ({})).then((info) => {
        record.url = info.png ? 'url("data:image/png;base64,' + info.png + '")' : "";
        record.done = true;
        record.fresh = Date.now() + 30000;
        record.until = info.png ? Date.now() + 600000 : record.fresh;
        resolve(info);
      }).finally(() => {
        this.nativeCount77--;
        this.pump77();
      });
    }
  }
  async chooseSVG(f, group = false) {
    const modal = new Modal(this.app), host = modal.contentEl;
    modal.titleEl.setText(tr77("\u9009\u62E9\u56FE\u6807 \xB7 ", "Choose icon \xB7 ") + (group ? iconLabel(f) : f.name));
    const input = host.createEl("input", { type: "search", placeholder: tr77("\u641C\u7D22 SVG \u540D\u79F0\u3001\u76EE\u5F55\u6216\u5173\u952E\u8BCD", "Search SVG names, folders or keywords"), cls: "fm77-find" });
    modal.modalEl.addClass("fm77-icon-picker");
    const info = host.createDiv("fm77-info");
    const grid = host.createDiv("fm77-grid");
    const controls = host.createDiv("fm77-controls");
    const map = group ? this.s.typeIcons : this.s.customMap, key = group ? iconKey(f) : "/" + f.path;
    let current = group ? map[key] : this.preferred(f), page = 0;
    const save = async (path) => {
      if (path) map[key] = path;
      else delete map[key];
      if (!group) this.s.mode = "custom";
      this.s.icons = true;
      await this.changed();
      modal.close();
    };
    const actions = controls.createDiv("fm77-icon-actions");
    const reset = actions.createEl("button", { text: tr77("\u4F7F\u7528\u63A8\u8350\u56FE\u6807", "Use suggested icon") });
    reset.onclick = () => save(null);
    if (group && !dir(f)) {
      const native = actions.createEl("button", { text: tr77("\u4F7F\u7528\u5E94\u7528\u56FE\u6807", "Use app icon"), attr: {
        "aria-pressed": String(current === NATIVE77),
        title: tr77("\u4F7F\u7528\u672C\u673A\u9ED8\u8BA4\u5E94\u7528\u7684\u56FE\u6807", "Use the default app icon on this device")
      } });
      if (current === NATIVE77) native.addClass("mod-cta");
      native.onclick = () => {
        this.nativeCache77.delete(this.appKey77(f));
        save(NATIVE77);
      };
    }
    const nav = controls.createDiv("fm77-paging");
    const arrow = (label, icon) => {
      const b = nav.createEl("button", { attr: { title: label, "aria-label": label } });
      setIcon(b, icon);
      return b;
    };
    const prev = arrow(tr77("\u4E0A\u4E00\u9875", "Previous page"), "chevron-left");
    const jump = nav.createEl("input", { type: "text", attr: { "aria-label": tr77("\u8DF3\u8F6C\u5230\u9875\u7801", "Go to page"), inputmode: "numeric", maxlength: "7" } });
    const total = nav.createSpan();
    const next = arrow(tr77("\u4E0B\u4E00\u9875", "Next page"), "chevron-right");
    const go = nav.createEl("button", { text: tr77("\u8DF3\u8F6C", "Go") });
    let pages = 1;
    jump.onfocus = () => jump.select();
    jump.onclick = () => jump.select();
    info.setText(tr77("\u6B63\u5728\u8BFB\u53D6\u672C\u5730\u56FE\u6807\u2026", "Loading local icons\u2026"));
    modal.open();
    input.focus();
    const paths = new Set(Object.keys(stock)), adapter = this.app.vault.adapter;
    const todo = [this.iconDir];
    while (todo.length && host.isConnected) {
      const folder = todo.pop();
      try {
        const items = await adapter.list(folder);
        for (const sub of items.folders) if (!sub.split("/").pop().startsWith(".")) todo.push(sub);
        for (const file of items.files) if (/\.svg$/i.test(file)) paths.add(file.slice(this.iconDir.length + 1));
      } catch {
      }
    }
    if (!host.isConnected) return;
    const rank = (k) => k === current ? -1 : k.startsWith("77-mdi/") ? 0 : k.startsWith("myicons/") ? 1 : 2;
    const all = [...paths].sort((a, b) => rank(a) - rank(b) || cmp(a, b));
    const draw = () => {
      const term = input.value.trim().toLowerCase();
      const results = all.filter((path) => (path + " " + (tags[path] || "")).toLowerCase().includes(term));
      pages = Math.max(1, Math.ceil(results.length / 30));
      page = Math.min(pages - 1, Math.max(0, page));
      jump.value = String(page + 1);
      total.setText("/ " + pages);
      go.disabled = jump.disabled = pages === 1;
      prev.disabled = !page;
      next.disabled = page >= pages - 1;
      info.setText(results.length + tr77(" \u4E2A\u56FE\u6807 \xB7 \u70B9\u51FB\u5E94\u7528", " icons \xB7 Click to apply"));
      grid.empty();
      grid.scrollTop = 0;
      for (const path of results.slice(page * 30, page * 30 + 30)) {
        const b = grid.createEl("button", { attr: { title: path, "aria-label": path, "aria-pressed": String(path === current) } });
        this.decorate(b.createSpan("fm77-symbol"), path);
        b.createSpan({ cls: "fm77-caption", text: path.split("/").pop().slice(0, -4) });
        b.onclick = () => save(path);
      }
      if (!results.length) grid.createDiv({ text: tr77("\u6CA1\u6709\u5339\u914D\u7684\u56FE\u6807", "No matching icons"), cls: "fm77-info" });
    };
    input.oninput = () => {
      page = 0;
      draw();
    };
    const seek = () => {
      const target = jump.value.trim();
      if (/^[0-9]+$/.test(target)) page = Number(target) - 1;
      draw();
      jump.select();
    };
    go.onclick = seek;
    jump.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        seek();
      }
    };
    prev.onclick = () => {
      page--;
      draw();
    };
    next.onclick = () => {
      page++;
      draw();
    };
    draw();
  }
  bookColor(folder) {
    return this.s.colors["/" + folder.path] || autoColor(folder.name);
  }
  palette(host, current, choose) {
    const strip = host.createDiv("fm77-palette");
    const set = (color) => {
      for (const b of strip.children) b.setAttribute("aria-pressed", String(b.dataset.color === color));
      choose(color);
    };
    for (const color of ["", ...swatches]) {
      const b = strip.createEl("button", { attr: { "aria-label": color || tr77("\u81EA\u52A8\u914D\u8272", "Automatic color"), type: "button" } });
      b.dataset.color = color;
      b.onclick = () => set(color);
      if (color) b.style.setProperty("--chip", color);
      else b.setText(tr77("\u81EA\u52A8", "Auto"));
    }
    set(current);
  }
  paint(f) {
    const modal = new Modal(this.app);
    modal.titleEl.setText(tr77("\u7B14\u8BB0\u672C\u989C\u8272 \xB7 ", "Notebook color \xB7 ") + f.name);
    let selected;
    this.palette(modal.contentEl, this.s.colors["/" + f.path] || "", (v) => selected = v);
    const buttons = modal.contentEl.createDiv("modal-button-container");
    buttons.createEl("button", { text: tr77("\u53D6\u6D88", "Cancel") }).onclick = () => modal.close();
    buttons.createEl("button", { text: tr77("\u5E94\u7528", "Apply"), cls: "mod-cta" }).onclick = () => {
      if (selected) this.s.colors["/" + f.path] = selected;
      else delete this.s.colors["/" + f.path];
      this.changed();
      modal.close();
    };
    modal.open();
  }
  editName(f, kind) {
    const { vault, fileManager, workspace } = this.app;
    const modal = new Modal(this.app);
    modal.titleEl.setText(kind === "rename" ? tr77("\u91CD\u547D\u540D", "Rename") : kind === "file" ? tr77("\u65B0\u5EFA\u6587\u4EF6", "New file") : tr77("\u65B0\u5EFA\u6587\u4EF6\u5939", "New folder"));
    const input = modal.contentEl.createEl("input", { type: "text" });
    input.style.width = "100%";
    if (kind === "file") input.placeholder = tr77("\u6587\u4EF6\u540D\uFF0C\u53EF\u5E26\u540E\u7F00\uFF0C\u9ED8\u8BA4 .md", "Name with optional extension (default .md)");
    input.value = kind === "rename" ? f.name : "";
    // Keep compound drawing extensions intact and leave dotted folders alone.
    const suffix=kind==="rename"&&!dir(f)?f.name.match(/(?:\.excalidraw\.md|\.[^.]+)$/i)?.[0]||"":"";
    const stemEnd=input.value.length-suffix.length;
    let color = "";
    if (kind === "folder" && f === vault.getRoot() && this.s.mode === "books") {
      modal.contentEl.createEl("p", { text: tr77("\u7B14\u8BB0\u672C\u989C\u8272", "Notebook color") });
      this.palette(modal.contentEl, "", (v) => color = v);
    }
    const button = modal.contentEl.createDiv({ cls: "modal-button-container" }).createEl("button", { text: tr77("\u786E\u5B9A", "OK"), cls: "mod-cta" });
    button.onclick = async () => {
      if (button.disabled) return;
      let name = input.value.trim();
      if (!name || name.startsWith(".") || /[\\/:*?"<>|\x00-\x1f]/.test(name) || name.endsWith(".") || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)) return new Notice(tr77("\u8BF7\u586B\u5199\u6709\u6548\u540D\u79F0", "Enter a valid name."));
      if (!name.includes(".")) name += kind==="file"?".md":suffix;
      // Pasting a full name over the selected stem leaves the old suffix to its right.
      else if(suffix && input.selectionStart===name.length-suffix.length &&
        name.toLowerCase().endsWith(suffix.toLowerCase().repeat(2)) && name!==f.name)
        name=name.slice(0,-suffix.length);
      const dir2 = kind === "rename" ? f.parent : f;
      const path = dir2.isRoot() ? name : dir2.path + "/" + name;
      if (kind === "rename" && path === f.path) return modal.close();
      if (vault.getAbstractFileByPath(path)) return new Notice(tr77("\u540D\u79F0\u5DF2\u5B58\u5728", "This name is already taken."));
      button.disabled = true;
      try {
        if (kind === "rename") {
          const to=f.path;
          await fileManager.renameFile(f,path);
          this.remember77([{from:path,to,f}]);
        }
        else if (kind === "file") {
          const file = await vault.create(path, "");
          if (file.extension.toLowerCase() === "md" || this.asText(file)) await this.openEntry(file, true);
        } else {
          await vault.createFolder(path);
          if (color) {
            this.s.colors["/" + path] = color;
            await this.changed();
          }
        }
        modal.close();
      } catch (e) {
        button.disabled = false;
        new Notice(e.message);
      }
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) button.click();
    };
    modal.open();
    input.focus();
    input.setSelectionRange(0,stemEnd);
  }
  attachments77(items){
    const cache=this.app.metadataCache, candidates=new Map();
    if(!items.some(({f})=>f.extension==="md")||items.some(({f})=>dir(f))||!cache?.resolvedLinks||!cache.isCacheClean?.())return new Set();
    const selected=new Set(items.map(x=>x.path));
    for(const {f,path} of items){
      if(f.extension!=="md"||f.path!==path)continue;
      for(const {link} of cache.getFileCache(f)?.embeds||[]){
        const file=cache.getFirstLinkpathDest(link.split("#")[0],path);
        if(file && /^(png|jpe?g|gif|webp|svg|bmp|avif|pdf|mp[34]|mov|wav|m4a|ogg|webm)$/i.test(file.extension)
          && !selected.has(file.path) && cache.resolvedLinks[path]?.[file.path])candidates.set(file.path,file);
      }
    }
    // Walk the existing link index once per deletion request, never once per image.
    if(candidates.size)for(const path in cache.resolvedLinks){
      if(selected.has(path))continue;
      for(const dest in cache.resolvedLinks[path]){
        candidates.delete(dest);
        if(!candidates.size)return new Set();
      }
    }
    return new Set(candidates.values());
  }
  confirmTrash(entries) {
    const vault = this.app.vault;
    const items = entries.map((f) => ({ f, path: f.path }));
    if (!items.length || items.some(({ f }) => f === vault.getRoot())) return;
    const modal = new Modal(this.app);
    modal.titleEl.setText(tr77("移到系统回收站？","Move to system trash?"));
    modal.contentEl.createEl("p", { text: items.length === 1 ? tr77("\u5C06\u5220\u9664\u300C", "Delete \u201C") + items[0].path + tr77("\u300D", "\u201D") + (dir(items[0].f) ? tr77("\u53CA\u5176\u5168\u90E8\u5185\u5BB9\u3002", " and all its contents?") : tr77("\u3002", "?")) : tr77("\u5C06\u5220\u9664\u9009\u4E2D\u7684 ", "Delete ") + items.length + tr77(" \u4E2A\u6587\u4EF6\u3002", " selected files?") });
    if (items.length > 1) modal.contentEl.createEl("p", { text: items.slice(0, 4).map((x) => x.path).join("\u3001") + (items.length > 4 ? "\u2026" : "") });
    const extra=[...this.attachments77(items)].map(f=>({f,path:f.path,mtime:f.stat.mtime}));
    let include=extra.length>0;
    if(extra.length){
      new Setting(modal.contentEl).setName(tr77("同时删除附件并清理最多两层空目录","Trash attachments and remove up to two empty folder levels")+" ("+extra.length+")")
        .addToggle(t=>t.setValue(include).onChange(v=>include=v));
      const paths=modal.contentEl.createEl("ul",{cls:"fm77-attachments"});
      for(const item of extra)paths.createEl("li",{text:item.path});
    }
    const bar = modal.contentEl.createDiv("modal-button-container");
    const cancel = bar.createEl("button", { text: tr77("\u53D6\u6D88", "Cancel") });
    cancel.onclick = () => modal.close();
    const button = bar.createEl("button", { text: tr77("\u79FB\u5230\u56DE\u6536\u7AD9", "Move to trash"), cls: "mod-warning" });
    button.onclick = async () => {
      if (button.disabled) return;
      button.disabled = true;
      try {
        if(include){
          const allowed=this.attachments77(items);
          if(extra.some(({f,path,mtime})=>!allowed.has(f)||path!==f.path||mtime!==f.stat.mtime))
            throw Error(tr77("附件或引用已变化，请重新确认","Attachments or references changed. Confirm again."));
        }
        await this.trash77(items,include?extra:[]);
      } catch (err) {
        new Notice(tr77("\u64CD\u4F5C\u672A\u5B8C\u6210\uFF1A", "Could not complete the action: ") + err.message);
      } finally {
        modal.close();
        const list=this.app.workspace.getLeavesOfType(ID).find(l=>l.view.list?.isShown())?.view.list;
        list?.focus({preventScroll:true});
      }
    };
    modal.open();
    const choose=e=>{
      if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
      if(extra.length&&(e.key==="Tab"||e.target.closest?.(".setting-item")))return;
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Enter","Escape","Tab"," "].includes(e.key))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat||button.disabled)return;
      const current=button.ownerDocument.activeElement;
      if(e.key==="Escape")cancel.click();
      else if(e.key==="Enter"||e.key===" ")(current===button?button:cancel).click();
      else if(e.key==="Tab")(current===button?cancel:button).focus();
      else (["ArrowLeft","ArrowUp"].includes(e.key)?cancel:button).focus();
    };
    const doc=button.ownerDocument;
    doc.addEventListener("keydown",choose,true);
    const close=modal.onClose.bind(modal);
    modal.onClose=()=>{doc.removeEventListener("keydown",choose,true);close()};
    cancel.focus();
  }
  trashItem(menu, entries) {
    menu.addSeparator();
    menu.addItem((i) => i.setTitle(tr77("\u5220\u9664", "Delete")).setIcon("trash-2").onClick(() => this.confirmTrash(entries)));
  }
  createItems(menu, folder) {
    menu.addItem((i) => i.setTitle(tr77("\u65B0\u5EFA\u6587\u4EF6", "New file")).setIcon("file-plus").onClick(() => this.editName(folder, "file")));
    menu.addItem((i) => i.setTitle(tr77("\u65B0\u5EFA\u6587\u4EF6\u5939", "New folder")).setIcon("folder-plus").onClick(() => this.editName(folder, "folder")));
  }
  markCuts77() {
    for (const {view} of this.app.workspace.getLeavesOfType(ID)) {
      for (const row of view.contentEl?.querySelectorAll(".fm77-row") || [])
        row.classList.toggle("fm77-cut", this.isCut77(row.entry));
    }
  }
  isCut77(f) {
    return !!this.clip77?.cut && this.clip77.files.includes(f);
  }
  setClip77(files, cut) {
    if (this.busy77) return;
    this.clip77 = files.length ? {files:[...new Set(files)],cut} : null;
    this.markCuts77();
  }
  transferMenu77(menu, files, dest) {
    const add = (label,icon,run) => menu.addItem(i=>i.setTitle(label).setIcon(icon).onClick(run));
    if (files.length && !files.includes(this.app.vault.getRoot())) {
      add(tr77("复制","Copy"),"copy",()=>this.setClip77(files,false));
      if (files.some(f=>this.isCut77(f)))
        add(tr77("取消剪切","Cancel cut"),"undo-2",()=>this.setClip77([],false));
      else add(tr77("剪切","Cut"),"scissors",()=>this.setClip77(files,true));
    }
    const clip=this.clip77;
    if (dest && clip) add(tr77("粘贴","Paste"),"clipboard-paste",()=>this.transfer77(clip,dest));
  }
  inside77(f, dest) {
    for (let p=dest;p;p=p.parent) if (p===f) return true;
    return false;
  }
  async transfer77(clip, dest) {
    if (!clip || this.busy77) return;
    this.busy77=true;
    const {vault,fileManager}=this.app, root=vault.getRoot();
    const valid=f=>f===root || vault.getAbstractFileByPath(f.path)===f;
    const destPath=dest.path, planned=[], reserved=new Set();
    const occupied=async path=>!!vault.getAbstractFileByPath(path) || await vault.adapter.exists(path);
    const stale=tr77("文件或目标已改变，请重新选择。","Source or destination changed. Select again.");
    let completed=0;const undo=[];
    try {
      if (!dir(dest) || !valid(dest)) throw Error(stale);
      for (const f of clip.files) {
        if (f===root || !valid(f)) throw Error(stale);
        if (this.inside77(f,dest)) throw Error(tr77("不能放入自身或子文件夹。","Cannot put a folder inside itself."));
        if (clip.cut && f.parent===dest) continue;
        const prefix=dest===root?"":destPath+"/", original=f.path;
        const ext=dir(f)?"":f.name.match(/(?:\.excalidraw\.md|\.[^.]+)$/i)?.[0] || "";
        const stem=f.name.slice(0,f.name.length-ext.length);
        let path=prefix+f.name, n=2;
        while (reserved.has(path.toLowerCase()) || await occupied(path)) {
          if (clip.cut) throw Error(tr77("目标已有同名项目，未覆盖。","An item with this name already exists. Nothing overwritten.")+" "+path);
          path=prefix+stem+" ("+(n++)+")"+ext;
        }
        reserved.add(path.toLowerCase());
        planned.push({f,original,path});
      }
      for (const {f,original,path} of planned) {
        if (await occupied(path) || !valid(f) || !valid(dest) || f.path!==original || dest.path!==destPath || this.inside77(f,dest)) throw Error(stale);
        if (clip.cut) {await fileManager.renameFile(f,path);undo.push({f,from:path,to:original})}
        else await vault.copy(f,path);
        completed++;
      }
      if (clip.cut && this.clip77?.cut) {
        const remaining=this.clip77.files.filter(f=>!clip.files.includes(f));
        this.clip77=remaining.length?{files:remaining,cut:true}:null;
      }
      if (planned.length && this.s.desktopPrompt77 !== false) new Notice((clip.cut?tr77("已移动到 ","Moved to "):tr77("已复制到 ","Copied to "))+destPath);
    } catch(err) {
      new Notice(tr77("操作停止，已完成 ","Stopped after ")+completed+"/"+clip.files.length+" · "+err.message);
    } finally {
      this.remember77(undo);
      this.busy77=false;
      this.markCuts77();
    }
  }
  desktop77(entries){
    try {
      const dest=require("electron").remote.app.getPath("desktop");
      this.confirmTransfer77(entries.map(f=>this.app.vault.adapter.getFullPath(f.path)),dest,true);
    }catch(err){new Notice(err.message)}
  }
  confirmTransfer77(paths,dest,outgoing=false,onImported,copyIn=false,moveOnly=false){
    if(!paths.length||paths.some(path=>!path)){
      new Notice(tr77("无法读取拖入的本地路径","Local paths unavailable"));return;
    }
    const run=async (copy,remember=false)=>{
      if(this.transferring77){new Notice(tr77("请等待上一次传输完成","Wait for the previous transfer to finish"));return}
      this.transferring77=true;
      try{
        const count=await require("./desktop-transfer")(this.app.vault.adapter.getBasePath(),paths,dest,outgoing,copy);
        if(onImported)onImported(require("path").basename(paths[0]));
        if(remember){
          this.s.desktopPrompt77=false;
          this.saveData(this.s).catch(()=>new Notice(tr77("未能保存提醒偏好","Could not save reminder preference")));
        }
        if(outgoing && this.s.desktopPrompt77)new Notice((copy?tr77("已复制","Copied"):tr77("已移动","Moved"))+" "+count+" → "+dest);
      }catch(e){
        const msg=e.code==="EEXIST"?tr77("存在同名项，未覆盖","Name conflict. Nothing overwritten"):
          e.code==="ECONFIG"?tr77("不能移动插件或库配置，请只选择普通文件或文件夹","Select ordinary files or folders, not plugin or vault settings"):
          e.code==="EXDEV"&&moveOnly?tr77("无法跨盘移动，原件保留","Cannot move across volumes. Source retained"):
          e.code==="EXDEV"?tr77("跨磁盘请改用复制","Choose Copy across volumes"):
          e.code==="EINVAL"?tr77("请检查路径、重复选择、符号链接或库配置目录","Check paths, overlapping selections, links or vault settings"):e.message;
        new Notice(tr77("已完成 ","Completed ")+(e.completed||0)+"/"+paths.length+" · "+msg,7000);
      }finally{this.transferring77=false}
    };
    if(!outgoing)return run(copyIn);
    if(moveOnly||this.s.desktopPrompt77===false)return run(false);
    const modal=new Modal(this.app);
    modal.titleEl.setText(tr77("移到桌面","Move to desktop"));
    const body=modal.contentEl;
    body.createEl("p",{text:paths.slice(0,5).join("\n")+(paths.length>5?" … ("+paths.length+")":"")}).style.whiteSpace="pre-wrap";
    body.createEl("p",{text:"→ "+dest});
    body.createEl("p",{text:tr77("移出库后 Markdown 链接可能失效，请先保存。重名时停止。","Moving out may break Markdown links. Save first. Conflicts stop the transfer.")});
    const skip=body.createEl("label");
    const box=skip?.createEl("input",{type:"checkbox"});
    skip?.appendText(tr77(" 不再提醒（以后直接移到桌面，同时关闭文件操作成功提示）"," Don’t ask again. Move directly to the desktop and turn off transfer notifications."));
    const bar=body.createDiv("modal-button-container");
    const cancel=bar.createEl("button",{text:tr77("取消","Cancel")});
    cancel.onclick=()=>modal.close();
    bar.createEl("button",{text:tr77("复制","Copy")}).onclick=()=>{modal.close();run(true)};
    bar.createEl("button",{text:tr77("移动","Move"),cls:"mod-cta"}).onclick=()=>{const remember=!!box?.checked;modal.close();run(false,remember)};
    modal.open();cancel.focus();
  }
  async moveOutside77(entries){
    if(this.picking77||this.transferring77)return;
    this.picking77=true;
    try{
      const {remote}=require("electron"), vault=this.app.vault;
      const paths=entries.map(f=>vault.adapter.getFullPath(f.path));
      const result=await remote.dialog.showOpenDialog(remote.getCurrentWindow(),{
        title:tr77("移动到文件夹","Move to folder"),
        message:tr77("移出库可能导致链接失效。选择目标文件夹","Moving outside the vault may break links. Choose a destination folder."),
        buttonLabel:tr77("移动","Move"),properties:["openDirectory","createDirectory"]
      });
      const dest=result.filePaths?.[0];
      if(result.canceled||!dest)return;
      if(entries.some((f,i)=>vault.getAbstractFileByPath(f.path)!==f||vault.adapter.getFullPath(f.path)!==paths[i]))
        throw Error(tr77("源文件已改变，请重新选择","Source changed. Select again."));
      const folder=this.vaultEntry77(dest);
      if(folder)return await this.transfer77({files:entries,cut:true},folder);
      await this.confirmTransfer77(paths,dest,true,null,false,true);
    }catch(err){new Notice(err.message)}
    finally{this.picking77=false}
  }
  vaultEntry77(full){
    const path=require("path"),vault=this.app.vault;
    const rel=path.relative(vault.adapter.getBasePath(),full);
    if(!rel)return vault.getRoot();
    if(rel===".."||rel.startsWith(".."+path.sep)||path.isAbsolute(rel))return null;
    return vault.getAbstractFileByPath(rel.split(path.sep).join("/"));
  }
  blankMenu(e, folder, pathFolder=folder) {
    e.preventDefault();
    e.stopPropagation();
    const menu = new Menu();
    this.createItems(menu, folder);
    menu.addSeparator();
    menu.addItem(item=>item.setTitle(tr77("复制路径","Copy path")).setIcon("copy").onClick(async()=>{
      try{
        const vault=this.app.vault,adapter=vault.adapter;
        const path=pathFolder===vault.getRoot()?adapter.getBasePath():adapter.getFullPath(pathFolder.path);
        await (e.view||window).navigator.clipboard.writeText(path);
        new Notice(tr77("已复制路径","Path copied"),1200);
      }catch{new Notice(tr77("复制路径失败","Could not copy path"))}
    }));
    if (this.clip77) { menu.addSeparator(); this.transferMenu77(menu,[],folder); }
    if (this.s.code) {
      menu.addSeparator();
      this.codeItem(menu, folder);
    }
    menu.showAtMouseEvent(e);
  }
  showEntryMenu(e, f, row) {
    e.preventDefault();
    e.stopPropagation();
    const { vault, workspace } = this.app;
    const menu = new Menu(), top = row.classList.contains("fm77-top");
    const add = (name, icon, fn) => menu.addItem((i) => i.setTitle(name).setIcon(icon).onClick(fn));
    if (dir(f)) {
      this.createItems(menu, f);
      if (top) {
        menu.addSeparator();
        if (this.s.mode === "custom") add(tr77("\u66F4\u6362 SVG \u56FE\u6807\u2026", "Change SVG icon\u2026"), "shapes", () => this.chooseSVG(f));
        else add(tr77("\u66F4\u6539\u7B14\u8BB0\u672C\u989C\u8272\u2026", "Change notebook color\u2026"), "palette", () => this.paint(f));
        add(this.s.mode === "custom" ? tr77("\u5168\u90E8\u5207\u6362\u4E3A\u7B14\u8BB0\u672C\u6A21\u5F0F", "Switch all to notebooks") : tr77("\u5168\u90E8\u5207\u6362\u4E3A\u81EA\u5B9A\u4E49\u6A21\u5F0F", "Switch all to custom icons"), "repeat", () => {
          this.s.mode = this.s.mode === "custom" ? "books" : "custom";
          this.s.icons = true;
          this.changed();
        });
      }
      menu.addSeparator();
    } else {
      add(tr77("\u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00", "Open in new tab"), "file-plus", () => this.openEntry(f, true));
      add(tr77("\u4F7F\u7528\u9ED8\u8BA4\u5E94\u7528\u6253\u5F00", "Open with default app"), "external-link", () => this.externalOpen77(f));
    }
    if (this.s.code) this.codeItem(menu, f);
    add(Platform.isMacOS ? tr77("\u5728 Finder \u4E2D\u663E\u793A", "Show in Finder") : tr77("\u5728\u6587\u4EF6\u8D44\u6E90\u7BA1\u7406\u5668\u4E2D\u663E\u793A", "Show in File Explorer"), "folder-open", () => require("electron").shell.showItemInFolder(vault.adapter.getFullPath(f.path)));
    menu.addSeparator();
    this.transferMenu77(menu,[f],dir(f)?f:f.parent);
    if(f!==vault.getRoot())add(tr77("移到桌面…","Move to desktop…"),"monitor",()=>this.desktop77([f]));
    menu.addSeparator();
    if (!top) {
      add(tr77("\u81EA\u5B9A\u4E49\u56FE\u6807 \xB7 ", "Change icon \xB7 ") + iconLabel(f) + "\u2026", "shapes", () => this.chooseSVG(f, true));
      menu.addSeparator();
    }
    add(tr77("\u590D\u5236\u8DEF\u5F84", "Copy path"), "copy", () => navigator.clipboard.writeText(vault.adapter.getFullPath(f.path)));
    if (f !== vault.getRoot()) add(tr77("\u91CD\u547D\u540D", "Rename"), "pencil", () => this.editName(f, "rename"));
    if (f !== vault.getRoot()) this.trashItem(menu, [f]);
    menu.showAtMouseEvent(e);
  }
};
function guide77(host){
  const guide=host.createEl("details",{cls:"fm77-guide"});
  guide.createEl("summary",{text:tr77("使用指南与演示","Guide and demos")});
  let index=0;
  for(const [zh,en,zhText,enText] of [
    ["切换目录图标","Folder icons","在「一级目录图标」选择笔记本模式，右键单击目录即可换色。自定义模式下可用右键更换 SVG 图标。","Choose Notebooks and right-click a folder to change its color. In Custom mode, right-click to choose an SVG."],
    ["单击与双击","Opening files","在第二栏单击文件，当前标签切换到该文件。双击文件可保留原标签并新建一个标签。","Click a file in the second pane to reuse the tab. Double-click to keep the current tab and open another."],
    ["拖动文件排序","Reorder files","拖住文件，等目标位置出现横线再松开。拖到文件夹可移入。拖出窗口松手，选择目标文件夹后移动。外部文件可直接拖入列表。","Release at the insertion line to reorder. Drop on a folder to move. Drag outside and choose a destination folder, or drop local files into the list."],
    ["点击路径跳转","Navigate by path","点击顶部路径中的文件夹跳到该层，点击末尾的文件名在列表中定位。","Click a folder in the header to jump there. Click the filename to reveal it in the list."],
    ["方向键导航","Keyboard navigation","一级栏 ↑ ↓ 同步切换目录，→ 优先进入首个文件夹。二级栏 ↑ ↓ 移动焦点，→ 打开，← 返回。","↑ ↓ switch top-level folders. → prefers the first folder in the second pane. There, ↑ ↓ move focus, → opens and ← returns."],
    ["文本高亮","Text highlighting","在编辑器顶部选择 Network，查看地址、数字、协议和连接状态的配色。选择「按后缀」恢复自动识别。","Select Network above the editor to color addresses, numbers, protocols and states. Select Auto to use the file extension."],
    ["Markdown 代码块","Markdown code blocks","在起始的三个反引号后输入 network，末尾另起一行输入三个反引号。也支持 vrp 和 cisco。","Type network after the opening three backticks. Close with three backticks on a new line. You can also use vrp or cisco."],
    ["专注模式","Focus mode","点击文章右上角的对焦图标。移入双栏查看目录，回到正文时只保留当前文件名。也可用 Option + ← / → 切换焦点，Windows 用 Alt。","Click the focus icon in the document header. Hover over the sidebar to reveal names. Return to the document to keep only the current name visible. Use Option + ← / → on Mac or Alt + ← / → on Windows."],
  ]){
    const item=guide.createEl("details");
    item.createEl("summary",{text:tr77(zh,en)});
    const ix=index++;
    item.setAttribute("name","fm77-guide-topic");
    const img=item.createEl("img",{cls:"fm77-demo",attr:{alt:tr77(zh,en)}});
    const lang=english77;
    item.ontoggle=()=>{
      if(item.open)for(const other of guide.querySelectorAll("details[open]"))if(other!==item)other.open=false;
      if(item.open&&guide.open)img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(require("./demo")(ix,lang));
      else img.removeAttribute("src");
    };
    const tools=item.createDiv("fm77-demo-tools");
    tools.createEl("p",{text:tr77(zhText,enText)});
    tools.createEl("button",{text:tr77("重播","Replay")}).onclick=()=>{
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(require("./demo")(ix,lang).replace("<svg ",'<svg id="replay'+Date.now()+'" '));
    };
  }
  guide.ontoggle=()=>{if(!guide.open)for(const item of guide.querySelectorAll("details"))item.open=false};
}
var Preferences = class extends PluginSettingTab {
  constructor(app, p) {
    super(app, p);
    this.p = p;
  }
  display() {
    let host = this.containerEl;
    const p = this.p, s = p.s;
    host.empty();
    host.addClass("fm77-settings");
    const head = (name) => new Setting(host).setName(name).setHeading();
    const toggle = (key, title, desc2 = "") => new Setting(host).setName(title).setDesc(desc2).addToggle((t) => t.setValue(s[key]).onChange((v) => {
      s[key] = v;
      p.changed();
    }));
    const slider = (key, title, min, max) => new Setting(host).setName(title).addSlider((t) => t.setLimits(min, max, 1).setValue(s[key]).setDynamicTooltip().onChange((v) => {
      s[key] = v;
      p.changed();
    }));
    new Setting(host).setName(tr77("\u754C\u9762\u8BED\u8A00", "Language")).addButton((b) => b.setButtonText(tr77("English", "\u7B80\u4F53\u4E2D\u6587")).onClick(async () => {
      s.locale77 = english77 ? "zh" : "en";
      await p.changed();
      const expanded=details.open;
      this.display();
      this.containerEl.querySelector(".fm77-advanced").open=expanded;
    }));
    const legacy = Platform.isMacOS && this.app.plugins.getPlugin("local-red-minimize");
    const desc = Platform.isWin && p.closeNow ? tr77("点击主窗口右上角 × 最小化。右键任务栏关闭或按 Alt+F4 可正常关闭。", "Click the main window’s × to minimize. Close from the taskbar or use Alt+F4 to close normally.") : !p.closeNow ? tr77("\u5F53\u524D\u7A97\u53E3\u63A5\u53E3\u4E0D\u53EF\u7528\u3002", "Window controls are unavailable.") : legacy ? tr77("\u65E7\u7248\u5173\u95ED\u65F6\u6700\u5C0F\u5316\u6B63\u5728\u63A5\u7BA1\u3002\u505C\u7528\u65E7\u63D2\u4EF6\u540E\uFF0C\u6B64\u5F00\u5173\u751F\u6548\u3002", "Disable the previous minimize plugin to use this setting.") : tr77("\u6700\u5C0F\u5316\u4E3B\u7A97\u53E3\u3002\u9700\u8981\u5173\u95ED\u65F6\u53EF\u4F7F\u7528\u547D\u4EE4\u300C\u771F\u6B63\u5173\u95ED\u5F53\u524D\u5E93\u7A97\u53E3\u300D\u3002", "Minimize the main window. To close it, run \u201CClose vault window without minimizing\u201D.");
    toggle(Platform.isMacOS ? "macMin" : "winMin", Platform.isMacOS ? tr77("\u5173\u95ED\u65F6\u6700\u5C0F\u5316\u5230 Dock", "Minimize to Dock on close") : tr77("\u5173\u95ED\u65F6\u6700\u5C0F\u5316\u5230\u4EFB\u52A1\u680F", "Minimize to taskbar on close"), desc);
    guide77(host);
    const details=host.createEl("details",{cls:"fm77-advanced"});
    details.createEl("summary",{text:tr77("高级设置","Advanced settings")});
    const nav=details.createDiv("fm77-categories"),sections=[];
    const select=key=>{
      this.category77=key;
      for(const [id,button,panel] of sections){
        panel.hidden=id!==key;
        button.setAttribute("aria-pressed",String(id===key));
      }
    };
    const section=(id,icon,label)=>{
      const button=nav.createEl("button",{attr:{type:"button"}});
      setIcon(button.createSpan(),icon);
      button.createSpan({text:label});
      host=details.createDiv("fm77-section");
      sections.push([id,button,host]);
      button.onclick=()=>select(id);
    };
    section("layout","panels-top-left",tr77("界面与双栏","Appearance"));
    new Setting(host).setName(tr77("\u4E00\u7EA7\u76EE\u5F55\u56FE\u6807", "Top-level folder icons")).setDesc(tr77("自定义模式按目录名匹配图标。右键点击目录可更换图标，也可将 SVG 文件放入插件的 icons 文件夹。", "Custom mode suggests icons by name and falls back to a folder. Right-click to choose an SVG. Add SVGs under icons in the plugin folder.")).addDropdown((t) => t.addOption("custom", tr77("\u81EA\u5B9A\u4E49\u6A21\u5F0F", "Custom icons")).addOption("books", tr77("\u7B14\u8BB0\u672C\u6A21\u5F0F", "Notebooks")).setValue(s.mode).onChange((v) => {
      s.mode = v;
      p.changed();
    }));
    toggle("suffix", tr77("显示文件扩展名", "Show file extensions"), tr77("绘图文件只显示 .excalidraw 后缀。", "Drawings show only the .excalidraw extension."));
    toggle("single", tr77("\u540C\u7EA7\u53EA\u5C55\u5F00\u4E00\u4E2A\u6587\u4EF6\u5939", "Expand one folder per level"), tr77("\u6253\u5F00\u53E6\u4E00\u4E2A\u6587\u4EF6\u5939\u65F6\u81EA\u52A8\u6536\u8D77\u540C\u7EA7\u76EE\u5F55\uFF0C\u5173\u95ED\u540E\u53EF\u540C\u65F6\u5C55\u5F00\u591A\u4E2A\u3002", "Opening a folder collapses its siblings. Turn off to keep multiple folders open."));
    const layout=host;
    section("focus","focus",tr77("专注与导航","Focus"));
    const focus=host;
    section("editor","file-pen-line",tr77("文本编辑","Editor"));
    head(tr77("纯文本编辑", "Plain text"));
    toggle("scratch77",tr77("新标签页使用临时笔记","Use scratch notes for new tabs"),
      tr77("仅用于 ⌘/Ctrl + T 和标签栏加号。关闭最后一个标签时保留原空白页。","Only for Cmd/Ctrl + T and the + button. Keep the default empty page after closing the last tab."));
    const editorToggle=new Setting(host).setName(tr77("启用纯文本编辑器","Enable the plain text editor")).setDesc(tr77("开启后，以下后缀的文件都会以纯文本方式打开。Markdown、PDF 和 Word 仍用原来的方式打开。","Files with the extensions listed below open as plain text. Markdown, PDF and Word keep their usual viewers."));
    const editorOptions=host.createDiv("fm77-text-options");
    editorOptions.hidden=!s.textEnabled;
    editorToggle.addToggle(t=>t.setValue(s.textEnabled).onChange(v=>{
      s.textEnabled=v;editorOptions.hidden=!v;p.changed();
    }));
    host=editorOptions;
    new Setting(host).setName(tr77("以纯文本打开的文件后缀","File extensions to open as text")).setDesc(tr77("用逗号或空格分隔，例如 txt、log、cfg。保存后从文件列表重新打开即可生效。其他入口需重启 Obsidian。","Separate extensions with commas or spaces, such as txt, log, cfg. Save and reopen the file from the list. Restart Obsidian for other entry points."));
    const field = host.createEl("textarea", { cls: "fm77-ext-list", attr: { "aria-label": tr77("\u6587\u672C\u6587\u4EF6\u540E\u7F00", "Text file extensions"), spellcheck: "false" } });
    field.value = s.textExt.split(" ").join(", ");
    const actions = host.createDiv("fm77-ext-actions");
    const feedback = actions.createSpan({ text: tr77("\u5DF2\u542F\u7528 ", "Enabled ") + parseExtensions(s.textExt).extensions.length + tr77(" \u79CD\u540E\u7F00", " extensions") });
    const apply = actions.createEl("button", { text: tr77("\u4FDD\u5B58\u540E\u7F00", "Save extensions"), cls: "mod-cta" });
    field.oninput = () => feedback.setText(tr77("\u4FEE\u6539\u540E\u8BF7\u4FDD\u5B58", "Save your changes"));
    apply.onclick = async () => {
      const { extensions, bad } = parseExtensions(field.value);
      if (bad.length || !extensions.length) {
        feedback.setText(bad.length ? tr77("\u4E0D\u53EF\u7528\u7684\u540E\u7F00\uFF1A", "Unsupported extensions: ") + bad.join(tr77("\u3001", ", ")) : tr77("\u8BF7\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A\u540E\u7F00", "Keep at least one extension."));
        return;
      }
      s.textExt = extensions.join(" ");
      await p.changed();
      field.value = extensions.join(", ");
      feedback.setText(tr77("\u5DF2\u4FDD\u5B58 ", "Saved ") + extensions.length + tr77(" \u79CD\u540E\u7F00", " extensions"));
    };
    toggle("autoSave77", tr77("\u81EA\u52A8\u4FDD\u5B58\u6587\u672C", "Auto-save text"), tr77("\u5173\u95ED\u540E\u53EF\u6309 Ctrl / Cmd + S \u4FDD\u5B58\uFF0C\u5173\u95ED\u6587\u4EF6\u65F6\u4E5F\u4F1A\u4FDD\u5B58\u3002", "When off, use Ctrl / Cmd + S. Closing a file also saves it."));
    new Setting(host).setName(tr77("水平滚动条","Horizontal scrollbar"))
      .setDesc(tr77("开启后长行可横向拖动，关闭后自动换行。","Scroll long lines horizontally. Turn off to wrap lines."))
      .addToggle(t=>t.setValue(!s.wrap77).onChange(v=>{
        s.wrap77=!v;
        for(const {view} of editorLeaves77(this.app))view.wrap77?.();
        p.saveData(s);
      }));
    new Setting(host).setName(tr77("语法高亮","Syntax highlighting")).setDesc(tr77("与编辑器顶部的选择同步。选择「纯文本」可关闭高亮。","Matches the editor menu. Select Plain text to turn highlighting off.")).addDropdown(d=>{
      d.addOption("auto",tr77("按文件后缀","Auto")).addOption("plain",tr77("纯文本","Plain text"));
      for(const [k,v] of Object.entries(syntax.labels))d.addOption(k,v);
      d.setValue(s.lang77).onChange(value=>{
        s.lang77=value;
        for(const leaf of editorLeaves77(this.app))leaf.view.wrap77?.();
        p.saveData(s);
      });
    });
    section("code","code-xml",tr77("代码高亮","Highlighting"));
    head(tr77("Markdown 代码块","Markdown code blocks"));
    new Setting(host).setName(tr77("未指定语言时的默认高亮","Default highlighting for untagged blocks"))
      .setDesc(tr77("仅影响显示，保留已有语言标记。","Display only. Explicit languages take precedence."))
      .addDropdown(t=>t.addOption("",tr77("不设置","None")).addOptions(syntax.labels).setValue(s.fence77).onChange(value=>{
        s.fence77=value;
        for(const {view} of this.app.workspace.getLeavesOfType("markdown")){
          view.editor?.cm?.dispatch({});
          if(view.getMode?.()==="preview")view.previewMode?.rerender(true);
        }
        return p.saveData(s);
      }));
    networkPanel77(host,p);
    section("tables","table-2",tr77("表格增强","Tables"));
    head(tr77("Markdown 表格增强","Markdown tables"));
    const tableToggle=(el,key,title,desc="")=>new Setting(el).setName(title).setDesc(desc).addToggle(t=>t.setValue(!!s[key]).onChange(async value=>{
      s[key]=value;
      p.syncTables77();
      t.setValue(s[key]);
      options.hidden=!s.tables77;
      await p.saveData(s);
    }));
    tableToggle(host,"tables77",tr77("启用表格增强","Enable table enhancements"),
      tr77("拖动列线同步同列数表格，双击恢复列宽。悬停复制单元格，统一表头和标题间距。","Drag borders to resize tables with the same column count. Double-click to reset. Hover to copy cells. Normalize headers and spacing."));
    const options=host.createDiv("fm77-text-options");
    options.hidden=!s.tables77;
    tableToggle(options,"tableBold77",tr77("表头加粗","Bold table headers"));
    tableToggle(options,"tablePlain77",tr77("表格链接使用正文样式","Use plain text styling for table links"));
    tableToggle(options,"tableInert77",tr77("禁止鼠标点击表格链接","Disable mouse clicks on table links"));
    host=focus;
    head(tr77("专注模式","Focus mode"));
    for(const [key,title,desc] of [
      ["focusMode77",tr77("开启专注模式","Enable focus mode"),tr77("阅读时将其他名称显示为灰色短条。将鼠标移回或用快捷键返回即可恢复。","Show gray bars in place of other names. Hover or return by keyboard to reveal them.")],
      ["focusIcons77",tr77("保留一级菜单图标","Keep top-level icons"),tr77("专注时以灰度显示一级目录图标。","Show top-level icons in grayscale while reading.")]
    ])new Setting(host).setName(title).setDesc(desc).addToggle(t=>t.setValue(s[key]).onChange(value=>{
      s[key]=value;p.refreshFocus77();return p.saveData(s);
    }));
    host=layout;
    head(tr77("双栏外观","Layout"));
    new Setting(host).setName(tr77("一级栏宽度（像素）","First pane width (px)"))
      .setDesc(tr77("按设备保存。拖动外侧边界只调整二级栏，双击内部分隔线恢复默认宽度。","Saved on this device. Drag the outer edge to resize the second pane. Double-click the divider to reset."))
      .addSlider(t=>t.setLimits(88,Math.max(560,p.leftPx77||0),1).setValue(p.leftPx77||160).setDynamicTooltip().onChange(v=>p.setWidth77(v)));
    slider("height", tr77("\u884C\u9AD8\uFF08\u50CF\u7D20\uFF09", "Row height (px)"), 26, 46);
    toggle("icons", tr77("\u663E\u793A\u6587\u4EF6\u548C\u6587\u4EF6\u5939\u56FE\u6807", "Show file and folder icons"), tr77("\u5185\u7F6E 86 \u6761\u6587\u4EF6\u7C7B\u578B\u89C4\u5219", "Includes 86 file type rules."));
    toggle("tabIcons77", tr77("标签页同步文件图标", "Show file icons in tabs"), tr77("在标签标题左侧使用与文件列表相同的图标。", "Match each tab icon to the file list."));
    toggle("marks", tr77("\u663E\u793A\u7BAD\u5934\u548C\u5706\u70B9", "Show arrows and dots"));
    toggle("lines", tr77("\u663E\u793A\u5C42\u7EA7\u5F15\u5BFC\u7EBF", "Show indentation guides"));
    host=focus;
    head(tr77("键盘导航","Keyboard navigation"));
    const mod77=Platform.isMacOS?"Option":"Alt";
    toggle("focusShortcut77",tr77("列表与正文间切换焦点","Switch focus between list and document"),
      tr77(`在文件行按 ${mod77} + → 进入正文，按 ${mod77} + ← 返回。鼠标点击正文后也可返回。`,
        `On a file, press ${mod77} + → to focus the document and ${mod77} + ← to return. Returning also works after clicking the document.`));
    section("files","folder-open",tr77("文件操作","File actions"));
    toggle("desktopPrompt77",tr77("文件操作提示","File transfer prompts"),tr77("移到桌面前确认，移动、复制或粘贴成功后提示。关闭后直接移动到桌面。外部拖入始终静默，重名和失败仍会提示。","Confirm moves to the desktop and show successful moves, copies and pastes. When off, desktop moves are immediate. Imports stay silent. Conflicts and failures are always shown."));
    head(tr77("外部应用","External apps"));
    const choice=()=>p.silent77?"direct":s.external77?"confirm":"system";
    new Setting(host).setName(tr77("用外部应用打开文件","Open with external apps")).setDesc(tr77("直接打开可能运行程序或脚本，仅适用于可信文件。跳过确认的偏好仅保存在本机当前库。","Opening directly may run programs or scripts. Only use it for trusted files. Skipping confirmation applies to this vault on this device.")).addDropdown(d=>{
      d.addOption("confirm",tr77("显示应用并确认","Show app and confirm")).addOption("system",tr77("使用 Obsidian 提示","Obsidian prompt")).addOption("direct",tr77("直接打开","Open directly")).setValue(choice()).onChange(v=>{
        p.setSilent77(v==="direct");
        if(v!=="direct")s.external77=v==="confirm";
        d.setValue(choice());p.changed();
      });
    });
    toggle("code", tr77("\u53F3\u952E\u663E\u793A\u300C\u7528 VS Code \u6253\u5F00\u300D", "Show \u201COpen in VS Code\u201D in menus"));
    section("reset","rotate-ccw",tr77("重置设置","Reset"));
    select(this.category77||"layout");
    new Setting(host).setName(tr77("\u6062\u590D\u9ED8\u8BA4\u8BBE\u7F6E", "Reset settings")).addButton((b) => b.setButtonText(tr77("\u6062\u590D\u9ED8\u8BA4", "Reset")).onClick(() => {
      p.setSilent77(false);
      p.defaultWidth77();
      s.tableWidths77={};
      Object.assign(s, defaults, { colors: {}, order: [], customMap: {}, typeIcons: {}, sort77:{}, manual77:{}, netOff77:[] });
      p.syncTables77();
      p.applyNetwork77();
      p.refreshFocus77();
      for (const { view } of editorLeaves77(this.app)) view.wrap77?.();
      p.changed();
      this.display();
    }));
  }
};
var Explorer = class extends ItemView {
  constructor(leaf, p) {
    super(leaf);
    // Handle the platform close shortcut before Obsidian's global keymap.
    this.scope = new (require("obsidian").Scope)(this.app.scope);
    this.scope.register(["Mod"], "w", (event) => {
      if (event.repeat || event.isComposing) return false;
      const workspace = this.app.workspace;
      const target = workspace.getMostRecentLeaf(workspace.rootSplit);
      if (!target || target.view.getViewType() === ID || target.getRoot() !== workspace.rootSplit ||
          target.view.containerEl.ownerDocument !== this.containerEl.ownerDocument) return false;
      if (target.view.getViewType() === "empty") {
        let other = false;
        workspace.iterateRootLeaves((leaf) => { if (leaf !== target) other = true; });
        if (!other) return false;
      }
      this.lastClick77 = null;
      if (target.pinned) target.setPinned(false);
      else target.detach();
      return false;
    });
    this.p = p;
    this.s = p.s;
    this.chosen = /* @__PURE__ */ new Set();
    this.opened = /* @__PURE__ */ new Set();
    this.pages = /* @__PURE__ */ new Map();
    this.query = "";
    this.flat = false;
  }
  getViewType() {
    return ID;
  }
  getDisplayText() {
    return NAME;
  }
  getIcon() {
    return "folders";
  }
  getState() {
    return { ...super.getState(), folder: this.root?.path || this.startPath || "/" };
  }
  async setState(state, result) {
    await super.setState(state, result);
    this.startPath = state?.folder;
    if (!this.startPath) return;
    const f = this.app.vault.getAbstractFileByPath(this.startPath || "/");
    if (this.list && dir(f) && f.parent === this.app.vault.getRoot() && this.root !== f) this.select(f);
  }
  async onOpen() {
    const { vault, workspace: w } = this.app;
    const host = this.contentEl;
    host.empty();
    host.addClass("fm77");
    const base = vault.getRoot();
    this.root = vault.getAbstractFileByPath(this.startPath || w.getActiveFile()?.path.split("/")[0] || "/");
    if (!dir(this.root) || this.root.parent !== base) this.root = this.notebooks()[0] || base;
    const left = host.createDiv("fm77-left"), split = host.createDiv("fm77-split"), right = host.createDiv("fm77-right");
    const applyWidth = () => {
      if (!this.p.leftPx77 && host.clientWidth > 0)
        this.p.setWidth77(host.clientWidth * this.s.width / 100);
      if (this.p.leftPx77) host.style.setProperty("--fm77-w", this.p.leftPx77+"px");
    };
    // Migrate once, after the dock has a real width. Hidden tabs can start at zero.
    let disposed = false, observer;
    w.onLayoutReady(() => {
      if (disposed) return;
      applyWidth();
      if (!this.p.leftPx77) {
        observer = new ResizeObserver(() => {
          applyWidth();
          if (this.p.leftPx77) observer.disconnect();
        });
        observer.observe(host);
      }
    });
    this.register(()=>{disposed=true;observer?.disconnect()});
    let drag;
    split.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) return;
      drag = {id:e.pointerId, start:e.clientX, width:left.getBoundingClientRect().width};
      split.setPointerCapture(e.pointerId);
    };
    split.onpointermove = e => {
      if (!drag || drag.id!==e.pointerId || !split.hasPointerCapture(e.pointerId)) return;
      const px = Math.min(host.clientWidth-81, drag.width+e.clientX-drag.start);
      this.p.setWidth77(px, false);
      host.style.setProperty("--fm77-w", this.p.leftPx77+"px");
    };
    split.onpointerup = split.onlostpointercapture = split.onpointercancel = e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag=null;
      this.p.setWidth77(this.p.leftPx77);
    };
    split.ondblclick = () => this.p.setWidth77(host.clientWidth * .4);
    const a = left.createDiv("fm77-bar"), b = right.createDiv("fm77-bar");
    this.settings77 = action(a, "settings-2", tr77("77 File Manager \u8BBE\u7F6E", "77 File Manager settings"), () => this.p.preferences());
    this.leftFile = w.getActiveFile()?.parent === base ? w.getActiveFile() : null;
    this.left = left.createDiv("fm77-list");
    this.fold = action(b, "chevrons-up-down", tr77("\u5168\u90E8\u5C55\u5F00", "Expand all"), () => {
      const close = this.flat || this.opened.size > 0;
      this.flat = false;
      this.opened.clear();
      this.bulk = !close;
      if (this.bulk && this.root !== base) {
        const stack = [this.root];
        while (stack.length) {
          for (const f of stack.pop().children) if (dir(f) && !f.name.startsWith(".")) {
            this.opened.add(f);
            stack.push(f);
          }
        }
      }
      this.list.scrollTop = 0;
      this.searchBox(false);
    });
    this.sortButton77 = action(b,"arrow-down-wide-narrow",tr77("排序","Sort"),()=>this.sortMenu77());
    this.sortButton77.addClass("fm77-sort");
    this.sortButton77.setAttribute("aria-haspopup","menu");
    this.search = action(b, "search", tr77("\u641C\u7D22\u5F53\u524D\u76EE\u5F55\u548C\u5B50\u76EE\u5F55", "Search this folder and subfolders"), () => this.searchBox(this.input.hidden));
    this.input = right.createEl("input", { type: "search", placeholder: tr77("\u641C\u7D22\u6587\u4EF6\u540D\u6216\u8DEF\u5F84\u2026", "Search by name or path\u2026"), cls: "fm77-search" });
    this.input.hidden = true;
    this.input.oninput = () => {
      this.query = this.input.value.trim().toLowerCase();
      clearTimeout(this.delay);
      this.delay = setTimeout(() => {
        this.list.scrollTop = 0;
        this.render77();
      }, 120);
    };
    this.input.onkeydown = (e) => {
      if (e.key === "Escape") this.searchBox(false);
    };
    this.nav77=right.createDiv("fm77-crumbs");
    this.list = right.createDiv("fm77-list");
    require("./focus").sidebar(this);
    this.wireTransfer77(host,base);
    this.wireKeys77(host);
    this.left.tabIndex=this.list.tabIndex=0;
    // Nested creation retains its target. Blank-space copying always uses the pane root.
    left.oncontextmenu=right.oncontextmenu=e=>{
      if(e.target.closest(".fm77-row,button,input,textarea,.clickable-icon,[contenteditable=true]"))return;
      const root=e.currentTarget===left?base:this.root;
      this.p.blankMenu(e,e.target.closest(".fm77-branch")?.folder77||root,root);
    };
    this.closed77=false;
    this.orderCache77=new WeakMap();
    this.dates77=new WeakMap();
    this.dateQueue77=[];
    this.register(()=>{this.closed77=true;this.dateQueue77.length=0});
    this.registerEvent(vault.on("modify",f=>{
      if (!["mtime","size"].includes(this.sortRule77().by) || !f.path.startsWith(this.root.path+"/")) return;
      clearTimeout(this.redraw);
      this.redraw=setTimeout(()=>this.render77(),250);
    }));
    for (const type of ["create", "delete", "rename"]) this.registerEvent(vault.on(type, (f) => {
      this.orderCache77=new WeakMap();
      this.dates77=new WeakMap(); this.dateQueue77.length=0;
      if (type === "delete") {
        this.opened.delete(f);
        this.pages.delete(f);
        if (this.root === f) this.root = base;
      }
      clearTimeout(this.redraw);
      this.redraw = setTimeout(() => this.render77(), 100);
    }));
    this.followTabs77(w,base);
    w.onLayoutReady(()=>{if(!this.closed77)this.p.refreshFocus77?.()});
    this.register(() => {
      clearTimeout(this.redraw);
      clearTimeout(this.delay);
    });
    this.render77();
  }
  followTabs77(w,base){
    let current;
    const syncFile=f=>{
      if(f && current===f)return;
      current=f;
      if(this.root)this.crumbs77(f?.parent);
      this.leftFile = f?.parent === base ? f : null;
      this.chosen.clear();
      if (f && this.keyOwner77()!==f && this.contentEl.ownerDocument.activeElement?.entry!==f) this.locate(f);
      else this.highlight(f);
    };
    this.registerEvent(w.on("file-open",syncFile));
    this.registerEvent(w.on("active-leaf-change",leaf=>{
      const f=leaf?.view.file;
      if(f&&leaf.getRoot()===w.rootSplit)syncFile(f);
    }));
  }
  jump77(folder){
    const base=this.app.vault.getRoot();
    let first=folder;
    while(first.parent&&first.parent!==base)first=first.parent;
    if(first.parent!==base)return;
    this.root=first;
    this.bulk=false;
    this.opened=openPath(folder,first);
    this.recentFolder77=folder;
    this.flat=false;
    this.leftFile=null;
    this.target=this.focusAfter77||folder;
    this.pages.delete("flat");
    this.list.scrollTop=0;
    this.searchBox(false);
    this.target=null;
    this.left.querySelector(".fm77-top.is-active")?.scrollIntoView({block:"nearest"});
    if(first!==folder){
      this.focusEntry(folder);
      this.list.querySelector(":focus")?.scrollIntoView({block:"start"});
    }
    this.app.workspace.requestSaveLayout();
  }
  crumbs77(folder){
    const path=[];
    for(let f=folder;f&&!f.isRoot();f=f.parent)path.unshift(f);
    if(path[0]!==this.root)path.splice(0,path.length,this.root);
    const nav=this.nav77;
    const key=path.map(f=>f.path).join("\0");
    if(nav.key77===key&&nav.folder77===folder)return;
    nav.folder77=folder;
    nav.key77=key;
    nav.empty();
    for(const f of path){
      if(nav.childElementCount)setIcon(nav.createSpan(),"chevron-right");
      const b=nav.createEl("button",{text:f.name,attr:{title:f.path}});
      b.onclick=()=>this.jump77(f);
    }
    nav.scrollLeft=nav.scrollWidth;
  }
  // Only the painted title waits for the second click. File I/O starts immediately.
  previewTitle77(leaf) {
    const title = leaf?.tabHeaderEl?.querySelector(".workspace-tab-header-inner-title");
    if (!title?.textContent) return;
    const text = title.textContent;
    title.setAttribute("data-fm77-title", text);
    const win = title.ownerDocument.defaultView;
    let done = false;
    const clear = () => {
      if (done) return;
      done = true;
      title.removeAttribute("data-fm77-title");
      win.clearTimeout(expiry);
      if (this.clearPreview77 === clear) this.clearPreview77 = null;
    };
    this.clearPreview77 = clear;
    const expiry = win.setTimeout(clear, 280);
    return { hold() { win.clearTimeout(expiry); }, clear };
  }
  async click77(f, e) {
    const w = this.app.workspace;
    if (this.closed77 || this.app.vault.getAbstractFileByPath(f.path) !== f) return;
    const previous = this.lastClick77;
    this.lastClick77 = null;
    const twice = e.detail === 2 && previous?.file === f && !e.ctrlKey && !e.metaKey;
    if (!twice) this.clearPreview77?.();
    if (e.ctrlKey || e.metaKey) return this.p.openEntry(f, true);
    if (e.detail === 2 && previous?.file === f) {
      previous.preview?.hold();
      try {
        await previous.task;
        if (previous.reused) return;
        if (this.closed77 || this.app.vault.getAbstractFileByPath(f.path) !== f) return;
        const { leaf: leaf2, state, scroll } = previous;
        const current = w.getMostRecentLeaf();
        // The first click already consumed a blank tab or opened a new leaf.
        if (current?.view?.file !== f || current !== leaf2 || state?.type === "empty" || state?.state?.file === f.path) return;
        await this.p.openEntry(f, true);
        const next = w.getMostRecentLeaf();
        if (next !== leaf2 && leaf2 === current && leaf2.view?.file === f && state?.state?.file && state.state.file !== f.path && !state.pinned) {
          await leaf2.setViewState({ ...state, active: false });
          if (scroll) leaf2.setEphemeralState?.(scroll);
          if (w.getMostRecentLeaf() === leaf2 && next?.view?.file === f) w.setActiveLeaf(next, { focus: true });
        }
        return;
      } finally {
        previous.preview?.clear();
      }
    }
    const leaf = w.getMostRecentLeaf();
    const origin = this.contentEl.ownerDocument.activeElement;
    const hit = { file: f, leaf, state: leaf?.getViewState(), scroll: leaf?.getEphemeralState?.() };
    this.lastClick77 = hit;
    // Consult only the main workspace. Include deferred tabs restored at startup.
    let existing;
    w.iterateRootLeaves((candidate) => {
      if (candidate.view?.file !== f && !(candidate.isDeferred && candidate.getViewState()?.state?.file === f.path)) return;
      if (!existing || candidate === leaf) existing = candidate;
    });
    if (existing) {
      hit.reused = true;
      hit.task = (async () => {
        const header = existing.tabHeaderEl;
        header?.classList.add("fm77-reveal");
        await w.revealLeaf(existing);
        if (this.lastClick77 && this.lastClick77 !== hit) return;
        w.setActiveLeaf(existing, { focus: false });
      })();
    } else {
      if (e.detail === 1 && hit.state?.state?.file && !hit.state.pinned &&
          (this.p.asText(f) || this.app.viewRegistry.getTypeByExtension?.(f.extension.toLowerCase()))) {
        hit.preview = this.previewTitle77(leaf);
      }
      hit.task = this.p.openEntry(f, false);
    }
    await hit.task;
    if (this.lastClick77 === hit && origin?.entry === f) {
      const target = origin.isConnected ? origin : [...this.contentEl.querySelectorAll(".fm77-file")].find((r) => r.entry === f);
      target?.focus({ preventScroll: true });
    }
  }
  searchBox(show) {
    if(show)this.showSecond77?.();
    this.input.hidden = !show;
    this.search.toggleClass("is-active", show);
    if (show) this.input.focus();
    else {
      this.query = "";
      this.input.value = "";
    }
    this.render77();
  }
  select(folder) {
    this.showSecond77?.();
    this.leftFile = null;
    this.bulk = false;
    this.root = folder;
    this.anchor = null;
    this.chosen.clear();
    this.opened.clear();
    this.pages.clear();
    this.flat = false;
    this.list.scrollTop = 0;
    this.searchBox(false);
    this.app.workspace.requestSaveLayout();
  }
  locate(file) {
    this.leftFile = file.parent === this.app.vault.getRoot() ? file : null;
    // Reuse a loaded row when following an editor switch. Explicit path jumps
    // still reset search and flat mode.
    const loaded=this.fileRows77?.get(file);
    if(loaded && !this.query && !this.flat && this.list.contains(loaded)){
      this.highlight(file);
      this.scrollRow77(loaded);
      this.left.querySelector(".is-active")?.scrollIntoView({block:"nearest"});
      return;
    }
    const parents = [];
    let p = file.parent;
    while (p && !p.isRoot()) {
      parents.unshift(p);
      p = p.parent;
    }
    if (!parents.length) {
      if(this.query||this.flat){this.flat=false;this.searchBox(false)}
      this.highlight(file);
      this.left.querySelector(".fm77-file.is-active")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (this.bulk && this.root === parents[0] && parents.slice(1).every((f) => this.opened.has(f))) {
      this.target = file;
      this.searchBox(false);
      this.target = null;
      this.list.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
      return;
    }
    this.bulk = false;
    this.root = parents.shift();
    this.opened = new Set(parents.reverse());
    this.flat = false;
    this.target = file;
    this.searchBox(false);
    this.target = null;
    this.app.workspace.requestSaveLayout();
    this.list.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
    this.left.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
  }
  notebooks() {
    const rank = new Map(this.s.order.map((name, i) => [name, i]));
    return this.app.vault.getRoot().children.filter((f) => dir(f) && !f.name.startsWith(".")).sort((a, b) => (rank.get(a.path) ?? Infinity) - (rank.get(b.path) ?? Infinity) || cmp(a.name, b.name));
  }
  sortRule77() {
    const rule = this.s.sort77["/" + this.root.path];
    return rule && ["name","type","ctime","mtime","size","manual"].includes(rule.by)
      ? rule : { by: "type", desc: false };
  }
  sortLabels77() {
    return {
      name: [tr77("文件名","Name"), "text"],
      type: [tr77("文件类型","File type"), "shapes"],
      ctime: [tr77("创建时间","Date created"), "calendar-plus"],
      mtime: [tr77("修改时间","Date modified"), "clock"],
      size: [tr77("文件大小","File size"), "hard-drive"],
      manual: [tr77("自定义顺序","Custom order"), "arrow-up-down"]
    };
  }
  setSort77(by, desc) {
    const key = "/" + this.root.path;
    if (by) this.s.sort77[key] = { by, desc: !!desc };
    else delete this.s.sort77[key];
    if (by === "manual") {
      this.query = this.input.value = "";
      this.input.hidden = true;
      this.search.removeClass("is-active");
      this.flat = false;
    }
    this.list.scrollTop = 0;
    return this.p.changed().catch(() => new Notice(tr77("排序保存失败","Could not save sort order")));
  }
  sortMenu77() {
    if (this.root.isRoot()) return;
    const rule = this.sortRule77(), menu = new Menu(), root = this.root;
    const item = (title, icon, checked, fn) => menu.addItem(i => i.setTitle(title).setIcon(icon).setChecked(checked).onClick(() => {
      if (root === this.root) return fn();
    }));
    for (const [key,[label,icon]] of Object.entries(this.sortLabels77())) {
      if (key === "manual") menu.addSeparator();
      item(label,icon,rule.by === key,()=>this.setSort77(key, rule.by === key ? rule.desc : ["ctime","mtime","size"].includes(key)));
    }
    if (rule.by !== "manual") {
      menu.addSeparator();
      const time = ["ctime","mtime"].includes(rule.by);
      item(time ? tr77("升序 · 最早在前","Ascending · Oldest first") : tr77("升序","Ascending"), "arrow-up",!rule.desc,()=>this.setSort77(rule.by,false));
      item(time ? tr77("降序 · 最新在前","Descending · Newest first") : tr77("降序","Descending"), "arrow-down",!!rule.desc,()=>this.setSort77(rule.by,true));
    }
    if (this.s.sort77["/"+root.path]) {
      menu.addSeparator();
      menu.addItem(i => i.setTitle(tr77("跟随默认设置","Use default sorting")).setIcon("rotate-ccw").onClick(()=>{if(root===this.root)return this.setSort77(null)}));
    }
    const rect = this.sortButton77.getBoundingClientRect();
    menu.showAtPosition({x:Math.round(rect.left),y:Math.round(rect.bottom+4)});
  }
  // TFolder has no stat. Read only visible directories, never walk their contents.
  readDates77(folders) {
    const adapter = this.app.vault.adapter;
    for (const f of folders) if (dir(f) && !this.dates77.has(f)) {
      this.dates77.set(f,null);
      this.dateQueue77.push(f);
    }
    if (this.dateBusy77 || !this.dateQueue77.length) return;
    this.dateBusy77 = true;
    const drain = async () => {
      while (!this.closed77 && this.dateQueue77.length) {
        await Promise.all(this.dateQueue77.splice(0,8).map(async f => {
          const path = f.path;
          try {
            const stat = await require("fs").promises.stat(adapter.getFullPath(path));
            if (f.path === path && this.dates77.get(f) === null)
              this.dates77.set(f,{ctime:stat.birthtimeMs,mtime:stat.mtimeMs});
          } catch { if (this.dates77.get(f) === null) this.dates77.set(f,{}); }
        }));
      }
      this.dateBusy77 = false;
      if (!this.closed77 && ["ctime","mtime"].includes(this.sortRule77().by)) this.render77();
    };
    void drain();
  }
  ordered77(folder, entries, flat = false) {
    const {by,desc} = this.sortRule77(), sign = desc ? -1 : 1;
    if (by === "manual" && !flat) {
      const order = this.s.manual77["/"+folder.path];
      const rank = new Map((Array.isArray(order) ? order : []).map((n,i)=>[n,i]));
      return entries.sort((a,b)=>(rank.get(a.name) ?? Infinity)-(rank.get(b.name) ?? Infinity) || compare(a,b));
    }
    const time = by==="ctime" || by==="mtime";
    if (time) this.readDates77(entries);
    const value = f => dir(f) ? this.dates77.get(f)?.[by] : f.stat?.[by];
    return entries.sort((a,b)=>{
      if (dir(a)!==dir(b)) return compare(a,b);
      let n=0;
      if (by==="type" && !dir(a)) n=cmp(fileType(a),fileType(b));
      if (time || (by==="size" && !dir(a))) {
        const x=value(a),y=value(b);
        if (Number.isFinite(x)!==Number.isFinite(y)) return Number.isFinite(x)?-1:1;
        n=x-y;
      }
      return sign*(n || cmp(a.name,b.name) || cmp(a.path,b.path));
    });
  }
  move77(f, target, after, fromDrop=false) {
    const parent=f.parent;
    if (!parent || parent!==target.parent || this.flat || this.query || (!fromDrop && this.sortRule77().by!=="manual")) return;
    const order=this.ordered77(parent,parent.children.filter(x=>!x.name.startsWith(".")));
    if (!order.includes(f)||!order.includes(target)||f===target) return;
    order.splice(order.indexOf(f),1);
    order.splice(order.indexOf(target)+Number(after),0,f);
    const k="/"+this.root.path,pk="/"+parent.path,old=this.s.manual77[pk],sort=this.s.sort77[k];
    this.p.remember77([{restore:async()=>{
      if(old)this.s.manual77[pk]=old;else delete this.s.manual77[pk];
      if(sort)this.s.sort77[k]=sort;else delete this.s.sort77[k];
      await this.p.changed();
    }}]);
    if (fromDrop) this.s.sort77["/"+this.root.path]={by:"manual",desc:false};
    this.s.manual77["/"+parent.path]=order.map(x=>x.name);
    this.focusAfter77=f;
    const saved=this.p.changed().catch(()=>new Notice(tr77("顺序保存失败","Could not save order")));
    this.focusEntry(f);
    this.focusAfter77=null;
    return saved;
  }
  wireTransfer77(host, base) {
    const doc=host.ownerDocument, win=doc.defaultView;
    let drag,marked,ghost,ignoreClick=false;
    const clear=()=>{
      marked?.classList.remove("fm77-before","fm77-after","fm77-drop");
      marked=null;
    };
    const stop=()=>{
      const prev=drag;
      clear();drag=null;
      ghost?.remove();ghost=null;
      if(prev?.row.hasPointerCapture(prev.id))prev.row.releasePointerCapture(prev.id);
    };
    const outside=e=>e.clientX<0||e.clientY<0||e.clientX>=win.innerWidth||e.clientY>=win.innerHeight;
    const coords=e=>doc.elementFromPoint(e.clientX,e.clientY);
    const mark=hit=>{
      clear();
      if(!hit)return;
      marked=hit.row;
      marked.classList.add(hit.order?(hit.after?"fm77-after":"fm77-before"):"fm77-drop");
    };
    // Files are drop surfaces for their parent. Folder rows remain direct targets.
    const destination=el=>{
      if(!el)return;
      const left=this.left.contains(el);
      if(!left&&!this.list.contains(el)&&!this.nav77.contains(el))return;
      const row=el.closest(".fm77-row");
      if(dir(row?.entry))return {row,dest:row.entry};
      const branch=el.closest(".fm77-branch");
      return {row:branch||(left?this.left:this.list),dest:row?.entry?.parent||branch?.folder77||(left?base:this.root)};
    };
    const target=(e,files=drag.files)=>{
      const el=coords(e), hit=destination(el);
      if(!hit)return;
      const row=el.closest(".fm77-row"), f=row?.entry;
      if(f&&files.includes(f))return;
      if(f&&this.list.contains(el)&&!this.flat&&!this.query&&files.length===1&&files[0].parent===f.parent){
        const box=row.getBoundingClientRect(),at=(e.clientY-box.top)/box.height;
        if(!dir(f)||at<.24||at>.76)return {row,order:f,after:at>.5};
      }
      if(!hit.dest||files.some(x=>this.p.inside77(x,hit.dest))||files.every(x=>x.parent===hit.dest))return;
      return hit;
    };
    this.topDrop77=(e,folder)=>{
      const hit=target(e,[folder]);
      return hit?.dest&&this.list.contains(hit.row)?hit:null;
    };
    // Keep the drag in the window until release. A text/plain drag can create
    // a Finder text clipping containing the Markdown link instead of the file.
    this.registerDomEvent(host,"pointerdown",e=>{
      ignoreClick=false;
      const row=e.target.closest(".fm77-row");
      if(!row||row.classList.contains("fm77-top")||e.button!==0||!e.isPrimary||e.ctrlKey||e.metaKey||e.target.closest(".fm77-path"))return;
      stop();
      const f=row.entry;
      drag={row,id:e.pointerId,x:e.clientX,y:e.clientY,files:this.chosen.has(f)?[...this.chosen]:[f]};
      row.setPointerCapture(e.pointerId);
    },true);
    this.registerDomEvent(host,"pointermove",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(!ghost){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
        this.lastClick77=null;
        ghost=doc.body.createDiv({cls:"fm77-drag-label",text:drag.files[0].name+(drag.files.length>1?" +"+(drag.files.length-1):"")});
      }
      ghost.style.left=Math.max(0,Math.min(e.clientX+12,win.innerWidth-180))+"px";
      ghost.style.top=Math.max(0,Math.min(e.clientY+12,win.innerHeight-38))+"px";
      const list=coords(e)?.closest(".fm77-list");
      if(list&&host.contains(list)){
        const b=list.getBoundingClientRect();
        if(e.clientY<b.top+20)list.scrollTop-=14;
        else if(e.clientY>b.bottom-20)list.scrollTop+=14;
      }
      mark(target(e));
    });
    this.registerDomEvent(host,"pointerup",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){stop();return}
      const {files}=drag,hit=target(e);
      ignoreClick=true;
      stop();
      if(outside(e))this.p.moveOutside77(files);
      else if(hit?.order)this.move77(files[0],hit.order,hit.after,true);
      else if(hit?.dest)this.p.transfer77({files,cut:true},hit.dest);
      else if(files.length===1&&!dir(files[0])){
        const el=coords(e);
        const view=this.app.workspace.getLeavesOfType("markdown").find(l=>l.view.contentEl?.contains(el))?.view;
        const cm=view?.editor?.cm;
        if(cm&&!cm.state.readOnly&&el.closest(".cm-content")){
          const pos=cm.posAtCoords({x:e.clientX,y:e.clientY});
          if(pos!=null)cm.dispatch({changes:{from:pos,insert:this.app.fileManager.generateMarkdownLink(files[0],view.file?.path||"")}});
        }
      }
    });
    this.registerDomEvent(host,"click",e=>{
      if(ignoreClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();ignoreClick=false}
    },true);
    this.registerDomEvent(host,"lostpointercapture",e=>{if(drag?.id===e.pointerId)stop()});
    this.registerDomEvent(host,"pointercancel",stop);
    this.registerDomEvent(win,"blur",()=>{stop();this.cancelTop77?.()});
    this.registerDomEvent(win,"keydown",e=>{
      if(e.key!=="Escape")return;
      if(drag){ignoreClick=true;stop()}
      this.cancelTop77?.();
    },true);
    const incoming=e=>{
      if(!e.isTrusted||!Array.from(e.dataTransfer?.types||[]).includes("Files"))return;
      const hit=destination(e.target);
      const copy=Platform.isMacOS?e.altKey:e.ctrlKey;
      if(!hit)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.type!=="drop"){
        // Keep OS-side deletion disabled. The transfer handles the move itself.
        e.dataTransfer.dropEffect="copy";
        mark(hit);return;
      }
      stop();
      try{
        const {webUtils}=require("electron");
        const files=Array.from(e.dataTransfer.files);
        if(!files.length)for(const item of e.dataTransfer.items){
          const file=item.getAsFile();if(file)files.push(file);
        }
        const paths=files.map(f=>webUtils?.getPathForFile?.(f)||f.path);
        const indexed=paths.map(p=>p&&this.p.vaultEntry77(p));
        if(indexed.length&&indexed.every(Boolean)){
          this.p.transfer77({files:indexed,cut:!copy},hit.dest);
          return;
        }
        const dest=hit.dest===base?this.app.vault.adapter.getBasePath():this.app.vault.adapter.getFullPath(hit.dest.path);
        const initial=this.root;
        this.p.confirmTransfer77(paths,dest,false,name=>{
          // The vault watcher indexes the new entry asynchronously.
          const path=hit.dest===base?name:hit.dest.path+"/"+name;
          let attempts=0;
          const reveal=()=>{
            if(this.closed77||this.root!==initial)return;
            const file=this.app.vault.getAbstractFileByPath(path);
            if(!file){
              if(++attempts<12)win.setTimeout(reveal,150);
              return;
            }
            if(hit.dest!==base){
              this.focusAfter77=file;
              try{
                if(this.query||this.flat||hit.dest!==this.root&&!this.opened.has(hit.dest))this.jump77(hit.dest);
                else this.render77();
              }finally{this.focusAfter77=null}
            }else this.render77();
            const row=[...host.querySelectorAll(".fm77-row")].find(r=>r.entry===file);
            if(row){
              this.scrollRow77(row);
              if(!win.matchMedia("(prefers-reduced-motion: reduce)").matches)
                row.animate([{backgroundColor:"var(--background-modifier-hover)"},{backgroundColor:"transparent"}],{duration:850});
            }
          };
          win.setTimeout(reveal,160);
        },copy);
      }catch(err){new Notice(err.message)}
    };
    for(const type of ["dragenter","dragover","drop"])this.registerDomEvent(win,type,incoming,true);
    this.registerDomEvent(host,"dragleave",e=>{if(!host.contains(e.relatedTarget))clear()});
    this.registerDomEvent(doc,"dragend",stop,true);
    this.register(stop);
    this.registerDomEvent(host.ownerDocument,"keydown",e=>{
      if (e.key==="Escape" && this.p.clip77?.cut) this.p.setClip77([],false);
      if (!host.contains(e.target) || e.target.closest("input,textarea,[contenteditable=true]") || !(e.metaKey||e.ctrlKey) || e.altKey || e.shiftKey) return;
      const key=e.key.toLowerCase(), f=e.target.closest(".fm77-row")?.entry;
      if(key==="z"||key==="delete"||key==="backspace"){
        if(key!=="z"&&!f&&!this.chosen.size)return;
        e.preventDefault();e.stopImmediatePropagation();
        if(e.repeat||e.isComposing)return;
        this.lastClick77=null;
        if(key==="z")this.p.undo77();
        else this.p.confirmTrash(this.chosen.size&&(!f||this.chosen.has(f))?[...this.chosen]:[f]);
        return;
      }
      if (key==="v" && this.p.clip77) {
        e.preventDefault();e.stopPropagation();
        this.p.transfer77(this.p.clip77,dir(f)?f:f?.parent || (this.left.contains(e.target)?base:this.root));
      } else if (f && (key==="c" || key==="x")) {
        e.preventDefault();e.stopPropagation();
        this.p.setClip77(this.chosen.has(f)?[...this.chosen]:[f],key==="x");
      }
    },true);

  }
  reorderable(row, folder) {
    let drag;
    const clear = () => {
      row.removeClass("fm77-drag");
      drag?.surface?.removeClass("fm77-drop");
      drag?.target?.removeClass("fm77-before", "fm77-after");
    };
    row.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary || e.ctrlKey || e.metaKey) return;
      drag = { id: e.pointerId, x:e.clientX,y: e.clientY };
      this.cancelTop77=()=>{clear();drag=null;this.cancelTop77=null;this.blockClick=Date.now()+220};
      row.setPointerCapture(e.pointerId);
    };
    row.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId || !drag.active && Math.hypot(drag.x-e.clientX,drag.y-e.clientY) < 5) return;
      drag.active = true;
      clear();
      drag.target = null;
      row.addClass("fm77-drag");
      const box = this.left.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right){
        drag.surface=this.topDrop77(e,folder)?.row;
        drag.surface?.addClass("fm77-drop");
        return;
      }
      if (e.clientY < box.top + 18) this.left.scrollTop -= 12;
      if (e.clientY > box.bottom - 18) this.left.scrollTop += 12;
      const rows = Array.from(this.left.querySelectorAll(".fm77-top")).filter((r) => r !== row);
      if (!rows.length) return;
      const next = rows.find((r) => {
        const b = r.getBoundingClientRect();
        return e.clientY < b.top + b.height / 2;
      });
      drag.target = next || rows.at(-1);
      drag.after = !next;
      drag.target.addClass(next ? "fm77-before" : "fm77-after");
    };
    row.onlostpointercapture = row.onpointercancel = () => {
      this.cancelTop77=null;
      clear();
      drag = null;
    };
    row.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const { target, active, after } = drag;
      this.cancelTop77=null;
      clear();
      drag = null;
      if (!active) return;
      this.blockClick = Date.now() + 220;
      const win=row.ownerDocument.defaultView;
      if(e.clientX<0||e.clientY<0||e.clientX>=win.innerWidth||e.clientY>=win.innerHeight){
        this.p.moveOutside77([folder]);return;
      }
      const hit=this.topDrop77(e,folder);
      if(hit){this.p.transfer77({files:[folder],cut:true},hit.dest);return}
      if (!target) return;
      const order = this.notebooks().filter((f) => f !== folder);
      const index = order.indexOf(target.entry);
      if (index < 0) return;
      order.splice(index + Number(after), 0, folder);
      const old=this.s.order.slice();
      this.p.remember77([{restore:async()=>{this.s.order=old;await this.p.changed()}}]);
      this.s.order = order.map((f) => f.path);
      this.p.changed().catch(() => new Notice(tr77("\u987A\u5E8F\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u914D\u7F6E\u76EE\u5F55\u6743\u9650", "Could not save the order. Check folder permissions.")));
    };
  }
  highlight(active=this.app.workspace.getActiveFile()) {
    const selected = this.leftFile?.parent === this.app.vault.getRoot() ? this.leftFile : null;
    const leftMulti = [...this.chosen].some((f) => f.parent === this.app.vault.getRoot());
    for (const el of this.left.querySelectorAll(".fm77-top")) el.toggleClass("is-active", !selected && !leftMulti && el.entry === this.root);
    const current=selected||(active?.parent===this.app.vault.getRoot()?null:active);
    for(const el of this.contentEl.querySelectorAll(".fm77-file.is-active")){
      if(!(this.chosen.size?this.chosen.has(el.entry):el.entry===current))el.removeClass("is-active");
    }
    if(this.chosen.size)for(const f of this.chosen)this.fileRows77?.get(f)?.addClass("is-active");
    else this.fileRows77?.get(current)?.addClass("is-active");
  }
  drawIcon(row, f, solid) {
    if (!this.s.icons) return;
    const el = row.createSpan("fm77-icon");
    this.p.paintIcon77(el, f, solid);
  }
  row(host, f, depth, top = false) {
    const folder = dir(f), active = folder ? top ? this.root === f : this.opened.has(f) : this.app.workspace.getActiveFile() === f;
    const row = host.createDiv({ cls: "fm77-row " + (top && folder ? "fm77-top" : folder ? "fm77-dir" : "fm77-file"), attr: { role: "button", tabindex: "0", title: f.path } });
    row.entry = f;
    if(!folder)this.fileRows77.set(f,row);
    if (this.p.isCut77(f)) row.addClass("fm77-cut");
    if (top && folder) this.reorderable(row, f);
    row.toggleClass("is-active", active && (!folder || top));
    if (folder && !top) {
      row.setAttribute("aria-expanded", String(active));
      if (this.s.marks) {
        const marker = row.createSpan("fm77-mark");
        if (depth === 0) setIcon(marker, active ? "chevron-down" : "chevron-right");
        else marker.addClass("fm77-dot");
      }
    }
    if (top && folder && this.s.mode === "custom") {
      row.addClass("fm77-notebook");
      if (this.s.icons) this.p.decorate(row.createSpan("fm77-symbol"), this.p.preferred(f));
    } else if (top && folder && this.s.mode === "books" && !f.isRoot()) {
      row.addClass("fm77-notebook");
      row.style.setProperty("--book", this.p.bookColor(f));
      if (this.s.icons) row.createSpan("fm77-book");
    } else this.drawIcon(row, f, active);
    const name = top && folder && f.isRoot() ? this.app.vault.getName() : folder ? f.name : visibleName(f, this.s.suffix);
    row.createSpan({ cls: "fm77-name", text: name });
    if ((this.query || this.flat) && !top && f.parent !== this.root) {
      const path=row.createSpan({cls:"fm77-path",text:f.parent.path});
      path.onclick=e=>{e.stopPropagation();this.jump77(f.parent)};
    }
    const manual = !top && !this.query && !this.flat && this.sortRule77().by === "manual";

    row.oncontextmenu = (e) => {
      if (!this.chosen.has(f) || this.chosen.size < 2) return this.p.showEntryMenu(e, f, row);
      e.preventDefault();
      e.stopPropagation();
      const m = new Menu(), files = Array.from(this.chosen);
      this.p.transferMenu77(m,files,f.parent);
      m.addItem(i=>i.setTitle(tr77("移到桌面…","Move to desktop…")).setIcon("monitor").onClick(()=>this.p.desktop77(files)));
      m.addSeparator();
      m.addItem((i) => i.setTitle(tr77("\u590D\u5236 ", "Copy ") + files.length + tr77(" \u4E2A\u7EDD\u5BF9\u8DEF\u5F84", " absolute paths")).setIcon("copy").onClick(() => navigator.clipboard.writeText(files.map((x) => this.app.vault.adapter.getFullPath(x.path)).join("\n"))));
      m.addItem((i) => i.setTitle(tr77("\u53D6\u6D88\u591A\u9009", "Clear selection")).onClick(() => {
        this.chosen.clear();
        this.highlight();
      }));
      this.p.trashItem(m, files);
      m.showAtMouseEvent(e);
    };
    row.onclick = async (e) => {

      if(folder){this.lastClick77=null}
      if (top && folder) {
        if (Date.now() < (this.blockClick || 0)) return;
        this.select(f);
        this.left.querySelector(".fm77-top.is-active")?.focus({preventScroll:true});
        return;
      }
      if (folder) {
        if (this.query) {
          this.locateFolder(f);
          return;
        }
        if (this.s.single && !this.bulk) this.opened = openPath(this.opened.has(f) ? f.parent : f, this.root);
        else if (this.opened.has(f)) {
          for (const child of this.opened) if (child === f || child.path.startsWith(f.path + "/")) this.opened.delete(child);
          if (!this.opened.size) this.bulk = false;
        } else this.opened.add(f);
        this.recentFolder77=this.opened.has(f)?f:f.parent;
        this.render77();
        this.focusEntry(f);
        this.list.querySelector(":focus")?.scrollIntoView({ block: "nearest" });
        return;
      }
      if (e.shiftKey || e.altKey) {
        this.lastClick77=null;
        const visible = Array.from((top ? this.left : this.list).querySelectorAll(".fm77-file"), (r) => r.entry);
        const a = visible.indexOf(this.anchor), b = visible.indexOf(f);
        if (a < 0) this.chosen.clear();
        if (e.shiftKey && a >= 0) this.chosen = new Set(visible.slice(Math.min(a, b), Math.max(a, b) + 1));
        else {
          if (this.chosen.has(f)) this.chosen.delete(f);
          else this.chosen.add(f);
          this.anchor = f;
        }
        this.highlight();
        return;
      }
      this.leftFile = top ? f : null;
      this.chosen.clear();
      this.anchor = f;
      try {
        await this.click77(f,e);
      } catch {
        new Notice(tr77("\u65E0\u6CD5\u6253\u5F00\u6587\u4EF6\uFF0C\u53EF\u901A\u8FC7\u53F3\u952E\u5728\u7CFB\u7EDF\u4E2D\u663E\u793A", "Could not open the file. Right-click to reveal it in the system file manager."));
      }
    };
    row.onkeydown = (e) => {
      if (e.key === "Escape") {
        this.chosen.clear();
        this.highlight();
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        row.click();
        return;
      }
      if (manual && e.altKey && ["ArrowDown","ArrowUp"].includes(e.key)) {
        e.preventDefault();e.stopPropagation();
        const next=e.key==="ArrowDown",items=this.ordered77(f.parent,f.parent.children.filter(x=>!x.name.startsWith(".")));
        const sibling=items[items.indexOf(f)+(next?1:-1)];
        if(sibling)this.move77(f,sibling,next);
        return;
      }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const list=top?this.left:this.list;
        const down=e.key==="ArrowDown";
        const rows=list.querySelectorAll(down?".fm77-row,.fm77-more":".fm77-row");
        const i=Array.prototype.indexOf.call(rows,row)+(down?1:-1);
        let next=rows[i];
        if(!next && !down && i===-1){
          // A trailing page button hides the true last row. Expand only on wrap.
          let end=[...list.querySelectorAll(".fm77-row,.fm77-more")].pop();
          while(end?.classList.contains("fm77-more") && end.loadRest77){
            end.loadRest77();
            end=[...list.querySelectorAll(".fm77-row,.fm77-more")].pop();
          }
          next=end;
        }else if(!next && down && i===rows.length)next=rows[0];
        if(down&&next?.classList.contains("fm77-more")){
          next.click();
          next=list.querySelectorAll(".fm77-row,.fm77-more")[i];
        }
        if(top&&next){
          this.chosen.clear();this.anchor=null;
          const entry=next.entry;
          if(dir(entry)){
            this.select(entry);
            next=[...this.left.querySelectorAll(".fm77-row")].find(r=>r.entry===entry);
          }else{
            this.leftFile=entry;
            this.highlight();
          }
        }
        this.keyboardFocus77(next);
      }
      if ((e.key==="ArrowRight"||e.key==="ArrowLeft")&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        if(!e.repeat)this.arrow77(row,e.key==="ArrowRight");
      }
    };
    row.draggable=false;
    return row;
  }
  copyPath77(e,host){
    if(e.isComposing||!(e.code==="KeyC"||e.key==="c"||e.key==="C"))return;
    if(!(Platform.isMacOS?e.metaKey&&e.altKey&&!e.ctrlKey&&!e.shiftKey:
        Platform.isWin&&e.ctrlKey&&e.shiftKey&&!e.altKey&&!e.metaKey))return;
    if(!host.contains(e.target)||e.target.closest("input,textarea,[contenteditable=true]"))return;
    const f=e.target.closest(".fm77-row")?.entry;
    const files=this.chosen.size&&(!f||this.chosen.has(f))?[...this.chosen]:f?[f]:[];
    if(!files.length)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    const text=files.map(x=>this.app.vault.adapter.getFullPath(x.path)).join("\n");
    host.ownerDocument.defaultView.navigator.clipboard.writeText(text)
      .then(()=>new Notice(tr77("已复制路径","Path copied"),1200),err=>new Notice(err.message));
  }
  wireKeys77(host){
    const doc=host.ownerDocument,win=doc.defaultView;
    let owner=null,frame=0;
    // Scrolling beneath a stationary mouse can also generate pointer events.
    let px,py;
    const pointer=e=>{
      if(e.type==="pointerdown"||e.clientX!==px||e.clientY!==py){
        px=e.clientX;py=e.clientY;
        if(host.classList.contains("fm77-quiet"))this.focusSide77?.(true);
        if(host.classList.contains("fm77-keyboard"))host.removeClass("fm77-keyboard");
      }
    };
    this.registerDomEvent(host,"pointermove",pointer,true);
    this.registerDomEvent(host,"pointerdown",pointer,true);
    this.registerDomEvent(host,"keydown",e=>{
      if((e.target.entry||e.target===this.list||e.target===this.left)&&
        /^Arrow(Left|Right|Up|Down)$/.test(e.key)&&!e.isComposing&&!e.metaKey&&!e.ctrlKey)
        {this.lastClick77=null;host.addClass("fm77-keyboard");}
    },true);
    const release=()=>{
      owner=null;
      if(frame)win.cancelAnimationFrame(frame);
      frame=0;
    };
    this.register(release);
    const rowFor=()=>owner&&([...host.querySelectorAll(".fm77-row")].find(r=>r.entry===owner.entry));
    const eligible=target=>target===doc.body||target===doc.documentElement||
      !!target?.closest?.(".workspace-leaf-content .view-content, .workspace-leaf-content[data-type='pdf'], .workspace-leaf-content[data-type='excalidraw']");
    const restore=()=>{
      if(!owner||frame)return;
      frame=win.requestAnimationFrame(()=>{
        frame=0;
        if(!owner||host.contains(doc.activeElement)||!doc.hasFocus()||doc.querySelector(".modal-container,.menu")||!eligible(doc.activeElement))return;
        const row=rowFor();
        if(row?.isShown())row.focus({preventScroll:true});
        else release();
      });
    };
    const workspace=this.app.workspace;
    let pending=null;
    const heldArrows=new Set();
    const reset=()=>{heldArrows.clear();pending=null};
    this.register(reset);
    this.registerDomEvent(win,"pointerdown",reset,true);
    // A transient window blur during workspace restore must not forget the
    // return path. Cancel only unfinished work so it cannot steal focus.
    this.registerDomEvent(win,"blur",()=>{heldArrows.clear();pending=null});
    this.registerDomEvent(win,"keyup",e=>{heldArrows.delete(e.key)},true);
    const blocked=()=>doc.querySelector(".modal-container,.menu,.prompt");
    const enter=async row=>{
      const file=row.entry, token=pending={};
      release();
      this.lastClick77=null;
      this.chosen.clear();
      this.anchor=file;
      this.leftFile=this.left.contains(row)?file:null;
      const valid=()=>pending===token && !this.closed77 && host.isConnected && this.s.focusShortcut77 && !blocked();
      try{
        // During session restore the desired tab may exist before its view is loaded.
        // Resolve that exact tab, without a synthetic click or a timer on normal opens.
        let leaf;
        workspace.iterateRootLeaves(candidate=>{
          if(candidate.view?.file===file || (candidate.isDeferred && candidate.getViewState()?.state?.file===file.path)){
            if(!leaf || candidate===workspace.getMostRecentLeaf(workspace.rootSplit))leaf=candidate;
          }
        });
        if(leaf){
          await leaf.loadIfDeferred?.();
          if(!valid())return;
          leaf.tabHeaderEl?.classList.add("fm77-reveal");
          await workspace.revealLeaf(leaf);
        }else{
          await this.p.openEntry(file,false);
          leaf=workspace.getMostRecentLeaf(workspace.rootSplit);
        }
        if(!valid() || !leaf)return;
        const until=win.performance.now()+1500;
        for(;;){
          if(!valid() || leaf.view?.containerEl?.ownerDocument!==doc)return;
          const view=leaf.view;
          if(view.file===file && view.contentEl?.isConnected){
              workspace.setActiveLeaf(leaf, { focus: true });
              if (view.area77?.focus) view.area77.focus();
              else if (view.getMode?.() === "source" && view.editor?.focus) view.editor.focus();
              else {
                const area = view.containerEl.querySelector(".markdown-preview-view") || view.contentEl || view.containerEl;
                if (!area.hasAttribute("tabindex")) {
                  area.setAttribute("tabindex", "-1");
                  area.addEventListener("blur", () => {
                    if (area.getAttribute("tabindex") === "-1") area.removeAttribute("tabindex");
                  }, { once: true });
                }
                area.focus({ preventScroll: true });
              }
            if(!valid())return;
            if(view.contentEl.contains(doc.activeElement)){
              this.focusSide77?.(false);
              return;
            }
          }
          if(win.performance.now()>=until || leaf.getViewState()?.state?.file!==file.path)return;
          await new Promise(done=>win.requestAnimationFrame(done));
        }
      }catch(err){if(valid())new Notice(err.message)}
      finally{if(pending===token)pending=null}
    };
    this.registerDomEvent(win,"keydown",e=>{
      // Handle unmodified F2 on our rows before the workspace rename command.
      if(e.key==="F2"&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.isComposing&&
         host.contains(e.target)&&e.target.entry&&!e.target.entry.isRoot?.()&&!blocked()){
        e.preventDefault();e.stopImmediatePropagation();
        pending=null;
        if(!e.repeat)this.p.editName(e.target.entry,"rename");
        return;
      }
      if(e.key==="Alt")return;
      if(e.altKey||e.shiftKey)this.copyPath77(e,host);
      // Consume repeats only for a press handled here, even after focus has moved.
      if(!e.repeat)heldArrows.delete(e.key);
      if(e.repeat && heldArrows.has(e.key) && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.isComposing && !blocked()){
        e.preventDefault();e.stopImmediatePropagation();return;
      }
      pending=null;
      if(!this.s.focusShortcut77)return
      if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing||
        (e.key!=="ArrowRight"&&e.key!=="ArrowLeft")||blocked())return;
      const target=e.target;
      if(target.closest?.("input,textarea,select,.metadata-container,.inline-title,.document-search-container"))return;
      if(e.key==="ArrowRight"){
        if(!host.contains(target)||!target.entry)return;
        if(dir(target.entry)){
          if(!this.left.contains(target)||workspace.getMostRecentLeaf(workspace.rootSplit)?.view?.file)return;
          e.preventDefault();e.stopImmediatePropagation();
          if(!e.repeat){heldArrows.add(e.key);this.arrow77(target,true)}
          return;
        }
        const file=target.entry;
        if(!this.p.asText(file)&&!this.app.viewRegistry.getTypeByExtension?.(file.extension.toLowerCase()))return;
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat){heldArrows.add(e.key);void enter(target)}
        return;
      }
      if(!host.isShown()||e.repeat)return;
      if(host.contains(target))return;
      const leaf=workspace.getMostRecentLeaf(workspace.rootSplit);
      const view=leaf?.view,file=view?.file;
      const body=target===doc.body||target===doc.documentElement;
      if(view && view.containerEl.ownerDocument!==doc)return;
      let row;
      if(file){
        if(!body&&!view.contentEl?.contains(target))return;
        row=this.fileRows77?.get(file);
        if(!row){this.locate(file);row=this.fileRows77?.get(file)}
      }else{
        if(view && view.getViewType?.()!=="empty")return;
        if(!body&&!target.closest?.(".workspace-leaf-content[data-type=empty],.mod-root .workspace-tab-header-container"))return;
        row=this.left.querySelector(".fm77-top.is-active")||this.left.querySelector(".fm77-row");
      }
      if(!row?.isShown())return;
      e.preventDefault();e.stopImmediatePropagation();
      heldArrows.add(e.key);
      host.addClass("fm77-keyboard");
      this.keyboardFocus77(row);
      this.holdRow77(row);
    },true);
    this.holdRow77=row=>{owner={entry:row.entry}};
    this.keyOwner77=()=>owner?.entry;
    // A viewer can focus itself again after its document or canvas loads.
    // Explicit pointer interaction always hands control back to that viewer.
    this.registerDomEvent(win,"pointerdown",e=>{
      release();
      if(!host.contains(e.target))this.lastClick77=null;
    },true);
    this.registerDomEvent(win,"focusin",e=>{
      if(!owner)return;
      if(host.contains(e.target)){
        if(e.target.entry)owner.entry=e.target.entry;
        else if(e.target!==this.list&&e.target!==this.left)release();
      }else if(eligible(e.target))restore();
      else release();
    },true);
    this.registerDomEvent(host,"focusout",()=>{if(owner)restore()});
    this.registerDomEvent(win,"keydown",e=>{
      if(!owner)return;
      if(!/^Arrow(Left|Right|Up|Down)$/.test(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing){
        release();return;
      }
      if(host.contains(e.target))return;
      if(!eligible(e.target)||doc.querySelector(".modal-container,.menu")){release();return}
      const row=rowFor();
      if(!row?.isShown()){release();return}
      e.preventDefault();e.stopImmediatePropagation();
      row.focus({preventScroll:true});
      row.onkeydown(e);
    },true);
    for(const list of [this.left,this.list]){
      this.registerDomEvent(list,"click",e=>{
        if(e.button!==0||e.target.closest(".fm77-row,button,a,input,.clickable-icon"))return;
        this.chosen.clear();
        this.anchor=null;
        this.highlight();
        list.focus({preventScroll:true});
      });
      this.registerDomEvent(list,"keydown",e=>{
        if(e.target!==list||!/^Arrow(Left|Right|Up|Down)$/.test(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
        e.preventDefault();e.stopPropagation();
        const box=list.getBoundingClientRect();
        const first=[...list.querySelectorAll(".fm77-row")].find(row=>{
          const b=row.getBoundingClientRect();
          return b.top>=box.top-1&&b.top<box.bottom;
        })||list.querySelector(".fm77-row");
        if(first&&list===this.left&&dir(first.entry)){
          this.select(first.entry);
          this.keyboardFocus77(this.left.querySelector(".fm77-top.is-active"));
        }else if(first)this.keyboardFocus77(first);
        else if(list===this.list&&e.key==="ArrowLeft")this.keyboardFocus77([...this.left.querySelectorAll(".fm77-row")].find(r=>r.entry===this.root));
      });
    }
  }

  keyboardFocus77(row) {
    if (!row) return;
    this.focusSide77?.(true);
    row.focus({preventScroll:true});
    this.scrollRow77(row);
  }
  scrollRow77(row){
    row.scrollIntoView({block:"nearest",inline:"nearest"});
    // A sticky ancestor may cover the row even after scrollIntoView.
    if (!this.list.contains(row)) return;
    const box=this.list.getBoundingClientRect();
    let top=box.top;
    for(let branch=row.closest(".fm77-branch");branch;branch=branch.parentElement.closest(".fm77-branch")){
      const header=branch.previousElementSibling;
      if(header?.classList.contains("fm77-dir"))top=Math.max(top,header.getBoundingClientRect().bottom);
    }
    const y=row.getBoundingClientRect().top;
    if(y<top)this.list.scrollTop-=top-y;
  }
  arrow77(row,right) {
    const f=row.entry,top=this.left.contains(row);
    const find=(list,entry)=>Array.from(list.querySelectorAll(".fm77-row")).find(r=>r.entry===entry);
    this.lastClick77=null;
    if(right&&!dir(f)){
      this.holdRow77(row);
      row.click();
      return;
    }
    if(!right&&top)return;
    this.chosen.clear();
    this.anchor=null;
    if(right){
      if(top){
        this.showSecond77?.();
        if(this.root!==f||this.query||this.flat||this.leftFile)this.select(f);
        else this.highlight();
        if(this.firstDir77&&!this.list.querySelector(".fm77-dir")){
          this.focusAfter77=this.firstDir77;
          this.render77();
          this.focusAfter77=null;
        }
        this.keyboardFocus77(this.list.querySelector(".fm77-dir")||this.list.querySelector(".fm77-row")||find(this.left,f));
        return;
      }
      if(this.query)this.locateFolder(f);
      else if(!this.opened.has(f))row.click();
      else this.highlight();
      const parent=find(this.list,f);
      const branch=parent?.nextElementSibling;
      const child=branch?.folder77===f&&branch.querySelector(".fm77-row");
      this.keyboardFocus77(child||parent);
      this.crumbs77(f);
      return;
    }
    if (!this.flat && !this.query && dir(f) && this.opened.has(f)) {
      this.collapse77(f);
      this.crumbs77(f.parent);
      this.keyboardFocus77(find(this.list, f));
      return;
    }
    const parent=f.parent;
    if(!parent)return;
    if(this.flat||this.query){
      this.jump77(parent);
    }
    if(parent===this.root){
      this.leftFile=null;
      if(dir(f)&&this.opened.has(f))this.collapse77(f);
      this.highlight();
      this.crumbs77(parent);
      this.keyboardFocus77(find(this.left,parent));
      return;
    }
    this.collapse77(parent);
    this.crumbs77(parent.parent);
    this.keyboardFocus77(find(this.list,parent));
  }
  collapse77(folder){
    for(const child of this.opened)
      if(child===folder||child.path.startsWith(folder.path+"/"))this.opened.delete(child);
    if(!this.opened.size)this.bulk=false;
    this.recentFolder77=folder.parent;
    this.focusAfter77=folder;
    this.render77();
    this.focusAfter77=null;
  }

  focusEntry(f) {
    Array.from(this.list.querySelectorAll(".fm77-row")).find((r) => r.entry === f)?.focus({ preventScroll: true });
  }
  locateFolder(f) {
    this.bulk = false;
    if (this.s.single) this.opened.clear();
    this.flat = false;
    this.target = f;
    for (let p = f; p && p !== this.root; p = p.parent) this.opened.add(p);
    this.searchBox(false);
    this.target = null;
    this.focusEntry(f);
    this.list.querySelector(":focus")?.scrollIntoView({ block: "nearest" });
  }
  render77() {
    if (!this.list) return;
    this.chosen.clear();
    const host = this.contentEl, base = this.app.vault.getRoot();
    host.style.setProperty("--fm77-w", this.p.leftPx77 ? this.p.leftPx77+"px" : this.s.width+"%");
    host.style.setProperty("--fm77-h", this.s.height + "px");
    if (!this.bulk && this.s.single && this.opened.size) {
      let first = [...this.opened][0];
      if (!first?.parent) {
        this.opened.clear();
      } else this.opened = openPath(first, this.root);
    }
    host.toggleClass("fm77-lines", this.s.lines);
    const focused=host.ownerDocument.activeElement;
    const activeList=focused?.closest(".fm77-list");
    const previousEntry=activeList&&host.contains(activeList)?focused.entry:null;
    const y = this.list.scrollTop, x = this.left.scrollTop;
    this.fileRows77=new Map();
    this.left.empty();
    this.list.empty();
    const tops = this.notebooks();
    if (!tops.includes(this.root)) this.root = tops[0] || base;
    const current=this.app.workspace.getActiveFile()?.parent;
    this.crumbs77(this.opened.has(current)?current:this.s.single&&!this.bulk?this.opened.values().next().value||current:this.recentFolder77||current);
    const files = base.children.filter((f) => !dir(f) && !f.name.startsWith(".")).sort(compare);
    const groups = [files, tops];
    for (const f of groups[0]) this.row(this.left, f, 0, true);
    if (files.length && tops.length) this.left.createDiv("fm77-divider");
    for (const f of groups[1]) this.row(this.left, f, 0, true);
    const close = this.flat || this.opened.size;
    const rule=this.sortRule77();
    const manual=rule.by==="manual";
    const detail=manual?(this.query||this.flat?tr77("搜索与递归列表按名称显示","Flat results use name order"):tr77("直接拖动同级项目排序","Drag rows to reorder")):(rule.desc?tr77("降序","Descending"):tr77("升序","Ascending"));
    this.sortButton77.setAttribute("aria-label",tr77("排序","Sort")+" · "+this.sortLabels77()[rule.by][0]+" · "+detail);
    setIcon(this.sortButton77,manual?"arrow-up-down":rule.desc?"arrow-down-wide-narrow":"arrow-up-narrow-wide");
    setIcon(this.fold, close ? "chevrons-down-up" : "chevrons-up-down");
    this.fold.setAttribute("aria-label", close ? tr77("\u5168\u90E8\u6536\u8D77", "Collapse all") : tr77("\u5168\u90E8\u5C55\u5F00", "Expand all"));
    if (this.root === base) {
      this.list.createDiv({ cls: "fm77-empty", text: tr77("\u5728\u5DE6\u680F\u53F3\u952E\u65B0\u5EFA\u6587\u4EF6\u5939", "Right-click on the left to create a folder") });
      return;
    }
    const flat = this.query || this.flat;
    let found = [];
    if (flat) {
      const stack = [this.root];
      while (stack.length) {
        const parent = stack.pop();
        for (const f of parent.children) {
          if (f.name.startsWith(".")) continue;
          if (dir(f)) stack.push(f);
          if (this.query ? f.path.slice(this.root.isRoot() ? 0 : this.root.path.length + 1).toLowerCase().includes(this.query) : !dir(f)) found.push(f);
        }
      }
    }
    const draw = (folder, parent, depth) => {
      // Reuse sorted lists for large static folders. Stat-based sorts stay live.
      const cacheable=!flat&&folder.children.length>150&&["name","type","manual"].includes(rule.by);
      const key77=[rule.by,rule.desc,folder.path].join("|");
      const order=this.s.manual77["/"+folder.path];
      const cached=cacheable&&this.orderCache77.get(folder);
      let entries;
      if(cached&&cached.key===key77&&cached.order===order)entries=cached.entries;
      else{
        entries=this.ordered77(folder,flat ? found : folder.children.filter(f=>!f.name.startsWith(".")),flat);
        if(cacheable)this.orderCache77.set(folder,{entries,key:key77,order});
      }
      if (!entries.length) parent.createDiv({ cls: "fm77-empty", text: flat ? tr77("\u6CA1\u6709\u5339\u914D\u7684\u9879\u76EE", "No matches") : tr77("\u7A7A\u6587\u4EF6\u5939", "Empty folder") });
      if(depth===0)this.firstDir77=entries.find(dir);
      const key = flat ? "flat" : folder;
      let limit = this.pages.get(key) || 80;
      const reveal=this.target || this.focusAfter77;
      if (reveal) {
        const idx = entries.findIndex((f) => f === reveal || reveal.path.startsWith(f.path + "/"));
        if (idx >= limit) {
          limit = idx + 1;
          this.pages.set(key, limit);
        }
      }
      let previous;
      const append=start=>{
        for (const f of entries.slice(start, limit)) {
          if ((!manual || flat) && previous && dir(previous) !== dir(f)) parent.createDiv({ cls: "fm77-divider", attr: { role: "separator" } });
          previous = f;
          const expanded=!flat&&dir(f)&&this.opened.has(f);
          const group=expanded?parent.createDiv("fm77-group"):parent;
          const row=this.row(group,f,depth);
          if(expanded){
            if(group!==parent)row.style.setProperty("--level77",Math.min(2,depth));
            const branch=group.createDiv("fm77-branch");
            branch.folder77=f;
            draw(f,branch,depth+1);
          }
        }
        if (entries.length <= limit)return;
        const more=parent.createEl("button", { cls: "fm77-more", text: tr77("\u7EE7\u7EED\u663E\u793A \xB7 \u8FD8\u6709 ", "Show more \xB7 ") + (entries.length - limit) + tr77(" \u9879", " remaining") });
        more.loadRest77=()=>load(true);
        more.onclick=()=>load(false);
        const load=all=>{
          const start=limit;
          limit=all?entries.length:limit+80;
          this.pages.set(key,limit);
          more.remove();
          append(start);
          this.highlight();
        };
      };
      append(0);
    };
    draw(this.root, this.list, 0);
    this.highlight();
    this.updateQuiet77?.(true);
    this.list.scrollTop = y;
    this.left.scrollTop = x;
    if(previousEntry){
      const matched=Array.from(activeList.querySelectorAll(".fm77-row")).find(r=>r.entry===previousEntry);
      (matched||activeList).focus({preventScroll:true});
    }
  }
};
var bundledIcons = require("./bundledIcons.json");
function makeLibrary() {
  const base = bundledIcons.fileExplorer;

  const svgs = /* @__PURE__ */ new Map();
  for (const i of bundledIcons.customIconLib.svg) {
    if (typeof i?.content === "string" && i.content.length <= 2 * 1024 * 1024 && i.content.includes("<svg") && !/<!DOCTYPE[^>]*\[/i.test(i.content)) svgs.set(i.id, i.content);
  }
  const colorOf = (v) => /^#[0-9a-f]{3,8}$/i.test(v) ? v : "";
  const compile = (i) => {
    if (typeof i?.icon !== "string" || !i.icon) return;
    const color = colorOf(i.color);
    if (i.type === "lucide") return { icon: i.icon, color };
    const svg = svgs.get(i.icon);
    if (!svg) return;
    let encoded;
    try { encoded = encodeURIComponent(svg.replace(/currentColor/g, color || "#858b94")); } catch { return; }
    return { icon: i.icon, bg: 'url("data:image/svg+xml,' + encoded + '")' };
  };
  const file = compile(base.fileDefault) || { icon: "file" };
  const folder = compile(base.folderDefault) || { icon: "lucide-folder" };
  const rules = /* @__PURE__ */ new Map();
  const add = (entries) => {
    for (const [ext, i] of Object.entries(entries)) {
      const item = compile(i);
      if (item) rules.set(ext.toLowerCase().replace(/^\./, ""), item);
    }
  };
  add(base.extensions);
  for (const ext of ["cfg", "ini", "rsc"]) rules.set(ext, rules.get("conf"));
  rules.set("sql", { icon: "database", color: "#397bb0" });
  rules.set("pcap", { icon: "activity", color: "#218b83" });
  rules.set("pcapng", rules.get("pcap"));
  add(base.extensions);
  return { resolve(f) {
    if (dir(f)) return folder;
    const name = f.name.toLowerCase();
    for (let i = name.indexOf("."); i >= 0; i = name.indexOf(".", i + 1)) {
      const item = rules.get(name.slice(i + 1));
      if (item) return item;
    }
    return file;
  } };
}
var stock = require("./stock.json");
var tags = require("./tags.json");
module.exports = Manager;

const folderRules77 = new Map();
function cleanName77(name) {
  return name.normalize("NFKC").replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2").toLowerCase()
    .replace(/[^\p{L}\p{N}+#]+/gu, " ").replace(/^[\d #]+/,"").trim();
}
function initRules77() {
  for (const line of `@inbox 收件箱 收集箱 收纳箱 收件匣 收集箱子 收集 临时收集 待整理 稍后处理 捕获 inbox capture captures incoming unsorted unfiled triage quick_capture 收件夾 收集處 暫存區 待分类 速记 随手记 灵感收集 quick_notes quicknotes dropbox captures_box inboxes 待处理事项 未分类 未歸類 uncategorized miscellaneous_inbox
@folder-clock 临时 临時 暂存 中转 临时文件 temp temporary tmp scratch scratchpad staging
@archive 归档 歸檔 存档 封存 历史记录 旧资料 档案 archives archive archived attic storage old completed done 冷藏 旧档 归档区 归档文件 旧笔记 过期资料 过期 archived_notes old_notes
@folder-star 项目 專案 专案 項目 工程 项目管理 projects project efforts effort initiatives 在做 进行中 專案管理 個人專案 active_projects side_projects in_progress
layers 领域 領域 责任区 areas area domains responsibilities
@bookshelf 资源 資源 资料 資料 参考资料 参考文献 参考 素材库 资料库 馆藏 resources resource references reference sources source library libraries materials
map 地图 地圖 知识地图 知识图谱 内容地图 导航 索引 目录 目錄 atlas maps map index indexes moc mocs map_of_content maps_of_content navigation 主页索引 总目录 知识导航 導航 主頁 地圖集 目次 入口 索引页 content_maps toc table_of_contents home_page
compass 首页 主页 仪表盘 工作台 开始 指南 总览 home dashboard dashboards start_here overview hub compass
calendar 日历 日曆 行事历 周期笔记 时间轴 calendar calendars periodic periodic_notes timeline
calendar-days 日记 日誌 日志本 日記 每日 每天 日常 日报 日課 每日笔记 daily daily_notes dailies journal journals diary diaries 日誌筆記 每日日记 每日筆記 每日记录 每日一记 daily_journal dailylogs daily_log daily_note journal_entries
calendar-range 周记 周报 每周 周計劃 周计划 周回顾 週記 周刊 weekly week weeks weekly_notes weeklies
calendar-clock 月记 月报 每月 年度 年报 季度 复盘 回顾 monthly month months quarterly yearly annual reviews review retrospectives
layout-template 模板 模版 範本 范本 樣板 templates template templater boilerplate snippets
paperclip 附件 附檔 附属文件 附加文件 attachments attachment attach embeds
package 素材 资产 資產 资源文件 assets asset media 媒体 多媒体 媒體 multimedia
files 文档 文件 文檔 文書 docs documents document documentation files
@notebook 个人笔记 笔记 筆記 笔记本 記錄 记录 随笔 notes note notebook notebooks personal_notes memos memo
brain 知识库 知識庫 第二大脑 知识管理 知识 卡片盒 卡片笔记 永久笔记 原子笔记 knowledge knowledge_base second_brain pkm zettelkasten zettel permanent_notes evergreen evergreen_notes atomic_notes concepts 常青笔记 常青树 永久卡片 知識管理 卡片 卡片盒笔记法 知识卡片 学习卡片 zettels zettelkasten_notes evergreen_note smart_notes slip_box
lightbulb 灵感 靈感 想法 点子 创意 闪念 闪念笔记 思考 随想 inspiration ideas idea thoughts fleeting fleeting_notes brainstorm brainstorming 随手 随感 随想录 灵感库 闪念卡片 quick_ideas sparks brainstorms
list-todo 任务 任務 待办 待辦 清单 事项 行动 待处理 tasks task todo todos to_do to_dos actions gtd next_actions checklist
target 目标 目標 计划 計畫 规划 习惯 进度 goals goal plans planning plan roadmap habits trackers okr
clock 时间 时间管理 日程 安排 预约 time schedule agenda events appointments
star 收藏 收藏夹 我的最爱 重要 置顶 favorites favourites starred pinned important
bookmark 书签 書籤 链接 網址 网址 剪藏 网摘 稍后阅读 bookmarks links urls clippings clips web_clipper read_later readwise
tags 标签 標籤 分类 分类法 主题 tags tag categories topics taxonomy
@briefcase 工作 职场 職場 公司 事业 办公 商务 work job jobs career office business company professional
users 团队 团队协作 人物 人脉 联系人 同事 客户 客户管理 people persons contacts clients customers team teams crm
messages-square 会议 會議 会议记录 会议纪要 沟通 讨论 meetings meeting minutes meeting_notes standup discussions
user 个人 私人 生活 生活记录 个人生活 关于我 personal private life me self about
house 家庭 家人 家居 住房 家务 family household housing
wallet 财务 財務 理财 账本 记账 预算 开销 finance finances money budget budgeting accounting expenses
chart-line 投资 股票 基金 市场 交易 investing investments stocks trading markets
heart 健康 医疗 醫療 心理 冥想 health wellness medical medicine mental_health meditation
dumbbell 运动 训练 健身 跑步 体育 fitness gym exercise sports workout training running
plane 旅行 旅游 旅遊 出行 游记 行程 travel travels trips trip vacation
utensils 食谱 食譜 菜谱 烹饪 美食 饮食 recipes recipe cooking food meals
shopping-cart 购物 采购 心愿单 shopping wishlist purchases
gamepad-2 游戏 遊戲 娱乐 兴趣 爱好 games gaming hobbies entertainment
@school 学校 校园 大学 研究生 考研 学业 學校 教育 高中 留学 学术 school university college campus education postgraduate academic academia
@book-open-page-variant 学习 學習 自学 学习笔记 课堂 课程 课程笔记 教程 学习资料 learn learning study studies courses course classes lectures tutorials lessons coursework 学習 學習筆記 学习记录 课堂笔记 学習記録 知识学习 study_notes
book-open 阅读 閱讀 读书 讀書 书籍 图书 書籍 书库 读书笔记 书摘 电子书 文学 books book reading reading_list bookshelf ebooks literature literature_notes book_notes kindle 文獻筆記 读后感 读书摘录 书单 阅读清单 阅读笔记 讀書筆記 literature_note reading_notes book_summaries
flask-conical 研究 实验 研究资料 实验室 科研 课题 research experiments lab labs science
scroll-text 论文 論文 文献 期刊 引用 毕业论文 papers paper thesis dissertation journals_academic citations bibliography zotero
clipboard-list 作业 练习 考试 习题 题库 备考 证书 认证 homework assignments exams exam exercises quizzes tests certifications
languages 英语 外语 语言 日语 词汇 单词 翻译 語言 english languages language vocabulary japanese translation words
calculator 数学 數學 公式 统计 物理 math maths mathematics statistics physics formulas
globe 历史 歷史 地理 世界 history geography world
pen-line 写作 寫作 创作 草稿 文章 博客 小说 出版 输出 写作素材 writing drafts draft articles blog blogging posts novels stories publishing outputs manuscript
quote 摘录 语录 引用语 金句 摘抄 quotes highlights excerpts
image 图片 圖片 照片 图像 摄影 截图 相册 images image pictures photos photography screenshots gallery
music 音乐 音頻 音频 录音 播客 music audio recordings podcasts podcast songs
video 视频 影片 電影 电影 視頻 videos video movies films youtube
palette 设计 設計 美术 艺术 绘画 插画 design art drawings drawing sketch sketches graphics figma
layout-dashboard 白板 画布 看板 canvas canvases kanban boards
workflow 流程图 思维导图 架构图 图表 diagrams mindmap mind_map mindmaps xmind flowcharts
@lan 网络 網路 網絡 网络技术 计算机网络 数通 路由 交换 网络工程 network networks networking datacom cisco huawei tcp_ip ccna ccnp ccie 網路技術 网络配置 网络设备 网络笔记 网络基础 通信 通訊 network_engineering network_notes wlan lan wan
@cloud 云计算 云端 云服务 云平台 雲端 cloud clouds aws azure gcp cloud_computing 云 云服务平台 雲計算 阿里云 华为云 腾讯云 cloud_notes
database 数据库 資料庫 数据仓库 数据存储 database databases db sql mysql postgresql postgres sqlite mongodb redis oracle nosql 数据库笔记 数据庫 數據庫 mariadb sql_server nosql_databases
@code-tags 编程 編程 程序设计 代码 代碼 開發 开发 软件开发 脚本 前端 后端 算法 数据结构 源码 C语言 coding programming development dev code scripts python javascript typescript java golang php rust swift kotlin cpp c++ c# c_code frontend backend algorithms leetcode html css C代码 C語言 C++代码 程式設計 程式碼 代码片段 编程语言 软件工程 開發筆記 程序 coding_notes code_snippets web_development csharp dotnet js ts react vue nodejs
@console 命令行 终端 运维 自动化 命令 配置文件 terminal shell bash powershell cli linux unix devops automation ansible
@server 服务器 伺服器 主机 容器 部署 基础设施 server servers infrastructure docker kubernetes k8s homelab
shield 网络安全 信息安全 安全 防火墙 加密 隐私 security cybersecurity cyber_security firewall privacy vpn
@monitor 电脑 计算机 系统 硬件 软件 技术 科技 computers computer software hardware tech technology windows macos android ios
bot 人工智能 人工智慧 机器学习 深度学习 大模型 提示词 ai artificial_intelligence machine_learning deep_learning llm llms gpt chatgpt prompts prompt
chart-column 数据分析 数据科学 数据 数据集 可视化 data data_science analytics datasets analysis
git-branch 版本控制 仓库 代码库 git github gitlab repositories repos
settings 设置 設置 配置 插件 管理 元数据 系统管理 settings config configuration plugins meta metadata admin system obsidian maintenance
wrench 工具 工具箱 工具集 实用工具 tools utilities toolbox toolkit utils
file-text 日志 日誌文件 运行日志 记录文件 logs log reports report 报告 PDF文档 PDF文件 文本 txt pdf pdfs markdown
hard-drive 备份 備份 同步 backup backups sync
trash-2 回收站 垃圾箱 已删除 trash recycle_bin deleted
boxes 杂项 杂物 其它 其他 其他资料 misc miscellaneous others other random
notebook-pen 文献笔记 项目笔记 会议笔记 课程记录 研讨 seminar seminars
circle-check 已完成 完成 完结 finished closed
file-box 文件库 附属档案 资料夹 压缩包 packages downloads download 下载 下載
`.trim().split("\n")) {
    const [id,...aliases] = line.split(/\s+/);
    const path = id.startsWith("@") ? "77-mdi/"+id.slice(1)+".svg" : "77-smart/"+id+".svg";
    if (!id.startsWith("@")) {
      Object.defineProperty(stock,path,{enumerable:true,get() {
        const icon = getIcon(id);
        if (!icon) return stock["77-mdi/folder-open.svg"];
        icon.setAttribute("xmlns","http://www.w3.org/2000/svg");
        icon.setAttribute("stroke","#5386bb");
        return icon.outerHTML;
      }});
    }
    tags[path] = (tags[path] || "")+" "+aliases.join(" ");
    for (const a of aliases) folderRules77.set(cleanName77(a),path);
  }
  for (const [name,path] of Object.entries(recommended)) folderRules77.set(name,path);
}
function suggest77(name) {
  const key = cleanName77(name);
  if (folderRules77.has(key)) return folderRules77.get(key);
  let best = "77-mdi/folder-open.svg", score = 0;
  // Match complete Latin words and phrases, or the longest Chinese keyword.
  const words = key.match(/[\p{Script=Han}]+|[a-z0-9+#]+/gu) || [];
  function consider(token) {
    const path = folderRules77.get(token);
    if (!path) return;
    const weight = /^(notes?|笔记|筆記|记录|files?|文件|个人|personal|资料|学习|study|文档|my|工作|work)$/.test(token) ? 1 : token.length+2;
    if (weight > score) { score=weight; best=path; }
  }
  for (let i=0;i<words.length;i++) {
    const word=words[i];
    if (/\p{Script=Han}/u.test(word)) {
      for (let j=0;j<word.length;j++)
        for (let n=2;n<=Math.min(8,word.length-j);n++) consider(word.slice(j,j+n));
    } else {
      for (let n=1;n<=Math.min(3,words.length-i);n++) consider(words.slice(i,i+n).join(" "));
    }
  }
  return best;
}
initRules77();

// Keep the picker index cheap. Decode only blocks used by visible icons.
function registerPack77(blocks) {
  const recent = new Map();
  function readBlock(index) {
    let values = recent.get(index);
    if (values) {
      recent.delete(index);
    } else {
      const bytes = Buffer.from(blocks[index][1], "base64");
      values = JSON.parse(require("zlib").brotliDecompressSync(bytes).toString("utf8"));
      if (recent.size >= 4) recent.delete(recent.keys().next().value);
    }
    recent.set(index, values);
    return values;
  }
  blocks.forEach(([paths], index) => {
    paths.forEach((path, offset) => {
      Object.defineProperty(stock, path, {
        enumerable: true,
        get: () => readBlock(index)[offset]
      });
    });
  });
}
registerPack77(require("./packed-icons.json"));
