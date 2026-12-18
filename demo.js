// Self-contained vector demos. No remote URLs, no script inside the image.
function demo77(index,en){
 const choose=(a,b)=>en?b:a;
 const labels=[
   [choose("右键选择图标","Change icon"),choose("笔记本模式","Notebook icons")],
   [choose("单击切换标签","Click to switch"),choose("双击新建标签","Double-click to open a tab")],
   [],
   [choose("按后缀识别","Auto by extension"),choose("手动固定模式","Choose a fixed mode")],
 ][index];
 const txt=(x,y,v,color="#334155",size=16)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'">'+v+'</text>';
 const box=(x,y,w,h,fill="#e7e5ff",r=7)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
 if(index===1||index===2){
   const frame=i=>{
     const jump=index===2,hit=i===1,extra=i===2;
     const title=jump?choose("点击路径跳转","Jump via the path"):i===0?choose("第二栏选择文件","Select in the second pane"):hit?choose("单击 B.md · 当前标签切换","Click B.md · reuse the tab"):choose("双击 A.md · 新建标签","Double-click A.md · new tab");
     let b=txt(18,27,title,"#5745ae",16)+box(14,40,472,156,"#edf0f8")+box(97,41,118,154,"#fafbff",0)+box(216,41,269,154,"#f4f6fc",0);
     b+=txt(24,65,"Lab","#5949b0",14)+txt(24,100,"Notes","#758199",13)+txt(24,132,"Docs","#758199",13);
     b+=box(103,hit?94:57,106,30,"#e2deff")+txt(111,77,jump?"▾  Switch":"A.md","#465372",14)+txt(111,114,jump?hit?"▸  R1":"▾  R1":"B.md","#465372",14);
     if(jump&&!hit)b+=box(112,131,98,29,extra?"#d6d0ff":"#f3f5fb")+txt(125,151,"r1.cfg","#5b42b3",14);
     b+=box(223,46,91,30,"#fff")+txt(233,67,jump?"r1.cfg":hit||extra?"B.md":"A.md","#465372",14);
     if(extra&&!jump)b+=box(319,46,91,30,"#e3dcff")+txt(330,67,"A.md","#5949b0",14);
     b+=box(222,79,257,110,"white");
     if(jump)b+=box(hit?271:extra?382:232,86,hit?55:extra?62:27,23)+txt(232,103,"Lab  /  Switch  /  R1  /  r1.cfg","#52439e",14);
     b+=txt(236,141,jump?"interface GE0/0/1":hit?"B.md":"A.md","#292359",17)+box(237,157,172,5,"#e0e4ef")+box(237,169,120,5,"#e0e4ef");
     const x=jump?(extra?410:300):166,y=jump?97:hit?107:70;
     if(i)b+='<g transform="translate('+x+' '+y+')"><circle class="ring" r="15" fill="#8868ff55"/>'+(extra&&!jump?'<circle class="ring second" r="19" fill="none" stroke="#7357cc" stroke-width="2"/>':'')+'<path d="M0 0L3 20L9 14L15 22L20 18L13 10L21 9Z" stroke="white" fill="#35265c"/></g>';
     return '<g class="f f'+i+'">'+b+'</g>';
   };
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 208" font-family="system-ui,sans-serif"><style>@keyframes show{0%,32%{opacity:1}33.333%,100%{opacity:0}}.f{animation:show 7.5s infinite}.f1{animation-delay:-5s}.f2{animation-delay:-2.5s}@keyframes pulse{0%,35%{opacity:1}70%,100%{opacity:0}}.ring{animation:pulse 1.25s infinite}.second{animation-delay:.27s}@media(prefers-reduced-motion:reduce){.f,.ring{animation:none}.f0,.f1{display:none}}</style>'+box(0,0,500,208,"#fafaff",12)+[0,1,2].map(frame).join("")+'</svg>';
 }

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
   }else if(index===3){
     body+=box(354,56,115,30,"#fff")+txt(367,77,next?"Cisco   ⌄":"Auto    ⌄","#5745ae")+txt(37,78,"switch.txt")+box(30,91,440,49,"#172034")+txt(45,122,"interface",next?"#79c6ff":"#e7eaf0")+txt(131,122,"Vlan 20",next?"#ffca80":"#e7eaf0");
   }
   return body;
 };
 const [x,y]=[[76,103],[205,81],[155,77],[438,81],[420,85]][index];
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 172" font-family="system-ui,sans-serif"><style>@keyframes step{0%,46%{opacity:1}50%,96%{opacity:0}100%{opacity:1}}.a,.b{animation:step 5s linear infinite}.b{animation-delay:-2.5s}@keyframes tap{0%,28%,55%,100%{opacity:0}38%,45%{opacity:1}}.tap{animation:tap 5s infinite}@media(prefers-reduced-motion:reduce){.a,.tap{display:none}.b{animation:none}}</style>'+box(0,0,500,172,"#fafaff",12)+'<g class="a">'+scene(false)+'</g><g class="b">'+scene(true)+'</g><g class="tap" transform="translate('+x+' '+y+')"><circle r="16" fill="#8868ff55"/><path d="M0 0L4 22L10 15L17 25L22 21L15 12L24 10Z" fill="#28244f" stroke="white" stroke-width="2"/></g></svg>';
}
module.exports=demo77;
