// 大老二牌型規則測試：node tests/bigtwo-rules.test.cjs
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','bigtwo.js'),'utf8');
const a=src.indexOf('// ---------- 規則 ----------'),b=src.indexOf('// ---------- 樣式 ----------');
const L=new Function(src.slice(a,b)+';return {ev,beats}')();
const C={straight:[16,21,26,31,32],fullhouse:[24,25,28,29,30],straight_hi:[20,25,30,35,36],fh_hi:[32,33,34,0,1],quads:[40,41,42,43,0],sflush:[0,4,8,12,16],pair:[44,45],flush:[2,10,14,38,50],triple:[44,45,46]};
const T=[['fullhouse','straight',false],['straight','fullhouse',false],['straight_hi','straight',true],['fh_hi','fullhouse',true],['quads','straight',true],['quads','fullhouse',true],['quads','pair',true],['sflush','quads',true],['quads','sflush',false],['fullhouse','pair',false]];
let bad=0;for(const [x,y,want] of T){const got=L.beats(C[x],C[y]);if(got!==want){bad++;console.log('FAIL',x,'on',y,'got',got)}}
if(L.ev(C.flush)!==null){bad++;console.log('FAIL flush allowed')}
if(L.ev(C.triple)!==null){bad++;console.log('FAIL triple allowed')}
console.log(bad?bad+' failed':'all '+(T.length+2)+' passed');process.exit(bad?1:0);
