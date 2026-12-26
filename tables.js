const {Component,Notice,setIcon,setTooltip}=require("obsidian");
const scope=":is(.markdown-preview-view .el-table,.markdown-source-view.mod-cm6.is-live-preview .cm-table-widget)";
const cellSelector=scope+" :is(th,td)";

function validWidths(data){
  const result={};
  for(const [key,row] of Object.entries(data||{})){
    if(Array.isArray(row)&&row.length>=2&&String(row.length)===key&&
       row.every(n=>Number.isFinite(n)&&n>0)&&Math.abs(row.reduce((a,b)=>a+b,0)-100)<0.01)
      result[key]=row;
  }
  return result;
}

// Only the affected column count gets a new rule during a drag.
function start(plugin,tr){
  const module=plugin.addChild(new Component()),workspace=plugin.app.workspace;
  const widths=plugin.s.tableWidths77=validWidths(plugin.s.tableWidths77);
  const windows=new Map();
  const save=()=>plugin.saveData(plugin.s).catch(()=>new Notice(tr("列宽未能保存","Could not save column widths")));
  const draw=(n,row,targets=windows.values())=>{
    n=String(n);
    const css=row?.map((w,i)=>scope+" table > thead > tr:has(> th:nth-child("+n+"):last-child) > th:nth-child("+(i+1)+"){width:"+w+"% !important}").join("");
    for(const {doc,rules} of targets){
      let style=rules.get(n);
      if(!css){style?.remove();rules.delete(n);continue}
      if(!style){
        style=doc.head.appendChild(doc.createElement("style"));
        rules.set(n,style);
      }
      style.textContent=css;
    }
  };
  module.reset=()=>{
    for(const w of windows.values())w.abort();
    for(const n of Object.keys(widths)){delete widths[n];draw(n)}
    save();new Notice(tr("已恢复默认列宽","Column widths reset"));
  };
  const attach=doc=>{
    if(!doc?.body||windows.has(doc))return;
    const win=doc.defaultView,life=module.addChild(new Component());
    const base=doc.head.appendChild(doc.createElement("style")),rules=new Map();
    base.textContent=require("./tables.css");
    doc.body.classList.toggle("fm77-table-light",!plugin.s.tableBold77);
    doc.body.classList.toggle("fm77-table-plain",!!plugin.s.tablePlain77);
    doc.body.classList.toggle("fm77-table-inert",!!plugin.s.tableInert77);
    const button=doc.createElement("button"),guide=doc.createElement("div");
    button.type="button";
    button.className="clickable-icon fm77-table-copy";
    const title=tr("复制单元格","Copy cell");
    button.setAttribute("aria-label",title);
    setTooltip(button,title,{placement:"bottom"});
    setIcon(button,"copy");
    guide.className="fm77-table-guide";
    let cell,timer,drag,last,frame,marked,over;
    const reset=()=>{win.clearTimeout(timer);setIcon(button,"copy");button.classList.remove("copied")};
    const hide=()=>{
      if(!cell)return;
      cell.classList.remove("fm77-table-hover");cell=null;button.remove();reset();
    };
    const hover=next=>{
      if(next===cell)return;
      hide();
      if(!next)return;
      cell=next;
      const box=cell.getBoundingClientRect();
      cell.classList.add("fm77-table-hover");
      button.style.left=box.right-25+"px";
      button.style.top=box.top+2+"px";
      doc.body.appendChild(button);
    };
    button.onmousedown=e=>{e.preventDefault();e.stopPropagation()};
    button.onclick=async e=>{
      e.stopPropagation();
      const target=cell;
      if(!target?.isConnected)return hide();
      const text=(target.querySelector(".cm-content,.table-cell-wrapper")||target).innerText;
      if(!text)return;
      try{
        await win.navigator.clipboard.writeText(text);
        if(cell!==target)return;
        reset();setIcon(button,"check");button.classList.add("copied");timer=win.setTimeout(reset,1100);
      }catch{new Notice(tr("复制失败，请检查剪贴板权限","Could not copy. Check clipboard permissions."))}
    };
    function clear(){
      marked?.classList.remove("fm77-table-edge");marked=null;guide.remove();
    }
    function hit(e,td){
      if(!td||e.pointerType==="touch")return;
      const r=td.getBoundingClientRect();
      let i=td.cellIndex;
      if(Math.abs(e.clientX-r.left)<=5)i--;
      else if(Math.abs(e.clientX-r.right)>5)return;
      const table=td.closest("table"),cells=table.tHead?.rows[0]?.cells;
      if(!cells||i<0||i>=cells.length-1||td.parentElement.cells.length!==cells.length)return;
      return {td,table,cells,i};
    }
    function show(h){
      if(marked!==h.td){
        clear();marked=h.td;marked.classList.add("fm77-table-edge");doc.body.appendChild(guide);
      }
      const box=h.table.getBoundingClientRect(),x=h.cells[h.i].getBoundingClientRect().right;
      const clip=h.table.closest(".cm-scroller,.markdown-preview-view")?.getBoundingClientRect();
      const top=Math.max(box.top,clip?.top||0);
      Object.assign(guide.style,{left:x-1+"px",top:top+"px",height:Math.max(0,Math.min(box.bottom,clip?.bottom||win.innerHeight)-top)+"px"});
    }
    function apply(x){
      const {i,n,initial,total,start}=drag;
      const pair=initial[i]+initial[i+1],min=Math.min(5600/total,pair/2,initial[i],initial[i+1]);
      const row=initial.slice();
      row[i]=Math.max(min,Math.min(pair-min,initial[i]+(x-start)*100/total));
      row[i+1]=pair-row[i];
      draw(n,row);
      if(drag.table.isConnected)show(drag);
      return row;
    }
    function stop(e){
      if(!drag)return;
      win.cancelAnimationFrame(frame);frame=0;
      const {n,start}=drag;
      if(!e||Math.abs(e.clientX-start)<2||!drag.table.isConnected)draw(n,widths[n]);
      else{widths[n]=apply(e.clientX);save();last=null}
      drag=null;doc.body.classList.remove("fm77-table-dragging");clear();
    }
    const abort=()=>{stop();over=last=null;clear();hide()};
    const on=(type,fn,target=doc)=>life.registerDomEvent(target,type,fn,true);
    on("pointerover",e=>{
      if(drag||button.contains(e.target)||e.pointerType==="touch")return;
      over=e.target.closest?.(cellSelector);
      if(!e.buttons)hover(over);
    });
    on("pointerout",e=>{
      if(drag)return;
      if(over&&!over.contains(e.relatedTarget)){over=null;clear()}
      if(cell&&!cell.contains(e.relatedTarget)&&!button.contains(e.relatedTarget))hide();
    });
    on("pointerdown",e=>{
      if(e.button!==0||drag)return;
      const h=hit(e,e.target.closest?.(cellSelector));
      if(!h)return;
      e.preventDefault();e.stopImmediatePropagation();hide();
      const n=h.cells.length;
      if(last&&last.table===h.table&&last.i===h.i&&e.timeStamp-last.time<400){
        delete widths[n];draw(n);save();last=null;clear();
        new Notice(tr("已恢复 "+n+" 列表格的默认列宽","Reset "+n+"-column tables"));return;
      }
      last={table:h.table,i:h.i,time:e.timeStamp};
      const px=Array.from(h.cells,c=>c.getBoundingClientRect().width),total=px.reduce((a,b)=>a+b,0);
      if(!total)return;
      drag={...h,n,total,start:e.clientX,initial:px.map(v=>v*100/total)};
      doc.body.classList.add("fm77-table-dragging");show(h);
    });
    on("pointermove",e=>{
      if(drag){
        e.preventDefault();e.stopImmediatePropagation();
        if(!(e.buttons&1)){stop();return}
        drag.x=e.clientX;
        if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;if(drag)apply(drag.x)});
      }else if(over&&!e.buttons){
        const h=hit(e,over);
        if(h){hide();show(h)}
        else if(marked){clear();hover(over)}
      }
    });
    on("pointerup",e=>{if(drag){e.preventDefault();e.stopImmediatePropagation();stop(e)}});
    on("pointercancel",abort);
    on("keydown",e=>{if(e.key==="Escape")abort();else hide()});
    on("blur",e=>{if(e.target===win)abort()},win);
    on("resize",abort,win);
    on("scroll",()=>{hide();if(!drag)clear()});
    const state={doc,rules,abort};
    windows.set(doc,state);
    for(const [n,row] of Object.entries(widths))draw(n,row,[state]);
    on("unload",()=>module.removeChild(life),win);
    life.register(()=>{
      abort();windows.delete(doc);base.remove();
      for(const style of rules.values())style.remove();
      doc.body?.classList.remove("fm77-table-light","fm77-table-plain","fm77-table-inert");
    });
  };
  attach(document);
  workspace.iterateAllLeaves(leaf=>{attach(leaf.containerEl?.ownerDocument)});
  module.registerEvent(workspace.on("window-open",(_,win)=>attach(win.document)));
  return module;
}
async function importWidths(plugin){
  const {adapter,configDir}=plugin.app.vault;
  try{
    const data=JSON.parse(await adapter.read(configDir+"/plugins/table-cell-copy/data.json"));
    plugin.s.tableWidths77=validWidths(data?.widths);
    await plugin.saveData(plugin.s);
  }catch(err){
    if(err.code!=="ENOENT")console.warn("77 table widths",err);
  }
}
module.exports={start,importWidths};
