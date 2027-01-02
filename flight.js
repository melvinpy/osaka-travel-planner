// JAPAN FREE Walking：飛行中（用手機 GPS 看高度、速度、位置；飛航模式也能用）
// 地圖不用網路：台灣到日本的海岸線內建在這支檔案（Natural Earth 公共領域資料，簡化過）。
// 網頁開過一次就由 sw.js 存進手機，之後沒網路也打得開。
// 角色版權：招財貓機長、10 隻醜萌怪（大老二）和牌桌房間的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
(function(){
'use strict';
const $=i=>document.getElementById(i);
const J=window.JFW||{};
const LAND=[[12773,85,15,-2,34,57,47,17,1,-46,-40,-23,-4,-15,64,-51,-92,25,-8,-47,-22,0,3,29,-17,32,7,24,-19,40,21,59,41,36,-15,-37,12,-13,0,-37,-36,-32,8,-16],[11731,844,-9,-7,1,9,12,25,187,177,9,49,24,34,-2,-36,16,-45,-32,-17,-18,-27,-41,-14,-35,-66,-112,-82],[12250,1162,34,-2,5,-16,27,10,-4,-25,-35,-47,-82,-38,15,120,-18,21,11,5,47,-28],[12313,906,-14,0,-12,26,-31,16,-16,34,7,14,39,13,-4,41,16,39,28,10,25,-7,6,-14,-41,-92,16,-59,-19,-21],[12457,1134,36,3,10,-16,-2,-42,26,-48,-13,-12,-15,18,4,-34,-25,14,-4,71,-29,4,-14,57,26,-15],[12524,1253,30,-34,-5,-60,25,-54,-51,10,-28,33,5,28,-55,39,-12,25,-4,17,95,-4],[12070,1348,50,-5,32,-30,2,-49,-30,-42,-32,29,-27,66,-31,24,6,11,30,-4],[12601,932,18,-4,11,-33,-16,-35,23,-12,9,-28,12,-95,-39,-40,0,-54,-37,102,-13,-7,-31,-57,21,-22,8,-49,-32,-38,-12,47,-30,-19,-85,52,-9,59,22,41,-54,42,-18,-1,-10,-40,-29,29,-26,-17,-5,19,-17,4,-48,-81,-18,2,-4,23,32,75,67,21,14,27,38,27,42,-27,-5,-38,40,18,20,37,33,-4,14,41,27,-10,7,16,29,-2,-3,75,54,-44],[12110,1862,75,-32,42,16,-12,-80,37,-54,-38,-94,-54,-25,1,-26,-22,-35,31,-58,-7,-16,14,-41,44,-24,-1,22,43,17,30,-13,17,-44,20,9,2,22,50,-22,-1,-12,-26,-7,27,-38,-3,-16,35,-7,-8,-47,-18,12,7,23,-64,12,-15,40,-56,47,-13,-2,20,-49,-7,-21,-22,33,-60,42,-44,-29,-50,23,-20,-8,-2,39,32,46,-36,23,1,-40,-15,-3,-19,34,-17,6,-31,141,6,7,33,-28,21,6,-1,153,24,87,50,11],[12489,100,-46,-53,-68,-16,-48,2,-27,16,-199,-5,-43,9,-27,-12,-24,-41,-22,0,-4,19,46,78,33,-12,42,48,38,-9,19,-17,85,-5,40,-17,23,9,78,-10,42,18,72,68,24,-20,-34,-50],[9649,523,106,-2,70,-80,6,-32,142,-91,79,-99,37,-24,-6,29,22,2,43,-57,54,-25,37,-60,56,-18,6,-24,-46,-20,86,29,38,-46,-409,-5,-46,27,-68,163,-86,46,-11,49,-62,73,-53,24,-101,105,-22,41,7,31,46,-1,39,-29,36,-6],[11681,669,-2,-8,12,5,22,31,10,-3,6,-26,40,-33,-5,-35,-14,-12,50,17,12,-19,-19,-7,4,-8,38,10,24,-22,67,-22,-13,-27,-87,-11,-7,-16,37,-33,-1,-12,-54,-13,-31,9,-20,-21,28,-44,-72,-7,29,-19,0,-24,26,-13,-4,-13,50,-61,-28,-29,117,-99,-7,-15,-58,-4,-40,25,5,-21,-21,-16,-26,-73,-828,0,-27,36,-3,43,5,34,17,12,-12,-1,7,26,30,42,25,11,23,-27,49,-4,87,-32,-19,16,24,58,-6,24,23,0,7,36,148,42,93,108,9,34,41,8,58,36,3,-12,40,7,15,22,-16,22,18,19,28,1,87,137,6,-29],[14276,5439,22,-25,-6,-35,40,-83,-13,-102,27,-47,36,-119,52,-110,35,-31,2,-23,-66,61,-95,-5,-53,-113,-1,-33,66,-95,27,-4,9,-39,-15,-33,-15,53,-70,14,-50,-78,-25,53,21,69,-8,45,22,42,-31,74,27,82,-7,106,14,59,-49,52,9,5,-14,14,-1,34,20,52,-4,55,32,16,39,-5,18,45,-38,38,43,11],[14382,4412,90,-19,65,40,-24,-46,1,-21,20,-36,49,9,-91,-39,-95,-12,-54,-46,-19,-42,-139,58,-44,-3,-42,-21,-28,22,-23,0,-15,-27,82,-48,-49,1,-39,-36,-23,1,7,44,-27,37,2,30,57,37,-4,35,75,-12,23,10,3,36,36,84,2,24,-20,44,9,24,27,11,94,-84,94,-55],[14123,4137,23,3,-6,-30,3,-38,3,-11,34,-32,19,-50,-1,-36,-8,-32,-24,-14,-11,-21,-8,-36,-36,-6,-15,-19,-3,-20,11,-48,-4,-36,-3,-11,-24,-27,-16,-50,5,-17,25,-34,-23,-6,-18,-15,-4,-24,-7,-9,-29,-14,-14,-14,-8,1,-4,5,4,5,-1,29,27,29,-11,8,-16,-1,-6,-17,-12,-8,2,-9,7,-7,-6,-10,-21,15,-22,-2,-12,-13,-4,-31,-11,-14,-14,-8,-8,8,4,27,10,6,-18,9,-14,-3,-33,-36,-6,-13,-65,6,-48,-8,23,12,-1,7,-25,0,-7,6,-2,-11,-7,1,-2,25,5,6,-10,1,-11,-7,-16,-30,35,-25,-3,-11,-52,-14,-41,-62,-22,-7,-25,6,-32,46,-3,28,21,13,11,20,-6,3,-32,-2,-30,14,-49,-6,-28,-18,-52,-10,-31,-13,-12,3,-36,-8,-24,10,-11,-3,-7,-9,-9,-39,-41,21,-51,-10,-16,7,-15,-4,-3,28,11,13,35,2,91,61,44,40,22,9,35,5,11,-10,24,5,36,0,119,24,10,-3,-4,-13,10,-6,35,-3,22,11,20,16,-9,22,6,13,29,24,34,38,5,21,-3,25,12,18,48,14,2,-8,-44,-32,9,-9,3,-19,23,-9,9,2,17,18,81,27,31,25,26,37,47,26,16,40,28,38,11,35,13,18,2,21,-7,24,-25,6,17,10,10,24,-9,27,5,14,31,18,6,16,-2,15,7,7,24,-3,5,-31,7,-6,19,11,18,-6,11,11,1,22,-4,3,-40,-10,0,11,6,18,8,8,29,-14],[13436,3426,28,-3,3,-38,7,-3,-36,-21,-14,-17,-6,-19,-22,20,-33,6,-34,-15,-14,-28,-13,-10,-4,-14,-18,-9,-16,1,7,14,-21,2,-1,9,-6,5,8,23,-10,4,0,10,-38,-9,61,35,14,30,16,11,5,-1,14,-16,6,0,39,9,6,11,-4,11,11,0,24,11,13,1,28,-10],[13117,3360,20,-3,21,8,12,-5,1,-10,-17,-23,36,-2,-5,-13,10,-7,-4,-8,10,-5,-1,-4,-34,-41,-20,-59,0,-21,-12,-27,-27,4,-3,-6,6,-12,-41,-24,10,25,-9,31,10,4,-2,9,-12,1,-10,-16,-2,-16,10,-13,-5,-9,-39,11,-5,12,14,4,3,15,-13,17,0,32,20,13,25,40,-14,4,7,7,-2,10,-17,26,-14,9,-11,-8,5,-25,15,0,1,-15,-9,-2,-20,9,-28,-20,6,16,-14,15,-1,18,15,-17,16,-4,-9,17,-32,22,3,10,23,-2,-1,12,34,16,20,3,11,20,24,10,23,-6,11,-20,11,-7],[12101,2262,-11,-24,-6,-46,-10,4,-16,40,-26,19,-24,54,6,31,-1,25,50,83,41,55,33,13,8,9,14,3,26,-18,8,-13,-11,-15,1,-29,-22,-48,-21,-88,-10,-20,-29,-35],[11089,1999,12,-33,-37,-37,-19,-54,-38,-30,-55,-23,-82,32,-3,76,61,46,-10,1,8,11,91,17,42,-7,6,16,24,-15],[14571,1876,-3,-3,-3,8,6,-5],[12675,3434,2,-4,-8,1,-4,8,10,-5],[15481,4931,-20,-2,0,9,21,27,-1,-34],[12116,608,23,-8,-10,-13,-41,8,28,13],[13435,3448,-10,-6,-7,10,15,1,4,-1,-2,-4],[13460,738,-8,15,13,18,-5,-33],[14578,1808,-5,-2,8,11,3,-3,-6,-6],[14474,1326,-9,17,23,18,-14,-35],[15831,681,-13,-1,-5,14,16,1,2,-14],[11708,788,-5,-7,-6,8,2,16,9,2,0,-19],[11992,1049,-13,-3,6,18,16,-7,-9,-8],[11986,1153,-3,-15,-10,5,13,10],[12010,1217,13,5,8,-21,-30,0,-12,29,21,-13],[12004,1170,-10,-1,-8,26,18,-3,0,-22],[12265,1047,-11,-5,0,19,16,13,-5,-27],[12337,945,2,52,65,130,-4,-87,-30,-27,-33,-68],[12459,979,-47,-19,-18,2,-12,20,52,34,24,-13,1,-24],[12370,924,-9,-14,-12,9,21,5],[12025,526,-43,-19,35,26,8,-7],[12209,643,-13,-1,-13,24,23,8,23,-10,-20,-21],[12606,977,1,29,10,-26,-11,-3],[12569,991,-20,21,18,32,2,-53],[12191,1354,20,-8,-11,-26,-17,13,8,21],[12209,1235,-8,-24,-9,22,8,27,15,5,-6,-30],[12265,1231,-23,15,18,3,5,-18],[12372,1229,32,-32,1,-22,-58,47,-31,-29,8,65,48,-29],[12435,1363,-17,-10,-14,13,18,42,20,-21,-7,-24],[12203,1501,-10,-35,-9,38,19,-3],[12192,1889,-6,-7,-3,2,6,15,5,2,5,-5,-7,-7],[12125,1908,0,-6,-5,3,1,13,4,-10],[12152,1936,1,-9,-16,9,2,4,13,-4],[12196,2037,-5,-1,3,9,9,2,-7,-10],[12188,2078,-9,-8,6,14,3,-6],[12845,205,-15,-2,-8,27,38,30,2,-38,-17,-17],[12682,403,-12,4,11,19,-5,29,16,-26,-10,-26],[12566,344,-15,2,-4,27,19,-29],[11792,405,-18,-5,-8,25,22,-6,4,-14],[11766,328,-11,15,13,-2,-2,-13],[10889,291,-10,-2,10,11,0,-9],[10832,369,-22,1,14,11,-24,17,25,24,14,-23,-7,-30],[10576,286,-7,20,15,-8,-8,-12],[10171,208,1,-29,-22,-6,-9,29,30,6],[10243,99,-15,9,-2,32,18,-17,-1,-24],[10249,146,1,-13,-48,28,47,-15],[10303,75,-54,11,2,23,49,-23,3,-11],[10317,87,-47,18,3,11,44,-29],[10328,54,-14,1,5,15,9,-16],[10402,118,12,-1,-7,-18,-14,8,9,11],[10459,122,7,-17,-8,-22,-14,22,-19,-4,11,17,23,4],[9748,147,45,-50,-11,-41,-14,4,-60,83,28,11,12,-7],[9733,208,-22,14,18,-2,4,-12],[9646,236,-65,30,-9,17,18,6,52,-37,4,-16],[11714,717,-6,-5,-2,14,20,9,-12,-18],[16364,5860,-21,-2,30,22,3,22,81,20,5,-33,-98,-29],[16665,5484,0,-15,-90,60,53,2,-3,-14,40,-33],[15641,5066,-24,7,29,13,-5,-20],[15592,5030,-52,-26,-20,22,48,14,42,37,-18,-47],[15200,4690,-18,-11,-10,6,57,29,-29,-24],[14969,4564,-24,-5,22,25,64,36,24,1,-86,-57],[14860,4532,-94,-34,-76,-58,35,46,64,37,3,15,14,-12,26,2,45,25,7,-17,-24,-4],[15059,5902,-12,3,24,7,-12,-10],[13794,5509,27,-6,-49,-37,-26,21,-23,-8,35,41,36,-11],[13718,5510,-12,-17,-35,3,47,14],[14671,4374,-9,7,28,-1,-19,-6],[14621,4450,36,-6,-5,-7,-61,-27,-32,-25,-3,-19,-12,8,77,76],[12429,2452,-6,-16,-9,-1,-6,9,13,2,9,13,-1,-7],[12389,2428,-21,4,7,3,2,6,16,-5,-4,-8],[12544,2474,-17,-1,1,14,16,-13],[12826,2665,-39,-21,3,-11,-11,-7,1,-11,-15,-6,8,34,22,16,-6,4,2,6,14,-5,5,3,15,21,8,-7,-7,-16],[12900,2772,-10,1,1,17,4,1,5,-19],[12945,2821,-8,-8,-21,12,53,27,2,-9,-25,-16,-1,-6],[12932,2810,-9,0,-4,9,13,-9],[13062,3026,-17,0,-6,13,11,8,14,-8,3,-2,-5,-11],[13096,3040,-9,-1,0,5,8,23,11,16,0,-19,-10,-24],[12867,3278,17,-2,5,-11,-14,-6,-6,1,-4,6,2,12],[13008,3223,-8,-4,-4,5,6,5,-4,6,3,17,16,2,3,-20,-12,-11],[13038,3242,-14,4,13,7,9,-1,-8,-10],[13337,3620,-13,-2,-5,5,2,6,9,5,7,-14],[13834,3782,-11,1,5,2,4,12,-7,2,0,9,25,24,-5,-24,13,-1,-8,-17,-16,-8],[13948,4208,-5,12,13,4,-8,-16],[13984,3306,-6,2,0,5,9,-4,-3,-3],[13946,3473,-1,-5,-6,1,-2,9,9,-5],[13493,3429,-11,-9,-9,1,-6,8,16,18,17,7,-9,-14,2,-11],[12908,3284,-8,11,11,18,7,-14,-10,-15],[12949,3322,-12,-4,9,15,11,3,-8,-14],[12980,3375,-7,-4,-6,3,5,12,6,-3,2,-8],[12928,3412,-7,-4,-2,7,2,17,13,-4,-6,-16],[12939,3435,-2,-4,-10,6,6,24,12,8,3,-15,-10,-12,1,-7],[13258,3412,-3,-4,-9,1,8,8,4,-5],[13227,3395,17,-4,-8,-6,-15,2,0,8,6,0],[11841,2452,2,-11,-13,3,-1,4,12,4],[11818,2450,-3,-6,-6,1,-1,5,2,5,8,-5],[12874,3480,-9,-6,-16,13,23,14,2,-21],[12807,3481,-2,-10,-7,-1,-4,7,-7,-4,-4,14,9,5,12,-4,3,-7],[12780,3462,-1,-4,-5,5,5,5,1,-6],[12633,3322,-9,-1,-7,10,17,15,36,9,20,-3,3,-8,-6,-10,-29,-10,-25,-2],[12623,3437,-6,-1,-6,4,1,4,13,12,9,-2,4,-4,-4,-7,-11,-6],[12652,3774,0,-14,-6,1,-9,16,4,5,11,-8],[12186,3149,-8,-3,-26,9,-18,9,-13,17,25,-5,12,-12,28,-15],[12230,2996,-28,5,-5,13,31,-7,4,-4,-2,-7],[12217,2968,-13,6,2,3,6,1,5,-10],[12240,2989,-3,-4,-4,8,7,2,0,-6],[11982,2546,-7,-5,-5,2,2,21,6,1,6,-6,-2,-13],[11039,2109,13,-1,-2,-11,-22,3,11,9],[10760,2122,-20,-13,8,18,12,-5],[10752,2093,-12,-3,15,13,-3,-10],[10703,2075,-12,7,13,2,-1,-9],[10406,1039,-4,-36,-17,34,21,2],[10243,1199,-13,-1,-2,17,15,-16],[10397,133,-32,0,17,12,15,-12],[10422,273,-9,4,5,10,4,-14],[10029,529,-10,-1,6,19,4,-18],[9985,647,7,-11,-18,-10,-9,16,20,5],[10007,959,-11,-17,-2,14,13,3],[9841,790,-11,-12,2,39,11,-8,-2,-19],[9821,1095,6,-21,-19,15,13,6],[9852,1191,-5,17,14,-12,-9,-5],[9855,1174,-2,-20,-10,3,-5,22,17,-5],[9807,1239,-7,-11,-6,7,13,4],[9841,1260,5,-13,-15,-13,0,34,10,-8],[9758,1625,-10,6,6,20,4,-26],[12294,741,-14,-9,2,11,12,-2],[12461,1149,-25,18,15,2,10,-20],[12972,3166,-3,-2,2,8,8,7,-7,-13],[12642,3649,-2,-6,-6,4,-2,14,10,-12],[12491,3954,-6,-3,0,5,8,5,-2,-7],[12125,2809,-12,-3,0,8,8,6,4,-11],[11400,2221,-16,3,20,9,-4,-12],[12617,3473,-5,-2,-11,16,7,4,9,-8,0,-10],[14219,2662,-8,10,5,-1,3,-9],[13092,3748,-5,-3,-6,6,9,4,2,-7],[9500,6200,7700,0,0,-110,-27,-6,-78,-32,-34,-9,-26,-46,-20,2,-17,8,-9,15,-27,22,-39,16,-56,-4,-21,3,-32,-2,-91,-16,-27,-10,-69,-45,-8,-1,-5,13,21,50,-17,0,-24,-12,-86,-26,-1,-15,-12,-11,-17,3,-11,13,-23,7,-33,-17,3,8,-36,6,-37,-21,-14,-31,0,-22,-19,-17,-14,-2,6,-9,-3,-3,-52,-28,-31,-26,-18,-37,8,-16,37,-14,-2,-6,8,5,5,13,13,5,58,-16,-4,-15,-41,-28,-2,-12,5,-14,-1,-29,12,-9,13,2,21,-5,-2,-13,10,-33,-29,-19,-21,3,-21,16,8,10,18,7,15,12,-16,-4,-21,1,-18,-9,4,-14,-45,-17,-30,-44,-6,-15,6,-29,30,-32,3,-14,-49,-23,-33,0,-16,8,-36,-6,-70,-35,-15,-18,-8,-23,12,-23,-6,-17,10,-11,3,-14,-8,0,-18,10,-18,1,-64,-19,-20,-14,-19,14,-9,-2,-4,-7,18,-9,-13,-24,1,-25,-16,-29,-23,-28,-28,-20,-29,-13,-33,-27,-45,-24,-8,26,-13,8,-2,7,-3,53,-13,60,-13,12,-12,24,-16,87,-24,78,-15,68,-1,15,17,72,26,63,75,45,12,14,13,18,-3,15,-16,13,8,5,58,0,22,22,61,-1,17,15,76,36,38,28,26,33,50,26,20,16,31,8,59,40,30,12,32,32,64,19,26,12,38,2,36,12,-16,11,7,8,27,13,12,10,-4,8,-17,4,8,18,14,7,5,29,-97,0,-8,-11,-1,-10,25,-9,-17,-13,-10,-3,-13,17,-11,0,-5,-6,-31,1,-135,-70,-27,-21,-29,-1,-31,-10,6,19,15,20,-20,2,-30,-11,-9,2,16,17,-7,16,37,36,7,14,-1,10,-13,1,-63,-18,-25,19,-11,2,-64,-12,-22,2,-26,-8,-60,5,-79,-32,-5,-21,-57,-27,-34,-32,-75,-30,-39,-28,-14,-22,-15,-5,-2,-17,-12,-13,12,-5,31,6,39,-9,20,-9,-1,-17,-34,0,-12,-5,-24,8,-21,-11,-24,-3,-31,14,-34,-1,-9,-12,-19,-1,-26,-15,-50,10,-15,-3,-8,-9,-76,-3,-21,20,38,8,49,0,27,6,-9,6,-37,4,-31,20,-14,4,-32,3,-21,-13,-34,3,19,7,-103,21,-22,-1,-35,-13,13,-14,-27,-1,-13,5,-9,-8,3,-8,22,0,-5,-9,-18,-2,-24,0,-23,15,-39,-2,-18,-10,-18,-2,-71,10,-26,9,-10,-3,-17,-21,-22,-5,-12,3,-17,17,-21,4,-107,-3,-61,3,-35,-7,-33,3,-61,-13,-55,-24,-43,-35,-81,-35,-11,-9,-23,-40,-45,-12,-20,-18,-18,-5,-18,-13,-26,-7,-21,-17,-31,-12,-44,-34,-15,-20,-38,-29,-90,-45,-33,-11,-28,-23,-43,-19,-21,-5,-28,-17,-5,-10,5,-11,59,-15,95,4,2,-17,-14,-52,4,-13,8,-2,9,6,13,1,14,-3,10,21,-16,10,4,5,24,10,29,0,-16,-12,-17,-6,28,-13,21,-2,-19,-8,-12,-16,-30,-13,3,-3,70,5,30,13,13,18,15,5,4,-1,0,-13,-32,-30,20,2,21,20,6,30,0,18,-6,8,4,2,62,-13,39,9,9,-2,38,-21,17,-24,34,-21,32,-11,21,-16,15,-4,3,-11,-22,-16,-34,7,25,-19,17,-6,-1,-29,-12,-11,4,-7,32,-19,-10,-12,-2,-14,-44,-30,-9,-21,-15,-18,-2,-18,-15,-25,-4,-25,6,-42,8,-5,-16,-17,6,-31,-21,-55,7,-9,-16,-19,-11,-35,-74,-53,-37,-51,-41,-32,-20,-31,-5,-21,-13,-8,-10,-21,-42,-43,-89,-65,-55,-50,-11,-18,-27,-12,-34,-40,-5,-13,-22,-16,-13,-15,-112,-58,-85,-25,-10,2,-6,9,-14,-2,-15,9,-41,0,1,43,-36,-21,-8,0,14,18,-7,2,-15,-4,-63,-63,-45,3,12,-14,-10,-19,-9,-6,-18,3,-22,-12,-48,-47,-7,-12,-1,-10,9,-19,-6,-18,3,-19,-3,-7,-37,-13,-23,-24,-41,-17,-19,-19,-21,-9,-33,-4,-10,-10,-30,-12,-4,-8,2,-24,-3,-8,-10,-1,-3,-16,40,-13,18,-18,36,-22,29,-50,72,-91,8,-21,5,-32,-8,-42,1,-27,6,-4,11,4,-1,-10,-14,-45,-21,-32,-23,-8,-47,0,-9,-8,2,-15,-35,6,-5,9,-33,-7,-7,-6,10,-11,-2,-6,-9,-3,-11,15,-12,-2,-1,-8,9,-11,-16,-17,-15,9,9,11,-1,10,-22,-15,-13,-17,-15,7,-14,-11,-3,-8,-5,-1,-5,18,-22,18,4,5,22,-2,-5,6,12,6,-17,0,-13,33,20,35,12,7,-12,4,0,4,23,12,3,10,-10,5,4,9,-15,16,1,31,-6,21,-10,-4,-21,4,-2,8,6,10,27,14,29,-6,9,-13,11,12,-11,4,-12,21,4,10,-14,16,1,10,-10,17,7,6,-26,10,-17,-5,-8,-9,-7,13,-11,0,-17,12,-32,-26,-9,-1,-5,12,-32,9,26,13,-4,2,-52,5,18,10,1,11,19,22,24,11,24,2,-38,12,-1,6,25,42,-5,24,-26,6,-32,17,-5,-11,-9,-3,-8,17,-21,12,0,10,-24,-17,-35,-2,-11,6,-7,-9,-23,-3,-12,-7,-39,-9,-51,-23,-35,-32,-12,-5,-18,0,-5,-5,2,-8,-33,-6,-16,-8,-5,19,57,19,-5,11,19,17,-54,-1,-1,16,25,10,-5,11,5,9,28,11,39,41,7,14,2,4,-14,15,-28,15,-3,13,-10,-12,-56,5,-40,-31,-29,-36,-89,-33,-20,-15,-13,-19,-4,-15,-24,-23,-35,0,-33,-11,-26,16,-26,-10,-23,-44,11,-27,11,-11,24,-13,53,-9,26,4,14,-9,15,-34,-10,-6,-4,-31,16,-13,18,-6,47,2,13,9,-1,10,43,27,-5,6,49,15,30,-10,17,-13,17,-2,25,-12,32,-1,10,8,28,-12,33,-1,-10,-8,2,-14,-14,-11,7,-7,0,-5,-18,-12,-10,2,-8,11,-23,0,-88,-35,-24,2,9,-19,-12,2,-7,-5,-3,-24,-4,-4,-25,-8,-6,6,0,12,-15,-3,-9,-8,9,-10,10,-4,-23,-12,-7,-12,-26,-15,-29,-29,-8,-19,-13,-10,-5,-16,3,-10,15,0,23,-17,38,-13,31,-18,23,-63,37,-62,3,-18,-5,-18,49,-23,6,-6,0,-16,35,-22,11,-17,1,-12,-19,1,-33,15,-38,1,-18,16,-27,8,-48,-17,15,-3,31,11,22,-4,7,-16,27,-10,29,-23,31,-17,13,-16,9,-24,-46,-13,-42,-23,-10,-17,-8,-4,-37,4,-26,-15,30,6,14,-17,27,3,26,14,10,0,17,-7,25,-25,40,-11,-57,-39,18,3,20,12,5,-2,3,-12,-5,-35,-7,-1,-13,13,-19,-2,-8,-11,21,-12,2,-6,-4,-3,-10,1,12,-8,-3,-8,-15,-13,13,-35,-10,3,-24,-10,-5,13,-7,-2,-19,-29,-21,-3,8,-12,-24,-31,2,-17,-23,-25,-10,-6,-14,-21,-5,-22,-12,-8,-9,2,-6,24,-11,-12,-12,5,5,-16,14,-7,10,-22,-42,-28,-32,7,19,-17,29,5,3,-8,-11,-33,8,-20,-3,-2,-17,9,-24,-1,-1,-9,12,-13,-31,-2,-7,-8,5,-13,-5,-7,-27,-9,8,-9,-6,-13,-36,-5,-21,6,-8,-7,0,-8,-17,-1,4,-7,14,-2,4,-13,-22,-24,-10,0,-11,-17,-16,0,-4,-5,3,-5,-9,-15,-4,12,-4,0,-21,-13,-17,7,-5,-20,-23,-10,7,-7,-16,-10,-2,-17,-5,-6,-22,3,-9,-9,-31,-9,-21,5,-8,-3,-6,-10,-12,0,-18,10,-35,-20,-10,1,-4,11,-6,2,-11,-14,1,-9,-21,6,-7,-5,7,-14,-7,-10,-37,10,12,11,-19,10,-21,25,-3,16,3,11,-10,-3,-7,-4,-1,-12,-11,-3,22,-32,4,-24,-4,-13,-40,-14,-6,13,-8,-9,-6,-21,-5,-3,-9,6,-22,-16,-17,10,1,8,-7,2,3,-18,-9,-6,-36,11,-7,-13,-9,0,-18,-16,-28,-7,-30,2,-2,-8,-23,-4,-20,-18,-11,2,-5,11,-4,-17,-18,-13,-4,-10,3,-8,19,-2,2,-5,-8,-12,20,-15,-6,-16,-11,-7,-22,-3,-18,4,-5,11,9,-1,-1,5,-11,6,-7,11,2,9,-15,21,2,21,10,21,14,4,1,10,-10,0,-7,8,-7,-4,-10,15,-7,2,2,-15,-19,-9,-27,-1,5,10,-3,5,-33,4,-15,14,-3,13,-11,0,2,-27,-6,-2,-12,8,-7,-13,-44,-6,-17,-13,-23,-9,-6,-22,-19,-11,-8,5,-19,-5,-21,5,7,-26,-20,-21,2,-14,-5,-10,-35,-30,-19,-5,-17,-35,-2,-30,-17,-32,27,-47,61,-55,-4,-8,2,-15,-11,3,15,-9,22,-29,38,-31,6,-16,37,-26,-1,-3,26,-21,3,-8,20,1,18,-24,6,0,2,-10,29,-41,24,-20,26,-66,1,-17,21,-69,-1,-9,-4,8,2,-57,15,-32,2,-36,-10,15,-12,-10,8,-26,-9,3,5,-47,-1,-4,-5,9,-4,-16,4,-12,-7,-12,-9,-1,-5,-25,-17,-2,-55,-39,-18,-3,-9,-18,-15,-2,-59,-30,-17,10,-8,16,-6,-26,-14,3,-8,11,-12,-8,13,-2,2,-14,-30,0,27,-11,6,-7,-19,-26,-46,36,37,-40,6,-18,-9,-8,-10,0,-55,44,33,-41,5,-9,-4,-10,-67,-31,-18,-29,-21,-17,-34,-3,13,15,-8,5,3,81,5,21,19,8,-6,17,-16,4,-7,9,-14,-3,-40,37,-32,5,-7,7,-3,-8,-18,-7,-7,4,-6,5,1,7,14,9,4,13,-7,17,-12,9,-18,-23,-20,-1,-6,30,4,25,-12,13,-1,12,-5,6,-4,-7,-15,31,-17,19,-5,-9,-20,14,-8,14,-3,-6,-20,20,-31,16,-28,-7,-35,5,-14,-5,-5,3,-4,6,10,72,-36,14,-6,-6,-30,-3,-22,-13,-3,-11,10,-19,-13,-36,3,-52,-36,-71,-14,-57,-32,-57,2,-14,-3,-45,13,-32,-4,-14,14,-6,33,10,12,-2,15,-70,14,-16,3,8,12,-24,17,-83,10,-21,-11,5,-6,26,-10,1,4,17,-6,5,-10,-4,0,-13,26,-41,17,-1,43,-32,28,5,20,-4,30,-40,30,-23,24,-7,19,-31,45,-34,22,-26,22,-41,3,-18,2,-28,-11,-62,9,-25,-1,-59,10,-16,27,-19,41,-86,7,-24,-1,-6,-10,-6,-20,26,1,-17,-30,0,-14,-12,-7,0,-12,22,-63,31,-18,18,-40,21,-37,32,-26,11,-22,21,5,12,-5,24,-58,72,8,5,-19,35,0,28,-14,39,-12,55,-1,39,-22,46,-25,31,-17,13,2,23,-17,11,5,14,-16,-3,-8,4,-10,25,-8,10,-10,0,-3,17,-26,17,-9,20,-12,8,-8,-2,-8,-14,-11,5,-7,19,0,35,9,20,4,32,33,90,-14,-16,-4,8,-6,57,22,31,0,14,6,11,0,35,14,13,-8,6,-11,-6,-5,2,6,49,-10,2,8,10,-6,9,4,22,-8,50,-33,57,-5,25,-5,-33,-4,6,-4,28,3,17,-10,18,-9,31,2,5,9,-5,-8,11,-7,-2,-6,12,-10,102,-13,14,5,44,10,11,-35,-5,-17,37,-1,21,-35,30,6,-10,-6,-10,6,-17,-10,-25,-19,-22,-26,-4,-8,8,-3,17,-6,0,5,-20,8,-13,-3,-3,-25,-7,-3,-9,-25,-8,-8,-19,-29,-26,-9,4,6,23,-1,11,-17,-27,-18,0,0,4617],[12474,3798,-4,-6,-7,3,1,3,10,0]];
const ORG={TPE:['桃園',25.0797,121.2342],TSA:['松山',25.0697,121.5525],RMQ:['台中',24.2647,120.6206],KHH:['高雄',22.5771,120.35]};
const DST={KIX:['大阪 關西',34.4347,135.244],NRT:['東京 成田',35.772,140.3929],HND:['東京 羽田',35.5494,139.7798],FUK:['福岡',33.5859,130.451],OKA:['沖繩 那霸',26.1958,127.6459]};
const CITY2={osaka:'KIX',tokyo:'NRT',fukuoka:'FUK',okinawa:'OKA'};
const LS='jfw-flight';
let ST={};try{ST=JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){ST={}}
const AP=Object.assign({},ORG,DST);
if(!AP[ST.o])ST.o='TPE';if(!AP[ST.d]||ST.d==ST.o)ST.d=ORG[ST.o]?(CITY2[J.city]||'KIX'):'TPE';
const saveSt=()=>{try{localStorage.setItem(LS,JSON.stringify({o:ST.o,d:ST.d}))}catch(e){}};
const R=6371,rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
function hav(a,b){const dl=rad(b[0]-a[0]),dn=rad(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function brg(a,b){const y=Math.sin(rad(b[1]-a[1]))*Math.cos(rad(b[0])),x=Math.cos(rad(a[0]))*Math.sin(rad(b[0]))-Math.sin(rad(a[0]))*Math.cos(rad(b[0]))*Math.cos(rad(b[1]-a[1]));return (deg(Math.atan2(y,x))+360)%360}
function gc(a,b,f){const p1=rad(a[0]),l1=rad(a[1]),p2=rad(b[0]),l2=rad(b[1]);const d=hav(a,b)/R;if(d<1e-9)return a.slice();const A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d);
 const x=A*Math.cos(p1)*Math.cos(l1)+B*Math.cos(p2)*Math.cos(l2),y=A*Math.cos(p1)*Math.sin(l1)+B*Math.cos(p2)*Math.sin(l2),z=A*Math.sin(p1)+B*Math.sin(p2);return [deg(Math.atan2(z,Math.hypot(x,y))),deg(Math.atan2(y,x))]}
const DIRS=['北','東北','東','東南','南','西南','西','西北'];const dirName=h=>DIRS[Math.round(h/45)%8];
// 海岸線解碼（經緯度×100，差分）
const RINGS=LAND.map(f=>{const r=[];let x=f[0],y=f[1];r.push([y/100,x/100]);for(let i=2;i<f.length;i+=2){const px=x,py=y;x+=f[i];y+=f[i+1];const n=Math.ceil(Math.max(Math.abs(x-px),Math.abs(y-py))/100);for(let k=1;k<n;k++)r.push([(py+(y-py)*k/n)/100,(px+(x-px)*k/n)/100]);r.push([y/100,x/100])}return r});

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'body[data-view=flight] #bdFab,body[data-view=flight] #chatFab{display:none!important}'+
'#flight .fsel{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;margin:10px 0;align-items:end}#flight .fswap{min-height:44px;min-width:40px;padding:0 8px;border-radius:12px;font-size:20px;font-weight:700;line-height:1}#flight .fsel label{display:block;font-size:13px;color:var(--mute);margin-bottom:4px}#flight .fsel select{width:100%;min-height:44px}'+
'#flight .fdash{margin:10px 0 14px;border-radius:18px;overflow:hidden;box-shadow:0 2px 10px #0002;border:1px solid #d6e6f5;line-height:0}#flight .fdash>svg{width:100%;height:auto;aspect-ratio:360/208;display:block;font-family:system-ui,-apple-system,sans-serif}#flight .fdash text{font-variant-numeric:tabular-nums}#flight .fdash .lb{fill:#6b7a88;font-size:10px}#flight .fdash .bg{fill:#1f2d3a;font-size:16px;font-weight:800}#flight .fdash .sm{fill:#6b7a88;font-size:9.5px}#flight .fdash .slb{fill:#8a7a66;font-size:11px}#flight .fdash .sbg{fill:#2b2118;font-size:20px;font-weight:800}#flight .fdash .ssm{fill:#8a7a66;font-size:10.5px}#flight .fdash .fcl{animation:fcl 46s linear infinite}#flight .fdash.fly .fcl{animation-duration:8s}#flight .fdash .fcl2{animation-delay:-15s}#flight .fdash .fcl3{animation-delay:-31s}#flight .fdash.fly .fcl2{animation-delay:-3s}#flight .fdash.fly .fcl3{animation-delay:-5.5s}@keyframes fcl{from{transform:translateX(400px)}to{transform:translateX(-60px)}}'+
'#navTop .fbelt{display:none}body[data-view=flight] #navTop b{flex:0 1 auto}body[data-view=flight] #navTop .fbelt{display:inline-flex;margin-right:auto}'+'.fbelt{align-items:center;justify-content:center;width:40px;height:28px;border-radius:7px;background:#1b1f24;border:1px solid #3a4047;transition:.3s}.fbelt svg{width:26px;height:22px}.fbelt path,.fbelt circle{fill:#4a525b}.fbelt .bl{stroke:#4a525b}'+'.fbelt.on{background:#3a2a05;border-color:#f5b301;box-shadow:0 0 10px #f5b301aa,inset 0 0 8px #f5b30155}.fbelt.on path,.fbelt.on circle{fill:#ffd24a}.fbelt.on .bl{stroke:#ffd24a}'+'#flight .fact .fgo{display:flex;align-items:center;justify-content:center;gap:6px}#flight .fgo svg{width:58px;height:48px;flex:0 0 auto;overflow:visible}#flight .fgo .ffp{transform-box:fill-box;transform-origin:center}#flight .fgo.on .ffp{animation:fspin .14s linear infinite}#flight .fgo .ffd{opacity:0;transition:opacity .3s}#flight .fgo.on .ffd{opacity:.4}#flight .fact .fgo{min-height:56px}#flight .fgo:not(.on) .jp-prop,#flight .fdash:not(.fly) .jp-prop{animation-play-state:paused}#flight .fgo:not(.on) .jp-trail,#flight .fdash:not(.fly) .jp-trail{opacity:0}#flight .fdash .jp-trail{animation-duration:.35s}#flight .fgo.on{border-color:#e6261f;color:#e6261f}'+'@keyframes fspin{to{transform:rotate(360deg)}}#flight .fbore svg{width:22px;height:22px;flex:0 0 auto}#flight .fbore{display:flex;align-items:center;justify-content:center;gap:6px}'+
'#flight .fmap{position:relative}#flight canvas{display:block;width:100%;height:300px;border-radius:12px;border:1px solid var(--line);touch-action:none;cursor:grab}'+'#flight .fmap.chat canvas{height:440px}#flight .fback{position:absolute;left:8px;bottom:8px;min-height:36px;padding:0 12px;border-radius:18px;font-size:14px;font-weight:700;background:rgba(255,255,255,.92);color:#0b1730;border:0;box-shadow:0 2px 6px rgba(0,0,0,.3)}#flight .fback[hidden]{display:none}#flight .fmap.chat .fback{bottom:136px}'+'#flight .fhint{position:absolute;left:10px;top:8px;font-size:12px;color:rgba(255,255,255,.85);pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.6)}'+'#flight .fchat{position:absolute;left:6px;right:6px;bottom:6px;background:rgba(11,23,48,.86);border-radius:12px;padding:6px;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}#flight .fchat[hidden]{display:none}'+'#flight .femo{display:flex;gap:6px;margin-bottom:6px}#flight .femo button{flex:1 1 0;min-width:0;min-height:40px;font-size:22px;padding:0;line-height:1;background:rgba(255,255,255,.14);border:0;border-radius:10px}'+'#flight .fsay{display:flex;gap:6px}#flight .fsay input{flex:1;min-width:0;min-height:40px;font-size:16px}#flight .fsay button{min-height:40px;padding:0 14px;font-weight:700}'+'#flight .fcn{font-size:12px;color:rgba(255,255,255,.75);margin:4px 2px 0;line-height:1.3}#flight .fcn.warn{color:#fdba74}'+'#flight .fhow{font-size:14px}#flight .fhow[hidden]{display:none}#flight .fhow ul{padding-left:20px;margin:4px 0 8px;line-height:1.6}'+
'#flight .fact{display:flex;gap:8px;margin:10px 0}#flight .fact button{flex:1 1 0;min-width:0;min-height:48px;padding:0 6px;font-size:15px;font-weight:700}'+
'#flight .ftest{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:14px}#flight .ftest[hidden]{display:none}#flight .ftest b{font-size:16px}#flight .ftest table{border-collapse:collapse;margin-top:6px;width:100%}#flight .ftest td{padding:3px 0;vertical-align:top}#flight .ftest td:first-child{color:var(--mute);width:6em}#flight .ftest .ok{color:#047857}#flight .ftest .ng{color:#c2410c}'+
'#flight .fmsg{font-size:14px;color:var(--mute);margin:6px 0;min-height:1.4em}#flight .fmsg.warn{color:#c2410c}'+
'#flight .fdemo{background:#fff4d6;color:#7a4b00;border-radius:10px;padding:8px 12px;font-size:14px;margin:8px 0}#flight .fdemo[hidden]{display:none}'+
'#flight .foff{font-size:13px;color:var(--mute);margin:8px 0 0}#flight .foff.ok{color:#047857}'+
'#flight details{margin-top:12px;font-size:14px}#flight details summary{cursor:pointer;font-weight:700}#flight details ul{padding-left:20px;margin:8px 0;line-height:1.6}';
document.head.appendChild(css);


// ---------- 儀表板：首頁那隻原版招財貓機長和飛機（直接拿首頁同一份 SVG） ----------
const PIL=(()=>{const e=document.querySelector('.jp-pilot svg');return e?e.innerHTML:''})();
const CLOUD='<path d="M-22 6Q-25-4-12-4Q-8-14 4-10Q14-16 20-4Q30-2 26 6Z" fill="#fff" opacity=".92"/>';
const DASH='<svg viewBox="0 0 360 208" role="img" aria-label="飛行儀表板"><defs><linearGradient id="fSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#e6f5ff"/></linearGradient><clipPath id="fClip"><rect width="360" height="146"/></clipPath></defs>'+
 '<rect width="360" height="146" fill="url(#fSky)"/><g clip-path="url(#fClip)">'+
 '<g class="fcl"><g transform="translate(0 26) scale(1.1)">'+CLOUD+'</g></g><g class="fcl fcl2"><g transform="translate(0 70) scale(.8)">'+CLOUD+'</g></g><g class="fcl fcl3"><g transform="translate(0 118) scale(1.3)">'+CLOUD+'</g></g>'+
 '<g id="fGnd"><path d="M0 136Q60 118 120 132Q190 116 260 130Q320 120 360 132V156H0Z" fill="#a7d98f"/><path d="M0 144Q90 128 180 140Q270 130 360 142V156H0Z" fill="#86c96f"/></g>'+
 '<g id="fPl" transform="translate(190 102)"><g id="fPt"><svg class="fpil" x="-82.8" y="-55.2" width="147.2" height="92" viewBox="0 0 64 40" overflow="visible">'+PIL+'</svg></g>'+
  '<rect x="-150" y="-86" width="112" height="42" rx="15" fill="#fff" stroke="#c9def0"/><path d="M-88-45H-74L-66-37Z" fill="#fff"/>'+
  '<text class="lb" x="-137" y="-73">高度</text><text class="bg" id="fAlt" x="-137" y="-57">—</text><text class="sm" id="fAltFt" x="-137" y="-48"></text>'+
  '<rect x="52" y="-86" width="112" height="42" rx="15" fill="#fff" stroke="#c9def0"/><path d="M60-45H74L62-36Z" fill="#fff"/>'+
  '<circle cx="68" cy="-65" r="9" fill="#eef6ff" stroke="#c9def0"/><g id="fHd" transform="rotate(0 68 -65)"><path d="M68-73L72-61L68-63.5L64-61Z" fill="#ff6b3d"/></g>'+
  '<text class="lb" x="82" y="-73">速度</text><text class="bg" id="fSpd" x="82" y="-57">—</text><text class="sm" id="fDir" x="82" y="-48"></text>'+
 '</g></g>'+
 '<rect y="146" width="360" height="62" fill="#fffaf0"/><line x1="0" y1="146.5" x2="360" y2="146.5" stroke="#f0e2c8"/>'+
 '<text class="slb" x="16" y="161">已飛</text><text class="slb" x="344" y="161" text-anchor="end">離目的地</text>'+
 '<text class="sbg" id="fPct" x="16" y="181">—</text><text class="sbg" id="fRem" x="344" y="181" text-anchor="end">—</text><text class="ssm" id="fEta" x="180" y="177" text-anchor="middle"></text>'+
 '<line x1="22" y1="191" x2="338" y2="191" stroke="#d9c6a6" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/><line id="fBar" x1="22" y1="191" x2="22" y2="191" stroke="#ff8a3d" stroke-width="5" stroke-linecap="round"/>'+
 '<circle cx="22" cy="191" r="4" fill="#0a5cff"/><path d="M338 191V178L349 181.5L338 185" fill="#e6261f" stroke="#2a1d16" stroke-width="1.2" stroke-linejoin="round"/><circle cx="338" cy="191" r="4.5" fill="#e6261f"/>'+
 '<g id="fMk" transform="translate(22 191)"><g transform="rotate(90)"><path d="M0-10C3-10 3.5-4 3.5 1L11 4V7L3.5 5V9L6 11V12.5L0 11.5L-6 12.5V11L-3.5 9V5L-11 7V4L-3.5 1C-3.5-4-3-10 0-10Z" fill="#ff4a3d" stroke="#2a1d16" stroke-width="1"/><circle cy="-3" r="2.6" fill="#fff" stroke="#2a1d16" stroke-width=".8"/></g></g>'+
 '<text class="ssm" id="fOn" x="16" y="205"></text><text class="ssm" id="fAcc" x="180" y="205" text-anchor="middle"></text><text class="ssm" id="fDn" x="344" y="205" text-anchor="end"></text></svg>';
// 起飛鈕：原版機長的正面照（頭、護目鏡、招財手、項圈鈴鐺照首頁原版同一份畫法；飛機改從正面看，螺旋槳在正中央）
const K='stroke="#2a1d16"';
const CAT='<svg viewBox="6 0 60 50" aria-hidden="true">'+
 '<path class="jp-scarf" d="M30.5 18Q25 15.5 21 17.8Q24 19.4 21.4 21.2Q26 21.4 30.8 19.6Z" fill="#ffb400" '+K+' stroke-width=".5" stroke-linejoin="round"/>'+
 '<path d="M29.4 8.4 29.8 1.6 35.2 5.6ZM36.8 5.6 42.2 1.6 42.6 8.4Z" fill="#fff" '+K+' stroke-width=".7" stroke-linejoin="round"/><path d="M30.6 6.6 30.8 3.6 33.2 5.4Z" fill="#f7a8b8"/><path d="M38.2 5.2 41.6 2.6 41.8 6.4Z" fill="#f08300"/>'+
 '<ellipse cx="36" cy="21" rx="7" ry="5" fill="#fff" '+K+' stroke-width=".7"/><ellipse cx="36" cy="12" rx="8" ry="7" fill="#fff" '+K+' stroke-width=".7"/>'+
 '<path d="M39.6 5.8Q42.8 6.4 43.4 9.4Q41.2 8.4 39.4 8.6Z" fill="#f08300"/><path d="M28.4 8.6Q36 5.2 43.6 8.6" stroke="#0a5cff" stroke-width="1.6" fill="none"/>'+
 '<circle cx="33.4" cy="7.1" r="1.7" fill="#bfe3ff" stroke="#0a5cff" stroke-width=".8"/><circle cx="38.6" cy="7.1" r="1.7" fill="#bfe3ff" stroke="#0a5cff" stroke-width=".8"/>'+
 '<g fill="none" '+K+' stroke-linecap="round"><path d="M32 11.6q1.3-1.4 2.6 0M37.4 11.6q1.3-1.4 2.6 0" stroke-width=".9"/><path d="M34.6 14.4q.7.9 1.4 0q.7.9 1.4 0" stroke-width=".6"/><path d="M30.2 13.4 26.6 12.8M30.2 14.6 26.8 15.2M41.8 13.4 45.4 12.8M41.8 14.6 45.2 15.2" stroke-width=".45"/></g>'+
 '<path d="M35.2 12.9h1.6l-.8.9z" fill="#f7a8b8"/><circle cx="31.6" cy="14.2" r="1" fill="#f7a8b8" opacity=".7"/><circle cx="40.4" cy="14.2" r="1" fill="#f7a8b8" opacity=".7"/>'+
 '<path d="M30.4 17.6Q36 19.8 41.6 17.6" stroke="#e6261f" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="36" cy="19" r="1.4" fill="#ffb400" '+K+' stroke-width=".5"/>'+
 '<path d="M33.2 40 38.8 40 36 48Q35.6 48.8 35.2 47.8Z" fill="#b51d17" '+K+' stroke-width=".6" stroke-linejoin="round"/>'+
 '<rect x="8" y="29.6" width="56" height="6" rx="3" fill="#e6261f" '+K+' stroke-width=".6"/><path d="M10.5 32.6H61.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'+
 '<circle cx="36" cy="32.6" r="9.4" fill="#e6261f" '+K+' stroke-width=".6"/><circle cx="36" cy="32.6" r="6.8" fill="none" stroke="#fff" stroke-width="1.5"/>'+
 '<circle class="ffd" cx="36" cy="32.6" r="11" fill="#cfd6dd"/>'+
 '<g class="ffp"><rect x="25" y="31.6" width="22" height="2" rx="1" fill="#5b6470" opacity=".8" transform="rotate(-35 36 32.6)"/></g>'+
 '<circle cx="36" cy="32.6" r="2.8" fill="#ffb400" '+K+' stroke-width=".5"/>'+
 '<g class="jp-paw"><path d="M40.6 18.8Q43 15 43.8 10.6" '+K+' stroke-width="5" stroke-linecap="round" fill="none"/><path d="M40.6 18.8Q43 15 43.8 10.6" stroke="#fff" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="44" cy="9.4" r="2.4" fill="#fff" '+K+' stroke-width=".7"/><circle cx="44" cy="9.6" r=".95" fill="#f7a8b8"/></g>'+
 '</svg>';
const GAMEI='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="10" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(-10 8 12)"/><rect x="11" y="5" width="10" height="14" rx="2" fill="var(--bg,#fff)" stroke="currentColor" stroke-width="1.8"/><path d="M16 9.5l1.6 2.5-1.6 2.5-1.6-2.5z" fill="#e6261f"/></svg>';
const BORE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8" cy="11" r="1.3" fill="currentColor"/><circle cx="12" cy="11" r="1.3" fill="currentColor"/><circle cx="16" cy="11" r="1.3" fill="currentColor"/></svg>';
// ---------- 區塊 ----------
const EMO=[['joy','😊','開心'],['angry','😠','生氣'],['laugh','😂','大笑'],['love','❤️','愛心'],['cry','😢','哭']];
const optAll=sel=>'<optgroup label="台灣">'+opt(ORG,sel)+'</optgroup><optgroup label="日本">'+opt(DST,sel)+'</optgroup>';
const opt=(o,sel)=>Object.entries(o).map(([k,v])=>'<option value="'+k+'"'+(k==sel?' selected':'')+'>'+v[0]+'</option>').join('');
const sec=document.createElement('section');sec.id='flight';sec.style.marginTop='6px';
sec.innerHTML=
 '<div class="fsel"><div><label for="fO">出發</label><select id="fO">'+optAll(ST.o)+'</select></div><button type="button" class="fswap" id="fSwap" aria-label="出發和目的地對調" title="對調">⇄</button><div><label for="fD">目的地</label><select id="fD">'+optAll(ST.d)+'</select></div></div>'+
 '<div class="fdemo" id="fDemoTag" hidden>示範中：這是模擬的一段航線，不是你現在的位置。</div>'+
 '<div class="fdash" id="fDash">'+DASH+'</div>'+
 '<div class="fmap"><canvas id="fMap" aria-label="航線地圖，可以用手指滑動轉地球"></canvas><button type="button" class="fback" id="fBack" hidden>回到飛機</button><span class="fhint" id="fHint">用手指滑動可以轉地球</span>'+
 '<div class="fchat" id="fChat" hidden><div class="femo">'+EMO.map(e=>'<button type="button" data-emo="'+e[0]+'" aria-label="'+e[2]+'">'+e[1]+'</button>').join('')+'</div>'+
 '<form class="fsay" id="fSay"><input id="fSayIn" maxlength="40" placeholder="說句話（最多 40 字）" autocomplete="off" enterkeyhint="send"><button type="submit">送出</button></form>'+
 '<p class="fcn" id="fChatNote"></p></div>'+
 '</div>'+
 '<p class="fmsg" id="fMsg" role="status"></p>'+
 '<div class="fact"><button type="button" id="fGo" class="fgo">'+CAT+'<span>起飛</span></button><button type="button" id="fChatB" class="fbore" hidden>'+BORE+'<span>無聊中</span></button><button type="button" id="fGame" class="fbore">'+GAMEI+'<span>遊戲</span></button></div>'+

 '<p class="foff" id="fOff"></p>'+
 '<div class="fact"><button type="button" id="fHowB" aria-expanded="false">怎麼用</button><button type="button" id="fDemo">示範</button><button type="button" id="fTestB">測試 GPS</button></div>'+
 '<div class="ftest" id="fTest" hidden></div>'+
 '<div class="fhow" id="fHow" hidden><ul>'+
 '<li>起飛前一天內，用 <b>Safari</b> 打開這頁一次，網頁就會存進手機。</li>'+
 '<li>上飛機開飛航模式後，再用 Safari 打開網站，按 ☰ 選「飛行中」，按「起飛」（機長的螺旋槳會轉、上方的繫安全帶燈會亮）。</li>'+
 '<li>手機放窗邊比較收得到衛星，第一次可能要等幾分鐘；走道座位可能收不到。</li>'+
 '<li>上面就是招財貓機長的儀表板：越飛越高，地面會往下掉；高度、速度、已飛和離目的地的數字都寫在上面。</li>'+
 '<li>高度是 GPS 算的，大約會差幾十公尺。</li>'+
 '<li>定位時螢幕會保持亮著；螢幕關掉或切到別的 App，定位就會停。</li>'+
 '<li>飛機往前飛，地球會跟著慢慢轉。用手指滑動可以自己轉，放手幾秒後會轉回飛機。</li>'+
 '<li>有加入群組的話，團員的機長頭像排在飛機右邊。按「無聊中」打字或按表情，會出現在你的頭像右邊，留到你說下一句。機上有 Wi-Fi 時團員才看得到；飛航模式沒網路時只在你手機上。</li>'+
 '<li>按「遊戲」可以玩大老二：有群組的話，同團的人按「大老二」就坐進同一桌（要有網路），空位由電腦補；也可以自己跟電腦玩，飛航模式也行。</li>'+
 '<li>主畫面圖示打開的網頁 App 目前 iPhone 不給定位，請用 Safari。</li></ul></div>';
function belt(){const nt=$('navTop');if(!nt||$('fBelt'))return;const s=document.createElement('span');s.id='fBelt';s.className='fbelt';s.title='繫安全帶';s.setAttribute('aria-label','繫安全帶燈');
 s.innerHTML='<svg viewBox="0 0 26 22"><circle cx="13" cy="4" r="3"/><path d="M8 9h10l2 8h-4l-1-4h-4l-1 4H6z"/><line class="bl" x1="6" y1="13" x2="20" y2="13" stroke-width="2"/><path d="M3 18h20v2H3z"/></svg>';nt.insertBefore(s,nt.children[1]||null);if(watch!=null)s.classList.add('on')}
setTimeout(belt,0);window.addEventListener('load',belt);
const anchor=$('diary')||$('airport');if(anchor)anchor.parentNode.insertBefore(sec,anchor.nextSibling);else document.body.appendChild(sec);

// ---------- 狀態 ----------
let pos=null,alt=null,altAcc=null,spd=null,hdg=null,acc=null,lastT=0,trail=[],watch=null,startT=0,hintT=null,demo=null,wake=null;
const O=()=>{const a=AP[ST.o];return [a[1],a[2]]},D=()=>{const a=AP[ST.d];return [a[1],a[2]]};
const fmt=n=>Math.round(n).toLocaleString('en-US');
function msg(t,warn){const m=$('fMsg');m.textContent=t||'';m.classList.toggle('warn',!!warn)}
const TW={};
function tw(id,v,f){const e=$(id);if(!e)return;if(v==null){cancelAnimationFrame(e._r);TW[id]=null;e.textContent=f(null);return}
 if(TW[id]&&TW[id].v===v)return;cancelAnimationFrame(e._r);
 const from=TW[id]?TW[id].c:v,o=TW[id]={c:from,v:v},t0=performance.now();
 const st=()=>{const k=Math.max(0,Math.min(1,(performance.now()-t0)/700)),x=from+(v-from)*(1-Math.pow(1-k,3));o.c=x;e.textContent=f(x);if(k<1)e._r=requestAnimationFrame(st)};
 if(from==v||document.hidden){o.c=v;e.textContent=f(v)}else e._r=requestAnimationFrame(st)}
const DA={y:102,g:0,p:0,f:0,h:0,vs:0,pa:null,pt:0,run:0,t:{y:102,g:0,p:0,f:0,h:0}};
function flyCls(){const d=$('fDash'),fly=watch!=null||!!demo;if(!d)return;d.classList.toggle('fly',fly);const sv=d.querySelector('svg');try{fly?sv.unpauseAnimations():sv.pauseAnimations()}catch(e){}}
function dashGo(){if(!DA.run){DA.run=1;requestAnimationFrame(dTick)}}
function dTick(ts){if(document.hidden||document.body.dataset.view!='flight'){DA.run=0;return}
 const k=.07,T=DA.t;['y','g','p','f'].forEach(n=>{DA[n]+=(T[n]-DA[n])*k});DA.h+=(((T.h-DA.h)%360+540)%360-180)*k;
 const fly=watch!=null||!!demo,bob=fly?Math.sin(ts/650)*2.4:0;
 $('fPl').setAttribute('transform','translate(190 '+(DA.y+bob).toFixed(2)+')');$('fPt').setAttribute('transform','rotate('+(DA.p+(fly?Math.sin(ts/900)*1.2:0)).toFixed(2)+')');
 $('fGnd').setAttribute('transform','translate(0 '+DA.g.toFixed(2)+')');
 const x=22+316*DA.f;$('fBar').setAttribute('x2',x.toFixed(1));$('fMk').setAttribute('transform','translate('+x.toFixed(1)+' 191)');
 $('fHd').setAttribute('transform','rotate('+DA.h.toFixed(1)+' 68 -65)');
 requestAnimationFrame(dTick)}
function show(){
 const now=Date.now();
 if(alt==null){DA.vs=0;DA.pa=null}else if(DA.pa==null){DA.pa=alt;DA.pt=now}else if(now-DA.pt>300){DA.vs=(alt-DA.pa)/((now-DA.pt)/1000);DA.pa=alt;DA.pt=now}
 tw('fAlt',alt,x=>x==null?'—':fmt(x)+' 公尺');
 $('fAltFt').textContent=alt==null?(pos&&!demo?'這支手機沒給高度':''):fmt(alt*3.28084)+' 英尺'+(altAcc?' ±'+fmt(altAcc)+'m':'');
 tw('fSpd',spd==null?null:spd*3.6,x=>x==null?'—':fmt(x)+' km/h');
 $('fDir').textContent=hdg==null?'':'往'+dirName(hdg)+' '+Math.round(hdg)+'°';
 const tot=hav(O(),D());let f=0;
 if(pos){const rem=hav(pos,D());f=Math.max(0,Math.min(1,1-rem/tot));tw('fRem',rem,x=>fmt(x)+' km');
  tw('fPct',f*100,x=>Math.round(x)+'%');
  $('fEta').textContent=spd&&spd>40?'約 '+(m=>m>=60?Math.floor(m/60)+' 小時 '+(m%60)+' 分':m+' 分')(Math.round(rem/(spd*3.6)*60)):'';
 }else{tw('fRem',tot,x=>fmt(x)+' km');tw('fPct',null,()=>'—');$('fEta').textContent='全程直線距離'}
 $('fAcc').textContent=acc!=null&&!demo?'位置誤差 ±'+fmt(acc)+' 公尺':'';
 $('fOn').textContent=AP[ST.o][0];$('fDn').textContent=AP[ST.d][0];
 const a=Math.max(0,alt||0),vs=Math.abs(DA.vs)<3?0:DA.vs;
 DA.t.y=102-9*Math.min(1,a/3000);DA.t.g=46*Math.min(1,a/2500);DA.t.p=-Math.max(-8,Math.min(8,vs/3));DA.t.f=f;
 DA.t.h=hdg==null?(pos?brg(pos,D()):brg(O(),D())):hdg;
 flyCls();dashGo();
 draw();
}

// ---------- 招財貓機長的飛機（從上往下看，機頭朝上） ----------
const PLANE='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+
 '<g stroke="#2a1d16" stroke-width="1.2" stroke-linejoin="round">'+
 '<path d="M3 37 32 27 61 37 61 42 32 36 3 42Z" fill="#e6261f"/>'+
 '<path d="M19 58 32 52 45 58 45 61.5 32 57.5 19 61.5Z" fill="#e6261f"/>'+
 '<path d="M32 6C38 6 39.5 14 39.5 30 39.5 46 37 58 32 60 27 58 24.5 46 24.5 30 24.5 14 26 6 32 6Z" fill="#ff4a3d"/>'+
 '<path d="M29 41Q24 46 26 52Q28 47 32 45Q30 50 33 54Q34 47 35 42Z" fill="#ffb400" stroke-width=".9"/>'+
 '<path d="M25.6 21 24 13.4 30 17.4ZM38.4 21 40 13.4 34 17.4Z" fill="#fff"/>'+
 '<path d="M38.6 19.6 39.4 15.2 35.6 17.8Z" fill="#f08300" stroke="none"/>'+
 '<circle cx="32" cy="25" r="8.4" fill="#fff"/>'+
 '<path d="M36.4 18.6Q40.4 21 40.2 25.6Q37.6 23 35.4 22.6Z" fill="#f08300" stroke="none"/>'+
 '<path d="M23.8 22.4Q32 18.6 40.2 22.4" fill="none" stroke="#0a5cff" stroke-width="2"/>'+
 '<circle cx="28.6" cy="20.8" r="2.2" fill="#bfe3ff" stroke="#0a5cff" stroke-width="1"/><circle cx="35.4" cy="20.8" r="2.2" fill="#bfe3ff" stroke="#0a5cff" stroke-width="1"/>'+
 '</g></svg>';
const PIMG=new Image();PIMG.onload=()=>draw();PIMG.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(PLANE);

// ---------- 地圖（地球弧面：從高空斜看地球的透視投影，不用網路） ----------
const cv=$('fMap');const BG=document.createElement('canvas');let VW=null,spin=0,raf=0,lastF=0,ROT=null;
function view(w,h){
 if(ROT)return Object.assign({},ROT,{sf:Math.sin(ROT.f1),cf:Math.cos(ROT.f1),w,h});
 // 中心：所有點的球面平均；視野半徑決定「多高看下去」，地平線就會出現在畫面邊緣
 // 起飛後：以飛機和目的地為主，飛機往前飛，地球就跟著慢慢轉
 const pts=pos?[pos,D()]:[O(),D()],wts=pos?[2,1]:[1,1];let X=0,Y=0,Z=0;
 pts.forEach((p,i)=>{const f=rad(p[0]),l=rad(p[1]),k=wts[i];X+=k*Math.cos(f)*Math.cos(l);Y+=k*Math.cos(f)*Math.sin(l);Z+=k*Math.sin(f)});
 const f1=Math.atan2(Z,Math.hypot(X,Y)),l0=Math.atan2(Y,X);
 let cm=0;pts.forEach(p=>{cm=Math.max(cm,hav([deg(f1),deg(l0)],p)/R)});
 // 選一個高度：地球的圓邊剛好落在畫面兩側，看得出弧度
 let v,s,x0,x1,y0,y1,first=1;const lim=Math.max(w*.5,h*.6);
 for(let cmax=cm*1.3+.01;cmax<1.3;cmax+=.01){const P=1/Math.cos(cmax);
  const u={f1,l0,P,sf:Math.sin(f1),cf:Math.cos(f1),rl:Math.sqrt((P-1)/(P+1)),w,h};
  const pp=pts.map(p=>pj(u,p[0],p[1])),a0=Math.min(...pp.map(q=>q[0])),a1=Math.max(...pp.map(q=>q[0])),b0=Math.min(...pp.map(q=>q[1])),b1=Math.max(...pp.map(q=>q[1]));
  const ss=Math.min((w-150)/Math.max(a1-a0,1e-6),(h-130)/Math.max(b1-b0,1e-6));
  if(!first&&u.rl*ss>lim)break;v=u;s=ss;x0=a0;x1=a1;y0=b0;y1=b1;first=0;if(u.rl*ss>lim)break}
 v.s=s;v.cx=w/2-s*(x0+x1)/2;v.cy=h/2+s*(y0+y1)/2;return v;
}
function pj(v,la,lo){
 const f=rad(la),dl=rad(lo)-v.l0,cf=Math.cos(f),cc=v.sf*Math.sin(f)+v.cf*cf*Math.cos(dl);
 let x=cf*Math.sin(dl),y=v.cf*Math.sin(f)-v.sf*cf*Math.cos(dl);
 if(cc<1/v.P){const n=Math.hypot(x,y)||1;return [x/n*v.rl,y/n*v.rl,0]} // 地平線後面：貼在地球邊上
 const k=(v.P-1)/(v.P-cc);return [x*k,y*k,1];
}
const SX=(v,q)=>v.cx+q[0]*v.s,SY=(v,q)=>v.cy-q[1]*v.s;
function paintBG(v,dark){
 const dpr=window.devicePixelRatio||1;const H=v.H||v.h;BG.width=Math.round(v.w*dpr);BG.height=Math.round(H*dpr);
 const g=BG.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 const sp=g.createLinearGradient(0,0,0,H);sp.addColorStop(0,dark?'#02040a':'#0b1730');sp.addColorStop(1,dark?'#0a1224':'#1d3557');g.fillStyle=sp;g.fillRect(0,0,v.w,H);
 const r=v.rl*v.s;
 // 大氣光暈
 const glow=g.createRadialGradient(v.cx,v.cy,r*.96,v.cx,v.cy,r*1.08);glow.addColorStop(0,'rgba(120,190,255,.55)');glow.addColorStop(1,'rgba(120,190,255,0)');
 g.fillStyle=glow;g.beginPath();g.arc(v.cx,v.cy,r*1.08,0,7);g.fill();
 // 海
 const sea=g.createRadialGradient(v.cx-r*.25,v.cy-r*.3,r*.1,v.cx,v.cy,r);
 sea.addColorStop(0,dark?'#24507a':'#cfe5f8');sea.addColorStop(.75,dark?'#163756':'#a9cdee');sea.addColorStop(1,dark?'#0c2238':'#7fb0dd');
 g.save();g.beginPath();g.arc(v.cx,v.cy,r,0,7);g.fillStyle=sea;g.fill();g.clip();
 // 經緯線（看得出弧度）
 g.strokeStyle=dark?'rgba(255,255,255,.08)':'rgba(30,60,110,.13)';g.lineWidth=1;
 for(let lo=40;lo<=230;lo+=10){g.beginPath();let st=0;for(let la=-60;la<=85;la+=2){const q=pj(v,la,lo);if(!q[2]){st=0;continue}st?g.lineTo(SX(v,q),SY(v,q)):g.moveTo(SX(v,q),SY(v,q));st=1}g.stroke()}
 for(let la=-60;la<=80;la+=10){g.beginPath();let st=0;for(let lo=30;lo<=240;lo+=2){const q=pj(v,la,lo);if(!q[2]){st=0;continue}st?g.lineTo(SX(v,q),SY(v,q)):g.moveTo(SX(v,q),SY(v,q));st=1}g.stroke()}
 // 陸地
 g.fillStyle=dark?'#2f4636':'#f3eee2';g.strokeStyle=dark?'#5a7060':'#b8ab92';
 RINGS.forEach(rg=>{let any=0;g.beginPath();rg.forEach((p,i)=>{const q=pj(v,p[0],p[1]);any|=q[2];i?g.lineTo(SX(v,q),SY(v,q)):g.moveTo(SX(v,q),SY(v,q))});if(any){g.closePath();g.fill();g.stroke()}});
 // 邊緣變暗，更有球的感覺
 const sh=g.createRadialGradient(v.cx,v.cy,r*.55,v.cx,v.cy,r);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=sh;g.fillRect(0,0,v.w,H);
 g.restore();
}
function draw(){
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const dpr=window.devicePixelRatio||1;
 if(cv.width!=Math.round(w*dpr)||cv.height!=Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const dark=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;
 const hv=chatOpen()?h-132:h;
 const key=[w,h,dark,O(),D(),ROT?[ROT.f1,ROT.l0,ROT.s].join('r'):(pos?pos.map(x=>Math.round(x*20)/20):0)].join();
 if(!VW||VW.key!=key){VW=view(w,hv);VW.H=h;VW.key=key;paintBG(VW,dark)}
 const v=VW,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(BG,0,0);g.setTransform(dpr,0,0,dpr,0,0);
 const line=(a)=>{g.beginPath();let st=0;a.forEach(p=>{const q=pj(v,p[0],p[1]);st?g.lineTo(SX(v,q),SY(v,q)):g.moveTo(SX(v,q),SY(v,q));st=1});g.stroke()};
 // 航線（大圓，照投影是弧線）
 g.setLineDash([6,6]);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;const gcp=[];for(let i=0;i<=60;i++)gcp.push(gc(O(),D(),i/60));line(gcp);g.setLineDash([]);
 if(trail.length>1){g.strokeStyle='#e6261f';g.lineWidth=3;line(trail)}
 const ap=(p,n)=>{const q=pj(v,p[0],p[1]),x=SX(v,q),y=SY(v,q);g.fillStyle='#0a5cff';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x,y,5,0,7);g.fill();g.stroke();
  g.font='700 13px system-ui,sans-serif';const tw=g.measureText(n).width,tx=Math.min(w-tw-4,Math.max(4,x+8)),ty=y<18?y+16:y-8;
  g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.55)';g.strokeText(n,tx,ty);g.fillStyle='#fff';g.fillText(n,tx,ty)};
 ap(O(),AP[ST.o][0]);ap(D(),AP[ST.d][0]);
 if(pos){const q=pj(v,pos[0],pos[1]),x=SX(v,q),y=SY(v,q);
  // 螢幕上的航向：用前方一點點的位置算，地圖彎了機頭也對得準
  let a;const hh=hdg==null?brg(pos,D()):hdg,ah=rad(hh),dd=.05,ahead=[pos[0]+dd*Math.cos(ah),pos[1]+dd*Math.sin(ah)/Math.max(.2,Math.cos(rad(pos[0])))],q2=pj(v,ahead[0],ahead[1]);
  a=Math.atan2(SX(v,q2)-x,-(SY(v,q2)-y));
  g.save();g.translate(x,y);g.rotate(a);
  if(PIMG.complete&&PIMG.naturalWidth){g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=5;g.shadowOffsetY=3;g.drawImage(PIMG,-22,-22,44,44);g.restore()}
  else{g.fillStyle='#e6261f';g.beginPath();g.moveTo(0,-12);g.lineTo(8,9);g.lineTo(0,5);g.lineTo(-8,9);g.closePath();g.fill()}
  // 螺旋槳：轉起來
  const py=-19;g.fillStyle='rgba(200,200,200,.28)';g.beginPath();g.ellipse(0,py,8.5,1.8,0,0,7);g.fill();
  const c=Math.cos(spin),L=8*c;g.strokeStyle='#3a3a3a';g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.moveTo(-L,py);g.lineTo(L,py);g.stroke();
  const L2=8*Math.sin(spin);g.globalAlpha=.45;g.beginPath();g.moveTo(-L2,py);g.lineTo(L2,py);g.stroke();g.globalAlpha=1;
  g.fillStyle='#2a1d16';g.beginPath();g.arc(0,py,1.8,0,7);g.fill();g.restore();
  if(!raf&&document.visibilityState=='visible'&&document.body.dataset.view=='flight')raf=requestAnimationFrame(loop);
 }
 crew(g,v,w,hv);
}
function loop(t){raf=0;if(!(pos||bubbleOn())||document.visibilityState!='visible'||document.body.dataset.view!='flight')return;
 spin+=Math.min(.1,(t-(lastF||t))/1000)*38;lastF=t;draw()}
document.addEventListener('visibilitychange',()=>{lastF=0;if(document.visibilityState=='visible')draw()});
window.addEventListener('resize',()=>{if(document.body.dataset.view=='flight')draw()});


// ---------- 手指滑動轉地球 ----------
let drag=null,dq=0;
const redraw=()=>{if(!dq)dq=requestAnimationFrame(()=>{dq=0;draw()})};
cv.addEventListener('pointerdown',e=>{if(!VW)return;cancelAnimationFrame(anim);clearTimeout(backT);cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);
 const b=ROT||{f1:VW.f1,l0:VW.l0,P:VW.P,rl:VW.rl,s:VW.s,cx:VW.cx,cy:VW.cy};drag={x:e.clientX,y:e.clientY,b,moved:0};cv.style.cursor='grabbing'});
cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=1;
 const b=drag.b,f1=Math.max(-1.3,Math.min(1.3,b.f1+dy/b.s));
 ROT=Object.assign({},b,{f1,l0:b.l0-dx/b.s/Math.max(.3,Math.cos(b.f1))});$('fBack').hidden=false;$('fBack').textContent=pos?'回到飛機':'回到航線';$('fHint').hidden=true;redraw()});
let backT=null,anim=0;
const endDrag=()=>{const mv=drag&&drag.moved;drag=null;cv.style.cursor='';clearTimeout(backT);if(mv&&pos)backT=setTimeout(goBack,6000)};
// 慢慢轉回跟著飛機的畫面
function goBack(){clearTimeout(backT);if(!ROT){$('fBack').hidden=true;return}const w=cv.clientWidth,h=cv.clientHeight,hv=chatOpen()?h-132:h,from=Object.assign({},ROT);ROT=null;const to=view(w,hv);ROT=from;
 let dl=to.l0-from.l0;dl=Math.atan2(Math.sin(dl),Math.cos(dl));const t0=performance.now(),T=1500;cancelAnimationFrame(anim);
 const st=now=>{if(drag)return;const k=Math.min(1,(now-t0)/T),e=k<.5?2*k*k:1-2*(1-k)*(1-k),L=(a,b)=>a+(b-a)*e;
  ROT={f1:L(from.f1,to.f1),l0:from.l0+dl*e,P:L(from.P,to.P),rl:Math.sqrt((L(from.P,to.P)-1)/(L(from.P,to.P)+1)),s:L(from.s,to.s),cx:L(from.cx,to.cx),cy:L(from.cy,to.cy)};draw();
  if(k<1)anim=requestAnimationFrame(st);else{ROT=null;VW=null;$('fBack').hidden=true;draw()}};anim=requestAnimationFrame(st)}
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
$('fBack').onclick=goBack;

// ---------- 怎麼用 ----------
$('fHowB').onclick=()=>{const h=$('fHow'),o=h.hidden;h.hidden=!o;$('fHowB').setAttribute('aria-expanded',String(o));$('fHowB').textContent=o?'收起說明':'怎麼用'};

// ---------- 群組團員頭像＋聊天泡泡 ----------
const CFG=window.JFW_CONFIG||{};
const SURL=String(CFG.supabaseUrl||'').replace(/\/+$/,''),SKEY=String(CFG.supabaseKey||'');
const grp=()=>{if(!CFG.groups||!SURL||!SKEY||/^sb_secret_/.test(SKEY))return null;try{const s=JSON.parse(localStorage.getItem('jfw-groups')||'null');const g=s&&s.cur&&s.list&&s.list[s.cur];return g&&g.token?{id:s.cur,token:g.token,nick:g.nick||'我',name:g.name||''}:null}catch(e){return null}};
const FG={gid:null,me:null,mem:[],after:0,bub:{},poll:null,busy:0};
const CK='jfw-flight-crew-';
const COLORS=['#e6261f','#0a5cff','#0f9d58','#f59e0b','#8b5cf6','#ec4899','#14b8a6','#f97316','#64748b','#84cc16','#06b6d4','#a16207'];
const EMOJ=Object.fromEntries(EMO.map(e=>[e[0],e[1]]));
async function frpc(fn,args){const h={'Content-Type':'application/json',apikey:SKEY};if(/^eyJ/.test(SKEY))h.Authorization='Bearer '+SKEY;
 const r=await fetch(SURL+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(args)});const tx=await r.text();let d=null;try{d=tx?JSON.parse(tx):null}catch(e){}
 if(!r.ok)throw new Error(d&&d.message||'network');return d}
const BV='bigtwo.js?v=67';let bvBusy=0;
function fstat(){const tot=hav(O(),D()),r={o:AP[ST.o][0],d:AP[ST.d][0],tot,on:!!pos,demo:!!demo};
 if(pos){r.rem=hav(pos,D());r.pct=Math.max(0,Math.min(1,1-r.rem/tot));r.eta=spd&&spd>40?Math.round(r.rem/(spd*3.6)*60):null}return r}
window.JFW_FLIGHT={grp,frpc,PIL,stat:fstat};
$('fGame').onclick=()=>{if(window.JFW_BIGTWO){window.JFW_BIGTWO.open();return}if(bvBusy)return;bvBusy=1;const s=document.createElement('script');s.src=BV;
 s.onload=()=>{bvBusy=0;window.JFW_BIGTWO&&window.JFW_BIGTWO.open()};s.onerror=()=>{bvBusy=0;msg('遊戲沒有載入成功，請連上網路再試一次。',1)};document.body.appendChild(s)};
function crewSync(){
 const g=grp();$('fChatB').hidden=!g;if(!g){FG.gid=null;FG.mem=[];if(!$('fChat').hidden){$('fChat').hidden=true;cv.parentNode.classList.remove('chat');$('fChatB').querySelector('span').textContent='無聊中'}return}
 if(FG.gid!==g.id){FG.gid=g.id;FG.after=0;FG.bub={};FG.me=null;FG.mem=[];try{const c=JSON.parse(localStorage.getItem(CK+g.id)||'null');if(c){FG.me=c.me;FG.mem=c.mem||[];FG.bub=c.bub||{};Object.values(FG.bub).forEach(b=>b.t=0)}}catch(e){}}
 if(!FG.mem.length)FG.mem=[{id:FG.me||'_me',nickname:g.nick}];
 chatNote();
}
function chatNote(t,warn){const n=$('fChatNote');if(!n)return;const on=navigator.onLine!==false;
 n.textContent=t||(on?'有網路：團員看得到你的泡泡。飛航模式沒網路時，泡泡只在你手機上。':'現在沒有網路：泡泡只在你手機上，團員看不到。有機上 Wi-Fi 時再試。');n.classList.toggle('warn',!!warn||!on)}
async function feed(){const g=grp();if(!g||FG.busy||navigator.onLine===false||document.body.dataset.view!='flight')return;FG.busy=1;
 try{const d=await frpc('jfw_flight_feed',{p_group_id:g.id,p_member_token:g.token,p_after:FG.after||0});
  if(FG.gid!==g.id)return;FG.me=d.me;FG.mem=d.members||FG.mem;if(FG.bub._me){FG.bub[d.me]=FG.bub._me;delete FG.bub._me}
  const first=!FG.after;
  (d.items||[]).forEach(it=>{FG.after=Math.max(FG.after,it.id);const o=FG.bub[it.member];if(o&&o.id&&o.id>=it.id)return;if(o&&!o.id&&it.member==FG.me&&o.body==it.body&&o.emo==it.emo){o.id=it.id;return}FG.bub[it.member]={body:it.body,emo:it.emo,t:first?0:Date.now(),id:it.id}});
  saveCrew();
  draw();
 }catch(e){}finally{FG.busy=0}}
function bubbleOn(){const n=Date.now();return Object.values(FG.bub).some(b=>n-b.t<300)}
const chatOpen=()=>!$('fChat').hidden;
const saveCrew=()=>{if(FG.gid)try{localStorage.setItem(CK+FG.gid,JSON.stringify({me:FG.me,mem:FG.mem,bub:FG.bub}))}catch(e){}};
function crewTick(){const on=document.body.dataset.view=='flight';if(on&&!FG.poll){crewSync();feed();FG.poll=setInterval(feed,4000)}else if(!on&&FG.poll){clearInterval(FG.poll);FG.poll=null}}
setInterval(crewTick,1500);window.addEventListener('jfw-group',()=>{crewSync();FG.after=0;feed();draw()});
window.addEventListener('online',()=>{chatNote();feed()});window.addEventListener('offline',()=>chatNote());
function face(g,x,y,col,me){
 g.save();g.translate(x,y);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=4;g.shadowOffsetY=2;
 g.fillStyle='#fff';g.beginPath();g.moveTo(-11,-5);g.lineTo(-9,-15);g.lineTo(-3,-10);g.closePath();g.moveTo(11,-5);g.lineTo(9,-15);g.lineTo(3,-10);g.closePath();g.fill();
 g.beginPath();g.arc(0,0,11,0,7);g.fill();g.shadowColor='transparent';
 g.fillStyle=col;g.beginPath();g.moveTo(11,-5);g.lineTo(9,-15);g.lineTo(3,-10);g.closePath();g.fill();
 g.strokeStyle=col;g.lineWidth=me?3.2:2.2;g.beginPath();g.arc(0,0,11,0,7);g.stroke();
 g.fillStyle='#2a1d16';g.beginPath();g.arc(-4,-1,1.5,0,7);g.arc(4,-1,1.5,0,7);g.fill();
 g.strokeStyle='#2a1d16';g.lineWidth=1.2;g.beginPath();g.moveTo(-2.5,3.5);g.quadraticCurveTo(0,5.5,2.5,3.5);g.stroke();
 g.fillStyle='#ffb3b3';g.beginPath();g.arc(-6.5,3,1.6,0,7);g.arc(6.5,3,1.6,0,7);g.fill();g.restore()}
function wrap(g,s,mw){const out=[];let l='';for(const ch of s){if(g.measureText(l+ch).width>mw&&l){out.push(l);l=ch}else l+=ch}if(l)out.push(l);return out.slice(0,3)}
function crew(g,v,w,h){
 if(!FG.gid||!FG.mem.length)return;
 // 團員排在飛機右邊，由上到下；說的話和表情在頭像右邊，留到那個人說下一句
 const list=FG.mem.slice(0,12),n=list.length,now=Date.now(),sp=Math.max(26,Math.min(40,(h-30)/Math.max(1,n)));
 const ctr=pos||O(),q=pj(v,ctr[0],ctr[1]),px=SX(v,q),py=SY(v,q);
 const ax=Math.max(w*.5,Math.min(w-160,px+110)),top=Math.max(20,Math.min(h-20-(n-1)*sp,py-(n-1)*sp/2));
 list.forEach((m,i)=>{
  const x=ax,y=top+i*sp,me=m.id==FG.me||m.id=='_me';
  face(g,x,y,COLORS[i%COLORS.length],me);
  g.font='700 11px system-ui,sans-serif';const nm=me?'你':String(m.nickname||'').slice(0,4),tw=g.measureText(nm).width;
  g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.65)';g.strokeText(nm,x-15-tw,y+4);g.fillStyle='#fff';g.fillText(nm,x-15-tw,y+4);
  const b=FG.bub[m.id]||(me?FG.bub._me:null);if(!b)return;const age=now-b.t,pop=age<220?.6+.4*age/220:1;
  const bx=x+17,mw=Math.max(60,w-bx-8);
  if(b.emo&&!b.body){g.save();g.font=Math.round(24*pop)+'px system-ui,"Apple Color Emoji",sans-serif';g.textBaseline='middle';g.fillText(EMOJ[b.emo]||'',bx,y+1);g.restore();return}
  g.save();g.font='600 12px system-ui,sans-serif';const txt=(b.emo?EMOJ[b.emo]+' ':'')+(b.body||''),ls=wrap(g,txt,Math.min(170,mw-14)).slice(0,2),bw=Math.max(...ls.map(l=>g.measureText(l).width))+14,bh=ls.length*15+8,by=y-bh/2;
  g.globalAlpha=age<220?.4+.6*age/220:1;
  g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.roundRect?g.roundRect(bx+5,by,bw,bh,9):g.rect(bx+5,by,bw,bh);g.fill();g.stroke();
  g.beginPath();g.moveTo(bx+6,y-4);g.lineTo(bx,y);g.lineTo(bx+6,y+4);g.fill();
  g.fillStyle='#1a1a1a';ls.forEach((l,k)=>g.fillText(l,bx+12,by+13+k*15));g.restore()});
 if(bubbleOn()&&!raf&&document.visibilityState=='visible'&&document.body.dataset.view=='flight')raf=requestAnimationFrame(loop);
}
async function say(body,emo){const g=grp();if(!g)return;body=(body||'').trim().slice(0,40);if(!body&&!emo)return;
 const k=FG.me||'_me';FG.bub[k]={body:body||null,emo:emo||null,t:Date.now()};saveCrew();draw();
 if(navigator.onLine===false){chatNote();return}
 try{const r=await frpc('jfw_flight_say',{p_group_id:g.id,p_member_token:g.token,p_body:body||null,p_emo:emo||null});if(FG.bub[k]&&!FG.bub[k].id)FG.bub[k].id=r.id;saveCrew();chatNote()}
 catch(e){chatNote(e.message=='too_fast'?'傳太快了，等幾秒再傳。':e.message=='group_readonly'?'旅程已經結束，群組只能看。':'沒送出去：可能沒網路，泡泡只在你手機上。',1)}}
$('fChatB').onclick=()=>{const c=$('fChat'),o=c.hidden;c.hidden=!o;cv.parentNode.classList.toggle('chat',o);$('fChatB').querySelector('span').textContent=o?'收起':'無聊中';VW=null;draw();
 if(o){chatNote();const r=cv.getBoundingClientRect();window.scrollBy({top:r.top-70,behavior:'smooth'})}};
$('fChat').addEventListener('click',e=>{const b=e.target.closest('[data-emo]');if(b)say('',b.dataset.emo)});
$('fSay').onsubmit=e=>{e.preventDefault();const i=$('fSayIn');say(i.value,null);i.value=''};
$('fSayIn').addEventListener('focus',()=>setTimeout(()=>{const r=cv.getBoundingClientRect();if(r.top<60||r.top>200)window.scrollBy({top:r.top-70})},350));
crewSync();

// ---------- GPS ----------
async function keepAwake(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){}}
function dropAwake(){try{wake&&wake.release()}catch(e){}wake=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&(watch!=null||demo))keepAwake()});
function onFix(p){
 const c=p.coords,np=[c.latitude,c.longitude],t=p.timestamp||Date.now();
 if(pos&&lastT&&t>lastT){const dt=(t-lastT)/1000,dd=hav(pos,np)*1000;
  if(c.speed==null||isNaN(c.speed))spd=dt>=2?dd/dt:spd;if((c.heading==null||isNaN(c.heading))&&dd>30)hdg=brg(pos,np)}
 if(c.speed!=null&&!isNaN(c.speed)&&c.speed>=0)spd=c.speed;
 if(c.heading!=null&&!isNaN(c.heading)&&(spd==null||spd>1))hdg=c.heading;
 alt=c.altitude==null||isNaN(c.altitude)?null:c.altitude;altAcc=c.altitudeAccuracy||null;acc=c.accuracy||null;
 pos=np;lastT=t;trail.push(np);if(trail.length>2000)trail.splice(0,trail.length-2000);
 clearTimeout(hintT);msg('收到衛星訊號，'+new Date(t).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})+' 更新');show();
}
function onErr(e){
 if(e.code==1){stop();msg(navigator.standalone?'主畫面的網頁 App 目前 iPhone 不給定位，請改用 Safari 打開這個網站。':'沒有定位權限。到「設定 > 隱私權與安全性 > 定位服務 > Safari 網站」改成「使用 App 期間」，再按一次「開始定位」。',true);return}
 if(!pos)msg('還沒收到衛星訊號，繼續找中。手機放窗邊比較快。',true);
}
function start(){
 if(demo)stopDemo();
 if(!('geolocation' in navigator)){msg('這個瀏覽器沒辦法定位。',true);return}
 trail=[];pos=null;alt=spd=hdg=acc=null;lastT=0;startT=Date.now();show();
 msg('找衛星中…手機放窗邊比較快，第一次可能要幾分鐘。');
 try{watch=navigator.geolocation.watchPosition(onFix,onErr,{enableHighAccuracy:true,maximumAge:0,timeout:180000})}catch(e){msg('定位沒有啟動，再按一次試試。',true);return}
 clearTimeout(hintT);hintT=setTimeout(()=>{if(!pos)msg('還沒收到衛星訊號。手機貼近窗戶、不要放包包裡；走道座位可能收不到。',true)},30000);
 keepAwake();goState(1);
}
function stop(){if(watch!=null){try{navigator.geolocation.clearWatch(watch)}catch(e){}}watch=null;clearTimeout(hintT);dropAwake();goState(0)}
function goState(on){belt();const b=$('fGo');b.classList.toggle('on',!!on);b.querySelector('span').textContent=on?'降落':'起飛';const s=$('fBelt');if(s){s.classList.toggle('on',!!on);s.title=on?'繫安全帶（亮）':'繫安全帶'}flyCls()}
$('fGo').onclick=()=>{if(watch!=null){stop();msg('已降落，停止定位。')}else start()};

// ---------- 測試 GPS（在地面先確認收不收得到訊號） ----------
let testing=null;
$('fTestB').onclick=()=>{
 const box=$('fTest');box.hidden=false;
 if(!('geolocation' in navigator)){box.innerHTML='<b class="ng">✕ 這個瀏覽器沒辦法定位</b>';return}
 if(testing)return;
 const t0=Date.now();box.innerHTML='<b>測試中…</b> <span id="fTsec">0</span> 秒（最多等 60 秒）';
 const tick=setInterval(()=>{const s=$('fTsec');if(s)s.textContent=Math.round((Date.now()-t0)/1000)},1000);
 testing=true;$('fTestB').disabled=true;
 const done=()=>{clearInterval(tick);testing=null;$('fTestB').disabled=false};
 navigator.geolocation.getCurrentPosition(p=>{done();const c=p.coords,sec=Math.round((Date.now()-t0)/1000);
  const good=c.accuracy<=50;
  box.innerHTML='<b class="'+(good?'ok':'ng')+'">'+(good?'✓ 收到衛星訊號':'△ 有收到位置，但不太準')+'</b>'+
   '<table><tr><td>花了</td><td>'+sec+' 秒</td></tr>'+
   '<tr><td>位置誤差</td><td>±'+fmt(c.accuracy)+' 公尺'+(good?'':'（可能是用 Wi-Fi 或基地台估的，到戶外再試）')+'</td></tr>'+
   '<tr><td>高度</td><td>'+(c.altitude==null||isNaN(c.altitude)?'這次沒給高度（室內常這樣，到戶外再試）':fmt(c.altitude)+' 公尺'+(c.altitudeAccuracy?' ±'+fmt(c.altitudeAccuracy)+' 公尺':''))+'</td></tr>'+
   '<tr><td>座標</td><td>'+c.latitude.toFixed(5)+', '+c.longitude.toFixed(5)+'</td></tr>'+
   '<tr><td>時間</td><td>'+new Date(p.timestamp||Date.now()).toLocaleTimeString('zh-TW',{hour12:false})+'</td></tr></table>';
 },e=>{done();
  box.innerHTML='<b class="ng">✕ '+(e.code==1?(navigator.standalone?'主畫面的網頁 App 目前 iPhone 不給定位，請改用 Safari。':'沒有定位權限。到「設定 > 隱私權與安全性 > 定位服務 > Safari 網站」改成「使用 App 期間」。'):e.code==3?'60 秒內沒收到衛星訊號。到戶外或窗邊再試一次。':'沒拿到位置，再試一次。')+'</b>';
 },{enableHighAccuracy:true,maximumAge:0,timeout:60000});
};

// ---------- 示範 ----------
function stopDemo(){if(demo){clearInterval(demo.iv);demo=null}$('fDemoTag').hidden=true;$('fDemo').textContent='示範';dropAwake();if(watch==null&&$('fBelt'))$('fBelt').classList.remove('on');flyCls()}
$('fDemo').onclick=()=>{
 if(demo){stopDemo();pos=null;trail=[];alt=spd=hdg=null;show();msg('示範結束。');return}
 stop();trail=[];const T=60,t0=Date.now();demo={};$('fDemoTag').hidden=false;belt();$('fBelt')&&$('fBelt').classList.add('on');$('fDemo').textContent='結束示範';msg('');
 const ease=x=>x<.5?2*x*x:1-2*(1-x)*(1-x);
 const step=()=>{const t=Math.min(1,(Date.now()-t0)/1000/T),f=ease(t);const np=gc(O(),D(),f);
  hdg=pos?brg(pos,np):brg(O(),D());pos=np;trail.push(np);
  alt=t<.2?11000*(t/.2):t>.8?11000*((1-t)/.2):11000+Math.sin(t*20)*60;
  spd=(t<.15?850*(t/.15):t>.85?250+600*((1-t)/.15):850)/3.6;altAcc=null;acc=null;show();
  if(t>=1){clearInterval(demo.iv);demo.iv=null;msg('示範到了目的地。按「結束示範」回到一般畫面。')}};
 demo.iv=setInterval(step,400);step();keepAwake();
};
function setRoute(o,d){if(demo){stopDemo();pos=null;alt=spd=hdg=null;msg('換了航線，示範結束。')}ST.o=o;ST.d=d;$('fO').value=o;$('fD').value=d;saveSt();trail=[];ROT=null;VW=null;$('fBack').hidden=true;show()}
$('fO').onchange=e=>{const v=e.target.value;setRoute(v,v==ST.d?ST.o:ST.d)};
$('fD').onchange=e=>{const v=e.target.value;setRoute(v==ST.o?ST.d:ST.o,v)};
$('fSwap').onclick=()=>setRoute(ST.d,ST.o);

// ---------- 存進手機（離線） ----------
async function offline(){
 const el=$('fOff');
 if(!('serviceWorker' in navigator)||!window.caches){el.textContent='這個瀏覽器不能把網頁存進手機，飛航模式下可能打不開。';return}
 try{
  const reg=await navigator.serviceWorker.register('sw.js',{scope:'./'});await navigator.serviceWorker.ready;
  const has=async()=>{try{const c=await caches.open('jfw-offline-v1');return !!(await c.match(reg.scope))}catch(e){return false}};
  if(await has()){el.textContent='這頁已經存進手機，飛航模式下也打得開。';el.classList.add('ok')}else el.textContent='正在把網頁存進手機…';
  const urls=[location.href.split('#')[0]].concat((performance.getEntriesByType?performance.getEntriesByType('resource'):[]).map(r=>r.name));
  const sw=reg.active||navigator.serviceWorker.controller;
  if(sw&&navigator.onLine!==false)sw.postMessage({type:'jfw-cache',urls:urls.concat([BV,'bigtwo3d.js?v=26','bigtwo3v.js?v=6','shisan.js?v=1','slot.js?v=7','slot3d.js?v=3','mahjong.js?v=4','shoot.js?v=9','shoot3d.js?v=2',...[...Array(11).keys()].map(i=>'slot/m'+i+'.webp'),'vendor/three.module.min.js'].map(u=>new URL(u,location.href).href))});
 }catch(e){el.textContent='沒能把網頁存進手機，飛航模式下可能打不開。'}
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.type=='jfw-cached'&&d.n>0){const el=$('fOff');el.textContent='這頁已經存進手機，飛航模式下也打得開。';el.classList.add('ok')}});
setTimeout(offline,3000);

// 從選單打開時畫地圖（隱藏時量不到大小）
document.addEventListener('click',ev=>{if(ev.target.closest&&ev.target.closest('[data-navgo="flight"]')){belt();setTimeout(show,60)}},true);
show();
})();
