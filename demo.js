// Self-contained vector demos. No remote URLs, no script inside the image.
function demo77(index,en){
 const choose=(a,b)=>en?b:a;
 const labels=[
   [choose("右键选择图标","Change icon"),choose("笔记本模式","Notebook icons")],
   [choose("单击切换标签","Click to switch"),choose("双击新建标签","Double-click to open a tab")],
   [choose("点击上级路径","Select a parent"),choose("回到上一级","Back to the parent")],
   [choose("按后缀识别","Auto by extension"),choose("手动固定模式","Choose a fixed mode")],
   [choose("确认移到回收站","Confirm deletion"),choose("撤销删除","Undo deletion")]
 ][index];
 const txt=(x,y,v,color="#334155",size=16)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'">'+v+'</text>';
 const box=(x,y,w,h,fill="#e7e5ff",r=7)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
 const tab=(x,t,active)=>box(x,54,107,34,active?"#fff":"#edeff6")+txt(x+12,76,t,active?"#5b42b3":"#677085",14);
 const scene=next=>{
   let body=txt(20,31,labels[+next],"#5745ae",17);
   body+=box(18,48,464,106,"#f1f3fa");
   if(index===0){
     ["Projects","Lab","Archive"].forEach((t,i)=>{
       const x=33+148*i;
       body+=box(x,76,132,48,"#fff");
       body+=next?box(x+12,87,21,26,["#7158ce","#1c978e","#e59b45"][i],3)+box(x+16,87,2,26,"#ffffff88",1)+box(x+20,93,9,3,"white",1):'<path transform="translate('+(x+10)+' 91)" d="M1 1H11L14 5H26V20H1Z" stroke="#64748b" stroke-width="2" fill="none"/>';
       body+=txt(x+45,106,t);
     });
   }else if(index===1){
     body+=tab(33,"A.md",!next)+(next?tab(146,"B.md",true):"")+box(33,89,429,54,"#fff")+txt(55,122,next?"B.md":"A.md","#465372",20);
   }else if(index===2){
     body+=txt(35,82,"Projects   ›")+box(132,59,55,33)+txt(144,81,"Lab","#5445b8")+(next?"":txt(197,82,"›   R1"))+txt(37,126,next?"▸   R1           ▸   R2":"    link.cfg          ping.log");
   }else if(index===3){
     body+=box(354,56,115,30,"#fff")+txt(367,77,next?"Cisco   ⌄":"Auto    ⌄","#5745ae")+txt(37,78,"switch.txt")+box(30,91,440,49,"#172034")+txt(45,122,"interface",next?"#79c6ff":"#e7eaf0")+txt(131,122,"Vlan 20",next?"#ffca80":"#e7eaf0");
   }else{
     body+=box(34,64,280,37,"#fff")+txt(48,88,next?"Check.md":".trash / Check.md",next?"#12846e":"#a4454e")+box(333,64,126,37)+txt(347,89,next?"⌘ Z / Ctrl Z":"⌘ ⌫ / Ctrl Del","#5949a8",15)+txt(47,131,"Lab.md","#64748b");
   }
   return body;
 };
 const [x,y]=[[76,103],[205,81],[155,77],[438,81],[420,85]][index];
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 172" font-family="system-ui,sans-serif"><style>@keyframes step{0%,46%{opacity:1}50%,96%{opacity:0}100%{opacity:1}}.a,.b{animation:step 5s linear infinite}.b{animation-delay:-2.5s}@keyframes tap{0%,28%,55%,100%{opacity:0}38%,45%{opacity:1}}.tap{animation:tap 5s infinite}@media(prefers-reduced-motion:reduce){.a,.tap{display:none}.b{animation:none}}</style>'+box(0,0,500,172,"#fafaff",12)+'<g class="a">'+scene(false)+'</g><g class="b">'+scene(true)+'</g><g class="tap" transform="translate('+x+' '+y+')"><circle r="16" fill="#8868ff55"/><path d="M0 0L4 22L10 15L17 25L22 21L15 12L24 10Z" fill="#28244f" stroke="white" stroke-width="2"/></g></svg>';
}
module.exports=demo77;
