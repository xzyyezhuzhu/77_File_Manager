const {setIcon}=require("obsidian");

// The actual reading file is independent of list multi-selection.
function sidebar(view){
  const host=view.contentEl, doc=host.ownerDocument, w=view.app.workspace;
  let hover=false, keyboard=false, dragging=false, timer, current;
  const reveal=()=>{
    clearTimeout(timer);
    host.classList.remove("fm77-quiet");
  };
  function update(immediate=false){
    const file=view.s.focusMode77 && w.getMostRecentLeaf(w.rootSplit)?.view?.file;
    const row=file?view.fileRows77?.get(file):null;
    if(!view.s.focusMode77)keyboard=false;
    if(current!==row){
      current?.classList.remove("fm77-reading");
      row?.classList.add("fm77-reading");
      current=row;
    }
    host.classList.toggle("fm77-keep-icons",!!view.s.focusIcons77);
    if(!file||hover||keyboard||dragging||!view.input.hidden){
      reveal();
      return;
    }
    clearTimeout(timer);
    if(immediate)host.classList.add("fm77-quiet");
    else timer=setTimeout(()=>host.classList.add("fm77-quiet"),240);
  }
  // Collapse on a transition to an empty workspace only. Browsing a folder
  // must still be possible while the document area is empty.
  let empty=false,returnFrame;
  view.showSecond77=()=>host.classList.remove("fm77-blank");
  view.syncEmpty77=(next,force=false)=>{
    if(!force && next===empty)return;
    if(returnFrame)doc.defaultView.cancelAnimationFrame(returnFrame);
    const closing=next&&!empty&&!force;
    empty=next;
    if(!empty){view.showSecond77();return}

    view.bulk=view.flat=false;
    view.opened.clear();
    view.recentFolder77=null;
    view.pages.clear();
    view.list.scrollTop=0;
    view.searchBox(false);
    host.classList.add("fm77-blank");
    if(closing && host.isShown?.()){
      returnFrame=doc.defaultView.requestAnimationFrame(()=>{
        returnFrame=0;
        if(!empty||!host.isShown()||doc.querySelector(".modal-container,.menu,.prompt"))return;
        const active=doc.activeElement;
        if(active!==doc.body && !host.contains(active) && !active?.closest(".mod-root"))return;
        if(active?.matches("input,textarea,[contenteditable=true]"))return;
        const row=view.left.querySelector(".fm77-top.is-active")||view.left.querySelector(".fm77-row");
        if(!row)return;
        host.addClass("fm77-keyboard");
        view.keyboardFocus77(row);
        view.holdRow77?.(row);
      });
    }
  };
  view.updateQuiet77=update;
  view.focusSide77=on=>{
    keyboard=on;
    if(on)reveal();
    else {hover=false;update()}
  };
  view.registerDomEvent(host,"pointerenter",()=>{hover=true;reveal()});
  view.registerDomEvent(host,"pointerleave",()=>{hover=false;keyboard=false;update()});

  view.registerDomEvent(host,"dragstart",()=>{dragging=true;reveal()});
  view.registerDomEvent(host,"dragend",()=>{dragging=false;update()});
  view.registerDomEvent(doc,"focusin",e=>{
    if(!view.s.focusMode77)return;
    if(host.contains(e.target))view.focusSide77(true)
    else if(e.target.closest?.(".mod-root"))view.focusSide77(false)
  },true);
  view.registerDomEvent(doc,"pointerdown",e=>{
    if(!view.s.focusMode77)return;
    if(e.target.closest?.(".mod-root"))view.focusSide77(false)
  },true);
  view.register(()=>{if(returnFrame)doc.defaultView.cancelAnimationFrame(returnFrame);reveal();view.updateQuiet77=null});
}
function setup(p,tr){
  const w=p.app.workspace,buttons=new Set();
  // Let a normal click in Reading view put keyboard focus on the article.
  p.registerDomEvent(document,"pointerdown",e=>{
    if(e.button!==0)return;
    const area=e.target.closest?.(".mod-root .markdown-preview-view");
    if(!area||area.hasAttribute("tabindex"))return;
    area.tabIndex=-1;
    area.addEventListener("blur",()=>{if(area.tabIndex===-1)area.removeAttribute("tabindex")},{once:true});
  },true);
  function refresh(force=false){
    let empty=true;
    for(const b of buttons)if(!b.isConnected)buttons.delete(b);
    w.iterateRootLeaves(leaf=>{
      if(leaf.getViewState().type!=="empty")empty=false;
      const view=leaf.view;
      if(!view?.file)return;
      const bar=view.containerEl.querySelector(".view-header .view-actions");
      if(!bar)return;
      let b=bar.querySelector(".fm77-focus-toggle");
      if(!b){
        b=bar.createDiv({cls:"clickable-icon view-action fm77-focus-toggle",attr:{role:"button",tabindex:"0"}});
        setIcon(b,"focus");
        bar.prepend(b);
        b.onclick=toggle;
        b.onkeydown=e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();toggle()}};
      }
      buttons.add(b);
      b.setAttribute("aria-pressed",String(p.s.focusMode77));
      b.setAttribute("aria-label",p.s.focusMode77?tr("关闭专注模式","Disable focus mode"):tr("开启专注模式","Enable focus mode"));
    });
    for(const {view} of w.getLeavesOfType("zhuzhu")){
      view.syncEmpty77?.(empty,force===true);
      view.updateQuiet77?.(true);
    }
  }
  function toggle(){
    p.s.focusMode77=!p.s.focusMode77;
    refresh();
    return p.saveData(p.s);
  }
  p.refreshFocus77=refresh;
  p.command77("focus-mode","切换专注模式","Toggle focus mode",{callback:toggle});
  for(const event of ["layout-change","file-open","active-leaf-change"])p.registerEvent(w.on(event,refresh));
  w.onLayoutReady(refresh);
  p.register(()=>{for(const b of buttons)b.remove();buttons.clear()});
}
module.exports={setup,sidebar};
