// 十三支規則和計分測試：node tests/shisan-rules.test.cjs
const S=(()=>{const fs=require('fs'),path=require('path');const w={};new Function('window',fs.readFileSync(path.join(__dirname,'..','shisan.js'),'utf8'))(w);return w.JFW_SSS})();
// card helper: value 2..14 + suit 0..3 -> card id
const C=(v,s)=>((v==2?12:v-3)<<2)|s;
const e=(a)=>S.ev(a.map(([v,s])=>C(v,s)));
const eq=(x,y,m)=>{if(JSON.stringify(x)!==JSON.stringify(y)){console.log('FAIL',m,JSON.stringify(x),'want',JSON.stringify(y));process.exitCode=1}};
eq(e([[14,0],[2,1],[3,2],[4,3],[5,0]]),[4,5],'A2345 straight high 5');
eq(e([[10,0],[11,1],[12,2],[13,3],[14,0]]),[4,14],'10JQKA');
eq(e([[2,0],[3,0],[4,0],[5,0],[6,0]]),[8,6],'sf');
eq(e([[9,0],[9,1],[9,2],[9,3],[5,0]]),[7,9,5],'quads');
eq(e([[9,0],[9,1],[9,2],[5,3],[5,0]]),[6,9,5],'fh');
eq(e([[9,0],[9,1],[9,2],[5,3],[6,0]]),[3,9,6,5],'trips');
eq(e([[9,0],[9,1],[5,2],[5,3],[6,0]]),[2,9,5,6],'two pair');
eq(e([[2,0],[7,0],[9,0],[11,0],[13,0]]),[5,13,11,9,7,2],'flush');
eq(e([[13,0],[13,1],[13,2]]),[3,13],'front trips');
eq(e([[13,0],[13,1],[4,2]]),[1,13,4],'front pair');
eq(e([[2,0],[3,0],[4,0]]),[0,4,3,2],'front no straight/flush');
// straights order
const k=a=>S.key(e(a));
if(!(k([[14,0],[2,1],[3,2],[4,3],[5,0]])<k([[2,0],[3,1],[4,2],[5,3],[6,1]]))){console.log('FAIL A2345 smallest');process.exitCode=1}
// foul
const R=a=>a.map(([v,s])=>C(v,s));
eq(S.foul([R([[14,0],[14,1],[5,2]]),R([[13,0],[13,1],[3,2],[4,3],[6,0]]),R([[9,0],[9,1],[9,2],[2,3],[7,0]])]),true,'front AA > mid KK');
eq(S.foul([R([[4,0],[4,1],[5,2]]),R([[13,0],[13,1],[3,2],[4,3],[6,0]]),R([[9,0],[9,1],[9,2],[2,3],[7,0]])]),false,'ok');
// specials
const H=a=>a.map(([v,s])=>C(v,s));
eq(S.special(H([[2,0],[3,1],[4,2],[5,3],[6,0],[7,1],[8,2],[9,3],[10,0],[11,1],[12,2],[13,3],[14,0]]))[1],'一條龍','dragon');
eq(S.special(H([[2,0],[2,1],[4,2],[4,3],[6,0],[6,1],[8,2],[8,3],[10,0],[10,1],[12,2],[12,3],[14,0]]))[1],'六對半','6 pairs');
eq(S.special(H([[2,0],[5,0],[9,0],[3,1],[6,1],[8,1],[11,1],[13,1],[4,2],[7,2],[10,2],[12,2],[13,2]]))[1],'三同花','3 flush');
eq(S.special(H([[14,0],[2,1],[3,2],[5,0],[6,1],[7,2],[8,3],[9,0],[9,1],[10,2],[11,3],[12,0],[13,1]]))[1],'三順子','3 straights A23+5-9+9-K');
eq(S.special(H([[2,0],[2,1],[4,2],[4,3],[6,0],[6,1],[8,2],[8,3],[10,0],[11,1],[12,2],[12,3],[14,0]]))[1],'','none');
// scoring: simple hand comparisons
const A=[[R([[2,0],[3,1],[5,2]]),R([[4,0],[4,1],[6,2],[7,3],[9,0]]),R([[10,0],[10,1],[10,2],[11,3],[13,0]])],
         [R([[14,0],[14,1],[13,2]]),R([[12,0],[12,1],[12,2],[3,3],[3,0]]),R([[2,1],[2,2],[2,3],[2,0],[5,3]])],
         [R([[6,0],[7,1],[8,2]]),R([[9,1],[9,2],[11,0],[11,1],[4,3]]),R([[5,0],[6,1],[7,2],[8,3],[9,3]])],
         [R([[11,2],[12,3],[13,3]]),R([[3,2],[4,2],[5,1],[6,3],[7,0]]),R([[8,0],[8,1],[14,2],[14,3],[13,1]])]];
const Hs=A.map(a=>a.flat());
const sc=S.score(A,Hs);console.log('delta',sc.delta.join(','),'shot',JSON.stringify(sc.shot),'hr',sc.homerun.join(','),'foul',sc.foul.join(','));
const sum=sc.delta.reduce((a,b)=>a+b,0);eq(sum,0,'zero sum');
// player1 should shoot everyone: front AA K > others; mid FH Q (bonus +2); back quads 2 (bonus+4)
eq(sc.homerun[1],true,'p1 homerun');
// p1 vs p0: rows: front 1, mid 1+2, back 1+4 =9, x2 (shot) x2(homerun) = 36 → 360
eq(sc.M[1][0],36,'p1 vs p0 墩');
console.log(process.exitCode?'FAILED':'all ok');
