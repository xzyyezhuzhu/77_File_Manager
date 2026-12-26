// All targets and pointer tips share a single viewBox, including when scaled.
const network = require("./syntax").tokens("network");
module.exports=function demo(index,en=false){
 const tr=(cn,us)=>en?us:cn;
 const ink="#27324a",muted="#62708a",purple="#6947c7",wash="#ebe6ff",white="#fff",bg="#f3f5fa";
 const text=(x,y,v,c=ink,n=17,more="")=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+n+'" '+more+'>'+v+'</text>';
 const box=(x,y,w,h,c=white,r=7,attr="")=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" '+attr+'/>';
 const rule=(x,y,w,h)=>box(x,y,w,h,"#dfe3ed",0);
 const group=(attr,content)=>'<g '+attr+'>'+content+'</g>';
 const duration=[10,10,10,11,13,10,11,12][index];
 let css="",seq=0,content="",front="";
 function anim(frames,final,easing="ease-in-out"){
   const id="a"+(++seq);
   css+="@keyframes "+id+"{"+frames.map(([at,style])=>at+"%{"+style+"}").join("")+"}."+id+"{"+final+";animation:"+id+" "+duration+"s "+easing+" infinite}";
   return 'class="'+id+'"';
 }
 const fade=(a,b=100,keep=b===100)=>{
   const keys=a===0?[[0,1]]:[[0,0],[a-1,0],[a,1]];
   if(b<100)keys.push([b,1],[b+1,0],[100,0]);
   else keys.push([96,1],[100,0]);
   return anim(keys.map(([t,o])=>[t,"opacity:"+o]),"opacity:"+(keep?1:0));
 };
 const show=(a,b,body)=>group(fade(a,b),body);
 const move=points=>anim(points.map(([t,x,y])=>[t,"transform:translate("+x+"px,"+y+"px)"]),"transform:translate("+points.at(-1)[1]+"px,"+points.at(-1)[2]+"px)");
 const caption=(a,b,s)=>show(a,b,text(19,31,s,purple,18,'font-weight="600"'));
 const pulse=(time,x,y)=>{
  const style=anim([[0,"opacity:0"],[time-1,"opacity:0;transform:scale(.28)"],[time,"opacity:1;transform:scale(.5)"],[time+4,"opacity:0;transform:scale(1.1)"],[100,"opacity:0"]],"opacity:0");
  front+=group('transform="translate('+x+' '+y+')"',group(style,'<circle r="18" fill="#8051f22b" stroke="#7544dc" stroke-width="2"/>'));
 };
 function pointer(points,clicks){
   for(const i of clicks)pulse(...points[i]);
   front+=group(fade(2,92),group(move(points),'<path d="M0 0L3 23L9 17L15 27L20 24L14 14L24 13Z" fill="#24273b" stroke="white" stroke-width="1.8" stroke-linejoin="round"/>'));
 }
 const lines=(x,y,w)=>[1,.72,.9].map((f,i)=>box(x,y+i*20,w*f,6,"#e5e9f2",3)).join("");
 const file=(x,y,name,active=false)=>box(x,y,148,34,active?wash:white)+text(x+11,y+23,name,active?purple:ink,16);
 const tabs=(name,x=306)=>box(x,58,112,33,white,6)+text(x+12,80,name,ink,16);
 const frame=()=>box(12,49,596,237,white,10)+box(13,50,110,235,bg,8)+rule(123,50,1,234)+rule(296,50,1,234)+box(297,50,310,41,bg,4)+
 box(21,98,94,36,wash)+text(33,122,"Lab",purple)+text(33,162,"Docs")+text(33,202,"Notes")+text(136,79,"Lab",muted,16)+rule(124,90,172,1);
 const tabBody=(name,second=false)=>(second?tabs("B.md")+tabs(name,424):tabs(name))+text(320,143,name,ink,23,'font-weight="600"')+lines(320,169,240);
 if(index===0){
   content+=caption(0,29,tr("选择一级目录图标","Choose a folder style"))+caption(30,65,tr("切换到笔记本模式","Switch to notebooks"))+caption(66,100,tr("右键单击笔记本，更换颜色","Right-click a notebook to change its color"));
   content+=box(12,49,596,239)+text(32,85,tr("一级目录图标","Folder icons"))+box(380,60,205,37,bg)+text(557,85,"⌄");
   content+=show(0,37,text(393,85,tr("自定义图标","Custom icons")))+show(38,100,text(393,85,tr("笔记本","Notebooks")));
   for(const [i,name] of ["Lab","Docs","Archive"].entries()){
     const y=129+54*i;
     const book=c=>box(39,y-20,23,29,c,3)+box(43,y-20,2,29,"#ffffff77",1)+box(48,y-14,11,3,white,1);
     content+=text(79,y+1,name)+show(0,37,'<path d="M38 '+(y-15)+'h10l5 5h13v18H38z" fill="#9baabe"/>')+show(38,100,book([purple,"#298777","#da8849"][i]));
     if(!i)content+=show(80,100,book("#2086ce"));
   }
   content+=show(18,37,box(379,99,206,80,bg)+text(392,125,tr("自定义图标","Custom icons"))+box(385,138,194,34,wash)+text(392,161,tr("笔记本","Notebooks"),purple));
   content+=show(60,79,box(130,107,207,68,bg)+["#298777","#2086ce",purple,"#da8849"].map((c,i)=>box(145+i*47,125,32,32,c,16)).join(""));
   pointer([[0,315,207],[16,562,80],[19,562,80],[34,442,157],[38,442,157],[56,91,125],[60,91,125],[76,208,141],[81,208,141],[92,295,213]],[1,3,5,7]);
 }else if(index===1){
   content+=frame()+caption(0,42,tr("单击 B.md，切换当前标签","Click B.md to reuse the tab"))+caption(43,100,tr("双击 A.md，新建一个标签","Double-click A.md to add a tab"));
   const state=(a,b,name,extra)=>show(a,b,file(135,100,"A.md",name==="A.md")+file(135,143,"B.md",name==="B.md")+file(135,186,"C.md")+tabBody(name,extra));
   content+=state(0,24,"A.md")+state(25,66,"B.md")+state(67,100,"A.md",true);
   pointer([[0,256,235],[23,173,161],[32,173,161],[57,173,118],[63,173,118],[66,173,118],[86,446,79]],[1,4,5]);
 }else if(index===2){
   content+=frame()+tabs("A.md")+lines(319,132,240)+caption(0,22,tr("按住 C.md 开始拖动","Hold C.md to start dragging"))+caption(23,62,tr("拖到 A.md 上方的横线","Drag to the line above A.md"))+caption(63,100,tr("松开鼠标，完成排序","Release to reorder the files"));
   content+=group(move([[0,0,0],[42,0,0],[54,0,43],[96,0,43],[100,0,0]]),file(135,100,"A.md")+file(135,143,"B.md"));
   front+=show(50,63,box(136,96,144,3,purple,1));
   const steps=[[0,0,0],[23,0,0],[32,9,-12],[56,9,-86],[60,9,-86],[65,0,-86],[96,0,-86],[100,0,0]];
   content+=group(move(steps),file(135,186,"C.md",true));
   pointer([[0,248,238],[19,175,204],...steps.slice(1,7).map(([t,x,y])=>[t,x+175,y+204]),[88,279,241]],[1,6]);
 }else if(index===3){
   content+=frame()+tabs("R1.cfg")+caption(0,46,tr("点击路径中的 Lab，跳转到一级目录","Click Lab in the path to jump there"))+caption(47,100,tr("点击文件名，展开目录并定位文件","Click the filename to reveal it"));
   content+=text(313,125,"Lab",purple)+text(351,125,"/  Edge  /",muted)+text(437,125,"R1.cfg",purple)+lines(315,170,220);
   const branch=text(142,122,"⌄   Edge")+file(145,140,"R1.cfg",true)+text(142,209,"›   Core");
   content+=show(0,23,branch)+show(24,66,text(142,122,"›   Edge")+text(142,164,"›   Core"))+show(67,100,branch);
   pointer([[0,520,208],[22,328,119],[32,328,119],[62,459,119],[68,459,119],[89,212,157]],[1,4]);
 }else if(index===4){
   content+=frame()+text(144,122,"A.md")+text(144,162,"B.md");
   // Key press, cursor target, and tree change use the same timeline.
   const steps=[
    [0,"→",134,179,tr("优先选中首个文件夹","Focus the first folder")],
    [11,"↑",134,139,tr("选择 B.md","Select B.md")],
    [21,"↑",134,99,tr("返回 A.md","Return to A.md")],
    [31,"↓",134,139,tr("向下移动","Move down")],
    [40,"↓",134,179,tr("选中 Edge 文件夹","Select the Edge folder")],
    [50,"→",150,218,tr("展开 Edge，进入下一层","Expand Edge and enter the folder")],
    [62,"→",150,218,tr("打开文件，焦点留在列表","Open the file and keep list focus")],
    [76,"←",134,179,tr("收起 Edge，返回上一级","Collapse Edge and go up")],
    [87,"←",21,99,tr("返回左栏","Return to the left pane")]];
   let x=21,y=99;
   const coords=[[0,x,y]];
   steps.forEach(([t,key,tx,ty,label],i)=>{
     const end=steps[i+1]?.[0]||100,press=t+5;
     const badge=active=>box(526,4,72,36,active?purple:wash)+text(550,29,key,active?white:purple,24);
     content+=caption(t,end===100?100:end-1,label)+show(t,end-1,badge(false))+show(press-1,press+2,badge(true));
     coords.push([press,x,y],[press+2,tx,ty]);x=tx;y=ty;
   });
   content+=show(0,54,text(144,202,"›   Edge"))+show(55,80,text(144,202,"⌄   Edge")+text(162,240,"R1.cfg"))+show(81,100,text(144,202,"›   Edge"));
   content+=show(67,100,tabs("R1.cfg")+lines(317,147,240));
   content+=group(move(coords),box(0,0,92,34,"none",6,'stroke="'+purple+'" stroke-width="2.5"'));

 }else if(index===7){
   content+=caption(0,19,tr("点击右上角的对焦图标","Click the focus icon at the top right"))+
     caption(20,42,tr("只突出当前文件，正文位置不变","Keep the current file visible without moving the page"))+
     caption(43,64,tr("移入侧栏，查看完整目录","Hover over the sidebar to reveal the folders and files"))+
     caption(65,100,tr("回到正文，其他名称淡入灰条","Return to the page to turn other names into bars"));
   content+=box(12,49,596,237)+box(13,50,110,235,bg)+rule(123,50,1,234)+rule(296,50,1,234)+
     rule(297,91,310,1)+text(315,76,"Lab  /",muted,15)+text(368,76,"OSPF",ink,15)+
     text(318,138,"OSPF",ink,26,'font-weight="650"')+lines(318,159,244)+lines(318,227,200);
   const crossfade=quiet=>anim([[0,0],[15,0],[19,1],[43,1],[46,0],[63,0],[67,1],[92,1],[97,0],[100,0]]
     .map(([t,n])=>[t,"opacity:"+(quiet?n:1-n)]),"opacity:"+Number(quiet));
   let names=box(21,70,94,34,wash)+text(140,80,"Lab",muted,16)+rule(124,94,172,1),bars="";
   for(const [i,name] of ["Lab","Docs","Notes","Cloud","Code"].entries()){
     names+=text(33,93+i*39,name,i?ink:purple,16);
     bars+=box(32,83+i*39,[50,62,48,65,53][i],8,"#d7dbe4",4);
   }
   for(const [i,name] of ["VLAN","BGP","OSPF","ACL","DNS"].entries()){
     const y=102+i*36;
     const row=text(164,y+21,name+".md",ink,15)+box(143,y+10,12,3,"#36bc90",1)+box(143,y+15,9,3,"#efac41",1)+box(143,y+20,13,3,"#e06f5c",1);
     if(i===2)content+=box(132,y,155,31,"#eef0f4")+row;
     else{names+=row;bars+=box(144,y+13,[76,99,0,66,88][i],6,"#e4e6ec",3)}
   }
   content+=group(crossfade(false),names)+group(crossfade(true),bars)+
     show(15,93,box(557,56,34,30,wash))+
     '<g stroke="'+purple+'" stroke-width="2" stroke-linecap="round" fill="none"><path d="M565 67v-5h5m8 0h5v5m0 8v5h-5m-8 0h-5v-5"/><circle cx="574" cy="71" r="4"/></g>'+
     show(71,93,box(363,57,53,26,"none",5,'stroke="'+purple+'" stroke-width="2"'));
   pointer([[0,425,192],[14,574,71],[17,574,71],[28,441,162],[37,441,162],[46,202,118],[55,189,190],[61,211,190],[70,403,159],[74,403,159],[92,483,207]],[1,9]);
 }else{
   const md=index===6;
   const rows=["interface GigabitEthernet0/0/1","ip address 10.8.0.1 255.255.255.0","BGP 65001  Established","undo shutdown"];
   const code=(on)=>rows.map((line,i)=>{
     let body="",pos=0;
     if(on)for(const [a,b,k] of network(line)){
       body+=line.slice(pos,a)+'<tspan fill="'+["#942192","#ff9966","#0080ff","#99cc66"][k-11]+'">'+line.slice(a,b)+'</tspan>';pos=b;
     }
     return text(71,144+32*i,body+line.slice(pos),ink,18,'font-family="Menlo,Consolas,monospace"');
   }).join("");
   content+=box(12,48,596,247,white)+box(13,49,594,42,bg,5)+text(30,76,md?"Lab.md":"router.txt",muted);
   if(md){
     content+=caption(0,61,tr("在三个反引号后输入 network","Type network after the opening fence"))+caption(62,100,tr("代码块使用 Network 配色","The code block now uses Network colors"));
     content+=text(34,113,"```",purple,17,'font-family="monospace"')+text(34,276,"```",purple,17,'font-family="monospace"');
     for(let i=0;i<7;i++)content+=show(21+i*5,100,text(67+i*10.5,113,"network"[i],purple,17,'font-family="monospace"'));
     content+=show(3,60,group(move([[0,66,0],[16,66,0],[52,141,0],[100,141,0]]),box(0,96,2,21,purple)));
   }else{
     content+=caption(0,30,tr("打开文本顶部的高亮菜单","Open the language menu"))+caption(31,57,tr("选择 Network","Select Network"))+caption(58,100,tr("同一段文本，按关键词着色","The same text with keyword colors"));
     rows.forEach((_,i)=>content+=text(34,144+32*i,i+1,muted,15));
     content+=box(405,54,189,32,white)+show(0,54,text(418,76,tr("按后缀 · 纯文本","Auto · Plain text"),ink,15))+show(55,100,text(418,76,"Network",purple,16))+text(566,75,"⌄");
     front+=show(22,54,box(404,89,191,139,"#e0e3ec")+box(405,90,189,137,white)+box(410,188,178,32,wash)+[tr("按后缀","Auto"),"VRP","Cisco","Network"].map((v,i)=>text(422,114+32*i,v,i===3?purple:ink,16)).join(""));
     pointer([[0,271,210],[20,570,71],[26,570,71],[48,483,206],[54,483,206],[74,510,267]],[1,4]);
   }
   content+=show(0,55,code(false))+show(56,100,code(true));
 }
 const progress=group(anim([[0,"transform:scaleX(0)"],[100,"transform:scaleX(1)"]],"transform:scaleX(1)","linear"),box(0,304,620,3,purple,0));
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 308" font-family="system-ui,sans-serif"><style>'+css+'@media(prefers-reduced-motion:reduce){g{animation:none!important}}</style>'+box(0,0,620,308,"#f7f8fc",12)+content+front+progress+'</svg>';
};
