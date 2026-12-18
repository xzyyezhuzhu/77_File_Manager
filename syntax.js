// Reuse the same token classes in plain text, live editing and rendered Markdown.
const {StringStream}=require("@codemirror/language");
const {python}=require("@codemirror/legacy-modes/mode/python");
const {c,cpp,java}=require("@codemirror/legacy-modes/mode/clike");
const {javascript,typescript,json}=require("@codemirror/legacy-modes/mode/javascript");
const {shell}=require("@codemirror/legacy-modes/mode/shell");
const {yaml}=require("@codemirror/legacy-modes/mode/yaml");
const modes={python,c,cpp,java,javascript,typescript,json,shell,yaml};
const labels={vrp:"VRP",cisco:"Cisco IOS",network:"Network",python:"Python",c:"C",cpp:"C++",java:"Java",javascript:"JavaScript",typescript:"TypeScript",json:"JSON",shell:"Shell",yaml:"YAML"};
const aliases={py:"python",pyw:"python",h:"c",hpp:"cpp",cc:"cpp",js:"javascript",ts:"typescript",jsonl:"json",yml:"yaml",sh:"shell",bash:"shell",cfg:"vrp",conf:"network",log:"network",ios:"cisco",securecrt:"network"};
function language(choice,ext=""){
  if(choice!=="auto") return Object.hasOwn(labels,choice)?choice:"plain";
  const k=ext.toLowerCase();
  return Object.hasOwn(aliases,k)?aliases[k]:Object.hasOwn(labels,k)?k:"plain";
}
const color={keyword:5,atom:1,bool:1,number:9,def:7,definition:7,type:6,typeName:6,builtin:6,string:8,string2:8,comment:2,meta:1,property:7,propertyName:7,operator:1,invalid:0,variableName:10};
const net=/^\s*(?:!.*|#.*|\/\/.*)|"[^"]*"|'[^']*'|^\s*(?:<[^>]+>|\[[^\]]+\]|[\w.-]+(?:\([^)]+\))?[>#])|\b(?:administratively down|down|denied|deny|fail(?:ed|ure)?|error|warning|unreachable|shutdown|inactive|critical|reset|up|permit|success(?:ful)?|established|connected|active|ok|enabled|disabled)\b|\b(?:\d{1,3}\.){3}\d{1,3}(?:\/\d+)?\b|(?:[\da-f]{1,4}:){2,}[\da-f:]+|\b(?:[\da-f]{4}\.){2}[\da-f]{4}\b|\b(?:gigabitethernet|tengigabitethernet|fastethernet|ethernet|loopback|port-channel|vlan|gi|te|ge|eth|xge|fa)\s*\d+(?:[/.]\d+)*|\b\d+\b|\b[\w-]+\b/gi;
const common=new Set("interface ip ipv6 route router bgp ospf address description vlan tcp udp icmp display show ping acl vpn nat mask prefix source destination security-policy rule action zone policy port trunk access network static protocol permit deny system-view quit undo save".split(" "));
const ios=new Set("configure terminal enable no end exit switchport spanning-tree access-list hostname running-config line vty login version copy write memory encapsulation dot1q neighbor redistribute remote-as passive-interface route-map match set duplex speed channel-group service username password logging snmp-server crypto standby vrf".split(" "));
function tokens(kind,grammar,scopes){
  const mode=Object.hasOwn(modes,kind)?modes[kind]:null;
  const state=mode?.startState?.(2);
  return text=>{
    const out=[];
    if(text.length>16384)return out;
    if(kind==="vrp" && grammar){
      for(const t of grammar.tokenizeLine(text,null).tokens){
        const k=scopes.indexOf(t.scopes.at(-1)),end=Math.min(t.endIndex,text.length);
        if(k>=0 && t.startIndex<end)out.push([t.startIndex,end,k]);
      }
    }else if(mode){
      const s=new StringStream(text,4,2);
      while(!s.eol()){
        s.start=s.pos;
        const style=mode.token(s,state);
        if(s.pos<=s.start){s.next();continue}
        const k=color[style?.split(/[ .]/)[0]];
        if(typeof k==="number")out.push([s.start,s.pos,k]);
      }
    }else if(["network","cisco","vrp"].includes(kind)){
      for(const m of text.matchAll(net)){
        const w=m[0].trim().toLowerCase();
        const k=/^(?:!|#|\/\/)/.test(w)?2:/^["']/.test(w)?8:/[>#\]]$/.test(w)?1:
          /^(?:administratively down|down|denied|deny|fail|failed|failure|error|warning|unreachable|shutdown|inactive|critical|reset|disabled)$/.test(w)?0:
          /^(?:up|permit|success|successful|established|connected|active|ok|enabled)$/.test(w)?4:
          /[:.]/.test(w)?6:/^\d/.test(w)?9:/\d$/.test(w)?7:common.has(w)?5:kind==="cisco"&&ios.has(w)?1:null;
        if(k!==null)out.push([m.index,m.index+m[0].length,k]);
      }
    }
    return out;
  };
}
module.exports={language,tokens,labels};
