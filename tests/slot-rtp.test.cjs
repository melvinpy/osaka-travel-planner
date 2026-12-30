// 拉霸長期回收率：node tests/slot-rtp.test.cjs（模擬 100 萬次，回收率要在 90%–98%）
const E=require('../slot.js');let bet=10,pay=0,hit=0,cap=0;const N=1e6;
let s=12345;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
for(let i=0;i<N;i++){const r=E.score(E.spinGrid(rnd),bet);pay+=r.tot;if(r.tot)hit++;if(r.wins.some(w=>w.s===12))cap++}
const rtp=pay/(N*bet);console.log('回收率',(rtp*100).toFixed(2)+'%','中獎率',(hit/N*100).toFixed(1)+'%','頭獎每',Math.round(N/Math.max(cap,1)),'次');
if(rtp<.9||rtp>.98){console.error('回收率超出 90–98%');process.exit(1)}
