
"use strict";
/* ================= COMPAT (older browsers / Edge Legacy) ================= */
if(!String.prototype.replaceAll){String.prototype.replaceAll=function(a,b){return this.split(a).join(b)}}
(function(){try{
 var cs=window.CSS&&CSS.supports;
 var okGrid=cs&&CSS.supports("display","grid");
 var okAsp=cs&&CSS.supports("aspect-ratio","3/4");
 if(!okGrid||!okAsp){
  var w=document.createElement("div");
  w.style.cssText="background:#d64545;color:#fff;font-weight:700;font-size:13px;line-height:1.7;padding:10px 14px;text-align:center;position:relative;z-index:99";
  w.textContent="⚠ お使いのブラウザではレイアウトが崩れたり、正常に動作しない可能性があります。最新のMicrosoft Edge / Chromeで開いてください。";
  if(document.body)document.body.insertBefore(w,document.body.firstChild);
 }
}catch(e){}})();

/* ================= STATE ================= */
let S=null;
let slots=[null,null,null];
let albumUnlocked=new Set();
let META={clears:0,endings:new Set(),ach:new Set(),textSize:100};
/* ================= PERSISTENCE (localStorage) ================= */
const LS_KEYS={slots:"sakura-memorial-slots-v1",meta:"sakura-memorial-meta-v1",admin:"sakura-memorial-admin-v1",album:"sakura-memorial-album-v1",bgmHeard:"sakura-memorial-bgmheard-v1",videoSeen:"sakura-memorial-videoseen-v1"};
let bgmHeardSet=new Set();
function persistBgmHeard(){lsSet(LS_KEYS.bgmHeard,Array.from(bgmHeardSet))}
let videoSeenSet=new Set();
function persistVideoSeen(){lsSet(LS_KEYS.videoSeen,Array.from(videoSeenSet))}
function markVideoSeen(f){if(f&&f.indexOf("sns-")!==0&&f.indexOf("solo-sakura-")!==0&&!videoSeenSet.has(f)){videoSeenSet.add(f);persistVideoSeen();if($("album-video-list"))renderVideoList()}}
function markBgmHeard(k){if(k&&BGM_TRACKS&&BGM_TRACKS[k]&&!bgmHeardSet.has(k)){bgmHeardSet.add(k);persistBgmHeard()}}
function lsGet(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function persistSlots(){return lsSet(LS_KEYS.slots,slots)}
function persistMeta(){lsSet(LS_KEYS.meta,{clears:META.clears,endings:Array.from(META.endings),ach:Array.from(META.ach),textSize:META.textSize||100})}
function persistAlbum(){lsSet(LS_KEYS.album,Array.from(albumUnlocked))}
function persistAdmin(){if(typeof ADMIN!=="undefined")lsSet(LS_KEYS.admin,ADMIN)}
function restorePersisted(){const sl=lsGet(LS_KEYS.slots);if(Array.isArray(sl))slots=[sl[0]||null,sl[1]||null,sl[2]||null];const mt=lsGet(LS_KEYS.meta);if(mt&&typeof mt==="object"){META.clears=typeof mt.clears==="number"?mt.clears:0;META.endings=new Set(Array.isArray(mt.endings)?mt.endings:[]);META.ach=new Set(Array.isArray(mt.ach)?mt.ach:[]);META.textSize=(typeof mt.textSize==="number"&&mt.textSize>=80&&mt.textSize<=140)?mt.textSize:100}const al=lsGet(LS_KEYS.album);if(Array.isArray(al))albumUnlocked=new Set(al);const bh=lsGet(LS_KEYS.bgmHeard);if(Array.isArray(bh))bgmHeardSet=new Set(bh);const vs=lsGet(LS_KEYS.videoSeen);if(Array.isArray(vs))videoSeenSet=new Set(vs);const ad=lsGet(LS_KEYS.admin);if(ad&&typeof ad==="object"&&typeof ADMIN!=="undefined")ADMIN={bgm:ad.bgm||{},overrides:ad.overrides||{},custom:Array.isArray(ad.custom)?ad.custom:[],bgmMode:ad.bgmMode==="light"?"light":"rec"}}
const ENDING_LABELS={love:"恋愛成就エンド",almost:"もう少しだった春",solo:"それぞれの春",rival:"ライバルエンド",friend:"親友エンド",life_work:"人生型：仕事成功型",life_hobby:"人生型：趣味没頭型",life_friends:"人生型：友人関係充実型",life_free:"人生型：独身自由人型",life_none:"人生型：何も成し遂げられなかった型"};
let albumReturn="title";
let soundOn=true, actx=null;
function $(id){return document.getElementById(id)}
function rnd(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function clamp(v){return Math.max(0,Math.min(100,Math.round(v)))}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function hero(id){return HEROINES.find(h=>h.id===id)}
/* ---------- heroine image variants ---------- */
const VARIANT_LABELS={normal:"通常・制服",smile:"笑顔",shy:"照れ・夕方の桜",date:"私服・デート","casual-spring":"私服・春","casual-summer":"私服・夏","casual-autumn":"私服・秋","casual-winter":"私服・冬",yukata:"浴衣・夏祭り",gyouji:"行事・体育祭",gym:"体操着・体育祭",club:"部活・夏服",winter:"冬服・クリスマス",ski:"スキー・雪山",pool:"プールサイド・夏",sea:"海辺・夏",sick:"看病・病気",planet:"プラネタリウム・水族館",grad:"卒業式",ending:"エンディング・桜の下"};
function heroVariants(h){return h.imgs?(h.order||Object.keys(h.imgs)):["normal"]}
function heroImgBy(h,variant){if(h.imgs&&variant&&h.imgs[variant])return h.imgs[variant];if(h.imgs&&variant==="pool"&&h.imgs.sea)return h.imgs.sea;if(h.imgs)return h.imgs.normal;return h.img}
let lastStageSrc="";
/* 2.92: 季節に合わない立ち絵を出さない。浴衣・海辺・夏服は夏だけ、
   冬服・スキーは冬だけ、卒業式・エンディングは卒業間際だけ。
   場面指定（preferred）が季節外れの時も、近い絵に差し替える */
function variantSeasonOk(v){
 if(!S||!S.turn)return true;
 const m=dateLabel(S.turn).month;
 if(v==="yukata"||v==="sea")return m===7||m===8;
 if(v==="pool")return m>=6&&m<=8;
 if(v==="club")return m>=6&&m<=9; /* 部活・夏服 */
 if(v==="winter"||v==="ski")return m===12||m===1||m===2;
 if(v==="casual-spring")return m>=3&&m<=5;
 if(v==="casual-summer")return m>=6&&m<=8;
 if(v==="casual-autumn")return m>=9&&m<=11;
 if(v==="casual-winter")return m===12||m===1||m===2;
 if(v==="grad"||v==="ending")return !!S.ended||(gradeOf(S.turn)===3&&turnInYear(S.turn)>=45);
 return true;
}
function seasonalSubstitute(v){
 const m=(S&&S.turn)?dateLabel(S.turn).month:4;
 const winter=m===12||m===1||m===2;
 if(v==="yukata")return winter?"winter":"date";
 if(v==="sea"||v==="pool")return "date";
 if(v==="club")return winter?"winter":"normal";
 return "normal"; /* winter/ski/grad/ending が季節外れの時 */
}
function pickVariant(hid,preferred){
 const h=hero(hid);const vars=heroVariants(h);
 if(vars.length<=1)return "normal";
 if(!S)return (preferred&&vars.includes(preferred))?preferred:"normal";
 if(!S.picCursor)S.picCursor={};
 if(preferred==="date"){
  const m=dateLabel(S.turn).month;
  const cv="casual-"+(m>=3&&m<=5?"spring":m>=6&&m<=8?"summer":m>=9&&m<=11?"autumn":"winter");
  if(vars.includes(cv)){S.picCursor[hid]=vars.indexOf(cv)+1;return cv}
 }
 if(preferred&&vars.includes(preferred)){
  if(variantSeasonOk(preferred)){S.picCursor[hid]=vars.indexOf(preferred)+1;return preferred}
  const sub=seasonalSubstitute(preferred);
  if(vars.includes(sub)&&variantSeasonOk(sub)){S.picCursor[hid]=vars.indexOf(sub)+1;return sub}
  return "normal";
 }
 const pool=vars.filter(v=>variantSeasonOk(v)&&v.indexOf("casual-")!==0);
 const use=pool.length?pool:["normal"];
 let idx=((S.picCursor[hid]||0)%use.length+use.length)%use.length;
 let v=use[idx];
 if(heroImgBy(h,v)===lastStageSrc&&use.length>1){idx=(idx+1)%use.length;v=use[idx]}
 S.picCursor[hid]=idx+1;
 return v;
}
/* 2.34 場面に合わせた動きパターン（タグで判定、🎞ONの時だけ有効） */
let curPat="kb";
function imgPatternFor(tag){const t=tag||"";
 if(t.indexOf("雪")>=0||t.indexOf("スキー")>=0)return "snow";
 if(t.indexOf("の物語")>=0||t.indexOf("プロローグ")>=0||t.indexOf("断念")>=0||t.indexOf("別れ")>=0||t.indexOf("バッド")>=0)return "black";
 if(t.indexOf("回想")>=0||t.indexOf("寝込")>=0||t.indexOf("見舞い")>=0||t.indexOf("看病")>=0||t.indexOf("病気")>=0)return "fog";
 if(t.indexOf("海")>=0||t.indexOf("プール")>=0||t.indexOf("水泳")>=0||t.indexOf("川遊び")>=0)return "water";
 if(t.indexOf("卒業")>=0||t.indexOf("エンディング")>=0)return "push";
 if(t.indexOf("告白")>=0||t.indexOf("ドキドキ")>=0||t.indexOf("やきもち")>=0||t.indexOf("秘密")>=0)return "heart";
 return "kb"}
function setImgPattern(tag){curPat=imgPatternFor(tag)}
function applyImgMotion(imgEl){
 if(!imgEl)return;
 if(imgEl.dataset.patApplied!==curPat){
  imgEl.classList.remove("pat-water","pat-heart","pat-push","pat-snow");
  if(curPat==="water"||curPat==="heart"||curPat==="push"||curPat==="snow")imgEl.classList.add("pat-"+curPat);
  imgEl.dataset.patApplied=curPat;
 }
 const src=imgEl.src||"";
 if(src&&imgEl.dataset.patSrc!==src){
  imgEl.dataset.patSrc=src;
  const tr=(curPat==="black")?"trans-black":((curPat==="fog"||curPat==="snow")?"trans-fog":null);
  if(tr&&kbOn){imgEl.classList.remove("trans-black","trans-fog");void imgEl.offsetWidth;imgEl.classList.add(tr);setTimeout(()=>{imgEl.classList.remove(tr)},tr==="trans-black"?1750:2550)}
 }
}
/* 3.09: 私服の思い出は「表示されたら解放」ではなく、デートが成立した時だけ解放する。
   以前は applyStageImg で解放していたため、誘いを断られた場面や私服姿が出る通常イベントでも
   解放され、逆に天文館・海・プール等のデート（私服以外の絵）では解放されなかった */
function unlockCasualMem(hid){
 if(!S||typeof unlockMem!=="function")return;
 const m=dateLabel(S.turn).month;
 const season=(m>=3&&m<=5)?"spring":(m>=6&&m<=8)?"summer":(m>=9&&m<=11)?"autumn":"winter";
 unlockMem("mem_casual_"+hid+"_"+season);
}
function applyStageImg(imgEl,chipEl,hid,variant){
 const h=hero(hid);const src=heroImgBy(h,variant);
 imgEl.src=src;lastStageSrc=src;
 if(chipEl){const vars=heroVariants(h);const n=Math.max(0,vars.indexOf(variant))+1;
  chipEl.textContent=vars.length>1?("📷 "+h.short+" "+n+"/"+vars.length+"・"+(VARIANT_LABELS[variant]||variant)):("📷 "+h.short+" 1/1・通常");
  chipEl.classList.remove("hidden")}
 imgEl.classList.remove("swap");void imgEl.offsetWidth;imgEl.classList.add("swap");
 applyImgMotion(imgEl);
}
/* ================= 2.86 PNGTuber動く立ち絵 ================= */
/* セリフの場面で、話しているヒロインを「ベース絵＋差分パッチ」で表示する。
   読み上げ中は口小（mouthS）だけを開閉して口パクする。口大は会話には
   大きすぎるため使わない（素材自体 data.js の PNGTUBER に含めていない）。
   表情は場面の variant から決める（smile→笑顔、shy→照れ）。
   驚きはセリフの「！？」「えっ」から判定する。それ以外は通常。
   まばたきは約3.4秒ごとに目閉じパッチを一瞬表示する。呼吸の揺れはCSS。 */
let tuberCur={prefix:null,hero:null,expr:"normal"};
let tuberMouth=0,tuberLipTimer=null,tuberBlinkTimer=null,tuberBlinking=false;
function tuberEls(prefix){return{base:$(prefix+"-tuber-base"),expr:$(prefix+"-tuber-expr"),blush:$(prefix+"-tuber-blush"),mouthSmile:$(prefix+"-tuber-mouthSmile"),mouthS:$(prefix+"-tuber-mouthS"),eyes:$(prefix+"-tuber-eyes"),full:$(prefix+"-tuber-full"),full2:$(prefix+"-tuber-full2"),wrap:$(prefix+"-tuber")}}
function tuberExprFor(sc){
 const v=sc&&sc.variant||"";
 if(v==="smile")return "smile";
 if(v==="shy")return "shy";
 const tx=(sc&&sc.text)||"";
 if(tx.indexOf("！？")>=0||tx.indexOf("!?")>=0||tx.indexOf("えっ")===0||tx.indexOf("ええっ")===0)return "surprised";
 return "normal";
}
function tuberApplyFace(){
 const els=tuberEls(tuberCur.prefix);if(!els.wrap||!tuberCur.hero)return;
 if(tuberCur.hero==="sakura"&&tuberExprOn&&els.full){
  if(tuberSceneKey==="smile"&&["smile","blink","mouth"].indexOf(tuberFullKey)>=0){
   const act=tuberActiveFull(els);
   const k=tuberMouth?"mouth":(tuberBlinking?"blink":"smile");
   if(act.dataset.key!==k){act.dataset.key=k;act.src=tuberFullSrc(k);tuberFullKey=k}
   act.style.transition="none";act.style.opacity=1;
   els.mouthS.style.opacity=0;
  }else{
   /* 読み上げ中は口パッチを重ねて口パクする。横顔のそっぽ向きは
      口の位置が合わないため重ねない。上目遣いは口が高い位置にある */
   if(tuberFullKey==="cheekrest"){els.mouthS.style.left="39.5%";els.mouthS.style.top="41.6%";els.mouthS.style.width="16%"}
   else if(tuberFullKey==="uwame"){els.mouthS.style.left="40%";els.mouthS.style.top="37.6%";els.mouthS.style.width="20%"}
   else{els.mouthS.style.left="40%";els.mouthS.style.top="41%";els.mouthS.style.width="20%"}
   els.mouthS.style.opacity=(tuberMouth===1&&["lookaway","wry","pain","disappointed","cheekrest"].indexOf(tuberFullKey)<0)?1:0;
  }
  return;
 }
 if(tuberCur.expKey){
  /* 3.31: 表情画像モードでは口パッチを絶対に重ねない。口パッチは
     口パクベース絵専用に位置調整したもので、表情画像（800x1200）の
     顔の位置・大きさとは合わず、頬や顎の上にずれて浮く
     （3.30で月島ゆきの口がずれた報告）。口パク中は
     tuberBackToOriginalForSpeech で元の画像に戻るので、ここで
     口パッチを出す必要はない。場面送りで口パクタイマーが残っていても
     表情画像の上に口は出ない */
  els.mouthS.style.opacity=0;
  els.expr.style.opacity=0;els.blush.style.opacity=0;els.mouthSmile.style.opacity=0;
  els.eyes.style.opacity=0;
  return;
 }
 const D=PNGTUBER[tuberCur.hero];if(!D)return;
 const ep=(tuberCur.expr==="surprised")?D.img.surprised:(tuberCur.expr==="shy2")?D.img.shy2:(tuberCur.expr==="prim")?D.img.prim:null;
 if(ep){els.expr.src=ep;els.expr.style.opacity=1}else els.expr.style.opacity=0;
 els.blush.style.opacity=(tuberCur.expr==="shy")?0.8:0;
 els.mouthSmile.style.opacity=(tuberMouth===0&&tuberCur.expr==="smile")?1:0;
 const noLip={akari:["shy2"],yuki:["surprised","prim"],rin:["shy","shy2"]}[tuberCur.hero]||[];
 els.mouthS.style.opacity=(tuberMouth===1&&noLip.indexOf(tuberCur.expr)<0)?1:0;
}
function tuberSetGeo(els,D){
 if(els.wrap)els.wrap.style.aspectRatio=D.aspect||"2/3"; /* 2.89: ベース画像の縦横比はキャラ別（ゆきは700x1400=1/2、他3人は800x1200=2/3）。枠を2/3固定にするとゆきだけ横に引き伸ばされ口が顔からはみ出る */
 const g=D.geo;
 function put(el,geo){if(!el||!geo)return;el.style.left=geo[0]+"%";el.style.top=geo[1]+"%";el.style.width=geo[2]+"%"}
 put(els.expr,g.expr);put(els.blush,g.blush);put(els.mouthSmile,g.mouthSmile);put(els.mouthS,g.mouthS);put(els.eyes,g.eyes);
}
/* 2.93 さくらの表情・しぐさ（PNGTuber素材、シーン連動） */
const SAKURA_EXPR_LABEL={joy:"喜び",sad:"悲しみ",anger:"怒り",fear:"恐怖",surprise:"驚き",neutral:"無表情（平常）",smile:"微笑",wry:"苦笑",confused:"困惑",anxious:"不安",relieved:"安堵",tired:"疲れ",sleepy:"眠気",focus:"集中",pain:"痛み",endure:"我慢",dissatisfied:"不満",doubt:"疑い",impressed:"感心",expect:"期待",disappointed:"がっかり",tere:"照れ",sune:"すねる",sweat:"冷や汗・焦り",kirakira:"目キラキラ",teary:"涙目",blush:"頬染め",kiri:"キリッ",howahowa:"ほわほわ",sigh:"ため息",yawn:"あくび",cheekrest:"頬杖",armscross:"腕組み",lookaway:"そっぽ向き",uwame:"上目遣い",pointlaugh:"指さし笑い"};
/* 3.20: 表情画像22種（全ヒロイン共通・制服姿）。画像は single/<hero>-exp01〜22.webp */
const EXPR22={
 normal:{n:1,label:"通常（穏やかな微笑）"},smile:{n:2,label:"笑顔（口を開けた笑い）"},
 shySmile:{n:3,label:"照れ笑い（はにかみ）"},anger:{n:4,label:"怒り"},
 sad:{n:5,label:"悲しみ（落ち込み）"},cry:{n:6,label:"泣き顔（目を閉じて涙）"},
 surprised:{n:7,label:"驚き"},serious:{n:8,label:"真剣（真顔）"},
 joy:{n:9,label:"嬉しそうな笑顔"},puzzled:{n:10,label:"きょとん（疑問）"},
 anxious:{n:11,label:"不安（横向き）"},sigh:{n:12,label:"ため息（眠そう・疲れ）"},
 mischief:{n:13,label:"いたずらっぽい笑み（ニヤリ）"},prim:{n:14,label:"すまし顔（自信げな微笑）"},
 dissatisfied:{n:15,label:"不満（下向き）"},sune:{n:16,label:"拗ね顔"},
 tere:{n:17,label:"照れ（赤面）"},sweat:{n:18,label:"焦り（汗）"},
 pout:{n:19,label:"頬を膨らませた拗ね顔（横向き）"},gentleSmile:{n:20,label:"微笑"},
 neutral:{n:21,label:"無表情（真顔）"},wink:{n:22,label:"ウインク笑顔"}};
/* 3.20: さくら用表情キー（tuberSceneExpr / tuberExprFor の戻り値）→ 表情画像キー */
const EXPR22_FALLBACK={joy:"joy",sad:"sad",anger:"anger",fear:"anxious",surprise:"surprised",
 neutral:"neutral",smile:"gentleSmile",wry:"mischief",confused:"puzzled",anxious:"anxious",
 relieved:"gentleSmile",tired:"sigh",sleepy:"sigh",focus:"serious",pain:"sad",
 endure:"dissatisfied",dissatisfied:"dissatisfied",doubt:"puzzled",impressed:"joy",
 expect:"joy",disappointed:"sad",tere:"tere",sune:"sune",sweat:"sweat",kirakira:"joy",
 teary:"cry",blush:"tere",kiri:"serious",howahowa:"gentleSmile",sigh:"sigh",yawn:"sigh",
 cheekrest:"sigh",armscross:"dissatisfied",lookaway:"anxious",uwame:"tere",
 pointlaugh:"mischief",normal:"normal",shy:"shySmile",surprised:"surprised"};
/* 3.20: ぽかんとした無表情のセリフ（neutral 専用ルール。既存セリフに該当なし） */
const EXPR22_BLANK_RE=/ぽかん|呆然|無表情|真顔|ぼーっと/;
/* 3.20: 表情画像のパス */
function expImg(hero,key){const e=EXPR22[key]||EXPR22.neutral;return "single/"+hero+"-exp"+String(e.n).padStart(2,"0")+".webp"}
/* 3.20: 制服系 variant かどうか（表情画像は制服の場面だけに使う） */
function isUniformVariant(v){return !v||v==="normal"||v==="smile"||v==="shy"}
/* 3.21: 口パクシーンかどうか。ヒロインのセリフがあり、ヒロイン読み上げがONの場面は
   口パクするので元の画像だけを使う（口位置は50回以上調整したもの。表情画像の上では合わない） */
function heroLipSyncScene(){return !!(tuberCur.speaking&&speakHero)}
let tuberShowExpOnce=false; /* 3.22: 読み終わった後の表情表示のため、次回のtuberShowだけexp分岐を許可する */
/* 3.22: ハイブリッド表示。口パク中は元の画像、読み終わったらその場面の
   表情画像に切り替える（読み上げONでもOFFでも、表情画像が見られる） */
function tuberSwitchToExpAfterSpeech(){
 if(!tuberCur.hero||tuberCur.hero==="sakura")return;
 if(!tuberExprOn)return;
 const sc=tuberCur.sc;if(!sc||!isUniformVariant(sc.variant))return;
 if(tuberCur.expKey)return; /* すでに表情画像を表示中 */
 if(!tuberCur.speaking)return; /* ヒロインのセリフが無い場面は最初から表情画像 */
 tuberShowExpOnce=true;
 tuberShow(tuberCur.prefix,tuberCur.hero,sc,tuberCur.imgEl,tuberCur.chipEl);
}
/* 3.22: 表情画像を表示中に再読み上げが始まったら、口パクのため元の画像に戻す */
function tuberBackToOriginalForSpeech(){
 if(!tuberCur.hero||tuberCur.hero==="sakura")return;
 if(!tuberCur.expKey)return;
 tuberShowExpOnce=false;
 tuberShow(tuberCur.prefix,tuberCur.hero,tuberCur.sc,tuberCur.imgEl,tuberCur.chipEl);
}
/* 3.20: シーンから表情画像キーを決める（expr22 直指定が最優先） */
function expKeyFor(sc){
 if(!sc)return "normal";
 if(sc.expr22&&EXPR22[sc.expr22])return sc.expr22;
 const k=(typeof tuberSceneExpr==="function")?tuberSceneExpr(sc):"neutral";
 /* neutral は「既定の無表情」と「ぽかん系の本物の無表情」を分ける。
    ぽかん系のセリフだけ neutral、既定は variant から決める（通常は normal） */
 if(k==="neutral"){
  if(sc.text&&EXPR22_BLANK_RE.test(sc.text))return "neutral";
  if(typeof tuberExprFor==="function"){const k2=tuberExprFor(sc);if(EXPR22_FALLBACK[k2])return EXPR22_FALLBACK[k2]}
  return "normal"}
 if(EXPR22_FALLBACK[k])return EXPR22_FALLBACK[k];
 return "neutral"}
/* 3.20: 複数人シーンのテキストから、その人の「名前「セリフ」」を抜き出す */
function duoQuoteFor(sc,hid){
 const h=(typeof hero==="function")?hero(hid):null;if(!h||!sc||!sc.text)return "";
 const re=new RegExp("(?:^|[。\\n])\\s*(?:"+h.short+"|"+h.name+")\\s*「([^」]*)」","g");
 let out=[],m;while((m=re.exec(sc.text))!==null)out.push(m[1]);return out.join("")}
let tuberExprOn=true;
try{tuberExprOn=localStorage.getItem("sakura-memorial-tuber-expr-v1")!=="0"}catch(e){}
let tuberFullKey=null,tuberSceneKey=null,tuberGestureTimer=null,tuberGestureBack=null;
function tuberSceneExpr(sc){
 const v=(sc&&sc.variant)||"",tx=(sc&&sc.text)||"";
 const rules=[
  [/あはは|あっは|笑っちゃ|おかしい/,"pointlaugh"],
  [/ぽかん|呆然|無表情|真顔|ぼーっと/,"neutral"], /* 3.20: ぽかん系は無表情（既存セリフに該当なし） */
  [/えっ|ええっ|！？|!\?|びっくり|驚/,"surprise"],
  [/泣|涙|うっ…|ぐす/,"teary"],
  [/ごめん|申し訳|謝/,"sad"],
  [/悲し|つらい|寂し|さみし/,"sad"],
  [/怖い|こわい|恐怖|震え|ふるえ/,"fear"],
  [/不安|心配|大丈夫かな/,"anxious"],
  [/痛|いたっ|けが|怪我/,"pain"],
  [/あくび/,"yawn"],
  [/眠|ねむ/,"sleepy"],
  [/疲れ|つかれ|へとへと/,"tired"],
  [/はぁ|ため息|やれやれ/,"sigh"],
  [/恥ずかし|照れ|どきどき|ドキドキ|顔が熱/,"tere"],
  [/ありがとう|助かった|ほっと|安心/,"relieved"],
  [/すごい|さすが|感心|見事/,"impressed"],
  [/楽しみ|期待|わくわく|ワクワク/,"expect"],
  [/楽しい|嬉しい|うれしい|やった|最高/,"joy"],
  [/ほわ|ふわふわ|幸せ|しあわせ/,"howahowa"],
  [/きらきら|キラキラ|星|天文|望遠鏡/,"kirakira"],
  [/頑張|がんば|集中|真剣|決めた/,"kiri"],
  [/考え|うーん|悩|どうしよう/,"cheekrest"],
  [/ほんと\?|本当\?|疑|怪しい/,"doubt"],
  [/困っ|分からない|わからない|どうして/,"confused"],
  [/知らない|ふん|そっぽ/,"lookaway"],
  [/お願い|頼み|上目|ねえねえ/,"uwame"],
  [/腕組み|説教|しっかりし/,"armscross"],
  [/許さない|怒って|怒り/,"anger"],
  [/もう！|ぷん|すね/,"sune"],
  [/がっかり|残念|だめだった|ダメだった/,"disappointed"],
  [/我慢|耐え|こらえ/,"endure"],
  [/不満|納得いかない/,"dissatisfied"],
  [/焦|冷や汗|汗/,"sweat"],
  [/苦笑|はは…|あは…/,"wry"],
  [/頬|赤くな/,"blush"]
 ];
 for(const r of rules)if(r[0].test(tx))return r[1];
 const byVariant={smile:"smile",shy:"tere",sick:"tired",date:"howahowa",ending:"teary",grad:"teary",sea:"joy",pool:"joy",winter:"blush",ski:"blush",planet:"kirakira",club:"focus",gym:"kiri",yukata:"tere",gyouji:"expect",normal:"neutral"};
 return byVariant[v]||"neutral";
}
function tuberFullSrc(key){return "tuber-sakura/"+key+".webp"}
/* 2.95: 表情画像38枚（約6MB）の先読みは、さくらの表情表示が
   初めて必要になった時まで遅らせる（起動直後の読み込みを軽くする） */
let tuberPreloaded=false;
function tuberPreload(){if(tuberPreloaded)return;tuberPreloaded=true;
 Object.keys(SAKURA_EXPR_LABEL).concat(["blink","mouth"]).forEach(function(k){const im=new Image();im.src=tuberFullSrc(k)});}
function tuberActiveFull(els){
 return els.wrap&&els.wrap.dataset.fullActive==="2"&&els.full2?els.full2:els.full;
}
function tuberSetFull(key,fade){
 const els=tuberEls(tuberCur.prefix);if(!els.full)return;
 const cur=tuberActiveFull(els);
 if(cur&&cur.dataset.key===key&&cur.style.opacity==="1"){tuberFullKey=key;return}
 const nxt=(cur===els.full&&els.full2)?els.full2:els.full;
 nxt.dataset.key=key;nxt.src=tuberFullSrc(key);
 nxt.style.transition=fade?"opacity .45s ease-in-out":"none";
 void nxt.offsetWidth;
 nxt.style.opacity=1;
 if(cur&&cur!==nxt){
  cur.style.transition=fade?"opacity .45s ease-in-out":"none";
  cur.style.opacity=0;
 }
 if(els.wrap)els.wrap.dataset.fullActive=(nxt===els.full2)?"2":"1";
 tuberFullKey=key;
}
/* 3.20: 表情画像22枚の遅延先読み（ヒロインごと・一度だけ） */
let tuberPreloadedExp={};
function tuberPreloadExp(hid){if(tuberPreloadedExp[hid])return;tuberPreloadedExp[hid]=true;
 Object.keys(EXPR22).forEach(function(k){const im=new Image();im.src=expImg(hid,k)});}
/* 3.20: 表情画像版の tuberSetFull（tuberFullSrc の代わりに expImg を使う） */
function tuberSetExpFull(key,fade){
 const els=tuberEls(tuberCur.prefix);if(!els.full)return;
 const cur=tuberActiveFull(els);
 if(cur&&cur.dataset.key===("exp:"+key)&&cur.style.opacity==="1")return;
 const nxt=(cur===els.full&&els.full2)?els.full2:els.full;
 nxt.dataset.key="exp:"+key;nxt.src=expImg(tuberCur.hero,key);
 nxt.style.transition=fade?"opacity .45s ease-in-out":"none";
 void nxt.offsetWidth;
 nxt.style.opacity=1;
 if(cur&&cur!==nxt){
  cur.style.transition=fade?"opacity .45s ease-in-out":"none";
  cur.style.opacity=0;
 }
 if(els.wrap)els.wrap.dataset.fullActive=(nxt===els.full2)?"2":"1";
}
function tuberGestureStop(){
 if(tuberGestureTimer){clearInterval(tuberGestureTimer);tuberGestureTimer=null}
 if(tuberGestureBack){clearTimeout(tuberGestureBack);tuberGestureBack=null}
}
function tuberGestureStart(){
 tuberGestureStop();
 if(typeof kbOn!=="undefined"&&!kbOn)return;
 const gestures=["cheekrest","lookaway","sigh","uwame","armscross"];
 tuberGestureTimer=setInterval(function(){
  if(!tuberCur.hero||tuberCur.hero!=="sakura"||!tuberExprOn||tuberLipTimer||!tuberCur.speaking)return;
  const g=gestures[Math.floor(Math.random()*gestures.length)];
  tuberSetFull(g,true);
  const back=function(){
   if(tuberLipTimer){tuberGestureBack=setTimeout(back,600);return}
   if(tuberCur.hero==="sakura"&&tuberExprOn&&tuberSceneKey)tuberSetFull(tuberSceneKey,true);
  };
  tuberGestureBack=setTimeout(back,1900);
 },7500);
}
function tuberShow(prefix,hid,sc,imgEl,chipEl){
 const __forceExp=tuberShowExpOnce;tuberShowExpOnce=false; /* 3.22: 読み終わった後の1回だけexp分岐を許可する */
 const D=(typeof PNGTUBER!=="undefined")?PNGTUBER[hid]:null;
 const els=tuberEls(prefix);
 if(!D||!els.wrap){tuberHide(prefix);return}
 const sameStage=(tuberCur.prefix===prefix&&tuberCur.hero===hid);
 if(!sameStage){
  els.base.src=D.img.base;els.blush.src=D.img.blush;els.mouthSmile.src=D.img.mouthSmile;
  els.mouthS.src=D.img.mouthS;els.eyes.src=D.img.eyes;tuberSetGeo(els,D);
 }
 /* 2.99: 表情はヒロインのセリフ部分からだけ決める。地の文・主人公・
    システムの言葉で表情が変わらないようにする */
 const __segs=(typeof speechSegments==="function")?speechSegments(sc,hero(hid)):[];
 const __heroText=__segs.filter(function(s){return s.kind==="hero"}).map(function(s){return s.text}).join("");
 const __scExpr=Object.assign({},sc,{text:__heroText});
 tuberCur={prefix:prefix,hero:hid,expr:tuberExprFor(__scExpr),sc:sc,speaking:__heroText.length>0,imgEl:imgEl,chipEl:chipEl};
 tuberMouth=0;tuberGestureStop();
 /* 3.31: 場面が切り替わったら前の場面の口パクタイマーを止める。
    読み上げ中に場面を送ると、タイマーが残って次の場面（表情画像等）の
    上で口パッチを開閉し、口がずれて見える。新しい読み上げが始まれば
    tuberTalkStart がタイマーを作り直す */
 if(tuberLipTimer){clearInterval(tuberLipTimer);tuberLipTimer=null}
 /* 3.30: ベース画像は常に contain。口パクベースは月島ゆきだけ
    700x1400（1:2）で他3人 800x1200（2:3）とサイズが違い、表情画像は
    800x1200（あかりの通常だけ 800x1600）。枠の比率と画像の比率が
    切替・読み込みの途中で一瞬ずれても、横長に引き伸ばされないようにする */
 els.base.style.objectFit="contain";
 if(hid==="sakura"&&tuberExprOn&&els.full){
  tuberPreload();
  tuberSceneKey=tuberSceneExpr(__scExpr);
  els.base.src=tuberFullSrc("neutral");
  tuberSetGeo(els,D);
  els.mouthS.src=tuberFullSrc("mouth-open");
  els.mouthS.style.left="40%";els.mouthS.style.top="41%";els.mouthS.style.width="20%";
  els.expr.style.opacity=0;els.blush.style.opacity=0;
  els.mouthSmile.style.opacity=0;els.mouthS.style.opacity=0;els.eyes.style.opacity=0;
  els.wrap.style.aspectRatio="2/3";
  const target=tuberSceneKey;
  try{unlockMem("exp-sakura-"+expKeyFor(__scExpr))}catch(e){} /* 3.20: さくらの表情もアルバムに解放 */
  const act=tuberActiveFull(els);
  if(sameStage&&act&&act.style.opacity==="1"&&tuberFullKey){
   /* 2.95: 連続するさくらのセリフでは無表情に戻さず、
      今の表情から次の表情へ直接クロスフェードする */
   if(tuberFullKey!==target)tuberSetFull(target,true);
  }else{
   els.full.style.transition="none";els.full.style.opacity=0;
   els.full.dataset.key="neutral";els.full.src=tuberFullSrc("neutral");
   if(els.full2){els.full2.style.transition="none";els.full2.style.opacity=0;els.full2.dataset.key=""}
   els.wrap.dataset.fullActive="1";tuberFullKey="neutral";
   setTimeout(function(){
    if(tuberCur.hero==="sakura"&&tuberExprOn&&tuberSceneKey===target)tuberSetFull(target,true);
   },430);
  }
  if(tuberCur.speaking)tuberGestureStart();
  if(chipEl){chipEl.textContent="🌸 さくら・"+(SAKURA_EXPR_LABEL[target]||target);chipEl.classList.remove("hidden")}
 }else if(hid!=="sakura"&&tuberExprOn&&els.full&&isUniformVariant(sc.variant)&&(!heroLipSyncScene()||__forceExp)){
  /* 3.20: さくら以外＋表情ON＋制服の場面は、表情画像22種で表示する。
     私服・浴衣・体操服・スキー・水着などの場面は、従来のパッチ分岐へ落とす
     3.21: 口パクシーン（ヒロインのセリフを読み上げる場面）は元の画像だけを使う
     3.22: 読み終わった後（__forceExp）は表情画像に切り替える */
  tuberPreloadExp(hid);
  const target=expKeyFor(__scExpr);
  tuberCur.expKey=target;
  /* 3.30: base層も目標の表情画像にする。表情画像の読み込み中に
     通常顔（exp01）が一瞬出る「お化け」を防ぐ。あかりの exp01 だけ
     800x1600（1:2）でサイズが違う問題もこれで避けられる */
  els.base.src=expImg(hid,target);
  tuberSetGeo(els,D);
  els.mouthS.src=D.img.mouthS;
  els.mouthS.style.left="40%";els.mouthS.style.top="41%";els.mouthS.style.width="20%";
  els.expr.style.opacity=0;els.blush.style.opacity=0;
  els.mouthSmile.style.opacity=0;els.mouthS.style.opacity=0;els.eyes.style.opacity=0;
  els.wrap.style.aspectRatio="2/3";
  const act=tuberActiveFull(els);
  if(sameStage&&act&&act.style.opacity==="1"&&act.dataset.key&&act.dataset.key.indexOf("exp:")===0){
   /* 連続するセリフでは通常に戻さず、今の表情から次の表情へ直接クロスフェードする */
   if(act.dataset.key!=="exp:"+target)tuberSetExpFull(target,true);
  }else{
   /* 3.21: 最初から目標の表情を出す。neutral＝無表情の画像を430ms出すのはやめた */
   els.full.style.transition="none";els.full.style.opacity=1;
   els.full.dataset.key="exp:"+target;els.full.src=expImg(hid,target);
   if(els.full2){els.full2.style.transition="none";els.full2.style.opacity=0;els.full2.dataset.key=""}
   els.wrap.dataset.fullActive="1";
  }
  try{unlockMem("exp-"+hid+"-"+target)}catch(e){}
  const h2=hero(hid);
  if(chipEl){chipEl.textContent="🌸 "+(h2?h2.short:hid)+"・"+(EXPR22[target]?EXPR22[target].label:target);chipEl.classList.remove("hidden")}
 }else{
  /* 3.30: ヒロインのセリフが無い場面では口パクベース画像を出さない。
     地の文だけの場面（私服・浴衣等の非制服 variant や表情OFF時）で
     口パク用ベース絵が一瞬／そのまま表示される「お化け現象」の修正。
     場面イラスト（imgEl）をそのまま表示する。全コマンド・全ヒロイン共通 */
  if(!tuberCur.speaking){tuberHide(prefix);return}
  tuberSceneKey=null;tuberFullKey=null;tuberCur.expKey=null;
  /* 3.30: 表情画像レイヤーはフェードさせず即座に消す。0.45秒の
     クロスフェードが残ると、口パクベースの上に前の表情画像が
     横長の枠のまま重なって一瞬見える */
  if(els.full){els.full.style.transition="none";els.full.style.opacity=0;els.full.dataset.key=""}
  if(els.full2){els.full2.style.transition="none";els.full2.style.opacity=0;els.full2.dataset.key=""}
  /* 2.95: 表情OFFへ切り替えた直後でも、ベース絵を旧来の動く立ち絵用に
     戻す（表情画像の上に口パッチがずれて浮く不具合の修正）。
     3.30: objectFit は contain のまま（ゆきの 1:2 ベースを横長にしない） */
  els.base.src=D.img.base;els.mouthS.src=D.img.mouthS;tuberSetGeo(els,D);
  /* 3.31: 枠の比率はベース画像の実比率に合わせる。data.js の aspect と
     画像の実比率が違う場合（ゆきの画像を作り直して 800x1200 にした等）、
     contain の余白（レターボックス）の分だけ口パッチの座標系が
     画像とずれて口が顔から外れる。枠＝画像の比率なら余白は無く、
     geo の％座標がそのまま画像座標になる。横長に引き伸ばすこともない */
  (function(){
   const fit=function(){
    if(tuberCur.hero===hid&&!tuberCur.expKey&&els.base.naturalWidth)
     els.wrap.style.aspectRatio=els.base.naturalWidth+"/"+els.base.naturalHeight;
   };
   if(els.base.complete&&els.base.naturalWidth)fit();
   else els.base.addEventListener("load",fit,{once:true});
  })();
  els.eyes.style.opacity=0; /* 3.30: 前の場面のまばたきパッチを残さない */
  tuberApplyFace();
 }
 els.wrap.classList.remove("hidden");
 if(imgEl)imgEl.classList.add("hidden");
 if(chipEl&&!(hid==="sakura"&&tuberExprOn)&&!tuberCur.expKey){const h=hero(hid);chipEl.textContent="🌸 "+(h?h.short:hid)+"・動く立ち絵";chipEl.classList.remove("hidden")}
 if(!tuberBlinkTimer)tuberBlinkTimer=setInterval(function(){
  if(!tuberCur.hero)return;const e=tuberEls(tuberCur.prefix);if(!e.eyes)return;
  tuberBlinking=true;tuberApplyFace();
  if(!(tuberCur.hero==="sakura"&&tuberExprOn)&&!tuberCur.expKey)e.eyes.style.opacity=1;
  setTimeout(function(){tuberBlinking=false;if(e.eyes)e.eyes.style.opacity=0;tuberApplyFace()},140);
 },3400);
}
function tuberHide(prefix){
 const els=tuberEls(prefix);if(!els.wrap)return;
 tuberGestureStop();
 /* 3.30: 表情画像レイヤーのフェードを残さない（次に表示した時に
    前の画像が一瞬重なる「お化け」を防ぐ） */
 if(els.full){els.full.style.transition="none";els.full.style.opacity=0}
 if(els.full2){els.full2.style.transition="none";els.full2.style.opacity=0}
 els.wrap.classList.add("hidden");
 if(tuberCur.prefix===prefix){tuberCur={prefix:null,hero:null,expr:"normal"};tuberTalkStop()}
 const imgEl=$(prefix==="novel"?"novel-img":"game-img");if(imgEl)imgEl.classList.remove("hidden");
}
function tuberTalkStart(){
 if(typeof duoTalkStart==="function")duoTalkStart(); /* 3.27: 複数人シーンは口パク無し */
 /* 3.27: ヒロイン切替わり直後の口パク開始時に状態をリセットする。
    直前のヒロインの口パクタイマーが残っていると、口パッチが動き続けて
    口の位置がズレる。まず止めてから新しく始める（バグ報告№1の追加情報：
    月島1人でも、直前に別のヒロインが口パクしていて続けて口パクだとバグる） */
 if(tuberLipTimer){clearInterval(tuberLipTimer);tuberLipTimer=null;tuberMouth=0}
 if(!tuberCur.hero)return;
 /* 3.22: 表情画像を表示中に読み上げが始まったら、口パクのため元の画像に戻す */
 if(tuberCur.expKey)tuberBackToOriginalForSpeech();
 /* 3.27: 口パク開始の瞬間に枠の比率を今のヒロインに合わせ直す。
    ゆきの元の画像だけ 1:2（他3人は 2/3）で、切替わりで枠が 2/3 のまま
    残ると横に引き伸ばされて口が顔からはみ出る（バグ報告№1：
    さくら→月島→さくらの切替わりで、月島の時に横長になった）。
    表情画像モードでは枠は 2/3 のままが正しいので触らない */
 if(tuberCur.hero!=="sakura"&&!tuberCur.expKey){
  const D=(typeof PNGTUBER!=="undefined")?PNGTUBER[tuberCur.hero]:null;
  const els=tuberEls(tuberCur.prefix);
  if(D&&els.wrap)tuberSetGeo(els,D);
 }
 let i=0;const seq=[1,0,1,1,0,1];
 tuberLipTimer=setInterval(function(){tuberMouth=seq[i%seq.length];i++;tuberApplyFace()},130);
}
function tuberTalkStop(){
 if(typeof duoTalkStop==="function")duoTalkStop();
 if(tuberLipTimer){clearInterval(tuberLipTimer);tuberLipTimer=null}
 if(tuberMouth!==0){tuberMouth=0;tuberApplyFace()}
}
function pName(){return S?S.last+" "+S.first:"主人公"}
/* 呼び方：好感度で 苗字くん(〜39) → 名前くん(40〜79) → あだ名(80〜) と変化 */
function addrStageOf(v){return v>=80?2:v>=40?1:0}
function pCall(hid){if(!S)return "君";const st=addrStageOf(hid&&S.aff?(S.aff[hid]||0):0);if(st>=2)return S.nick||S.first;if(st>=1)return S.first+"くん";return S.last+"くん"}
/* 3.05: プレースホルダ置換を一本化（表示・読み上げ・選択肢で共通）。
   {call}/{first} は好感度で変わる呼び方（pCall）、{hero} は場面のヒロイン名。
   以前は setStage（放課後の会話など）の表示だけ置換が無く、{call} がそのまま
   出ていた。{hero} も読み上げ・一人場面で置換漏れがあったためここで吸収する。
   一括置換なので、名前やあだ名の中の {…} が再置換されることもない */
function fillPh(text,sc,h){const map={call:S?pCall(h?h.id:null):"君",nick:S?(S.nick||S.first):"白夜",last:S?S.last:"黒羽",first:(h&&!(sc&&sc.player)&&!(sc&&sc.sys)&&S)?pCall(h.id):(S?S.first:"白夜"),name:S?pName():"主人公",hero:h?h.short:"彼女"};return (text||"").replace(/\{(call|nick|last|first|name|hero)\}/g,(m,k)=>map[k])}
function checkAddrUnlocks(){if(!S||!S.aff)return;if(!S.addrStage)S.addrStage={};HEROINES.forEach(h=>{if(!S.met[h.id])return;const now=addrStageOf(S.aff[h.id]||0);const prev=S.addrStage[h.id];if(typeof prev!=="number"){S.addrStage[h.id]=now;return}if(now!==prev){S.addrStage[h.id]=now;if(now>prev)sysNotify(now>=2?("💕 "+h.name+"が、あだ名「"+(S.nick||S.first)+"」で呼んでくれるようになった！"):("💕 "+h.name+"が、名前「"+S.first+"くん」で呼んでくれるようになった！"),1)}})}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function beep(f,d,type){if(!soundOn)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume();if(bgmName&&!bgmTimer&&!bgmBlocked&&!(typeof mp3FilePlaying!=="undefined"&&mp3FilePlaying)&&!(bgmAudio&&bgmAudio.dataset&&bgmAudio.dataset.track))bgmTimer=setTimeout(bgmTick,60);const o=actx.createOscillator(),g=actx.createGain();o.type=type||"sine";o.frequency.value=f||660;g.gain.setValueAtTime(.12*Math.min(2,bgmVolume/0.5),actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+(d||.12));o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+(d||.12))}catch(e){}}
function chime(){beep(659,.15);setTimeout(()=>beep(784,.15),110);setTimeout(()=>beep(988,.28),220)}
/* ================= BGM（WebAudio・場面ごとに別の作曲） ================= */
/* 旋律はMIDI番号と長さ（拍数）のペアで記述。各曲は調性・旋律・リズム・伴奏パターンがすべて異なる。 */
function bgmFreq(m){return 440*Math.pow(2,(m-69)/12)}
/* ============ 3.25 BGM高音質化：楽器・和音・空間系 ============ */
/* しくみ：メロディー・ベース・アルペジオの各音を、矩形波・正弦波1本のビープ音ではなく
   楽器ごとの音色（ピアノ／シンセ／ベース／ドラム／弦／管楽器風／ベル／合唱）で鳴らす。
   音はすべてマスター・バスに集め、耳に優しいローパスを通して出す。残響（リバーブ）と
   遅延（ディレイ）へも送り、少しずらした2声の重ね（コーラス感）と左右の定位で
   ステレオの広がりを出す。メロディーには曲の音階から自動で導いたハモり声と、
   ベース音から導いた和音パッドを重ねる。MP3の歌（アルバムの75曲・場面の推奨BGM）も
   同じバスに通して残響をかける。外部ファイルは使わない（残響の響き・ノイズは
   コード内で生成する）。車やドライブの場面はないので、エンジン音・ドリフト音は入れない。 */
let bgmGraph=null; /* 音の通り道（バス・残響・遅延）。actxができてから一度だけ作る */
let bgmMp3Src=null; /* bgmAudioをWeb Audioにつなぐ入口（一度だけ作る） */
let bgmCounts={note:0,harmony:0,pad:0,choir:0,drum:0}; /* 検証用カウンタ */
let bgmPadNodes=[]; /* 今鳴っている和音パッドの音量つまみ（次の和音でふわっと消す） */
let bgmPadRoot=null,bgmPadVowel=0;
let bgmAmbType="",bgmAmbNodes=null,bgmAmbTimer=null,bgmAmbToken=0,bgmAmbBase=0;
/* ---- 残響の響き（インパルス応答）をコード内で作る：減衰するノイズ ---- */
function bgmMakeImpulse(dur,decay){
 const rate=actx.sampleRate,len=Math.max(1,Math.floor(rate*dur)),buf=actx.createBuffer(2,len,rate);
 for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);
  for(let i=0;i<len;i++){d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay)}}
 return buf;
}
/* ---- ドラム・雨・風・波で共用するホワイトノイズ（2秒ループ） ---- */
function bgmNoiseBuffer(){
 if(bgmGraph&&bgmGraph.noiseBuf)return bgmGraph.noiseBuf;
 const rate=actx.sampleRate,len=rate*2,buf=actx.createBuffer(1,len,rate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 return buf;
}
/* ---- 音の通り道を作る（初回だけ）。失敗しても元の直結の音に戻る ---- */
function bgmEnsureGraph(){
 if(bgmGraph||!actx)return !!bgmGraph;
 try{
  const ctx=actx;
  const master=ctx.createGain(); /* 全音の出口 */
  const masterFilter=ctx.createBiquadFilter();masterFilter.type="lowpass";masterFilter.frequency.value=15000;masterFilter.Q.value=0.4;
  masterFilter.connect(ctx.destination);
  const verb=ctx.createConvolver();verb.buffer=bgmMakeImpulse(1.8,2.6); /* 残響 */
  const verbGain=ctx.createGain();verbGain.gain.value=0.35;verb.connect(verbGain);verbGain.connect(master);
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;comp.attack.value=0.003;comp.release.value=0.25; /* 音の出っ張りをならす */
  master.connect(comp);comp.connect(masterFilter);
  const delay=ctx.createDelay(1.0);delay.delayTime.value=0.27; /* 遅延（ディレイ） */
  const delayFb=ctx.createGain();delayFb.gain.value=0.32;
  const delayFilter=ctx.createBiquadFilter();delayFilter.type="lowpass";delayFilter.frequency.value=1800;
  const delayGain=ctx.createGain();delayGain.gain.value=0.18;
  delay.connect(delayFb);delayFb.connect(delayFilter);delayFilter.connect(delay);
  delay.connect(delayGain);delayGain.connect(master);
  const mp3Gain=ctx.createGain();mp3Gain.connect(master); /* MP3の歌の入口 */
  function bus(){const g=ctx.createGain();g.connect(master);return g}
  const melBus=bus(),bassBus=bus(),arpBus=bus(),padBus=bus(),ambBus=bus();
  function send(src,node,level){const g=ctx.createGain();g.gain.value=level;src.connect(g);g.connect(node);return g}
  send(melBus,verb,0.5);send(bassBus,verb,0.15);send(arpBus,verb,0.5);send(padBus,verb,0.7);send(ambBus,verb,0.25);
  send(melBus,delay,0.22);send(mp3Gain,verb,0.18);send(mp3Gain,delay,0.06);
  bgmGraph={master,masterFilter,verb,verbGain,delay,melBus,bassBus,arpBus,padBus,ambBus,mp3Gain,noiseBuf:bgmNoiseBuffer()};
  return true;
 }catch(e){bgmGraph=null;return false}
}
/* ---- MP3の歌（bgmAudio）を同じバスに通す。一度だけつなぐ ---- */
function bgmEnsureMp3Graph(){
 if(bgmMp3Src||!actx||!bgmGraph)return !!bgmMp3Src;
 try{bgmMp3Src=actx.createMediaElementSource(bgmAudio);bgmMp3Src.connect(bgmGraph.mp3Gain);return true}
 catch(e){bgmMp3Src=null;return false}
}
/* ---- AudioContextと通り道をまとめて用意する（MP3再生の前にも呼ぶ） ---- */
function bgmEnsureAudio(){
 try{
  if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();
  if(actx.state==="suspended")actx.resume();
  bgmEnsureGraph();bgmEnsureMp3Graph();
 }catch(e){}
}
/* ---- 楽器の音色パレット：波形の重ね方・立ち上がり・こもり具合で作り分ける ---- */
/* oscsの1件＝[波形, ずらし(セント), 音量, 周波数の倍率] */
const BGM_VOICES={
 piano:{oscs:[["triangle",0,1],["sine",0,0.45,2],["sine",0,0.18,3],["sine",0,0.07,4]],attack:0.006,filter:2600}, /* ピアノ：三角波の基音＋倍音、叩いた直後に大きく減衰（フォルマント歌唱デモの伴奏と同じ構成） */
 synth:{oscs:[["triangle",6,0.9],["triangle",-6,0.9],["sine",0,0.5]],attack:0.06,filter:2600}, /* シンセ：少しずらした2声（コーラス感） */
 flute:{oscs:[["sine",0,1],["sine",0,0.28,2]],attack:0.09,filter:3200,vibrato:1}, /* 管楽器風：ゆっくり立ち上がり＋ビブラート */
 strings:{oscs:[["sawtooth",8,0.45],["sawtooth",-8,0.45],["sawtooth",0,0.3]],attack:0.28,filter:1500}, /* 弦：ずらした3本のノコギリ波、こもった音 */
 bass:{oscs:[["sine",0,1],["triangle",0,0.5]],attack:0.01,filter:900}, /* ベース：低域 */
 bell:{oscs:[["sine",0,1],["sine",0,0.32,2.76],["sine",0,0.1,5.4]],attack:0.003,filter:5000,ring:1.8} /* ベル：うなり倍音、長く響く */
};
/* ---- 1音を楽器の音色で鳴らす。音量つまみを返る（和音パッドの消音用） ---- */
function bgmVoice(freq,when,dur,presetName,vol,bus,pan){
 if(!actx||!bgmGraph||!bus)return null;
 const pr=BGM_VOICES[presetName]||BGM_VOICES.piano;
 try{
  const envDur=dur*(pr.ring||1); /* ベルは減衰を長めに取る */
  const f=actx.createBiquadFilter();f.type="lowpass";f.frequency.value=pr.filter;f.Q.value=0.4;
  const g=actx.createGain();
  const atk=Math.min(pr.attack,dur*0.4);
  g.gain.setValueAtTime(0.0001,when);
  g.gain.linearRampToValueAtTime(Math.max(0.0002,vol),when+atk); /* なめらかな立ち上がり */
  g.gain.exponentialRampToValueAtTime(0.0001,when+envDur); /* プチッと切れない減衰 */
  f.connect(g);
  let out=g;
  if(pan&&actx.createStereoPanner){const p=actx.createStereoPanner();p.pan.value=pan;g.connect(p);out=p}
  out.connect(bus);
  const stopAt=when+envDur+0.1;
  let vib=null,vibGain=null;
  pr.oscs.forEach(function(o){
   const osc=actx.createOscillator();osc.type=o[0];osc.frequency.value=freq*(o[3]||1);osc.detune.value=o[1]||0;
   const og=actx.createGain();og.gain.value=o[2];
   osc.connect(og);og.connect(f);
   if(pr.vibrato){ /* ビブラート：5.2Hzで音程を少し揺らす */
    if(!vib){vib=actx.createOscillator();vib.frequency.value=5.2;vibGain=actx.createGain();vibGain.gain.setValueAtTime(0,when);vibGain.gain.linearRampToValueAtTime(7,when+0.18);vib.connect(vibGain);vib.start(when);vib.stop(stopAt)}
    vibGain.connect(osc.detune);
   }
   osc.start(when);osc.stop(stopAt);
  });
  bgmCounts.note++;
  return g;
 }catch(e){return null}
}
/* ---- 曲の使う音階（ピッチクラス集合）をメロディー・ベース・アルペジオから集める ---- */
function bgmScaleOf(tr){
 const s=new Set();
 [tr.melody,tr.bass,tr.arp].forEach(function(line){if(!line)return;line.forEach(function(n){if(n&&n[0])s.add(((n[0]%12)+12)%12)})});
 const arr=Array.from(s).sort(function(a,b){return a-b});
 return arr.length?arr:[0,2,4,5,7,9,11];
}
/* ---- 12の長調・短調のうち曲の音にいちばん合う調を選び、その7音階を返す ---- */
/* 使われていない音（例：ト長調のF#）も調の音階に入るので、ハモり・和音が半音ずれない */
function bgmKeyScale(pcs){
 let best=null,bestScore=-1e9;
 for(let tonic=0;tonic<12;tonic++){
  for(let minor=0;minor<2;minor++){
   const steps=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
   const scale=steps.map(function(s){return (tonic+s)%12});
   let score=0;
   pcs.forEach(function(pc){score+=scale.indexOf(pc)>=0?2:-3});
   if(pcs.indexOf(tonic)>=0)score+=1; /* 主音が使われていると加点 */
   if(pcs.indexOf((tonic+7)%12)>=0)score+=1; /* 属音が使われていると加点 */
   if(score>bestScore){bestScore=score;best=scale}
  }
 }
 return best;
}
/* ---- 音階の中で3度下の音を返す。長3度（4半音）・短3度（3半音）のうち音階にある方 ---- */
function bgmScaleBelow(m,scale){
 const inScale=function(pc){return scale.indexOf(((pc%12)+12)%12)>=0};
 if(inScale(m-4))return m-4;
 if(inScale(m-3))return m-3;
 return m-4;
}
/* ---- ベース音を根音とする3和音。3度は音階に合う長・短3度、5度は完全5度（なければ減・増5度） ---- */
function bgmScaleChord(root,scale){
 const inScale=function(pc){return scale.indexOf(((pc%12)+12)%12)>=0};
 const third=inScale(root+4)?root+4:(inScale(root+3)?root+3:root+4);
 let fifth=root+7;
 if(!inScale(root+7)){if(inScale(root+6))fifth=root+6;else if(inScale(root+8))fifth=root+8}
 return [root,third,fifth];
}
/* ---- 曲ごとの編成：メロディーの楽器・和音パッドの楽器・アルペジオの楽器・ドラム・合唱 ---- */
const BGM_ARRANGE={
 opening:{mel:"piano",pad:"strings",arp:"bell"},
 title:{mel:"piano",pad:"strings",arp:"bell"},
 daily:{mel:"flute",pad:"strings",arp:"synth"},
 daily_spring:{mel:"piano",pad:"strings",arp:"bell"},
 daily_summer:{mel:"synth",pad:"strings",arp:"synth",drums:"light"},
 daily_autumn:{mel:"flute",pad:"strings",arp:"synth"},
 daily_winter:{mel:"piano",pad:"strings",arp:"bell"},
 event:{mel:"synth",pad:"strings",arp:"synth",drums:"light"},
 choice:{mel:"synth",pad:"strings",arp:"synth"},
 date:{mel:"strings",pad:"strings",arp:"piano"},
 sad:{mel:"strings",pad:"strings",arp:"synth",choir:1},
 ending:{mel:"piano",pad:"strings",arp:"bell",choir:1},
 hokkori:{mel:"piano",pad:"strings",arp:"bell"},
 local:{mel:"flute",pad:"strings",arp:"synth"},
 kuhi:{mel:"flute",pad:"strings",arp:"synth",choir:1},
 story:{mel:"piano",pad:"strings",arp:"bell"},
 matsuri:{mel:"synth",pad:"strings",arp:"synth",drums:"matsuri"},
 sports:{mel:"synth",pad:"strings",arp:"synth",drums:"march"},
 culture:{mel:"piano",pad:"strings",arp:"bell",drums:"light"},
 sea:{mel:"flute",pad:"strings",arp:"synth"},
 snow:{mel:"bell",pad:"strings",arp:"bell"},
 sakura:{mel:"piano",pad:"strings",arp:"bell"},
 rain:{mel:"piano",pad:"strings",arp:"bell"},
 tanabata:{mel:"bell",pad:"strings",arp:"bell"},
 xmas:{mel:"bell",pad:"strings",arp:"bell"},
 illumination:{mel:"bell",pad:"strings",arp:"bell"},
 newyear:{mel:"flute",pad:"strings",arp:"bell"},
 valentine:{mel:"piano",pad:"strings",arp:"bell"},
 halloween:{mel:"synth",pad:"strings",arp:"synth"},
 trip:{mel:"piano",pad:"strings",arp:"bell",drums:"light"},
 concert:{mel:"piano",pad:"strings",arp:"bell"},
 exam:{mel:"synth",pad:"strings",arp:"synth"},
 birthday:{mel:"piano",pad:"strings",arp:"bell"},
 night:{mel:"flute",pad:"strings",arp:"synth"},
 pool:{mel:"synth",pad:"strings",arp:"synth",drums:"light"},
 summer:{mel:"piano",pad:"strings",arp:"bell",drums:"light"},
 rooftop:{mel:"piano",pad:"strings",arp:"bell"},
 sick:{mel:"strings",pad:"strings",arp:"synth",choir:1},
 phone:{mel:"synth",pad:"strings",arp:"synth"},
 memory:{mel:"piano",pad:"strings",arp:"bell",choir:1},
 _def:{mel:"piano",pad:"strings",arp:"bell"}
};
/* ---- ドラムのパターン（8ステップ＝1小節）。曲の雰囲気に合うものだけ使う ---- */
const BGM_DRUM_PATTERNS={
 light:{kick:[0,4],snare:[],hat:[0,1,2,3,4,5,6,7]},
 matsuri:{kick:[0,3,4,6],snare:[],hat:[0,2,4,6]},
 march:{kick:[0,4],snare:[2,6],hat:[0,1,2,3,4,5,6,7]}
};
function bgmDrumKick(when,vol){ /* キック：サイン波の音程を下げてドンと鳴らす */
 if(!actx||!bgmGraph)return;
 try{const o=actx.createOscillator(),g=actx.createGain();
  o.type="sine";o.frequency.setValueAtTime(150,when);o.frequency.exponentialRampToValueAtTime(46,when+0.12);
  g.gain.setValueAtTime(vol,when);g.gain.exponentialRampToValueAtTime(0.0001,when+0.16);
  o.connect(g);g.connect(bgmGraph.bassBus);o.start(when);o.stop(when+0.2);bgmCounts.drum++;
 }catch(e){}
}
function bgmDrumHat(when,vol){ /* ハイハット：高音だけ通したノイズの短い音 */
 if(!actx||!bgmGraph)return;
 try{const s=actx.createBufferSource();s.buffer=bgmGraph.noiseBuf;s.loop=true;
  const f=actx.createBiquadFilter();f.type="highpass";f.frequency.value=7500;
  const g=actx.createGain();g.gain.setValueAtTime(vol,when);g.gain.exponentialRampToValueAtTime(0.0001,when+0.05);
  s.connect(f);f.connect(g);g.connect(bgmGraph.arpBus);s.start(when);s.stop(when+0.08);bgmCounts.drum++;
 }catch(e){}
}
function bgmDrumSnare(when,vol){ /* スネア：ノイズ＋190Hzの音の短い音 */
 if(!actx||!bgmGraph)return;
 try{const s=actx.createBufferSource();s.buffer=bgmGraph.noiseBuf;s.loop=true;
  const f=actx.createBiquadFilter();f.type="bandpass";f.frequency.value=1800;f.Q.value=1;
  const g=actx.createGain();g.gain.setValueAtTime(vol,when);g.gain.exponentialRampToValueAtTime(0.0001,when+0.12);
  s.connect(f);f.connect(g);g.connect(bgmGraph.arpBus);s.start(when);s.stop(when+0.15);
  const o=actx.createOscillator(),g2=actx.createGain();o.type="triangle";o.frequency.value=190;
  g2.gain.setValueAtTime(vol*0.5,when);g2.gain.exponentialRampToValueAtTime(0.0001,when+0.1);
  o.connect(g2);g2.connect(bgmGraph.arpBus);o.start(when);o.stop(when+0.12);bgmCounts.drum++;
 }catch(e){}
}
/* ---- 合唱風パッド：フォルマント合成。母音のフォルマント表と声の作りは、フォルマント歌唱デモ「きらきら星」の FORMANTS・singNote を手本にしている ---- */
/* 母音の共鳴（F1・F2・F3）とその強さ。声帯音源はノコギリ波＋少しの矩形波。セリフの声ではなく、ハミング風・合唱風の背景音 */
const BGM_FORMANTS={
 a:{f:[800,1200,2800],g:[1.0,0.55,0.22]},
 i:{f:[300,2300,3000],g:[0.75,0.65,0.30]},
 u:{f:[350,900,2400],g:[0.85,0.45,0.18]},
 e:{f:[500,1900,2600],g:[0.90,0.60,0.26]},
 o:{f:[450,850,2600],g:[0.95,0.50,0.20]}
};
const BGM_CHOIR_VOWELS=["a","o","u","e","i"]; /* 和音が変わるたびに母音をゆっくり巡らせる */
function bgmChoirNote(freq,when,dur,vol,vowel){
 if(!actx||!bgmGraph)return null;
 try{
  const F=BGM_FORMANTS[vowel]||BGM_FORMANTS.a;
  /* 声帯音源：ノコギリ波（主）＋矩形波（少し）。音程は少し下から滑らせて入る */
  const o=actx.createOscillator();o.type="sawtooth";
  o.frequency.setValueAtTime(freq*0.985,when);
  o.frequency.exponentialRampToValueAtTime(freq,when+Math.min(0.09,dur*0.3));
  const o2=actx.createOscillator();o2.type="square";
  o2.frequency.setValueAtTime(freq*0.985,when);
  o2.frequency.exponentialRampToValueAtTime(freq,when+Math.min(0.09,dur*0.3));
  /* ビブラート：5.4Hz、音程の0.6%の深さでゆっくり入る */
  const vib=actx.createOscillator();vib.frequency.value=5.4;
  const vibGain=actx.createGain();
  vibGain.gain.setValueAtTime(0,when);
  vibGain.gain.linearRampToValueAtTime(freq*0.006,when+Math.min(0.35,dur*0.7));
  vib.connect(vibGain);vibGain.connect(o.frequency);vibGain.connect(o2.frequency);
  const srcGain=actx.createGain();srcGain.gain.value=0.5;
  const srcGain2=actx.createGain();srcGain2.gain.value=0.10;
  const lp=actx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=4200;lp.Q.value=0.4;
  o.connect(srcGain);o2.connect(srcGain2);
  srcGain.connect(lp);srcGain2.connect(lp);
  /* フォルマント（F1・F2・F3の並列バンドパス） */
  const g=actx.createGain();
  const rel=Math.min(0.14,dur*0.35);
  g.gain.setValueAtTime(0,when);
  g.gain.linearRampToValueAtTime(vol,when+0.05);
  g.gain.setValueAtTime(vol,Math.max(when+0.05,when+dur-rel));
  g.gain.linearRampToValueAtTime(0.0001,when+dur);
  for(let i=0;i<3;i++){
   const bp=actx.createBiquadFilter();bp.type="bandpass";
   bp.frequency.value=F.f[i];bp.Q.value=(i===0?7:9);
   const fg=actx.createGain();fg.gain.value=F.g[i]*1.6;
   lp.connect(bp);bp.connect(fg);fg.connect(g);
  }
  /* 息のノイズを薄く（F2の帯域） */
  const breath=actx.createBufferSource();breath.buffer=bgmGraph.noiseBuf;breath.loop=true;
  const bf=actx.createBiquadFilter();bf.type="bandpass";bf.frequency.value=F.f[1];bf.Q.value=1.5;
  const bg=actx.createGain();bg.gain.value=Math.max(0.0005,vol*0.02);
  breath.connect(bf);bf.connect(bg);bg.connect(g);
  g.connect(bgmGraph.padBus);
  const stopAt=when+dur+0.05;
  o.start(when);o2.start(when);vib.start(when);breath.start(when);
  o.stop(stopAt);o2.stop(stopAt);vib.stop(stopAt);breath.stop(stopAt);
  bgmCounts.choir++;
  return g;
 }catch(e){return null}
}
/* ---- 和音パッド：ベース音が変わるたびに3和音を鳴らす。前のパッドはふわっと消す ---- */
function bgmPadClear(){
 const nodes=bgmPadNodes;bgmPadNodes=[];bgmPadRoot=null;
 if(!actx)return;
 nodes.forEach(function(g){try{g.gain.setTargetAtTime(0.0001,actx.currentTime,0.12)}catch(e){}});
}
function bgmPadChord(tr,rootMidi,now,unit){
 bgmPadClear();
 const chord=bgmScaleChord(rootMidi,tr._scale||[0,2,4,5,7,9,11]);
 let steps=24;
 for(let i=1;i<=24;i++){const n=tr._bas[(bgmStep+i)%tr._bas.length];if(n&&n.m){steps=i;break}}
 const dur=Math.min(6,Math.max(1.2,steps*unit));
 const ar=BGM_ARRANGE[bgmName]||BGM_ARRANGE._def;
 const volF=Math.min(2,bgmVolume/0.5);
 chord.forEach(function(m,idx){
  const g=bgmVoice(bgmFreq(m),now,dur,ar.pad,0.012*volF,bgmGraph.padBus,idx===0?0:(idx===1?-0.25:0.25));
  if(g)bgmPadNodes.push(g);
  if(ar.choir){ /* 合唱風の背景：母音をあ・お・う・え・いとゆっくり巡らせる */
   const cg=bgmChoirNote(bgmFreq(m),now,dur,0.005*volF,BGM_CHOIR_VOWELS[bgmPadVowel++%BGM_CHOIR_VOWELS.length]);
   if(cg)bgmPadNodes.push(cg);
  }
 });
 bgmCounts.pad++;
}
/* ---- 環境音：場面に合わせた風・雨・波・鳥の声。BGMの邪魔にならない小さな音量で ---- */
const BGM_AMBIENCE={rain:"rain",sea:"waves",snow:"wind",sakura:"birds",daily_spring:"birds",local:"birds",kuhi:"birds",daily_summer:"birds",summer:"birds",daily_winter:"wind",night:"wind",rooftop:"wind"};
function bgmAmbLevel(){return Math.min(1.5,bgmVolume/0.5)} /* 音量つまみに連動 */
function bgmAmbienceSet(name){
 const type=(soundOn&&!bgmBlocked&&name)?(BGM_AMBIENCE[name]||""):"";
 if(type===bgmAmbType)return;
 bgmAmbienceStop();
 if(!type)return;
 try{
  if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();
  if(actx.state==="suspended")actx.resume();
  bgmEnsureGraph();if(!bgmGraph)return;
  const nodes={type:type};
  const base={rain:0.05,waves:0.045,wind:0.028,birds:0.02}[type]||0.03;
  bgmAmbBase=base;
  const src=actx.createBufferSource();src.buffer=bgmGraph.noiseBuf;src.loop=true;
  const g=actx.createGain();g.gain.value=base*bgmAmbLevel();
  nodes.gain=g;nodes.src=src;
  if(type==="rain"){const f=actx.createBiquadFilter();f.type="lowpass";f.frequency.value=1400;src.connect(f);f.connect(g)}
  else if(type==="waves"){ /* 波：低いノイズをゆっくりうねらせる */
   const f=actx.createBiquadFilter();f.type="lowpass";f.frequency.value=480;
   const lfo=actx.createOscillator();lfo.frequency.value=0.09;const lg=actx.createGain();lg.gain.value=base*0.55*bgmAmbLevel();lfo.connect(lg);lg.connect(g.gain);
   src.connect(f);f.connect(g);lfo.start();nodes.lfo=lfo;nodes.lfoGain=lg;
  }
  else if(type==="wind"){ /* 風：帯域ノイズをゆっくりうねらせる */
   const f=actx.createBiquadFilter();f.type="bandpass";f.frequency.value=380;f.Q.value=0.6;
   const lfo=actx.createOscillator();lfo.frequency.value=0.06;const lg=actx.createGain();lg.gain.value=base*0.5*bgmAmbLevel();lfo.connect(lg);lg.connect(g.gain);
   src.connect(f);f.connect(g);lfo.start();nodes.lfo=lfo;nodes.lfoGain=lg;
  }
  else if(type==="birds"){ /* 鳥の声＋軽い風 */
   const f=actx.createBiquadFilter();f.type="bandpass";f.frequency.value=500;f.Q.value=0.5;
   src.connect(f);f.connect(g);
   const tk=++bgmAmbToken;
   const chirp=function(){if(tk!==bgmAmbToken||bgmAmbType!=="birds")return;
    bgmBirdChirp();bgmAmbTimer=setTimeout(chirp,2200+Math.random()*3800)};
   bgmAmbTimer=setTimeout(chirp,600+Math.random()*1500);
  }
  g.connect(bgmGraph.ambBus);
  src.start();
  bgmAmbNodes=nodes;bgmAmbType=type;
 }catch(e){bgmAmbienceStop()}
}
function bgmBirdChirp(){ /* 鳥の声風：短いサイン音のさえずり（2〜4声） */
 if(!actx||!bgmGraph)return;
 try{const now=actx.currentTime+0.05,base=2800+Math.random()*1400,n=2+Math.floor(Math.random()*3);
  for(let i=0;i<n;i++){const t=now+i*0.09,f0=base*(1+(Math.random()-0.5)*0.25);
   const o=actx.createOscillator(),g=actx.createGain();o.type="sine";
   o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*1.25,t+0.07);
   g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.014*bgmAmbLevel(),t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+0.085);
   o.connect(g);g.connect(bgmGraph.ambBus);o.start(t);o.stop(t+0.1)}
 }catch(e){}
}
function bgmAmbienceStop(){
 bgmAmbToken++;
 if(bgmAmbTimer){clearTimeout(bgmAmbTimer);bgmAmbTimer=null}
 const n=bgmAmbNodes;bgmAmbNodes=null;bgmAmbType="";
 if(!n)return;
 try{if(n.src)n.src.stop()}catch(e){}
 try{if(n.lfo)n.lfo.stop()}catch(e){}
 try{if(n.gain)n.gain.disconnect()}catch(e){}
}
function bgmAmbienceUpdateVolume(){
 if(bgmAmbNodes&&bgmAmbNodes.gain&&actx){
  try{bgmAmbNodes.gain.gain.setTargetAtTime(bgmAmbBase*bgmAmbLevel(),actx.currentTime,0.2)}catch(e){}
  try{if(bgmAmbNodes.lfoGain)bgmAmbNodes.lfoGain.gain.setTargetAtTime(bgmAmbBase*0.55*bgmAmbLevel(),actx.currentTime,0.2)}catch(e){}
 }
}

const BGM_TRACKS={
 /* オープニング：ハ長調。ド→ミ→ソ→高いドへ跳び上がる印象的なフック、明るいアルペジオ伴奏 */
 opening:{step:195,wave:"triangle",vol:0.055,legato:0.9,bassWave:"triangle",bassVol:0.05,arpWave:"square",arpVol:0.016,
  melody:[[72,1],[76,1],[79,1],[84,2],[79,1],[81,1],[79,1],[76,1],[77,1],[81,1],[84,2],[81,1],[79,1],[76,1],[77,1],[81,1],[79,1],[76,1],[74,1],[76,1],[79,1],[81,1],[84,2],[81,1],[79,1],[76,2],[74,1],[71,1]],
  bass:[[48,2],[55,2],[53,2],[55,2],[48,2],[55,2],[53,2],[50,2],[53,2],[55,2],[48,2],[55,2],[53,2],[55,2],[48,2],[43,2]],
  arp:[[72,1],[67,1],[64,1],[67,1],[72,1],[69,1],[65,1],[69,1],[72,1],[67,1],[64,1],[67,1],[71,1],[67,1],[62,1],[67,1],[72,1],[67,1],[64,1],[67,1],[72,1],[69,1],[65,1],[69,1],[72,1],[67,1],[64,1],[67,1],[71,1],[67,1],[62,1],[67,1]]},
 /* タイトル：ヘ長調。ファから始まる叙情的な下行旋律、ハープのような分散和音 */
 title:{step:265,wave:"triangle",vol:0.05,legato:0.93,bassWave:"sine",bassVol:0.045,arpWave:"sine",arpVol:0.02,
  melody:[[77,2],[81,1],[79,1],[77,2],[76,1],[74,1],[72,2],[74,1],[76,1],[77,4],[79,2],[81,1],[79,1],[77,2],[74,1],[76,1],[74,2],[76,1],[72,1],[77,4]],
  bass:[[41,4],[46,4],[38,4],[36,4],[41,4],[46,4],[36,4],[41,4]],
  arp:[[65,1],[69,1],[72,1],[77,1],[72,1],[69,1],[65,1],[69,1],[70,1],[74,1],[77,1],[82,1],[77,1],[74,1],[70,1],[74,1],[62,1],[65,1],[69,1],[74,1],[69,1],[65,1],[62,1],[65,1],[60,1],[64,1],[67,1],[72,1],[67,1],[64,1],[60,1],[64,1]]},
 /* 通常：ト長調。低い音域をゆったり歩く穏やかな旋律、休符多め、柔らかい分散和音 */
 daily:{step:300,wave:"sine",vol:0.045,legato:0.94,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.018,
  melody:[[74,2],[71,1],[67,1],[69,2],[0,2],[71,2],[74,1],[76,1],[74,2],[71,2],[72,2],[71,1],[69,1],[67,2],[0,2],[69,2],[71,1],[69,1],[67,4]],
  bass:[[43,4],[48,4],[40,4],[50,4],[43,4],[48,4],[50,4],[43,4]],
  arp:[[55,2],[59,2],[62,2],[59,2],[55,2],[60,2],[64,2],[60,2],[52,2],[55,2],[59,2],[55,2],[57,2],[62,2],[66,2],[62,2]]},
 /* イベント：ニ長調。跳ねるシンコペーションとオクターブを跳ぶベースのにぎやかな曲 */
 event:{step:225,wave:"square",vol:0.028,legato:0.85,bassWave:"triangle",bassVol:0.05,arpWave:"square",arpVol:0.013,
  melody:[[69,1],[74,1],[78,1],[81,2],[79,1],[78,1],[76,1],[74,1],[0,1],[76,1],[78,1],[74,2],[0,2],[69,1],[74,1],[78,1],[81,2],[83,1],[81,1],[79,1],[78,1],[76,1],[74,1],[73,1],[74,4]],
  bass:[[50,1],[57,1],[50,1],[57,1],[50,1],[57,1],[50,1],[57,1],[43,1],[50,1],[43,1],[50,1],[43,1],[50,1],[43,1],[50,1],[45,1],[52,1],[45,1],[52,1],[45,1],[52,1],[45,1],[52,1],[50,1],[57,1],[50,1],[57,1],[50,1],[57,1],[50,1],[57,1]],
  arp:[[0,1],[69,1],[0,1],[66,1]]},
 /* 選択肢：イ短調。休符を挟んだ短い音のモチーフが繰り返す、考え中・ドキドキの曲 */
 choice:{step:250,wave:"sine",vol:0.05,legato:0.7,bassWave:"sine",bassVol:0.05,
  melody:[[76,1],[0,1],[72,1],[0,1],[71,1],[0,1],[72,1],[0,1],[74,1],[0,1],[72,1],[0,1],[71,1],[0,3],[76,1],[0,1],[79,1],[0,1],[76,1],[0,1],[72,1],[0,1],[71,2],[0,2],[69,4]],
  bass:[[45,1],[0,7],[41,1],[0,7],[43,1],[0,7],[40,1],[0,7]]},
 /* デート：3拍子のワルツ。高いドまで伸びてため息のように下りる甘い旋律、1・2・3のワルツ伴奏 */
 date:{step:330,wave:"sine",vol:0.05,legato:0.97,bassWave:"triangle",bassVol:0.04,
  melody:[[76,2],[79,1],[84,3],[81,2],[79,1],[76,3],[77,2],[81,1],[79,2],[76,1],[74,2],[71,1],[72,3]],
  bass:[[48,1],[55,1],[52,1],[48,1],[55,1],[52,1],[41,1],[48,1],[53,1],[45,1],[52,1],[48,1],[41,1],[48,1],[53,1],[48,1],[55,1],[52,1],[43,1],[50,1],[47,1],[48,1],[55,1],[52,1]]},
 /* 悲しい場面：イ短調（和声的短音階）。下行する旋律と長い休止、高音の残響だけが静かに残る */
 sad:{step:430,wave:"sine",vol:0.042,legato:0.95,bassWave:"sine",bassVol:0.04,arpWave:"sine",arpVol:0.014,
  melody:[[76,2],[72,1],[71,1],[69,4],[0,2],[71,2],[72,1],[71,1],[69,2],[68,2],[69,1],[71,1],[72,4],[71,2],[68,2],[69,4]],
  bass:[[45,8],[41,8],[45,8],[40,8]],
  arp:[[0,6],[81,2],[0,6],[79,2],[0,6],[76,2],[0,6],[79,2]]},
 /* エンディング：ニ長調。大きな跳躍とロングトーンで山場を作る感動的な旋律、広がるアルペジオ */
 ending:{step:295,wave:"triangle",vol:0.052,legato:0.94,bassWave:"sine",bassVol:0.046,arpWave:"triangle",arpVol:0.02,
  melody:[[78,2],[81,2],[86,3],[85,1],[83,2],[81,2],[79,2],[78,2],[76,2],[78,2],[81,2],[83,2],[86,4],[83,1],[81,1],[78,2]],
  bass:[[50,4],[47,4],[43,4],[45,4],[50,4],[47,4],[43,4],[45,4]],
  arp:[[62,2],[66,2],[69,2],[74,2],[59,2],[62,2],[66,2],[71,2],[59,2],[62,2],[67,2],[71,2],[61,2],[64,2],[69,2],[73,2]]},
 /* ほっこり：ハ長調。ゆったり歩く温かい旋律（v2で実曲化） */
 hokkori:{step:340,wave:"sine",vol:0.046,legato:0.95,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.016,
  melody:[[72,2],[76,2],[79,2],[76,2],[81,2],[79,2],[76,4],[74,2],[72,2],[74,2],[76,2],[74,2],[72,6]],
  bass:[[48,4],[43,4],[41,4],[43,4],[48,4],[43,4],[41,4],[48,4]],
  arp:[[64,2],[67,2],[71,2],[67,2],[65,2],[69,2],[72,2],[69,2]]},
 /* 黒羽の出来事：ト長調。町を歩くような軽い足取り */
 local:{step:260,wave:"triangle",vol:0.048,legato:0.9,bassWave:"sine",bassVol:0.044,arpWave:"triangle",arpVol:0.015,
  melody:[[67,2],[71,2],[74,2],[71,2],[76,2],[74,2],[71,2],[69,2],[67,2],[69,2],[71,2],[69,2],[67,4],[0,2]],
  bass:[[43,2],[50,2],[43,2],[50,2],[48,2],[55,2],[50,2],[43,2]],
  arp:[[59,1],[62,1],[59,1],[62,1],[60,1],[64,1],[60,1],[64,1]]},
 /* 句碑めぐり：イ短調系の静かな旋律。余白多め */
 kuhi:{step:400,wave:"sine",vol:0.044,legato:0.96,bassWave:"sine",bassVol:0.04,arpWave:"sine",arpVol:0.013,
  melody:[[69,3],[72,1],[74,2],[76,2],[74,4],[72,2],[69,2],[67,2],[69,6],[0,2],[74,2],[76,2],[79,2],[76,2],[74,2],[72,2],[69,6]],
  bass:[[45,6],[41,6],[43,6],[45,6]],
  arp:[[0,4],[76,2],[0,4],[79,2],[0,4],[76,2],[0,4],[74,2]]},
 /* 個別ストーリー：ニ長調。少し切ない上行旋律 */
 story:{step:300,wave:"triangle",vol:0.05,legato:0.94,bassWave:"sine",bassVol:0.044,arpWave:"triangle",arpVol:0.017,
  melody:[[74,2],[78,2],[81,2],[78,2],[79,2],[78,2],[76,2],[74,2],[73,2],[74,2],[76,2],[78,2],[81,4],[79,2],[78,6]],
  bass:[[50,4],[47,4],[43,4],[45,4],[50,4],[47,4],[43,4],[45,4]],
  arp:[[66,2],[69,2],[74,2],[69,2],[62,2],[66,2],[69,2],[66,2]]},
 /* 夏祭り：ニ長調。太鼓の脈打ちベースと跳ねる旋律 */
 matsuri:{step:170,wave:"square",vol:0.026,legato:0.85,bassWave:"triangle",bassVol:0.055,arpWave:"square",arpVol:0.012,
  melody:[[74,1],[74,1],[77,1],[81,1],[79,1],[77,1],[74,1],[73,1],[74,1],[74,1],[77,1],[81,1],[84,2],[81,1],[79,1],[77,1],[76,1],[77,1],[79,1],[81,1],[79,1],[77,1],[76,1],[74,1],[73,2],[74,2]],
  bass:[[50,1],[0,1],[50,1],[0,1],[50,1],[0,1],[50,1],[0,1],[45,1],[0,1],[45,1],[0,1],[47,1],[0,1],[47,1],[0,1]],
  arp:[[69,1],[74,1],[69,1],[74,1]]},
 /* スポーツ行事：ハ長調の行進曲。元気な同音連打 */
 sports:{step:180,wave:"square",vol:0.026,legato:0.88,bassWave:"triangle",bassVol:0.05,arpWave:"square",arpVol:0.012,
  melody:[[72,1],[72,1],[72,1],[76,2],[79,2],[76,1],[79,1],[84,2],[79,1],[76,1],[74,1],[76,1],[74,1],[72,2],[0,1],[74,1],[76,1],[79,1],[76,1],[74,1],[72,1],[74,1],[71,1],[72,4]],
  bass:[[48,1],[55,1],[48,1],[55,1],[41,1],[48,1],[43,1],[50,1],[48,1],[55,1],[48,1],[55,1],[43,1],[50,1],[43,1],[48,1]],
  arp:[[64,1],[67,1],[64,1],[67,1]]},
 /* 文化祭：ヘ長調。明るく弾むポップな旋律 */
 culture:{step:230,wave:"triangle",vol:0.048,legato:0.9,bassWave:"triangle",bassVol:0.044,arpWave:"square",arpVol:0.013,
  melody:[[77,1],[81,1],[84,1],[81,1],[79,1],[77,1],[76,1],[77,1],[79,1],[81,1],[79,1],[77,1],[76,1],[74,1],[72,1],[74,1],[77,4]],
  bass:[[41,2],[48,2],[46,2],[53,2],[38,2],[46,2],[48,2],[41,2]],
  arp:[[65,1],[69,1],[65,1],[69,1],[67,1],[70,1],[67,1],[70,1]]},
 /* 海・夏：ハ長調。風のようなアルペジオと伸びやかな旋律 */
 sea:{step:280,wave:"sine",vol:0.047,legato:0.95,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.018,
  melody:[[76,2],[79,2],[84,2],[79,2],[81,2],[79,2],[76,2],[74,2],[72,2],[74,2],[76,2],[79,2],[76,6]],
  bass:[[48,4],[55,4],[53,4],[55,4]],
  arp:[[72,1],[76,1],[79,1],[84,1],[79,1],[76,1],[72,1],[76,1],[74,1],[77,1],[81,1],[86,1],[81,1],[77,1],[74,1],[77,1]]},
 /* 雪・冬：ホ短調。まばらな高音が雪のように降る */
 snow:{step:380,wave:"sine",vol:0.044,legato:0.96,bassWave:"sine",bassVol:0.04,arpWave:"sine",arpVol:0.013,
  melody:[[83,2],[79,2],[76,4],[0,2],[81,2],[79,2],[76,2],[74,2],[71,2],[74,2],[76,6],[0,2]],
  bass:[[40,6],[43,6],[40,6],[47,6]],
  arp:[[0,3],[88,1],[0,3],[86,1],[0,3],[83,1],[0,3],[81,1]]},
 /* 通常・春：ハ長調。桜の季節の明るい通常曲 */
 daily_spring:{step:280,wave:"triangle",vol:0.048,legato:0.93,bassWave:"sine",bassVol:0.044,arpWave:"sine",arpVol:0.017,
  melody:[[76,2],[74,1],[72,1],[74,2],[0,2],[76,2],[79,1],[81,1],[79,2],[76,2],[77,2],[76,1],[74,1],[72,2],[0,2],[74,2],[76,1],[74,1],[72,4]],
  bass:[[48,4],[55,4],[53,4],[55,4],[48,4],[55,4],[53,4],[48,4]],
  arp:[[67,2],[72,2],[76,2],[72,2],[65,2],[69,2],[74,2],[69,2]]},
 /* 通常・夏：ヘ長調。蝉しぐれのような細かいアルペジオ */
 daily_summer:{step:265,wave:"triangle",vol:0.048,legato:0.92,bassWave:"sine",bassVol:0.044,arpWave:"triangle",arpVol:0.016,
  melody:[[77,2],[76,1],[74,1],[76,2],[0,2],[77,2],[81,1],[84,1],[81,2],[77,2],[79,2],[77,1],[76,1],[74,2],[0,2],[76,2],[77,1],[76,1],[74,4]],
  bass:[[41,4],[48,4],[46,4],[48,4],[41,4],[48,4],[46,4],[41,4]],
  arp:[[69,1],[72,1],[77,1],[72,1],[70,1],[74,1],[79,1],[74,1]]},
 /* 通常・秋：イ短調。少し物思う通常曲 */
 daily_autumn:{step:320,wave:"sine",vol:0.046,legato:0.94,bassWave:"sine",bassVol:0.043,arpWave:"sine",arpVol:0.016,
  melody:[[76,2],[74,1],[72,1],[71,2],[0,2],[72,2],[76,1],[79,1],[76,2],[74,2],[72,2],[71,1],[69,1],[68,2],[0,2],[69,2],[71,1],[69,1],[69,4]],
  bass:[[45,4],[41,4],[43,4],[40,4],[45,4],[41,4],[43,4],[45,4]],
  arp:[[64,2],[69,2],[72,2],[69,2],[62,2],[65,2],[69,2],[65,2]]},
 /* 通常・冬：ハ長調。静かで澄んだ通常曲 */
 daily_winter:{step:350,wave:"sine",vol:0.045,legato:0.95,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.015,
  melody:[[79,2],[76,1],[74,1],[72,2],[0,2],[74,2],[76,1],[79,1],[81,2],[79,2],[76,2],[74,1],[72,1],[71,2],[0,2],[72,4]],
  bass:[[48,4],[43,4],[41,4],[43,4]],
  arp:[[0,2],[84,2],[0,2],[83,2],[0,2],[81,2],[0,2],[79,2]]},
 /* 桜：ハ長調。花びらのように舞う旋律 */
 sakura:{step:300,wave:"triangle",vol:0.048,legato:0.94,bassWave:"sine",bassVol:0.043,arpWave:"sine",arpVol:0.017,
  melody:[[84,2],[81,1],[79,1],[76,2],[79,2],[81,2],[84,2],[86,1],[84,1],[81,2],[79,2],[76,2],[77,2],[79,4]],
  bass:[[48,4],[55,4],[53,4],[55,4]],
  arp:[[72,1],[76,1],[79,1],[76,1],[74,1],[77,1],[81,1],[77,1]]},
 /* 梅雨・雨：ト短調寄り。雨だれのようなアルペジオ */
 rain:{step:360,wave:"sine",vol:0.045,legato:0.94,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.015,
  melody:[[74,2],[70,1],[67,1],[70,2],[0,2],[72,2],[74,1],[70,1],[67,2],[65,2],[67,2],[70,2],[74,4]],
  bass:[[43,4],[46,4],[41,4],[43,4]],
  arp:[[0,1],[79,1],[0,1],[77,1],[0,1],[74,1],[0,1],[77,1]]},
 /* 七夕：ニ長調。星空に願いをかける旋律 */
 tanabata:{step:300,wave:"sine",vol:0.047,legato:0.95,bassWave:"sine",bassVol:0.043,arpWave:"sine",arpVol:0.016,
  melody:[[78,2],[81,2],[85,2],[81,2],[83,2],[81,2],[78,2],[76,2],[78,2],[81,2],[83,2],[85,4],[83,2],[81,6]],
  bass:[[50,4],[47,4],[43,4],[45,4]],
  arp:[[0,2],[90,2],[0,2],[88,2],[0,2],[85,2],[0,2],[88,2]]},
 /* クリスマス：ヘ長調。ベルのアルペジオと祝祭の旋律 */
 xmas:{step:240,wave:"triangle",vol:0.05,legato:0.92,bassWave:"triangle",bassVol:0.045,arpWave:"sine",arpVol:0.02,
  melody:[[77,1],[77,1],[77,2],[0,1],[77,1],[77,1],[77,2],[0,1],[77,1],[81,1],[74,1],[76,1],[77,6],[0,1],[79,1],[79,1],[78,1],[77,1],[76,1],[76,1],[76,1],[81,1],[79,1],[78,1],[74,1],[76,1],[77,2]],
  bass:[[41,2],[48,2],[46,2],[53,2],[41,2],[48,2],[36,2],[41,2]],
  arp:[[84,1],[81,1],[84,1],[81,1],[86,1],[84,1],[81,1],[84,1]]},
 /* イルミネーション：ハ長調。瞬く光のような高音 */
 illumination:{step:330,wave:"sine",vol:0.046,legato:0.95,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.018,
  melody:[[84,2],[79,2],[76,2],[79,2],[81,2],[79,2],[76,4],[83,2],[79,2],[76,2],[74,2],[76,2],[72,4]],
  bass:[[48,4],[43,4],[41,4],[48,4]],
  arp:[[0,1],[88,1],[0,1],[86,1],[0,1],[84,1],[0,1],[86,1],[0,1],[88,1],[0,1],[84,1],[0,1],[83,1],[0,1],[81,1]]},
 /* 初詣・正月：イ長調寄りの和風旋律 */
 newyear:{step:300,wave:"triangle",vol:0.048,legato:0.92,bassWave:"sine",bassVol:0.043,arpWave:"triangle",arpVol:0.015,
  melody:[[69,2],[73,2],[76,2],[78,2],[81,2],[78,2],[76,2],[73,2],[74,2],[76,2],[73,2],[69,2],[68,2],[69,4]],
  bass:[[45,4],[49,4],[42,4],[45,4]],
  arp:[[64,1],[69,1],[73,1],[69,1],[66,1],[69,1],[73,1],[69,1]]},
 /* バレンタイン：ハ長調。甘く弾む旋律 */
 valentine:{step:270,wave:"sine",vol:0.048,legato:0.93,bassWave:"triangle",bassVol:0.043,arpWave:"sine",arpVol:0.017,
  melody:[[76,1],[79,1],[81,2],[79,1],[76,1],[74,1],[76,1],[79,1],[84,2],[81,1],[79,1],[81,1],[79,1],[76,1],[74,1],[72,1],[74,1],[76,4]],
  bass:[[48,2],[55,2],[53,2],[55,2],[41,2],[48,2],[43,2],[48,2]],
  arp:[[72,1],[76,1],[79,1],[76,1],[74,1],[77,1],[81,1],[77,1]]},
 /* ハロウィン：ハ短調。おどけた不気味さ */
 halloween:{step:240,wave:"square",vol:0.024,legato:0.85,bassWave:"triangle",bassVol:0.05,arpWave:"sine",arpVol:0.014,
  melody:[[72,1],[0,1],[75,1],[0,1],[74,1],[0,1],[75,1],[0,1],[72,1],[0,1],[68,1],[0,1],[71,1],[0,1],[72,4],[0,2],[70,1],[0,1],[67,1],[0,1],[72,4]],
  bass:[[36,2],[39,2],[36,2],[41,2],[36,2],[39,2],[43,2],[36,2]],
  arp:[[0,2],[79,1],[0,3],[77,1],[0,3]]},
 /* 修学旅行：ト長調。旅のわくわく */
 trip:{step:250,wave:"triangle",vol:0.049,legato:0.9,bassWave:"sine",bassVol:0.044,arpWave:"triangle",arpVol:0.015,
  melody:[[67,1],[71,1],[74,1],[79,2],[76,1],[74,1],[71,1],[74,1],[76,2],[0,1],[67,1],[71,1],[74,1],[79,2],[81,1],[79,1],[76,1],[74,1],[71,1],[69,1],[67,4]],
  bass:[[43,2],[50,2],[48,2],[55,2],[43,2],[50,2],[50,2],[43,2]],
  arp:[[62,1],[67,1],[62,1],[67,1],[64,1],[69,1],[64,1],[69,1]]},
 /* コンサート：ヘ長調。ステージの華やかさ */
 concert:{step:260,wave:"triangle",vol:0.049,legato:0.92,bassWave:"sine",bassVol:0.044,arpWave:"triangle",arpVol:0.016,
  melody:[[81,2],[79,1],[77,1],[76,2],[77,1],[79,1],[81,2],[84,1],[81,1],[79,2],[77,1],[76,1],[74,2],[76,1],[77,1],[79,4]],
  bass:[[41,4],[46,4],[38,4],[41,4]],
  arp:[[69,2],[72,2],[77,2],[72,2],[67,2],[70,2],[74,2],[70,2]]},
 /* テスト・受験：イ短調。時計の針のような緊張感 */
 exam:{step:280,wave:"sine",vol:0.046,legato:0.8,bassWave:"sine",bassVol:0.044,
  melody:[[69,1],[0,1],[69,1],[0,1],[72,1],[0,1],[69,1],[0,1],[68,1],[0,1],[68,1],[0,1],[71,1],[0,1],[68,1],[0,1],[69,1],[0,1],[69,1],[0,1],[72,1],[0,1],[74,1],[0,1],[76,4]],
  bass:[[45,2],[0,2],[41,2],[0,2],[43,2],[0,2],[40,2],[0,2]]},
 /* 誕生日：ハ長調。祝いの明るい旋律 */
 birthday:{step:220,wave:"triangle",vol:0.05,legato:0.9,bassWave:"triangle",bassVol:0.045,arpWave:"square",arpVol:0.013,
  melody:[[72,1],[72,1],[74,1],[72,1],[77,1],[76,3],[72,1],[72,1],[74,1],[72,1],[79,1],[77,3],[74,1],[76,1],[79,1],[81,1],[79,1],[77,1],[76,1],[74,1],[77,1],[76,1],[72,3]],
  bass:[[48,2],[55,2],[41,2],[48,2],[48,2],[55,2],[53,2],[48,2]],
  arp:[[67,1],[72,1],[67,1],[72,1],[69,1],[74,1],[69,1],[74,1]]},
 /* 夜：イ短調。夜空と電話の静けさ */
 night:{step:340,wave:"sine",vol:0.046,legato:0.95,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.015,
  melody:[[81,2],[79,1],[76,1],[79,2],[0,2],[76,2],[74,1],[76,1],[79,2],[81,2],[79,2],[76,2],[74,2],[69,4]],
  bass:[[45,4],[41,4],[43,4],[45,4]],
  arp:[[0,2],[88,2],[0,2],[84,2],[0,2],[81,2],[0,2],[79,2]]},
 /* プール：ハ長調。水しぶきのような軽快さ */
 pool:{step:210,wave:"square",vol:0.024,legato:0.87,bassWave:"triangle",bassVol:0.048,arpWave:"square",arpVol:0.012,
  melody:[[72,1],[76,1],[79,1],[76,1],[81,1],[79,1],[76,1],[74,1],[72,1],[76,1],[79,1],[81,1],[84,1],[81,1],[79,1],[76,1],[74,1],[76,1],[74,1],[72,2]],
  bass:[[48,1],[55,1],[53,1],[55,1],[48,1],[55,1],[43,1],[48,1]],
  arp:[[79,1],[84,1],[79,1],[84,1]]},
 /* 夏休み：ヘ長調。夏の午後の明るさ */
 summer:{step:240,wave:"triangle",vol:0.049,legato:0.91,bassWave:"sine",bassVol:0.044,arpWave:"triangle",arpVol:0.015,
  melody:[[81,1],[84,1],[81,1],[79,1],[77,1],[79,1],[81,2],[0,1],[77,1],[79,1],[81,1],[84,1],[86,1],[84,1],[81,1],[79,1],[77,1],[76,1],[77,4]],
  bass:[[41,2],[48,2],[46,2],[53,2],[41,2],[48,2],[48,2],[41,2]],
  arp:[[72,1],[77,1],[72,1],[77,1],[74,1],[79,1],[74,1],[79,1]]},
 /* 屋上：ト長調。夕日の屋上の切なさ */
 rooftop:{step:310,wave:"triangle",vol:0.048,legato:0.94,bassWave:"sine",bassVol:0.043,arpWave:"sine",arpVol:0.016,
  melody:[[79,2],[83,2],[86,2],[83,2],[81,2],[79,2],[78,2],[76,2],[74,2],[76,2],[79,2],[81,2],[79,6]],
  bass:[[43,4],[48,4],[40,4],[43,4]],
  arp:[[67,2],[71,2],[74,2],[71,2],[64,2],[67,2],[71,2],[67,2]]},
 /* 看病：ハ長調。静かに寄り添う旋律 */
 sick:{step:360,wave:"sine",vol:0.045,legato:0.95,bassWave:"sine",bassVol:0.042,arpWave:"sine",arpVol:0.014,
  melody:[[76,2],[72,2],[74,2],[72,2],[71,2],[72,2],[74,4],[0,2],[76,2],[79,2],[76,2],[74,2],[72,6]],
  bass:[[48,4],[41,4],[43,4],[48,4]],
  arp:[[0,4],[79,2],[0,4],[76,2]]},
 /* 電話・メール：ハ長調。呼び出し音のような軽いモチーフ */
 phone:{step:260,wave:"sine",vol:0.047,legato:0.9,bassWave:"sine",bassVol:0.043,
  melody:[[84,1],[0,1],[84,1],[0,3],[79,1],[81,1],[79,1],[76,1],[74,1],[76,1],[79,2],[0,2],[84,1],[0,1],[84,1],[0,3],[86,1],[84,1],[81,1],[79,1],[76,4]],
  bass:[[48,2],[55,2],[53,2],[55,2],[48,2],[55,2],[43,2],[48,2]]},
 /* 回想：ヘ長調。アルバムを開く懐かしさ */
 memory:{step:320,wave:"sine",vol:0.047,legato:0.95,bassWave:"sine",bassVol:0.043,arpWave:"sine",arpVol:0.016,
  melody:[[81,2],[79,1],[77,1],[79,2],[81,2],[84,2],[81,1],[79,1],[77,2],[76,1],[74,1],[76,2],[77,4],[0,2]],
  bass:[[41,4],[46,4],[38,4],[41,4]],
  arp:[[72,2],[77,2],[81,2],[77,2],[70,2],[74,2],[77,2],[74,2]]}
};
function bgmExpand(line){const out=[];if(!line)return out;for(let i=0;i<line.length;i++){out.push({m:line[i][0],l:line[i][1]});for(let j=1;j<line[i][1];j++)out.push(null)}return out}
Object.keys(BGM_TRACKS).forEach(function(k){const tr=BGM_TRACKS[k];tr._mel=bgmExpand(tr.melody);tr._bas=bgmExpand(tr.bass);tr._arp=bgmExpand(tr.arp);tr._scale=bgmKeyScale(bgmScaleOf(tr))}); /* 3.25: ハモり・和音用に曲の調（7音階）を自動判定する */
function bgmForNovel(tag){const t=tag||"";if(t.indexOf("ほっこり")>=0)return "hokkori";if(t.indexOf("句碑")>=0)return "kuhi";if(t.indexOf("黒羽の出来事")>=0)return "local";if(t.indexOf("の物語")>=0)return "story";if(t.indexOf("プロローグ")>=0)return "opening";if(t.indexOf("寝込")>=0||t.indexOf("見舞い")>=0||t.indexOf("ケンカ")>=0||t.indexOf("病気")>=0||t.indexOf("断念")>=0||t.indexOf("別れ")>=0)return "sad";if(t.indexOf("卒業")>=0||t.indexOf("告白")>=0)return "ending";if(t.indexOf("屋上")>=0&&t.indexOf("告白")<0)return "rooftop";if(t.indexOf("看病")>=0)return "sick";if(t.indexOf("電話")>=0||t.indexOf("メール")>=0)return "phone";if(t.indexOf("デート")>=0||t.indexOf("お部屋")>=0)return "date";if(t.indexOf("やきもち")>=0||t.indexOf("誤解")>=0||t.indexOf("ライバル")>=0||t.indexOf("秘密")>=0)return "choice";if(t.indexOf("夏祭り")>=0||t.indexOf("花火")>=0)return "matsuri";if(t.indexOf("体育祭")>=0||t.indexOf("球技")>=0||t.indexOf("マラソン")>=0)return "sports";if(t.indexOf("文化祭")>=0)return "culture";if(t.indexOf("スキー")>=0||t.indexOf("雪の日")>=0)return "snow";if(t.indexOf("海の一日")>=0)return "sea";if(t.indexOf("水泳")>=0||t.indexOf("プール")>=0)return "pool";if(t.indexOf("クリスマス")>=0)return "xmas";if(t.indexOf("イルミネーション")>=0)return "illumination";if(t.indexOf("初詣")>=0||t.indexOf("合格お守り")>=0)return "newyear";if(t.indexOf("バレンタイン")>=0||t.indexOf("ホワイトデー")>=0||t.indexOf("チョコ")>=0)return "valentine";if(t.indexOf("ハロウィン")>=0)return "halloween";if(t.indexOf("七夕")>=0)return "tanabata";if(t.indexOf("修学旅行")>=0)return "trip";if(t.indexOf("コンサート")>=0)return "concert";if(t.indexOf("期末")>=0||t.indexOf("テスト")>=0||t.indexOf("勉強会")>=0)return "exam";if(t.indexOf("誕生日")>=0)return "birthday";if(t.indexOf("プラネタリウム")>=0||t.indexOf("天文館")>=0||t.indexOf("水族館")>=0||t.indexOf("夜の電話")>=0)return "night";if(t.indexOf("夏休み")>=0)return "summer";if(t.indexOf("桜の下")>=0)return "sakura";if(t.indexOf("梅雨")>=0)return "rain";return "event"}
let bgmName=null,bgmStep=0,bgmTimer=null;
let bgmVolume=0.5;try{const __v=lsGet("sakura-memorial-vol-v1");if(typeof __v==="number"&&__v>=0&&__v<=1)bgmVolume=__v}catch(e){}
/* ==== BGMのタブ間調整：鳴らすのは常に1タブだけ。隠れたタブ・後から開いたタブは自動で止まる ==== */
let bgmBlocked=false;
const BGM_OWNER_KEY="sakura-memorial-bgm-owner";
const TAB_ID=Math.random().toString(36).slice(2)+Date.now().toString(36);
function bgmHardPause(){if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}bgmAmbienceStop();if(typeof adminStopMp3==="function")adminStopMp3()}
function bgmResume(){if(!soundOn||!bgmName||document.hidden)return;if(typeof mp3FilePlaying!=="undefined"&&mp3FilePlaying)return;const cur=bgmName;bgmName=null;setBGM(cur)}
function bgmOwnerRead(){try{return JSON.parse(localStorage.getItem(BGM_OWNER_KEY)||"null")}catch(e){return null}}
function bgmOwnerTick(){
 const o=bgmOwnerRead(),now=Date.now(),mine=!!o&&o.id===TAB_ID,stale=!o||(now-(o.t||0)>2500);
 if(document.hidden){if(mine){try{localStorage.removeItem(BGM_OWNER_KEY)}catch(e){}}if(!bgmBlocked){bgmBlocked=true;bgmHardPause()}return}
 if(mine||stale){try{localStorage.setItem(BGM_OWNER_KEY,JSON.stringify({id:TAB_ID,t:now}))}catch(e){}if(bgmBlocked){bgmBlocked=false;bgmResume()}}
 else if(!bgmBlocked){bgmBlocked=true;bgmHardPause();toast("🎵 BGMは別のタブで再生中のため、このタブでは停止しています")}
}
setInterval(bgmOwnerTick,1000);
document.addEventListener("visibilitychange",bgmOwnerTick);
window.addEventListener("beforeunload",()=>{const o=bgmOwnerRead();if(o&&o.id===TAB_ID){try{localStorage.removeItem(BGM_OWNER_KEY)}catch(e){}}});
function bgmNote(freq,when,dur,type,vol){
 /* 旧来の1音関数（互換用）。波形名から楽器プリセットへ読み替える */
 bgmEnsureGraph();
 const preset=(type==="square")?"synth":(type==="triangle")?"piano":"flute";
 if(bgmGraph)return bgmVoice(freq,when,dur,preset,vol*Math.min(2,bgmVolume/0.5),bgmGraph.melBus,0);
 if(!actx)return;
 try{const o=actx.createOscillator(),g=actx.createGain();
  o.type=type||"sine";o.frequency.value=freq;
  g.gain.setValueAtTime(0.0001,when);
  g.gain.exponentialRampToValueAtTime(vol*(bgmVolume/0.5),when+0.03);
  g.gain.exponentialRampToValueAtTime(0.0001,when+dur);
  o.connect(g);g.connect(actx.destination);o.start(when);o.stop(when+dur+0.05);
 }catch(e){}
}
function bgmTick(){
 if(!soundOn||!bgmName||!actx)return;
 if(typeof mp3FilePlaying!=="undefined"&&mp3FilePlaying)return; /* 場面固定MP3の再生中はシンセを鳴らさない（2.53 重なり対策） */
 if(bgmAudio&&bgmAudio.dataset&&bgmAudio.dataset.track)return; /* MP3再生中はシンセを鳴らさない */
 if(typeof adminBgmUrl==="function"&&adminBgmUrl(bgmName))return;
 const tr=BGM_TRACKS[bgmName];if(!tr)return;
 bgmEnsureGraph();if(!bgmGraph)return; /* 通り道が作れない時は鳴らさない（無音で進む） */
 const now=actx.currentTime+0.06, unit=tr.step/1000;
 const ar=BGM_ARRANGE[bgmName]||BGM_ARRANGE._def;
 const volF=Math.min(2,bgmVolume/0.5);
 const mel=tr._mel[bgmStep%tr._mel.length];
 if(mel&&mel.m){ /* メロディー＋音階から導いたハモり声（右寄り・小さめ） */
  const f=bgmFreq(mel.m),dur=unit*mel.l*(tr.legato||0.92);
  bgmVoice(f,now,dur,ar.mel,tr.vol*volF,bgmGraph.melBus,0);
  const hm=bgmScaleBelow(mel.m,tr._scale||[0,2,4,5,7,9,11]);
  bgmVoice(bgmFreq(hm),now,dur,ar.mel,tr.vol*0.30*volF,bgmGraph.melBus,0.15);
  bgmCounts.harmony++;
 }
 const bas=tr._bas[bgmStep%tr._bas.length];
 if(bas&&bas.m){
  bgmVoice(bgmFreq(bas.m),now,unit*bas.l*0.95,"bass",(tr.bassVol||0.045)*volF,bgmGraph.bassBus,0);
  if(bgmPadRoot!==bas.m){bgmPadRoot=bas.m;bgmPadChord(tr,bas.m,now,unit)} /* ベースが変わったら和音パッドも変える */
 }
 if(tr._arp.length){const a=tr._arp[bgmStep%tr._arp.length];if(a&&a.m)bgmVoice(bgmFreq(a.m),now,unit*a.l*0.9,ar.arp,(tr.arpVol||0.02)*volF,bgmGraph.arpBus,-0.2)}
 const dp=ar.drums?BGM_DRUM_PATTERNS[ar.drums]:null; /* 曲に合う時だけドラム */
 if(dp){const st=bgmStep%8;
  if(dp.kick.indexOf(st)>=0)bgmDrumKick(now,0.05*volF);
  if(dp.snare.indexOf(st)>=0)bgmDrumSnare(now,0.035*volF);
  if(dp.hat.indexOf(st)>=0)bgmDrumHat(now,0.012*volF);
 }
 bgmStep++;
 bgmTimer=setTimeout(bgmTick,tr.step);
}
function setBGM(name){
 slotToken++;
 if(name==="daily"&&typeof S!=="undefined"&&S){const __m=((3+Math.floor(((S.turn-1)%48)/4))%12)+1;name=(__m>=3&&__m<=5)?"daily_spring":(__m>=6&&__m<=8)?"daily_summer":(__m>=9&&__m<=11)?"daily_autumn":"daily_winter"}
 if(bgmName===name)return;
 bgmName=name;bgmStep=0;
 if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}
 bgmPadClear(); /* 前の曲の和音パッドを消す */
 if(!soundOn||!name){bgmAmbienceStop();return}
 if(bgmBlocked){bgmAmbienceStop();return}
 markBgmHeard(name);
 bgmAmbienceSet(name); /* 場面に合う環境音（雨・波・風・鳥の声）を始める */
 if(name.indexOf("daily_")===0&&typeof S!=="undefined"&&S&&typeof ADMIN!=="undefined"&&ADMIN.bgmMode!=="light"){const __slot=seasonSlotFile(name);if(__slot&&!bgmFailedUrls.has(__slot)){trySeasonSlot(__slot,name);return}} /* 2.57: コマンド画面は年×季節の専用曲スロットを最優先 */
 if(adminBgmUrl(name)){adminPlayMp3(name);return}
 adminStopMp3();bgmAudio.dataset.track="";mp3FilePlaying="";
 try{
  actx=actx||new (window.AudioContext||window.webkitAudioContext)();
  if(actx.state==="suspended")actx.resume();
  bgmEnsureGraph();bgmEnsureMp3Graph(); /* 3.25: シンセもMP3も新しい音の通り道に通す */
  bgmTimer=setTimeout(bgmTick,60);
 }catch(e){}
}
document.addEventListener("pointerdown",function(){
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume();
 if(!soundOn)return;
 /* v2 fix: MP3再生中にタップしても合成BGMを重ねない */
 if(openingActive)return; /* オープニング中はMP3再生中 */
 if(bgmAudio&&bgmAudio.dataset&&bgmAudio.dataset.track)return; /* MP3再生中 */
 if(bgmName&&adminBgmUrl(bgmName))return; /* MP3指定のある曲はシンセを起動しない */
 var ld=$("screen-loading");if(ld&&!ld.classList.contains("hidden"))return; /* ローディング/選択画面のタップはボタン側の処理に任せる */
 if(bgmName&&!bgmTimer&&!bgmBlocked)bgmTimer=setTimeout(bgmTick,60);
 if(!bgmName)setBGM("title");}catch(e){}
});
function bgmForScreen(id){
 if(id==="screen-loading"||id==="screen-opening")return;
 if(id==="screen-pilgrim"){playMp3File("bgm/song04.mp3","title");bgmName=null;return}
 if(id!=="screen-novel")setBGM(id==="screen-game"?"daily":id==="screen-ending"?"ending":id==="screen-album"?"memory":"title");
}
/* 3.25 検証用フック（ゲームの動作には影響しない。ヘッドレスでの確認用） */
window.__sakumemoBgm={
 version:"3.25",
 tracks:function(){return Object.keys(BGM_TRACKS)},
 state:function(){return {name:bgmName,step:bgmStep,hasCtx:!!actx,ctxState:actx?actx.state:"none",graph:!!bgmGraph,reverb:!!(bgmGraph&&bgmGraph.verb),mp3Routed:!!bgmMp3Src,ambience:bgmAmbType,counts:{note:bgmCounts.note,harmony:bgmCounts.harmony,pad:bgmCounts.pad,choir:bgmCounts.choir,drum:bgmCounts.drum}}},
 play:function(n){setBGM(n)},
 playFile:function(u,f){return playMp3File(u,f)},
 stop:function(){bgmStopAll()},
 volume:function(v){setBgmVolume(v)}
};
function show(id){const __pg=$("page-no-badge");if(__pg&&id!=="screen-game"&&id!=="screen-novel")__pg.classList.add("hidden");const __rs=$("btn-resume");if(__rs)__rs.classList.toggle("hidden",!(id==="screen-title"&&S));["screen-loading","screen-opening","screen-title","screen-novel","screen-name","screen-game","screen-ending","screen-album","screen-pilgrim"].forEach(s=>$(s).classList.toggle("hidden",s!==id));window.scrollTo({top:0});bgmForScreen(id)}
/* petals */
(function(){const w=$("petals");for(let i=0;i<14;i++){const p=document.createElement("div");p.className="petal";const s=rnd(9,17);p.style.width=s+"px";p.style.height=s+"px";p.style.left=(Math.random()*100)+"%";p.style.animationDuration=(9+Math.random()*10)+"s";p.style.animationDelay=(-Math.random()*14)+"s";w.appendChild(p)}})();

function defaultState(last,first,nick,birth,goal,lastYomi,firstYomi,nickYomi){
return {last,first,nick,birth,goal,turn:1,
lastYomi:lastYomi||(last==="黒羽"?"くろは":last),firstYomi:firstYomi||(first==="白夜"?"びゃくや":first),nickYomi:nickYomi||nick,
stats:{tairyoku:70,gakuryoku:32,undou:32,miryoku:32,kihin:28,geijutsu:32,kansei:35,shakou:30,moral:40,stress:12},
skills:{reigi:22,bungaku:20,ongaku:18,ryouri:15,souji:20,kidate:30},
aff:{sakura:18,akari:5,yuki:5,rin:5},met:{sakura:true,akari:false,yuki:false,rin:false},
hurt:{sakura:0,akari:0,yuki:0,rin:0},story:{sakura:0,akari:0,yuki:0,rin:0},
rel:{sakura:{trust:25,close:20,jealous:0},akari:{trust:10,close:5,jealous:0},yuki:{trust:10,close:5,jealous:0},rin:{trust:10,close:5,jealous:0}},
money:3000,flags:{},history:{sakura:[],akari:[],yuki:[],rin:[]},ach:[],notices:[],sick:false,
prevAff:{sakura:18,akari:5,yuki:5,rin:5},profStage:{sakura:1,akari:0,yuki:0,rin:0},addrStage:{sakura:0,akari:0,yuki:0,rin:0},clears:0,
picCursor:{},lastStageImg:"",localSeen:[],spots:{},kuhi:[],
lastMeet:{sakura:1,akari:0,yuki:0,rin:0},dates:0,logs:[],memories:["mem_start"],ended:false,endingId:null,
birthBonus:((birth==="6月"||birth==="7月"||birth==="8月")?"undou":(birth==="9月"||birth==="10月"||birth==="11月")?"gakuryoku":(birth==="12月"||birth==="1月"||birth==="2月")?"geijutsu":"miryoku"),
nurse:{stage:0,visits:0,aff:0,saw:0,solo:0,soloImgs:[]}};
}
const TOTAL_TURNS=144; /* 高校3年間＝48週×3 */
function gradeOf(turn){return Math.min(3,1+Math.floor((turn-1)/48))}
function turnInYear(turn){return ((turn-1)%48)+1}
function isHolidayTurn(turn){const d=dateLabel(turn);const g=gradeOf(turn);
 if(d.month===8)return true;                       /* 夏休み（8月いっぱい） */
 if(d.month===7&&d.week===4)return true;           /* 夏休み入り */
 if(d.month===12&&d.week===4)return true;          /* 冬休み入り */
 if(d.month===1&&d.week<=2)return true;            /* 冬休み */
 if(d.month===3&&d.week>=3&&g<3)return true;       /* 春休み（進級前） */
 return false}
function dateLabel(turn){
const idx=turn-1, within=idx%48, grade=gradeOf(turn);
const month=((3+Math.floor(within/4))%12)+1, week=(within%4)+1;
const season=month>=3&&month<=5?"🌸 春":month>=6&&month<=8?"🌻 夏":month>=9&&month<=11?"🍂 秋":"❄️ 冬";
return {month,week,season,grade,text:grade+"年 "+month+"月 第"+week+"週"};
}
function unlockMem(id){if(S&&!S.memories.includes(id))S.memories.push(id);if(!albumUnlocked.has(id)){albumUnlocked.add(id);persistAlbum();const m=ALL_MEMORIES.find(x=>x.id===id);if(m)toast("📖 思い出「"+m.title+"」をアルバムに追加！")}}
function addLog(t){S.logs.unshift(dateLabel(S.turn).text+"："+t);S.logs=S.logs.slice(0,30)}
function affState(v){return v>=80?"大好き":v>=60?"ときめき":v>=40?"気になる":v>=20?"仲良し":"友達"}
/* 傷心度：他の子と仲良くしたり放置すると上がる。会うと下がる */
function addHurt(hid,d){if(!S.hurt)S.hurt={sakura:0,akari:0,yuki:0,rin:0};S.hurt[hid]=clamp((S.hurt[hid]||0)+d)}
function rippleHurt(exceptId,d){HEROINES.forEach(h=>{if(h.id!==exceptId&&S.met[h.id]&&S.aff[h.id]>=35)addHurt(h.id,d)});if(typeof rippleJealous==="function")rippleJealous(exceptId,Math.max(2,Math.round(d/2)))}
function hearts(v){const n=Math.round(v/20);return "♥".repeat(n)+"♡".repeat(5-n)}
function fullStatsHTML(){
 if(!S.skills)S.skills={reigi:22,bungaku:20,ongaku:18,ryouri:15,souji:20,kidate:30};
 return "<b>◆ 基本パラメータ</b>"+STAT_DEFS.map(s=>'<div class="kv"><span>'+s.name+'</span><span>'+(S.stats[s.key]||0)+"</span></div>").join("")+
 "<b>◆ 系統別評価</b>"+evalsOf(S.stats,S.skills).map(e=>'<div class="kv"><span>'+e.name+'</span><span>'+e.v+"（ランク "+rankOf(e.v)+"）</span></div>").join("")+
 "<b>◆ 細かなスキル</b>"+SKILL_DEFS.map(s=>'<div class="kv"><span>'+s.name+'</span><span>'+(S.skills[s.key]||0)+"</span></div>").join("");
}
function migrateState(st){
 const d=defaultState(st.last||"黒羽",st.first||"白夜",st.nick||"グレイ","4月","love");
 if(!st.stats||typeof st.stats!=="object")st.stats=d.stats;
 if(!st.aff||typeof st.aff!=="object")st.aff=d.aff;
 if(typeof st.lastYomi!=="string"||!st.lastYomi)st.lastYomi=d.lastYomi;
 if(typeof st.firstYomi!=="string"||!st.firstYomi)st.firstYomi=d.firstYomi;
 if(typeof st.nickYomi!=="string"||!st.nickYomi)st.nickYomi=d.nickYomi;
 ["tairyoku","gakuryoku","undou","miryoku","kihin","geijutsu","kansei","shakou","moral","stress"].forEach(k=>{if(typeof st.stats[k]!=="number")st.stats[k]=d.stats[k]});
 if(!st.skills)st.skills=d.skills;else SKILL_DEFS.forEach(sk=>{if(typeof st.skills[sk.key]!=="number")st.skills[sk.key]=d.skills[sk.key]});
 if(!st.picCursor||typeof st.picCursor!=="object")st.picCursor={};
 if(typeof st.lastStageImg!=="string")st.lastStageImg="";
 if(!st.hurt||typeof st.hurt!=="object")st.hurt={sakura:0,akari:0,yuki:0,rin:0};
 if(!st.story||typeof st.story!=="object")st.story={sakura:0,akari:0,yuki:0,rin:0};
 HEROINES.forEach(h=>{if(typeof st.hurt[h.id]!=="number")st.hurt[h.id]=0;if(typeof st.story[h.id]!=="number")st.story[h.id]=0});
 if(!st.rel||typeof st.rel!=="object")st.rel=d.rel;else HEROINES.forEach(h=>{if(!st.rel[h.id])st.rel[h.id]={trust:10,close:5,jealous:0};["trust","close","jealous"].forEach(k=>{if(typeof st.rel[h.id][k]!=="number")st.rel[h.id][k]=0})});
 if(typeof st.money!=="number")st.money=d.money;
 if(!st.flags||typeof st.flags!=="object")st.flags={};
 if(typeof st.flags.weekEvTurn!=="number")st.flags.weekEvTurn=-1; /* 2.89: 週内イベント重複防止の記録 */
 if(!Array.isArray(st.flags.weekEvIds))st.flags.weekEvIds=[];
 if(!st.flags.schedDone||typeof st.flags.schedDone!=="object")st.flags.schedDone={}; /* 2.91: 年次イベントの発生済み記録（学年-季節ターン） */
 if(typeof st.flags.bigEvTurn!=="number")st.flags.bigEvTurn=-1; /* 2.92: 大イベントは週に1つまで */
 if(!Array.isArray(st.flags.hokSeen))st.flags.hokSeen=[]; /* 2.92: ほっこりの既出管理 */
 if(!st.flags.secLast||typeof st.flags.secLast!=="object")st.flags.secLast={}; /* 2.92: レアの再発生間隔 */
 if(typeof st.flags.fireworksYear!=="number")st.flags.fireworksYear=(st.flags.fireworksDone?gradeOf(st.turn):-1); /* 2.91: 花火大会は年に1回。旧セーブで見た年はその学年を済み扱い */
 if(!st.history||typeof st.history!=="object")st.history=d.history;else HEROINES.forEach(h=>{if(!Array.isArray(st.history[h.id]))st.history[h.id]=[]});
 if(!Array.isArray(st.ach))st.ach=[];
 if(!Array.isArray(st.notices))st.notices=[];
 if(typeof st.sick!=="boolean")st.sick=false;
 if(!st.prevAff||typeof st.prevAff!=="object")st.prevAff={};HEROINES.forEach(h=>{if(typeof st.prevAff[h.id]!=="number")st.prevAff[h.id]=st.aff[h.id]||0});
 if(!st.profStage||typeof st.profStage!=="object")st.profStage={};HEROINES.forEach(h=>{if(typeof st.profStage[h.id]!=="number")st.profStage[h.id]=0});
 if(typeof st.clears!=="number")st.clears=0;
 if(!Array.isArray(st.localSeen))st.localSeen=[];
 if(!st.spots||typeof st.spots!=="object")st.spots={};
 if(!Array.isArray(st.kuhi))st.kuhi=[];
 if(typeof st.nick!=="string"||!st.nick)st.nick=d.nick;
 if(!st.addrStage||typeof st.addrStage!=="object")st.addrStage={};HEROINES.forEach(h=>{if(typeof st.addrStage[h.id]!=="number")st.addrStage[h.id]=addrStageOf(st.aff&&typeof st.aff[h.id]==="number"?st.aff[h.id]:0)});
 if(!st.nurse||typeof st.nurse!=="object")st.nurse={stage:0,visits:0,aff:0,saw:0,solo:0,soloImgs:[]};
 if(typeof st.turn!=="number"||!isFinite(st.turn))st.turn=d.turn;
 if(!st.met||typeof st.met!=="object")st.met=d.met;
 if(!st.lastMeet||typeof st.lastMeet!=="object")st.lastMeet=d.lastMeet;
 HEROINES.forEach(h=>{if(typeof st.aff[h.id]!=="number"||!isFinite(st.aff[h.id]))st.aff[h.id]=d.aff[h.id]||0;if(typeof st.met[h.id]!=="boolean")st.met[h.id]=!!d.met[h.id];if(typeof st.lastMeet[h.id]!=="number"||!isFinite(st.lastMeet[h.id]))st.lastMeet[h.id]=d.lastMeet[h.id]||0});
 if(!Array.isArray(st.logs))st.logs=[];
 if(!Array.isArray(st.memories))st.memories=[];
 if(typeof st.dates!=="number"||!isFinite(st.dates))st.dates=0;
 return st;
}

/* ================= NOVEL ENGINE ================= */
let novelQueue=[],novelIdx=0,novelDone=null,typeTimer=null,typeState=null;
let translateMode=false;
function typeText(el,text){clearInterval(typeTimer);typeState=null;if(translateMode){el.textContent=text;el.classList.remove("typing-cursor");return}el.textContent="";el.classList.add("typing-cursor");let i=0;typeState={el:el,text:text};typeTimer=setInterval(()=>{i++;el.textContent=text.slice(0,i);if(i>=text.length){clearInterval(typeTimer);typeState=null;el.classList.remove("typing-cursor")}},18)}
function typeComplete(){if(!typeState)return false;clearInterval(typeTimer);typeState.el.textContent=typeState.text;typeState.el.classList.remove("typing-cursor");typeState=null;return true}
/* 2.45：オープニングのスライドショー画像（op01〜op10）を本編の対応シーンでも使う。
   対象シーン列の1枚目に差し込む（op01はプロローグで使用済み、op03は那珂川イベントに直接指定、op10は卒業＝エンディング全般）。 */
const OP_STORY_IMG={"ST-SAKURA-1":"assets/op02.webp","EV-25":"assets/op05.webp","EV-35":"assets/op09.webp","EV-18":"assets/op07.webp","LC-yana":"assets/op06.webp","LC-ungan_kouyou":"assets/op08.webp","HK-hok_library":"assets/op04.webp"};
function opImgFor(no){
 if(typeof S!=="undefined"&&S&&S.ended)return "assets/op10.webp";
 return (no&&OP_STORY_IMG[no])||null;
}
function applyOpImg(scs,no){
 const img=opImgFor(no);
 if(!img||!scs||!scs.length)return scs;
 return scs.map((c,i)=>i===0?Object.assign({},c,{img:img}):c);
}

/* 3.01: 2人並び表示。scene.duo に相手ヒロインIDを指定すると左右に並ぶ */
/* 3.05: 複数人表示でも、話しているヒロインが分かるようにする。
   私服画像ごとに口の位置を持ち、読み上げ中はその子だけ口パクする。
   他の子は少し暗くし、話し手は明るくする（画像は揺らさない）。 */
const CASUAL_MOUTH={
 sakura:{spring:[52,33,11],summer:[51,34,11],autumn:[52,29,10],winter:[53,36,11]},
 akari:{spring:[50,37,15],summer:[52,36,14],autumn:[52,34,13],winter:[52,36,13]},
 yuki:{spring:[51,38,10],summer:[50,38,10],autumn:[53,32,9],winter:[51,40,10]},
 rin:{spring:[51,38,11],summer:[51,39,11],autumn:[51,36,10],winter:[50,40,11]}
};
let duoState=null,duoLipTimer=null;
function duoPanels(prefix){
 return [$(prefix+"-img"),$(prefix+"-img2"),$(prefix+"-img3"),$(prefix+"-img4")];
}
function duoMouthEls(prefix){
 const main=$(prefix+"-img");if(!main||!main.parentElement)return[];
 const wrap=main.parentElement;
 let els=Array.prototype.slice.call(wrap.querySelectorAll(".duo-mouth"));
 while(els.length<4){
  const im=document.createElement("img");
  im.className="duo-mouth";im.alt="";im.src="tuber-sakura/mouth-open.webp";
  wrap.appendChild(im);els.push(im);
 }
 return els;
}
function duoLayoutMouths(){
 if(!duoState)return;
 const panels=duoPanels(duoState.prefix),mouths=duoMouthEls(duoState.prefix);
 panels.forEach(function(el,i){
  const m=mouths[i];if(!el||!m)return;
  const info=duoState.panels[i];
  if(!info||i>=duoState.ids.length){m.style.opacity=0;return}
  const season=(info.variant||"").replace("casual-","");
  const pos=CASUAL_MOUTH[info.id]&&CASUAL_MOUTH[info.id][season];
  if(!pos){m.style.opacity=0;return}
  const pw=el.clientWidth,ph=el.clientHeight;
  if(!pw||!ph){m.style.opacity=0;return}
  if(!el.naturalWidth&&!el.dataset.duoLoadWait){
   el.dataset.duoLoadWait="1";
   el.addEventListener("load",function(){delete el.dataset.duoLoadWait;duoLayoutMouths()},{once:true});
  }
  const nw=el.naturalWidth||100,nh=el.naturalHeight||100;
  const scale=Math.max(pw/nw,ph/nh),dispW=nw*scale,dispH=nh*scale;
  const offX=(pw-dispW)/2;
  const mw=dispW*pos[2]/100,mh=mw*104/231;
  m.style.width=mw+"px";
  m.style.left=(el.offsetLeft+offX+dispW*pos[0]/100-mw/2)+"px";
  m.style.top=(el.offsetTop+dispH*pos[1]/100-mh*0.34)+"px";
  if(duoState.speaker!==info.id)m.style.opacity=0;
 });
}
if(typeof window!=="undefined"&&window.addEventListener)window.addEventListener("resize",duoLayoutMouths);
/* 3.22: ハイブリッド表示（複数人）。読み終わったら全員を表情画像に切り替える。
   口パク中は元の画像、読み終わったら3.20と同じ表情画像になる */
function duoSwitchToExpAfterSpeech(){
 if(!duoState||!duoState.sc||!duoState.ids||!duoState.ids.length)return;
 if(!duoState.speaker||!speakHero)return; /* 口パクしていない場面は最初から表情画像 */
 const sc=duoState.sc;
 if(!isUniformVariant(sc.variant)||!isUniformVariant(sc.duoVariant))return;
 if(duoState.panels.every(function(p){return p.expKey}))return; /* すでに全員が表情画像 */
 const ids=duoState.ids,speaker=duoState.speaker;
 const keys=ids.map(function(id){
  if(id===speaker){
   let tx="";
   try{
    const segs=(typeof speechSegments==="function")?speechSegments(sc,hero(sc.hero)):[];
    tx=segs.filter(function(x){return x.kind==="hero"&&x.hero&&x.hero.id===id}).map(function(x){return x.text}).join("");
   }catch(e){}
   return expKeyFor({variant:sc.variant,text:tx||sc.text||"",expr22:sc.expr22});
  }
  const mine=duoQuoteFor(sc,id);
  return mine?expKeyFor({variant:sc.variant,text:mine}):"smile";
 });
 const panels=duoPanels(duoState.prefix);
 ids.forEach(function(id,i){
  if(panels[i])panels[i].src=expImg(id,keys[i]);
  duoState.panels[i].expKey=keys[i];
  try{unlockMem("exp-"+id+"-"+keys[i])}catch(e){}
 });
}
/* 3.27: 複数人シーンは全員口パク無し。部分口パクは不安定で、ヒロインの
   切替わりで画像の表示サイズと口パクの位置がズレるバグが出た（バグ報告№1：
   ゆきの元の画像だけ 1:2 で、枠が 2/3 のまま残ると横に引き伸ばされる）。
   代わりに全員を表情画像で表示する（applyDuo の duoExp）。口パクの
   タイマーはもう作らない。呼び出し口（tuberTalkStart）はそのまま残す */
function duoTalkStart(){return}
function duoTalkStop(){
 if(duoLipTimer){clearInterval(duoLipTimer);duoLipTimer=null}
 if(!duoState)return;
 duoMouthEls(duoState.prefix).forEach(function(m){if(m)m.style.opacity=0});
 duoPanels(duoState.prefix).forEach(function(el){if(el)el.classList.remove("duo-talking")});
}
function applyDuo(prefix,sc){
 const main=$(prefix+"-img");
 const extras=[$(prefix+"-img2"),$(prefix+"-img3"),$(prefix+"-img4")];
 if(!main||!extras[0])return;
 const ids=sc&&Array.isArray(sc.group)&&sc.group.length>=2?sc.group.slice(0,4):(sc&&sc.duo?[sc.hero,sc.duo]:null);
 if(ids){
  const n=ids.length,w=100/n;
  const variants=ids.map(function(id,i){
   return pickVariant(id,i===0?(sc.variant||"date"):(sc.duoVariant||"date"));
  });
  main.classList.add("duo-left");main.style.width=w+"%";
  extras.forEach((el,i)=>{
   if(!el)return;
   if(i<n-1){
    el.src=heroImgBy(hero(ids[i+1]),variants[i+1]);
    el.style.width=w+"%";el.style.left=(w*(i+1))+"%";el.style.right="auto";
    el.classList.remove("hidden");
   }else{el.classList.add("hidden");el.removeAttribute("src")}
  });
  tuberHide(prefix);
  let speaker=null;
  try{
   const segs=(typeof speechSegments==="function")?speechSegments(sc,hero(sc.hero)):[];
   const seg=segs.find(function(x){return x.kind==="hero"&&x.hero});
   if(seg)speaker=seg.hero.id;
  }catch(e){}
  if(!speaker&&typeof heroineByWho==="function"){
   const byWho=heroineByWho(sc.who);if(byWho)speaker=byWho.id;
  }
  if(ids.indexOf(speaker)<0)speaker=null;
  /* 3.20: 制服の場面だけ全員を表情画像にする。私服デートなどの場面は
     従来の服装画像のまま（メンバーの服装がバラバラにならないようにする）
     3.21: 口パクシーン（話し手のセリフを読み上げる場面）は元の画像だけを使う
     3.27: 複数人シーンは全員口パク無し（部分口パクは不安定なため）。
     読み上げ中も最初から全員が表情画像になる。3.21のゲートは外す */
  const duoExp=isUniformVariant(sc.variant)&&isUniformVariant(sc.duoVariant);
  const duoExpKeys=duoExp?ids.map(function(id){
   if(id===speaker){
    let tx="";
    try{
     const segs=(typeof speechSegments==="function")?speechSegments(sc,hero(sc.hero)):[];
     tx=segs.filter(function(x){return x.kind==="hero"&&x.hero&&x.hero.id===id}).map(function(x){return x.text}).join("");
    }catch(e){}
    return expKeyFor({variant:sc.variant,text:tx||sc.text||"",expr22:sc.expr22});
   }
   const mine=duoQuoteFor(sc,id);
   return mine?expKeyFor({variant:sc.variant,text:mine}):"smile";
  }):null;
  if(duoExp){
   main.src=expImg(ids[0],duoExpKeys[0]);
   extras.forEach(function(el,i){if(el&&i<n-1)el.src=expImg(ids[i+1],duoExpKeys[i+1])});
   ids.forEach(function(id,i){try{unlockMem("exp-"+id+"-"+duoExpKeys[i])}catch(e){}});
  }
  duoState={prefix:prefix,ids:ids,speaker:speaker,sc:sc, /* 3.22: 読み終わった後の表情切替で場面を使う */
   panels:ids.map(function(id,i){return{id:id,variant:variants[i],expKey:duoExp?duoExpKeys[i]:null}})};
  duoPanels(prefix).forEach(function(el,i){
   if(!el)return;
   el.classList.toggle("duo-speaking",!!speaker&&ids[i]===speaker);
   el.classList.toggle("duo-dim",!!speaker&&i<n&&ids[i]!==speaker);
   el.classList.remove("duo-talking");
  });
  duoMouthEls(prefix).forEach(function(m){if(m)m.style.opacity=0});
  duoLayoutMouths();
  const chip=$(prefix+"-img-chip");
  if(chip){chip.textContent="📷 "+ids.map(id=>hero(id).short).join("＆");chip.classList.remove("hidden")}
 }else{
  duoTalkStop();duoState=null;
  main.classList.remove("duo-left","duo-speaking","duo-dim","duo-talking");main.style.width="";
  extras.forEach(el=>{if(el){el.classList.add("hidden");el.classList.remove("duo-speaking","duo-dim","duo-talking");el.removeAttribute("src");el.style.width="";el.style.left="";el.style.right=""}});
  duoMouthEls(prefix).forEach(function(m){if(m)m.style.opacity=0});
 }
}
function dateEncounterScenes(h,p,dv){dv=dv||"date";
 const others=HEROINES.filter(x=>x.id!==h.id&&S.met[x.id]);
 if(!others.length)return [];
 const hot=others.some(x=>(S.aff[x.id]||0)>=60);
 if(Math.random()>=(hot?0.3:0.2))return [];
 /* 好感度が高い子ほど鉢合わせやすい */
 let pool=[];others.forEach(x=>{const w=1+Math.floor((S.aff[x.id]||0)/20);for(let i=0;i<w;i++)pool.push(x)});
 const o=pool[Math.floor(Math.random()*pool.length)];
 const rival=(S.aff[o.id]||0)>=60;
 const awkward=(S.aff[o.id]||0)>=80;
 const greet={
  sakura:"あれ、"+pCall("sakura")+"？…あ、デート中だったんだ。ごめんね、邪魔しちゃって",
  akari:"おっ、"+pCall("akari")+"じゃん！…あー、デート中か。いいねいいね、青春だね！",
  yuki:"…あ、"+pCall("yuki")+"さん。…お二人で、お出かけですか。…お邪魔しました",
  rin:"あら、"+pCall("rin")+"。…ふふ、デート中ね。楽しそうで何よりだわ"};
 const greetRival={
  sakura:"…"+pCall("sakura")+"、今日は"+h.short+"ちゃんと一緒なんだね。…うん、楽しそうでよかった。…本当だよ？",
  akari:"…へえ、"+h.short+"とデートか。…ふーん。…ま、負けないけどね！",
  yuki:"…"+h.short+"さんと、ですか。…そうですか。…いえ、なんでもありません。…楽しんできてください",
  rin:"…あら、"+h.short+"と二人きりね。…ふふ、いいわ。今日のところは譲ってあげる"};
 const greetAwkward={
  sakura:"…"+pCall("sakura")+"。…そっか、"+h.short+"ちゃんとデートなんだ。…ううん、いいの。私が勝手に期待してただけ。…じゃあね",
  akari:"…"+pCall("akari")+"。…なんだ、"+h.short+"と一緒か。…はは、気まずいね。…私、帰る。練習あるし",
  yuki:"…"+pCall("yuki")+"さん。…"+h.short+"さんと、ですか。…すみません、私、もう行きます。…本の返却が、あるので",
  rin:"…"+pCall("rin")+"。…"+h.short+"と二人きり、ね。…ふふ、気まずいわね。…私のことは気にしないで。楽しんで"};
 const react={
  sakura:"…あ、あはは。偶然だね。…ねえ、"+pCall("sakura")+"、どうする？",
  akari:"お、おう！偶然だね！…で、どうする？三人で回る？それとも…",
  yuki:"…偶然ですね。…あの、どうしましょう",
  rin:"…あら、偶然ね。…さて、どうする？あなたが決めてちょうだい"};
 const closing={hero:h.id,who:h.name,variant:"shy",text:""};
 const closingTexts=[
  {sakura:"…えへへ、ありがと。今日は私だけの"+pCall("sakura")+"だね",akari:"…おっ、いいね！じゃあ今日は私を独占していいよ！",yuki:"…ありがとうございます。…二人だけの時間、大事にします",rin:"…ふふ、正解よ。今日は私だけを見ていてちょうだい"},
  {sakura:"…うん、三人も楽しいけど…。次は二人だけがいいな",akari:"三人も悪くないけどさ…。次は二人で、ね？約束！",yuki:"…楽しかったです。…でも次は、二人だけがいいです",rin:"…三人も悪くなかったわ。でも次は、二人きりにしましょう"},
  {sakura:"…もう、ごまかした。…でも、今日が楽しければ許してあげる",akari:"ごまかしたね！…ま、今日は許す。次はちゃんと選んでよね",yuki:"…ごまかしましたね。…でも、今日は楽しかったので、許します",rin:"…ごまかすなんて、ずるいわ。…でも今日は、許してあげる"}];
 return [
  {hero:h.id,duo:o.id,who:"　",variant:dv,duoVariant:dv,enter:()=>{unlockMem("mem_duo_date");if(awkward){addRel(o.id,{jealous:12});addHurt(o.id,8)}else if(rival){addRel(o.id,{jealous:6});addHurt(o.id,3)}},text:p.name+"を歩いていると、向こうから"+o.name+"がやって来た。目が合って、"+o.short+"の足が止まる。"},
  {hero:h.id,duo:o.id,who:o.name,variant:dv,duoVariant:dv,text:awkward?greetAwkward[o.id]:rival?greetRival[o.id]:greet[o.id]},
  {hero:h.id,duo:o.id,who:h.name,variant:dv,duoVariant:dv,text:react[h.id]},
  {hero:h.id,duo:o.id,who:"　",variant:dv,duoVariant:dv,text:awkward?"空気が凍るような、凄く気まずい沈黙。"+o.short+"の笑顔が、少しだけ引きつっている。どうする？":"少しだけ気まずい沈黙。どうする？",choices:[
   {label:"「今日は二人で楽しもう」と"+h.short+"に言う",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+3);addRel(h.id,{trust:3,jealous:-5});closing.text=closingTexts[0][h.id];addLog("ばったり遭遇の後、"+h.short+"を安心させた（好感度+3）")}},
   {label:o.short+"も誘って三人で回る",effect:()=>{S.aff[o.id]=clamp(S.aff[o.id]+2);addRel(h.id,{jealous:8});closing.text=closingTexts[1][h.id];addLog("三人で回った（"+o.short+"好感度+2、"+h.short+"のやきもちアップ）")}},
   {label:"笑ってごまかす",effect:()=>{addRel(h.id,{jealous:4});closing.text=closingTexts[2][h.id];addLog("笑ってごまかした（"+h.short+"のやきもち少しアップ）")}}
  ]},
  closing
 ];
}

/* 3.02: 3人デート。もう一人のヒロインも一緒に回る */
function doubleDateScenes(h,p,dv){dv=dv||"date";
 const others=HEROINES.filter(x=>x.id!==h.id&&S.met[x.id]&&(S.aff[x.id]||0)>=40);
 if(!others.length||Math.random()>=0.12)return null;
 const o=others[Math.floor(Math.random()*others.length)];
 const hana=(S.aff[h.id]||0)>=70&&(S.aff[o.id]||0)>=70;
 const join={
  sakura:"えへへ、今日は私も一緒！3人デートだね、"+pCall("sakura")+"！",
  akari:"おっす！今日は三人で回ろうぜ！燃えるね！",
  yuki:"…今日は、私もご一緒させてください。…三人なら、少し安心です",
  rin:"ふふ、今日は三人ね。楽しみましょう"};
 const fun={
  sakura:"ねえねえ、あれ見て！三人だと、楽しさも三倍だね！",
  akari:"三人だと競争もできるじゃん！次、あっちまで競争ね！",
  yuki:"…三人で歩くのも、悪くないですね。…物語みたいです",
  rin:"三人で回ると、景色も違って見えるわね。…ふふ"};
 const closing={hero:h.id,who:h.name,variant:"shy",text:""};
 const closingTexts={
  focus:{sakura:"…えへへ、今日は私のこと、たくさん見てくれたね",akari:"…今日は私の勝ちだね！また誘ってよ！",yuki:"…今日は、ありがとうございました。…嬉しかったです",rin:"…ふふ、今日は私の勝ちね。また誘ってちょうだい"},
  both:{sakura:"三人とも笑顔で、いい一日だったね！",akari:"三人とも大満足！最高の3人デートだったね！",yuki:"…三人とも、笑っていましたね。いい一日でした",rin:"三人とも満足ね。…ふふ、いい一日だったわ"},
  other:{sakura:"…今日は"+o.short+"ちゃんのこと、よく見てたね。…次は私だけ見てね",akari:"…今日は"+o.short+"に取られた気分。次は私が勝つから！",yuki:"…今日は"+o.short+"さんが主役でしたね。…次は、私も…",rin:"…今日は"+o.short+"に譲ったわ。次は私だけを見てちょうだい"}};
 return [
  {hero:h.id,duo:o.id,who:"　",variant:dv,duoVariant:dv,enter:()=>{unlockMem("mem_double_date");unlockCasualMem(h.id);unlockCasualMem(o.id);if(hana)unlockAch("ryoute_hana")},text:"待ち合わせ場所には、"+h.name+"だけでなく、"+o.name+"もいた。今日は三人で回ることになった。"+(hana?"――両手に花。周りの視線が、少しだけ痛い。":"")},
  {hero:h.id,duo:o.id,who:o.name,variant:dv,duoVariant:dv,text:join[o.id]},
  {hero:h.id,duo:o.id,who:o.name,variant:dv,duoVariant:dv,text:fun[o.id]},
  {hero:h.id,duo:o.id,who:"　",variant:dv,duoVariant:dv,text:p.name+"を三人で回る。どちらの隣を歩く？",choices:[
   {label:h.short+"の隣を歩く",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+4);addRel(h.id,{trust:3,jealous:-4});addRel(o.id,{jealous:5});closing.text=closingTexts.focus[h.id];addLog("3人デートで"+h.short+"の隣を歩いた（好感度+4）")}},
   {label:"真ん中を歩いて二人と話す",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+2);S.aff[o.id]=clamp(S.aff[o.id]+2);addRel(h.id,{jealous:-2});addRel(o.id,{jealous:-2});closing.text=closingTexts.both[h.id];addLog("3人デートで二人とも楽しんだ（両者好感度+2）")}},
   {label:o.short+"の隣を歩く",effect:()=>{S.aff[o.id]=clamp(S.aff[o.id]+4);addRel(o.id,{trust:3,jealous:-4});addRel(h.id,{jealous:8});addHurt(h.id,3);closing.text=closingTexts.other[h.id];addLog("3人デートで"+o.short+"の隣を歩いた（"+o.short+"好感度+4、"+h.short+"のやきもちアップ）")}}
  ]},
  closing
 ];
}

/* 3.04: みんなでお出かけ。3〜4人登場、年1〜2回（24週クールダウン） */
function groupOutingScenes(h,p,dv){dv=dv||"date";
 const met=HEROINES.filter(x=>S.met[x.id]);
 if(met.length<3)return null;
 if(S.lastGroupTurn&&S.turn-S.lastGroupTurn<24)return null;
 if(Math.random()>=0.15)return null;
 const members=[h].concat(met.filter(x=>x.id!==h.id));
 const ids=members.map(x=>x.id);

 const lines={
  sakura:"みんなでお出かけ、久しぶりだね！今日は思いっきり楽しもう！",
  akari:"全員集合だね！今日は競争も団体戦でいこう！",
  yuki:"…みんなで歩くのも、物語みたいで素敵ですね",
  rin:"ふふ、全員揃うと華やかね。今日は私が仕切るわ"};
 const closing={hero:h.id,who:h.name,variant:"smile",text:""};
 const scenes=[
  {hero:h.id,group:ids,who:"　",variant:dv,duoVariant:dv,enter:()=>{S.lastGroupTurn=S.turn;unlockMem("mem_group_outing");ids.forEach(id=>unlockCasualMem(id));if(ids.length>=4)unlockAch("group_all")},text:"待ち合わせ場所には、"+members.map(x=>x.name).join("、")+"が勢揃いしていた。今日はデートというより、みんなでお出かけの日になった。"}
 ];
 members.filter(x=>x.id!==h.id).forEach(x=>{
  scenes.push({hero:h.id,group:ids,who:x.name,variant:dv,duoVariant:dv,text:lines[x.id]});
 });
 scenes.push({hero:h.id,group:ids,who:"　",variant:dv,duoVariant:dv,text:p.name+"をみんなで回る。記念写真、誰の隣に立つ？",choices:[
  {label:h.short+"の隣に立つ",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+3);members.forEach(x=>{if(x.id!==h.id)S.aff[x.id]=clamp(S.aff[x.id]+1)});closing.text={sakura:"…えへへ、隣、ありがと。みんなとの写真、大事にするね",akari:"おっ、隣ゲット！みんなとの写真、最高の一枚にしようぜ！",yuki:"…隣、ありがとうございます。…みんなとの写真、大事にします",rin:"ふふ、隣は私のものね。みんなとの写真、大切にしましょう"}[h.id];addLog("みんなでお出かけ、"+h.short+"の隣で記念写真（"+h.short+"好感度+3、全員+1）")}},
  {label:"真ん中に立って全員と写る",effect:()=>{members.forEach(x=>{S.aff[x.id]=clamp(S.aff[x.id]+2);addRel(x.id,{jealous:-3})});closing.text={sakura:"みんな笑顔の、いい写真が撮れたね！",akari:"全員笑顔！最高の記念写真だね！",yuki:"…みんな笑顔で、いい写真が撮れましたね",rin:"ふふ、全員笑顔。いい記念写真になったわ"}[h.id];addLog("みんなでお出かけ、全員で記念写真（全員好感度+2）")}}
 ]});
 scenes.push(closing);
 return scenes;
}
function playNovel(scenes,done,tag){
setImgPattern(tag);
if(typeof S!=="undefined"&&S&&tag)S._lastEvent=tag;
const no=scenes.__no||__adminNextNo||deriveStoryNo(tag);__adminNextNo=null;__adminCurNo=no;
const ov=ADMIN.overrides[no];
let scs=scenes;
if(ov){scs=scenes.map((sc,i)=>{const c=Object.assign({},sc);if(ov.img)c.img=ov.img;if(ov.variant&&c.hero)c.variant=ov.variant;if(ov.texts&&ov.texts[i]!=null)c.text=ov.texts[i];return c})}
scs=applyOpImg(scs,no);
const __f0=scs[0];if(__f0&&!__f0.img&&!__f0.hero){const __rain=tag&&(tag.indexOf("雨")>=0||tag.indexOf("梅雨")>=0);$("novel-img").src=__rain?"assets/scene-rain.webp":(lastStageSrc||"assets/op01.webp");$("novel-img-chip").classList.add("hidden")} /* 2.60: 雨の物語は雨の風景から */
show("screen-novel");igVideoFile=null;igVideoAutoDone=false; /* 3.29: 前の列の動画状態を持ち越さない */ novelQueue=scs;novelIdx=0;novelDone=done||null;const __nsk=$("set-skip");if(__nsk)__nsk.classList.remove("hidden");if(typeof updateSettingsBadge==="function")updateSettingsBadge();
if(ov&&ov.fx){const d0=novelDone;novelDone=()=>{applyAdminFx(ov.fx);if(d0)d0()}}
$("novel-tag").textContent=tag||"物語";setBGM(bgmForNovel(tag));renderNovel();
}
function renderNovel(){
stopSpeak();
updateStoryBadge();
const sc=novelQueue[novelIdx];if(!sc){finishNovel();return}
if(sc.video){igVideoFile=sc.video;igVideoAutoDone=false;const __nh=$("novel-hint");if(__nh)__nh.textContent="🎬 タップ／クリックで動画が始まります"}else{const __nh2=$("novel-hint");if(__nh2)__nh2.textContent="タップ／クリックで進む"} /* 3.28: 静止画の後に続けて動画／3.29: ヒント復帰 */
if(sc.enter&&!sc._entered){sc._entered=true;sc.enter()}
const h=sc.hero?hero(sc.hero):null;
if(sc.img){$("novel-img").src=sc.img;lastStageSrc=sc.img;$("novel-img-chip").classList.add("hidden")}
else if(h){applyStageImg($("novel-img"),$("novel-img-chip"),h.id,pickVariant(h.id,sc.variant))}
else if(!$("novel-img").src){$("novel-img").src="assets/op01.webp";lastStageSrc="assets/op01.webp";$("novel-img-chip").classList.add("hidden")} /* 地の文では絵を変えない（2.56: 会話相手と違うヒロインの絵が出る問題の修正） */
if(h&&!sc.img)tuberShow("novel",h.id,sc,$("novel-img"),$("novel-img-chip"));else tuberHide("novel");
applyDuo("novel",sc);
const __ni=$("novel-img");__ni.classList.remove("motion-slide","motion-shake","motion-jump");if(sc.motion){void __ni.offsetWidth;__ni.classList.add("motion-"+sc.motion)}
applyImgMotion(__ni);
const whoTxt=whoTextOf(sc,h);
$("novel-who").className="who"+(sc.sys?" sys":sc.player?" player":"");
curSpeakSc=sc;curSpeakH=h;
renderWho($("novel-who"),whoTxt,!!(h&&!sc.player&&!sc.sys),sc,h);
autoSpeak("novel",novelIdx,sc,h);typeText($("novel-text"),fillPh(sc.text,sc,h));
const ch=$("novel-choices");ch.innerHTML="";
if(sc.choices){ch.classList.remove("hidden");$("novel-next").classList.add("hidden");
sc.choices.forEach(c=>{const b=document.createElement("button");b.textContent=fillPh(c.label,sc,h);b.onclick=()=>{beep(740,.1);ch.classList.add("hidden");$("novel-next").classList.remove("hidden");if(c.effect)c.effect();novelIdx++;renderNovel()};ch.appendChild(b)});
}else{ch.classList.add("hidden");$("novel-next").classList.remove("hidden")}
}
function finishNovel(){stopSpeak();tuberHide("novel");const __nsk2=$("set-skip");if(__nsk2)__nsk2.classList.add("hidden");if(typeof updateSettingsBadge==="function")updateSettingsBadge();const b=$("story-no-badge");if(b)b.classList.add("hidden");__adminCurNo=null;const d=novelDone;novelDone=null;if(d)d()}
$("novel-next").onclick=()=>{if(typeComplete())return;if(window.tryStartEventVideo&&window.tryStartEventVideo())return;beep(520,.07);novelIdx++;renderNovel()};
$("novel-stage").addEventListener("click",e=>{if(typeComplete())return;if(e.target.closest("button")||e.target.closest(".choices"))return;if(!$("novel-choices").classList.contains("hidden"))return;if(window.tryStartEventVideo&&window.tryStartEventVideo())return;novelIdx++;renderNovel()});
if($("set-skip"))$("set-skip").onclick=function(){beep(660,.07);$("modal-settings").classList.add("hidden");if(typeof igActive!=="undefined"&&igActive){typeComplete();finishNovelInGame()}else finishNovel()};
document.querySelectorAll(".btn-translate").forEach(b=>b.onclick=()=>{translateMode=!translateMode;document.querySelectorAll(".btn-translate").forEach(x=>x.textContent="⌨️ タイプモード: "+(translateMode?"OFF":"ON"));toast(translateMode?"⌨️ タイプモード: OFF（文章を一括表示します）":"⌨️ タイプモード: ON（タイプライター表示）")});
$("novel-title").onclick=()=>{resetPlayState();__adminCurNo=null;show("screen-title");toast("タイトルに戻りました。「さっきの画面にもどる」で再開できます")};
$("btn-resume").onclick=()=>{if(!S)return;beep(660,.08);if(S.ended){show("screen-ending")}else{show("screen-game");render()}};

/* ================= OPENING ================= */
function prologueScenes(){return [
{who:"　",text:"――桜の花びらが、舞っていた。",img:"assets/op01.webp"},
{who:"　",text:"私立桜丘黒羽学園。創立100年を超えるこの学園には、一つの伝説がある。"},
{who:"　",text:"「卒業式の日、校舎の屋上で告白すると、その恋は必ず実る」――そして校庭の伝説の桜は、それを見守っているという。"},
{who:"　",text:"今日から高校1年。"+pName()+"の、3年間が始まる。"},
{hero:"sakura",who:"桜井 さくら",text:"あっ！"+pCall("sakura")+"！おはよう！今年も同じクラスだね！"},
{who:"　",text:"隣の家に住む幼なじみ、桜井さくら。小さい頃からずっと一緒だった。"},
{hero:"sakura",who:"桜井 さくら",text:"ねえ、知ってる？屋上の伝説。卒業式の日に告白すると、その恋は実るんだって。…3年後なんて、まだまだ先の話だね。さ、遅刻するよ！"},
{who:"　",text:"走り出すさくらの背中を追いながら、思った。――この3年間を、絶対に無駄にしない。"},
{who:"　",text:"勉強、スポーツ、そして――。桜色の3年間が、今、始まる。"}
]}
$("btn-new").onclick=()=>{beep(660,.1);show("screen-name")};
$("btn-name-back").onclick=()=>show("screen-title");
$("btn-start-story").onclick=()=>{
const last=$("in-last").value.trim()||"黒羽",first=$("in-first").value.trim()||"白夜";
const nick=$("in-nick").value.trim()||"グレイ";
const lastYomi=$("in-last-yomi").value.trim(),firstYomi=$("in-first-yomi").value.trim(),nickYomi=$("in-nick-yomi").value.trim();
S=defaultState(last,first,nick,$("in-birth").value,$("in-goal").value,lastYomi,firstYomi,nickYomi);resetPlayState();
if(META.clears>0){const b=Math.min(META.clears,3);HEROINES.forEach(h=>{S.aff[h.id]=clamp(S.aff[h.id]+3*b);S.prevAff[h.id]=S.aff[h.id]});Object.keys(S.stats).forEach(k=>{if(k!=="stress")S.stats[k]=clamp(S.stats[k]+2*b)});S.money+=1500*b;S.clears=META.clears;setTimeout(()=>toast("🌸 周回特典："+META.clears+"周クリア済みボーナス適用（好感度・能力・所持金アップ）"),800)}
S.memories.forEach(id=>albumUnlocked.add(id));persistAlbum();chime();
unlockMem("mem_op01");
$("screen-novel").classList.add("prologue-mode");
playNovel(prologueScenes(),()=>{stopMp3File();$("screen-novel").classList.remove("prologue-mode");startGame("新学期が始まった！月曜と金曜、週に2回コマンドを選んで過ごそう。")},"🌸 プロローグ");playMp3File("bgm/song02.mp3","opening");
};
$("btn-howto").onclick=()=>{beep(660,.08);const c=$("howto-card");c.classList.toggle("hidden");if(!c.classList.contains("hidden"))setTimeout(()=>c.scrollIntoView({behavior:"smooth",block:"start"}),40)};
/* 2.61 あそびかたアコーディオン＋管理者メニュー入口 */
document.querySelectorAll(".hw-head").forEach(b=>{b.onclick=()=>{beep(600,.05);const body=b.nextElementSibling;const open=body.classList.toggle("hidden")===false;b.querySelector(".hw-arrow").textContent=open?"▲ 閉じる":"▼ 開く"}});
$("howto-admin").onclick=()=>{beep(660,.08);openAdminGate()}; /* v2 fix: 開いたら「あそびかた」の先頭まで自動スクロール */
/* ==== 組み込みドキュメント（紹介・説明）の開閉 ==== */
function showDoc(id){["doc-intro","doc-readme"].forEach(d=>{const el=$(d);if(el)el.classList.toggle("hidden",d!==id)});const t=$(id);if(t)setTimeout(()=>t.scrollIntoView({behavior:"smooth",block:"start"}),40)}
function toggleDoc(id){const el=$(id);if(!el)return;if(el.classList.contains("hidden"))showDoc(id);else el.classList.add("hidden")}
$("btn-intro-open").onclick=()=>{beep(660,.08);showDoc("doc-intro")};
document.querySelectorAll(".doc-close").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();const el=$(b.dataset.doc);if(el)el.classList.add("hidden");window.scrollTo({top:0,behavior:"smooth"})}));
document.querySelectorAll(".doc-jump").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();showDoc(b.dataset.doc)}));

/* ================= GAME RENDER ================= */
let gameBusy=false;
/* 2.82: 週2回選択（月曜・金曜）。S.flags.phase 0=月曜 1=金曜。旧セーブは未設定=月曜扱いで互換 */
function phaseOf(){return (S&&S.flags&&S.flags.phase===1)?1:0}
function phaseLabel(){return phaseOf()===1?"金曜":"月曜"}
function render(){
if(!S)return;
const d=dateLabel(S.turn);
const __pg=$("page-no-badge");if(__pg&&$("screen-novel").classList.contains("hidden")){__pg.textContent="第"+S.turn+"週／全"+TOTAL_TURNS+"週 ・ "+d.text;__pg.classList.remove("hidden")}
$("date-chip").innerHTML=d.text+"・"+phaseLabel()+' <span class="season">'+d.season+"</span>　卒業まであと"+(TOTAL_TURNS+1-S.turn)+"週";
$("player-name-label").textContent=pName();
if(!S.skills)S.skills={reigi:22,bungaku:20,ongaku:18,ryouri:15,souji:20,kidate:30};
const prow=(name,v,cls,rank)=>'<div class="prow'+(rank?" eval":"")+'"><span class="pn">'+name+'</span><span class="pv">'+v+(rank?' <span class="rank">'+rank+'</span>':"")+'</span><span class="bar '+(cls||"")+'"><i style="width:'+v+'%"></i></span></div>';
$("stats-box").innerHTML=
 '<div class="pgroup"><h4>◆ 基本パラメータ</h4>'+STAT_DEFS.map(s=>prow(s.name,S.stats[s.key]||0,s.cls)).join("")+"</div>"+
 '<div class="pgroup"><h4>◆ 系統別評価（自動計算）</h4>'+evalsOf(S.stats,S.skills).map(e=>prow(e.name,e.v,"blue",rankOf(e.v))).join("")+"</div>"+
 '<div class="pgroup"><h4>◆ 細かなスキル</h4>'+SKILL_DEFS.map(s=>prow(s.name,S.skills[s.key]||0,s.cls)).join("")+"</div>"+'<div class="pgroup"><h4>◆ 所持金・体調</h4><div class="kv"><span>💰 所持金</span><span>'+(S.money||0)+"円</span></div>"+(S.sick?'<div class="kv"><span>🤒 体調</span><span>寝込んでいる（休養で回復）</span></div>':"")+"</div>";
$("condition-note").textContent=S.sick?"🤒 寝込んでいる…「休養する」で回復しよう。お見舞いが来るかも。":S.stats.stress>=80?"⚠ ストレスが限界に近い！休養しよう。":S.stats.stress>=55?"少し疲れ気味かも。":S.stats.tairyoku<=25?"体力が少ない。無理は禁物。":"調子は良好！";
$("heroine-box").innerHTML=HEROINES.map(h=>{
if(!S.met[h.id])return '<div class="heart-row"><img src="'+h.img+'" alt=""><div><div class="nm">？？？</div><div class="st">まだ出会っていない</div></div></div>';
const away=S.turn-S.lastMeet[h.id];const bomb=away>=9&&S.aff[h.id]>10;
const hurt=(S.hurt&&S.hurt[h.id])||0;const storyN=(S.story&&S.story[h.id])||0;
return '<div class="heart-row"><img src="'+h.img+'" alt="'+h.name+'"><div><div class="nm">'+h.name+'</div><div class="st">'+h.role+"<br>"+affState(S.aff[h.id])+"<br>💬 呼び方：「"+pCall(h.id)+"」"+(storyN>0?"<br>📖 物語 第"+storyN+"章まで":"")+"<br>信頼 "+relOf(h.id).trust+"／親密 "+relOf(h.id).close+(relOf(h.id).jealous>=25?"／💢嫉妬 "+relOf(h.id).jealous:"")+"<br>📋 プロフィール開放 Lv"+profStageOf(h.id)+"/5"+'<br><button class="btn small" data-profile="'+h.id+'" style="min-height:32px;padding:3px 10px;font-size:11px;margin-top:3px">📋 プロフィール</button></div></div><div class="hearts">'+hearts(S.aff[h.id])+(bomb?'<span class="bomb">💣 さみしがっている…</span>':"")+(hurt>=30?'<span class="bomb">💔 傷心度 '+hurt+"</span>":"")+"</div></div>"}).join("");
document.querySelectorAll("[data-profile]").forEach(b=>b.onclick=()=>openProfile(b.dataset.profile));
$("log-box").innerHTML=S.logs.length?S.logs.map(l=>"<div>"+esc(l)+"</div>").join(""):"<div>まだ何もない。</div>";
const CMD_SHORT={study:"勉強",sport:"運動",style:"身だしなみ",art:"芸術",manner:"礼儀",cooking:"料理",clean:"掃除",friend:"友達",volunteer:"ボランティア",work:"バイト",rest:"休養",date:"デート",gift:"プレゼント",contact:"電話"}; /* 2.82: ボタンはアイコン＋短い名前だけ */
$("cmd-grid").innerHTML=COMMANDS.map(c=>'<button class="cmd'+(c.id==="date"?" date":"")+'" data-cmd="'+c.id+'" title="'+c.name+"（"+c.fx+'）"><span class="ic">'+c.icon+'</span>'+(CMD_SHORT[c.id]||c.name)+"</button>").join("");
document.querySelectorAll("[data-cmd]").forEach(b=>b.onclick=()=>doCommand(b.dataset.cmd));
checkAddrUnlocks();
renderSys();
}
function seasonOfTurn(turn){const m=((3+Math.floor(((turn-1)%48)/4))%12)+1;return (m>=3&&m<=5)?"spring":(m>=6&&m<=8)?"summer":(m>=9&&m<=11)?"autumn":"winter"}
function setStageScenery(){
const img=$("game-img");if(!img)return;
const turn=S?S.turn:1,season=seasonOfTurn(turn);
const src="assets/scene-year"+gradeOf(turn)+"-"+season+".webp";
img.onerror=()=>{img.onerror=()=>{img.onerror=null;img.src="assets/op01.webp";lastStageSrc="assets/op01.webp"};img.src="assets/scene-"+season+".webp";lastStageSrc="assets/scene-"+season+".webp"};
img.src=src;lastStageSrc=src;
$("game-img-chip").classList.add("hidden");
img.classList.remove("swap");void img.offsetWidth;img.classList.add("swap");
applyImgMotion(img);
}
function setStageSceneFile(file){ /* 2.60: 場面専用イラスト（assets/ファイル名）。無ければ季節の風景に落とす */
const img=$("game-img");if(!img)return;
img.onerror=()=>{img.onerror=null;setStageScenery()};
img.src="assets/"+file;lastStageSrc="assets/"+file;
$("game-img-chip").classList.add("hidden");
img.classList.remove("swap");void img.offsetWidth;img.classList.add("swap");
applyImgMotion(img);
}
function setStage(heroId,who,text,tag,variant){
setImgPattern(tag);
if(!heroId){setStageScenery()} /* 2.58: 相手未定の場面はさくらではなく風景を出す */
else applyStageImg($("game-img"),$("game-img-chip"),heroId,pickVariant(heroId,variant));
const __gi=$("game-img");__gi.classList.remove("motion-slide","motion-shake","motion-jump");void __gi.offsetWidth;__gi.classList.add("motion-slide");
$("game-who").className="who"+(who==="【システム】"?" sys":(S&&who===pName())?" player":"");
const __sc={hero:heroId||null,who:who||"　",text:text,sys:who==="【システム】",player:!!(S&&who===pName()),variant:variant};
const __h=heroId?hero(heroId):null;
curSpeakSc=__sc;curSpeakH=__h;
renderWho($("game-who"),whoTextOf(__sc,__h),false,__sc,__h);
if(heroId)tuberShow("game",heroId,__sc,$("game-img"),$("game-img-chip"));else tuberHide("game");
stopSpeak();autoSpeak("game","stage"+Date.now(),__sc,__h);
typeText($("game-text"),fillPh(text,__sc,__h)); /* 3.05: 放課後の会話等でも {call} を置換して表示 */
$("game-tag").textContent=tag||"桜丘黒羽学園";
$("game-choices").classList.add("hidden");$("game-next").classList.add("hidden");
}
function startGame(msg){show("screen-game");render();
["assets/sakura-smile.webp","assets/sakura-shy.webp","assets/sakura-date.webp","assets/sakura-yukata.webp","assets/sakura-gyouji.webp","assets/sakura-club.webp","assets/sakura-winter.webp","assets/sakura-ski.webp","assets/sakura-sick.webp","assets/sakura-planet.webp","assets/sakura-grad.webp","assets/sakura-ending.webp","assets/akari-smile.webp","assets/akari-shy.webp","assets/akari-date.webp","assets/akari-yukata.webp","assets/akari-gyouji.webp","assets/akari-club.webp","assets/akari-winter.webp","assets/akari-ski.webp","assets/akari-grad.webp","assets/akari-ending.webp","assets/yuki-smile.webp","assets/yuki-shy.webp","assets/yuki-date.webp","assets/yuki-yukata.webp","assets/yuki-gyouji.webp","assets/yuki-club.webp","assets/yuki-winter.webp","assets/yuki-grad.webp","assets/yuki-ending.webp","assets/rin-smile.webp","assets/rin-shy.webp","assets/rin-date.webp","assets/rin-yukata.webp","assets/rin-gyouji.webp","assets/rin-club.webp","assets/rin-winter.webp","assets/rin-grad.webp","assets/rin-ending.webp","assets/sakura-gym.webp","assets/akari-gym.webp","assets/yuki-gym.webp","assets/rin-gym.webp","assets/akari-planet.webp","assets/yuki-planet.webp","assets/rin-planet.webp","assets/yuki-ski.webp","assets/sakura-sea.webp","assets/akari-sick.webp","assets/akari-sea.webp","assets/yuki-sick.webp","assets/yuki-sea.webp","assets/rin-ski.webp","assets/rin-sick.webp","assets/rin-sea.webp","assets/sakura-casual-spring.webp","assets/sakura-casual-summer.webp","assets/sakura-casual-autumn.webp","assets/sakura-casual-winter.webp","assets/akari-casual-spring.webp","assets/akari-casual-summer.webp","assets/akari-casual-autumn.webp","assets/akari-casual-winter.webp","assets/yuki-casual-spring.webp","assets/yuki-casual-summer.webp","assets/yuki-casual-autumn.webp","assets/yuki-casual-winter.webp","assets/rin-casual-spring.webp","assets/rin-casual-summer.webp","assets/rin-casual-autumn.webp","assets/rin-casual-winter.webp"].forEach(src=>{const im=new Image();im.src=src});
setStage("sakura",msg?"　":"桜井 さくら",msg||"さくら「今年もよろしくね、"+pCall("sakura")+"！」","🌸 桜丘黒羽学園・教室","normal")}

/* ================= PROFILE ================= */
function openProfile(hid){
const h=hero(hid);const p=h.profile;const met=S&&S.met[hid];
const stage=met?profStageOf(hid):0;const r=met?relOf(hid):{trust:0,close:0,jealous:0};
const placeNames=h.like.map(id=>{const pl=PLACES.find(x=>x.id===id);return pl?pl.name:id}).join("、");
const kv=(k,v)=>'<div class="kv"><span>'+k+'</span><span style="text-align:right;max-width:62%">'+v+"</span></div>";
const lock=(k,need)=>'<div class="kv"><span>'+k+'</span><span style="color:var(--muted)">🔒 好感度'+need+'以上で開放</span></div>';
let rows="";
if(met){
 rows+=kv("🎂 誕生日",p.birthday+"（血液型 "+p.blood+"）")+kv("🏫 部活",p.club)+kv("🎨 趣味",p.hobby);
 rows+=kv("💗 好感度／状態",S.aff[hid]+"（"+affState(S.aff[hid])+"）")+kv("📖 二人の物語","第"+((S.story&&S.story[hid])||0)+"章／全8章");
 if(stage>=2){rows+=kv("💗 性格",p.personality)+kv("⭐ 好きな物",p.fav)+kv("💦 苦手な物",p.dislike)+kv("🤝 信頼度",r.trust)+kv("🏠 親密度",r.close)+kv("💢 嫉妬度",r.jealous)+kv("💔 傷心度",((S.hurt&&S.hurt[hid])||0))}
 else rows+=lock("💗 性格・好きな物・関係値",30);
 if(stage>=3){rows+=kv("🎁 喜ぶプレゼント",p.giftName)+kv("💌 好きなデート先",placeNames)+kv("✉️ メールアドレス",p.mail)}
 else if(stage>=2)rows+=lock("🎁 プレゼント・メールアドレス",50);
 if(stage>=4){rows+=kv("📱 電話番号",p.tel)}
 else if(stage>=3)rows+=lock("📱 電話番号",70);
 if(stage>=5||(S.flags&&S.flags["secret_"+hid])){rows+=kv("🤫 秘密の一面",p.secret)}
 if((stage>=5||(S.flags&&S.flags["secret_"+hid]))&&p.roots){rows+=kv("🏮 黒羽との縁",p.roots)}
 else if(stage>=4)rows+=lock("🤫 秘密の一面",85);
 const hist=(S.history&&S.history[hid])||[];
 if(hist.length)rows+='<div style="margin-top:8px;font-size:12.5px;font-weight:700;color:var(--muted);line-height:1.8">🕘 二人の履歴：'+hist.map(x=>esc(x.label)).join("／")+"</div>";
}
$("profile-body").innerHTML=
 '<div style="display:flex;gap:14px;flex-wrap:wrap"><img src="'+heroImgBy(h,"smile")+'" alt="'+h.name+'" style="width:130px;aspect-ratio:3/4;object-fit:contain;background-image:linear-gradient(rgba(255,250,246,.62),rgba(255,250,246,.62)),var(--bgimg);background-size:cover;background-position:center;background-color:#f3e2dc;--bgimg:url('+heroImgBy(h,"smile")+');border-radius:12px">'+
 '<div style="flex:1;min-width:210px"><h3 class="mincho" style="margin:0 0 2px;font-size:22px">'+h.name+'</h3><div style="font-weight:900;color:var(--pink-d);font-size:13px">'+h.role+'</div>'+
 (met?'<div style="font-weight:900;font-size:12.5px;margin-top:4px">📋 プロフィール開放度 Lv'+stage+"／5（好感度で開放）</div>":"")+
 '<p style="font-weight:500;line-height:1.8;font-size:13.5px;margin:8px 0">'+h.desc+"</p></div></div>"+
 (met?rows:'<p style="font-weight:700;color:var(--muted)">まだ出会っていない。学園生活の中で出会えるはず。</p>');
$("modal-profile").classList.remove("hidden");beep(700,.08);
}
$("profile-close").onclick=()=>$("modal-profile").classList.add("hidden");
$("modal-profile").addEventListener("click",e=>{if(e.target.id==="modal-profile")$("modal-profile").classList.add("hidden")});

/* ================= GIFT ================= */
function openGift(){
const cand=HEROINES.filter(h=>S.met[h.id]);
if(!cand.length){toast("まだプレゼントを渡せる相手がいない");return}
gameBusy=true;
setStage(null,"　","誰にプレゼントを渡そう？プロフィールで「喜ぶプレゼント」を調べるのがコツ。","🎁 プレゼント");setStageSceneFile("gift-shop.webp"); /* 2.60 */
const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
cand.forEach(h=>{const b=document.createElement("button");b.textContent=h.name+"（好感度 "+S.aff[h.id]+"）";
b.onclick=()=>{ch.classList.add("hidden");pickGift(h)};ch.appendChild(b)});
const cancel=document.createElement("button");cancel.textContent="やっぱりやめる";cancel.onclick=()=>{ch.classList.add("hidden");gameBusy=false;setStage(null,"　","プレゼントはまた今度にしよう。","📅 "+dateLabel(S.turn).text)};ch.appendChild(cancel);
}
function pickGift(h){
setStage(h.id,"　","何を渡そう？（プレゼント代800円）"+h.short+"の好きな物はプロフィールに書いてあったはず…。","🎁 贈り物は？");
const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
GIFTS.forEach(g=>{const b=document.createElement("button");b.textContent=g.name;
b.onclick=()=>{ch.classList.add("hidden");runGift(h,g)};ch.appendChild(b)});
const cancel=document.createElement("button");cancel.textContent="やっぱりやめる";cancel.onclick=()=>{ch.classList.add("hidden");gameBusy=false;setStage(null,"　","プレゼントはまた今度にしよう。","📅 "+dateLabel(S.turn).text)};ch.appendChild(cancel); /* 3.09: 品物を選ぶ画面でもやめられるように */
}
function runGift(h,g){
const giftCost=800;if(S.money<giftCost){toast("お金が足りない！（プレゼント代 "+giftCost+"円／所持 "+S.money+"円）バイトで稼ごう");gameBusy=false;setStage(h.id,"　","財布の中身が足りなかった…。バイトで稼いでからにしよう。","💸 お金不足");return}S.money-=giftCost;
const fav=h.profile.gift===g.id;
const delta=fav?6:(g.id==="flower"||g.id==="book")?3:2; /* 2.82: 週2回選択に合わせ好感度上昇を約半分に */
S.aff[h.id]=clamp(S.aff[h.id]+delta);S.lastMeet[h.id]=S.turn;addHurt(h.id,-15);rippleHurt(h.id,4);addRel(h.id,{trust:fav?4:2,close:fav?6:3});pushHistory(h.id,"gift",g.name+"のプレゼント");checkProfileUnlocks();
addLog(h.short+"に"+g.name+"をプレゼント（好感度+"+delta+"、"+giftCost+"円）");if(fav)chime();else beep(600,.1);
playNovel([
{hero:h.id,who:"　",text:g.name+"を、少し緊張しながら"+h.name+"に渡した。"},
{hero:h.id,who:h.name,variant:fav?"smile":"shy",text:fav?"え…これ、私が好きなやつ…！なんで分かったの？…ありがとう、大事にするね！":g.id==="flower"?"わあ、お花…ありがとう。教室に飾るね":"ありがとう。気持ちが嬉しいよ"},
{hero:h.id,who:"　",variant:"shy",text:fav?h.short+"は贈り物を宝物みたいに抱きしめた。プロフィールを覚えていてよかった。":"贈り物より、覚えていてくれた気持ちが伝わった気がした。"}
],()=>{show("screen-game");render();gameBusy=false;nextTurn()},"🎁 プレゼント");
}

/* ================= COMMANDS ================= */
function applyFx(fxd){
const msgs=[];
for(const k in fxd){const raw=rnd(fxd[k][0],fxd[k][1]);const d=Math.sign(raw)*Math.ceil(Math.abs(raw)/2);let bonus=0; /* 2.82: 週2回選択のため1回の増減は約半分（週合計は従来並み） */
if(S.birthBonus===k&&d>0)bonus=1;
const isSkill=!!SKILL_DEFS.find(s=>s.key===k);
const bag=isSkill?S.skills:S.stats;
const before=bag[k]||0;bag[k]=clamp(before+d+bonus);
const nm=((STAT_DEFS.find(s=>s.key===k)||SKILL_DEFS.find(s=>s.key===k)||{}).name)||k;const real=bag[k]-before;
if(real!==0)msgs.push(nm+(real>0?" +":" ")+real)}
return msgs;
}
/* ================= SECRET（レアキャラ・1〜2回だけの出会い⑫） ================= */
function secretEvent(done){
 if(!S)return false;
 const month=dateLabel(S.turn).month;
 if(!S.flags.secLast||typeof S.flags.secLast!=="object")S.flags.secLast={};
 const pool=SECRET_EVENTS.filter(e=>(!e.months||e.months.includes(month))&&((S.flags["sec_"+e.id]||0)<2)&&!weekEvUsed("sec:"+e.id)&&(typeof S.flags.secLast[e.id]!=="number"||S.turn-S.flags.secLast[e.id]>=4)); /* 2.92: 同じレアは4週あける（同じ月に出さない） */
 if(!pool.length)return false;
 if(!HEROINES.some(h=>S.met[h.id]))return false; /* 2.59: 誰とも出会う前はヒロイン登場イベントを出さない */
 const ev=pool[rnd(0,pool.length-1)];S.flags["sec_"+ev.id]=(S.flags["sec_"+ev.id]||0)+1;S.flags.secLast[ev.id]=S.turn;weekEvMark("sec:"+ev.id);__adminNextNo="SC-"+ev.id;
 if(ev.id==="muscle")unlockMem("mem_ev11");
 const metIds=HEROINES.filter(h=>S.met[h.id]).map(h=>h.id);
 const hid=(ev.img&&S.met[ev.img])?ev.img:(metIds.length?metIds[rnd(0,metIds.length-1)]:"sakura");const h=hero(hid);
 S.aff[hid]=clamp(S.aff[hid]+4);S.stats.stress=clamp(S.stats.stress-5);S.lastMeet[hid]=S.turn;
 addLog("✨ レアな出会い「"+ev.title+"」（"+h.short+" 好感度+4）");
 playNovel([{hero:hid,who:"　",variant:"normal",text:"――レアな出会い「"+ev.title+"」"},{hero:hid,who:"　",variant:"smile",text:ev.text,speechHero:null}],()=>{show("screen-game");render();done()},"✨ レアな出会い");
 return true;
}
function soloCommandResult(id,msgs,done){ /* 2.60: 勉強・運動・休養・バイトの一人場面（専用イラスト） */
 const sum=(msgs&&msgs.length)?("（"+msgs.join("、")+"）"):"";
 let scenes=null,tag="";
 if(id==="study"){tag="📚 自宅で勉強";scenes=[
  {who:"　",img:"assets/study-night.webp",text:"その週は自宅の机に向かった。デスクライトの明かりの下、教科書とノートを広げる。"},
  {player:true,text:"…よし、今日はここまで頑張ろう。"},
  {who:"　",text:"静かな夜に、シャーペンの音だけが響いた。"+sum}]}
 else if(id==="sport"){tag="🏃 河川敷を走る";scenes=[
  {who:"　",img:"assets/run-morning.webp",text:"その週は那珂川の河川敷を走った。朝の空気が、肺いっぱいに広がる。"},
  {player:true,text:"はあ、はあ…。風が気持ちいい…！"},
  {who:"　",text:"川面の光を横目に、最後まで走り切った。"+sum}]}
 else if(id==="rest"){tag="🛋️ 自宅で休養";scenes=[
  {who:"　",img:"assets/rest-year"+gradeOf(S.turn)+"-"+seasonOfTurn(S.turn)+".webp",text:"その週は自宅でのんびり過ごした。ベッドに寝転んで、読みかけの漫画を開く。"},
  {player:true,text:"たまには、こういう日もいいな…。"},
  {who:"　",text:"午後の日差しの中で、体も心もほぐれていった。"+sum}]}
 else if(id==="work"){const wimgs=["work-coffee.webp","work-cake.webp","work-service.webp"];const wtexts=["今日はドリップコーヒーの担当。湯気の向こうに、常連さんの笑顔があった。","今日はケーキの仕上げ担当。苺ショートにクリームを絞る手が、少しずつ慣れてきた。","今日は接客担当。トレイを運ぶ背筋が、自然と伸びるようになってきた。"];const wi=((S.turn%3)+3)%3;tag="☕ カフェでバイト";scenes=[
  {who:"　",img:"assets/"+wimgs[wi],text:"その週はカフェのバイトに励んだ。"+wtexts[wi]},
  {player:true,text:"いらっしゃいませ…！"},
  {who:"　",text:"閉店まで、しっかり働いた。"+sum}]}
 if(!scenes){done();return}
 playNovel(scenes,done,tag);
}
function restMyEvent(msgs,done){ /* 3.32: 休養の夢（月1回まで・ランダム） */
 const dl=dateLabel(S.turn),mk=gradeOf(S.turn)*12+dl.month;
 if(S.flags.myRestMonth===mk||Math.random()>=0.35)return false;
 S.flags.myRestMonth=mk;
 const n=1+Math.floor(Math.random()*6);
 unlockMem("mem_my0"+n);
 addLog("🛋️ 休養の午後、不思議な夢を見た（夢 "+n+"/6）");
 const sum=(msgs&&msgs.length)?("（"+msgs.join("、")+"）"):"";
 playNovel([
  {who:"　",img:MY_IMG,video:MY_VIDEOS[n-1],text:"その週は自宅でのんびり休養した。午後の日差しの中で、つい、うたた寝をしてしまった。"},
  {who:"　",text:"夢の中で見たのは、月明かりの部屋。モニターの光と、静かに何かを作る人の背中。…なんだか、温かい夢だった。"},
  {player:true,text:"…よく寝た。体も心も、すっきりした気がする。"+sum}
 ],done,"🛋️ 休養の夢");
 return true;
}
function doCommand(id){
if(gameBusy||!S||S.ended)return;
if(S.sick&&id!=="rest"){toast("🤒 寝込んでいる…今週は「休養する」で体を休めよう");sysNotify("🤒 寝込んでいるため行動できません。「休養する」を選んでください",1);return}
window.scrollTo(0,0); /* v2 fix: コマンドを押したら全端末で画面の一番上（日付の行）まで戻る */
if(!S.flags.rival&&gradeOf(S.turn)>=2&&(turnInYear(S.turn)>21||(turnInYear(S.turn)===21&&phaseOf()===1))&&HEROINES.some(h=>S.met[h.id])){const topR=HEROINES.filter(h=>S.met[h.id]).slice().sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];gameBusy=true;bigEvMark("rival");render();evRival(topR,()=>{gameBusy=false;nextTurn()});return} /* 3.12: ライバル登場は2年次2学期に必ず発生（従来は抽選候補の1つで、行事・物語に埋もれてほぼ出なかった） */
if(id==="date"){openDate();return}
if(id==="gift"){openGift();return}
if(id==="contact"){openContact();return}
const cmd=COMMANDS.find(c=>c.id===id);gameBusy=true;beep(600,.08);
const msgs=applyFx(cmd.fxd);
if(id==="sport"&&typeof nurseTryInjury==="function"&&nurseTryInjury(()=>{gameBusy=false;nextTurn()}))return;
if(id==="work"){const pay=rnd(750,1250); /* 2.82: 週2回選択に合わせバイト代は約半分 */S.money+=pay;msgs.push("バイト代 +"+pay+"円")}
addLog(cmd.name+"（"+(msgs.join("、")||"変化なし")+"）");
/* bomb decay + hurt drift */
if(phaseOf()===1)HEROINES.forEach(h=>{if(S.met[h.id]&&S.turn-S.lastMeet[h.id]>=9&&S.aff[h.id]>8){S.aff[h.id]=clamp(S.aff[h.id]-2);addHurt(h.id,3)}else addHurt(h.id,-1)}); /* 2.82: 放置ペナルティは週1回（金曜）だけ */
if(S.stats.tairyoku<=18&&!S.sick)sysNotify("⚠ プレイヤーの体力が落ちています…放置すると病気で寝込んでしまいます",1);
/* sickness: stress max or stamina depleted */
if(!S.sick&&(S.stats.stress>=100||(S.stats.tairyoku<=6&&S.stats.stress>=60))){S.sick=true;S.stats.stress=clamp(S.stats.stress-25);
addLog("無理がたたって病気で寝込んでしまった…");sysNotify("🤒 プレイヤーが病気で寝込んでしまいました…「休養する」で回復しましょう",1);render();
const __callH=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];const __callSc=__callH?{hero:__callH.id,who:__callH.name,variant:"sick",text:"（電話で）大丈夫！？…無理しちゃダメだよ。…お見舞い、行ってもいい？"}:{who:"　",text:"――電話が鳴った。家族からだった。「無理しないで、ちゃんと休むんだよ」"}; /* 2.59: 出会った相手から電話。出会う前は家族から */
playNovel([{sys:true,text:"プレイヤーの体力が限界を超えました。病気で寝込むことになりました…。休養すると回復します。"},{player:true,text:"うう…頭が重い…。まさか自分が寝込むなんて…。"},{who:"　",img:"assets/sick-bed.webp",text:"布団の中で天井を見上げた。無理をしすぎたのかもしれない。今はしっかり休もう。"},__callSc],()=>{show("screen-game");render();nextTurn()},"🤒 寝込む");
gameBusy=false;return}
if(S.sick&&id==="rest"){sickRest(()=>{gameBusy=false;nextTurn()});render();return}
if(id==="rest"&&typeof nurseTryOffice==="function"&&nurseTryOffice(()=>{gameBusy=false;nextTurn()})){render();return}
/* scheduled / hokkori / encounter */
/* 2.92: 大イベント（固定行事・花火大会・ヒロインの物語・一度きりの特別イベント）は
   週に1つまで。固定行事はその週を逃すと出なくなるため最優先し、
   物語の章は月曜・金曜に連続で出ないようにする */
if(customStoryEvent(()=>{gameBusy=false;nextTurn()})){bigEvMark("custom");render();return}
if(turnInYear(S.turn)===18&&S.flags.fireworksYear!==gradeOf(S.turn)&&HEROINES.some(h=>S.met[h.id])){const topF=HEROINES.filter(h=>S.met[h.id]).slice().sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];markSchedDone(gradeOf(S.turn),18);bigEvMark("fireworks"); /* 2.92: 花火大会は夏祭りの週（季節ターン18）の大イベント。夏祭りとは重ねず、どちらか一方だけ */evFireworks(topF,()=>{gameBusy=false;nextTurn()});render();return}
const ev=scheduledEvent();
if(ev){bigEvMark("sched");__adminNextNo="EV-"+String(turnInYear(S.turn)).padStart(2,"0");render();ev(()=>{bonusEvent(id,()=>{gameBusy=false;nextTurn()})});return}
if((!bigEvUsed()||(phaseOf()===1&&S.flags.bigEvId==="sched"))&&storyEvent(()=>{gameBusy=false;nextTurn()})){bigEvMark("story");render();return} /* 3.11: 固定行事のない週だけでは3年生で物語が4章分しか進まず第8章に到達不能だったため、金曜だけは月曜の固定行事の後に物語章を許可（同じ大イベントの重複は従来どおり防止） */
if(id==="rest"&&restMyEvent(msgs,()=>{gameBusy=false;nextTurn()})){render();return} /* 3.32: 休養の夢（固定行事・物語の後、通常ランダムの前） */
const roll=Math.random();
/* 2.82: 週2回選択のためランダムイベント確率は1回あたり約半分（週合計は従来並み、月曜・金曜に分散） */
if(roll<0.10&&hokkoriEvent(()=>{gameBusy=false;nextTurn()})){render();return}
if(roll<0.22&&!bigEvUsed()&&extraEvent(()=>{gameBusy=false;nextTurn()})){bigEvMark("extra");render();return}
if(roll<0.25&&secretEvent(()=>{gameBusy=false;nextTurn()})){render();return}
if(roll<0.47){encounter(id,()=>{gameBusy=false;nextTurn()});render();return}
if(id==="study"||id==="sport"||id==="rest"||id==="work"){soloCommandResult(id,msgs,()=>{gameBusy=false;nextTurn()});render();return} /* 2.60: 専用イラストの一人場面 */
const leadTxt=cmd.name+"。"+(msgs.length?msgs.join("、")+"。":"")+"その週、黒羽の町で小さな出来事があった。";
if(S.kuhi&&S.kuhi.length<10&&Math.random()<0.5){kuhiEvent(()=>{gameBusy=false;nextTurn()},leadTxt)}else{localEvent(()=>{gameBusy=false;nextTurn()},leadTxt)}render();return;
}
function encounter(cmdId,done){
if(S.flags)S.flags.talk=(S.flags.talk||0)+1;
const weights={study:["yuki","rin","sakura"],sport:["akari","sakura","rin"],style:["sakura","rin","akari"],art:["rin","yuki","sakura"],manner:["rin","sakura"],cooking:["sakura","akari"],clean:["rin","yuki"],friend:["sakura","akari","yuki","rin"],volunteer:["sakura","yuki","akari"],work:["rin","sakura","yuki"],rest:["sakura","yuki"]};
const pool=weights[cmdId]||["sakura"];
const hid=pool[rnd(0,pool.length-1)];const h=hero(hid);const first=!S.met[hid];
S.met[hid]=true;S.lastMeet[hid]=S.turn;
if(!S.flags.encLine||typeof S.flags.encLine!=="object")S.flags.encLine={};
 let __li=rnd(0,h.lines.length-1);if(h.lines.length>1&&S.flags.encLine[hid]===__li)__li=(__li+1)%h.lines.length;S.flags.encLine[hid]=__li; /* 2.92: 同じ会話を連続で出さない */
 const line=h.lines[__li];
const intro=first?"――初めて言葉を交わした。"+h.desc:"";
setStage(hid,h.name,(intro?intro+"\n":"")+h.short+"「"+line.q+"」","💬 放課後");
const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
[[line.a,line.ra,line.ta],[line.b,line.rb,line.tb]].forEach(([label,delta,res])=>{
const b=document.createElement("button");b.textContent=fillPh(label,null,h);
b.onclick=()=>{const d2=delta>0?Math.ceil(delta/2):delta*2; /* 2.82: 会話の好感度上昇は約半分。3.12: 冷たい返答は好感度が大きく下がり傷心度も上がる（好感度を抑える手段） */ S.aff[hid]=clamp(S.aff[hid]+d2);S.lastMeet[hid]=S.turn;addHurt(hid,delta<0?10:-12);addRel(hid,delta>=0?{trust:2,close:3}:{trust:-2});addLog(h.name+"と会話（好感度"+(d2>=0?"+":"")+d2+"）");beep(delta>=0?784:392,.12);ch.classList.add("hidden");const cb=lastHistoryLabel(hid);setStage(hid,h.name,res+(cb?"\n――話の流れで、この前の「"+cb+"」の話題になった。彼女はちゃんと覚えていた。":""),"💬 放課後",delta>=5?"smile":(delta<0?"shy":undefined));render();
const nx=$("game-next");nx.classList.remove("hidden");nx.onclick=()=>{nx.classList.add("hidden");done()}};
ch.appendChild(b)});
}
/* 2.89: 週内イベント重複防止。月曜・金曜は同じ週（S.turn）なので、割り込み
   イベント（ほっこり・レア・仲直り・嫉妬）は週内に同じものを2回出さない。
   週が変わると記録はリセットされる。旧セーブには無いので未設定時は空扱い。 */
function weekEvUsed(id){if(!S||!S.flags)return false;if(S.flags.weekEvTurn!==S.turn){S.flags.weekEvTurn=S.turn;S.flags.weekEvIds=[]}return (S.flags.weekEvIds||[]).includes(id)}
function weekEvMark(id){if(!S||!S.flags)return;if(S.flags.weekEvTurn!==S.turn){S.flags.weekEvTurn=S.turn;S.flags.weekEvIds=[]}if(!S.flags.weekEvIds.includes(id))S.flags.weekEvIds.push(id)}
/* 2.91: 年次イベント（固定行事）の重複防止。週2回選択では月曜・金曜の両方で
   scheduledEvent() が呼ばれるため、記録なしでは同じ行事が同じ週に2回出る。
   学年＋季節ターンで記録し、年に1回だけ発生させる。 */
function schedKey(g,t){return g+"-"+t}
function schedDone(g,t){return !!(S&&S.flags&&S.flags.schedDone&&S.flags.schedDone[schedKey(g,t)])}
function markSchedDone(g,t){if(!S||!S.flags)return;if(!S.flags.schedDone||typeof S.flags.schedDone!=="object")S.flags.schedDone={};S.flags.schedDone[schedKey(g,t)]=true}
/* 2.92: 大イベントの週内重複防止。今週すでに大イベントが出ていたら true */
function bigEvUsed(){return !!(S&&S.flags&&S.flags.bigEvTurn===S.turn)}
function bigEvMark(id){if(S&&S.flags){S.flags.bigEvTurn=S.turn;S.flags.bigEvId=id}}
function hokkoriEvent(done){
if(!HEROINES.some(h=>S.met[h.id]))return false; /* 2.59: 誰とも出会う前は出さない */
if(S.flags)S.flags.talk=(S.flags.talk||0)+1;
const __hokMonth=dateLabel(S.turn).month;
const __hokSeason=e=>!e.months||e.months.includes(__hokMonth); /* 2.92: 季節外れのほっこり（冬に真夏のアイス等）を出さない */
if(!Array.isArray(S.flags.hokSeen))S.flags.hokSeen=[];
let __hokPool=HOKKORI.filter(e=>__hokSeason(e)&&!weekEvUsed("hok:"+e.id)&&!S.flags.hokSeen.includes(e.id)); /* 2.92: 一度出たほっこりは一巡するまで出さない（同じ月の繰り返し防止） */
if(!__hokPool.length){S.flags.hokSeen=S.flags.hokSeen.filter(id=>{const x=HOKKORI.find(y=>y.id===id);return !(x&&__hokSeason(x))});__hokPool=HOKKORI.filter(e=>__hokSeason(e)&&!weekEvUsed("hok:"+e.id)&&!S.flags.hokSeen.includes(e.id))}
if(!__hokPool.length)return false;
const ev=__hokPool[rnd(0,__hokPool.length-1)];weekEvMark("hok:"+ev.id);S.flags.hokSeen.push(ev.id);__adminNextNo="HK-"+ev.id;
 const SPOT_BY_HOK={hok_library:"library",hok_ayu:"nakagawa"};visitSpot(SPOT_BY_HOK[ev.id]);
const metIds=HEROINES.filter(h=>S.met[h.id]).map(h=>h.id);
const hid=(ev.img&&S.met[ev.img])?ev.img:(metIds.length?metIds[rnd(0,metIds.length-1)]:"sakura");const h=hero(hid);
S.aff[hid]=clamp(S.aff[hid]+5);S.stats.stress=clamp(S.stats.stress-10);S.lastMeet[hid]=S.turn;
unlockMem(ev.id);addLog("「"+ev.title+"」（"+h.short+" 好感度+5、ストレス-10）");
const text=ev.text.replaceAll("{hero}",h.short);
const hv=(S.turn%2===0)?"smile":"shy";
playNovel([{hero:hid,who:"　",variant:hv,text:"――「"+ev.title+"」"},{hero:hid,who:"　",variant:hv,text,speechHero:["hok_granny","hok_dagashi","hok_umbrella","hok_ice"].includes(ev.id)?null:hid}],()=>{show("screen-game");render();done()},"♡ イベント");
return true;
}
/* ================= RICE SHOWER（2.50新ストーリー「黒羽に眠る風」・競走馬観世音） ================= */
function riceshowerTry(done){
 if(!S||!S.flags)return false;
 if(HEROINES.filter(h=>S.met[h.id]).length<2)return false;
 if(S.flags.riceYear===gradeOf(S.turn))return false;
 if(Math.random()>=0.5)return false;
 riceshowerEvent(done);
 return true;
}
function riceshowerEvent(done){
 if(!S){if(done)done();return}
 if(!S.flags)S.flags={};
 S.flags.riceYear=gradeOf(S.turn);__adminNextNo="RS-001";
 unlockMem("mem_riceshower");
 const month=dateLabel(S.turn).month;
 const season=(month>=3&&month<=5)?"spring":(month>=6&&month<=8)?"summer":(month>=9&&month<=11)?"autumn":"winter";
 const img="assets/riceshower-"+season+".webp";
 const sWord={spring:"桜が散り終わり、若葉の匂いがし始めた頃",summer:"紫陽花が咲き、強い日差しが草原を照らす頃",autumn:"紅葉が山を染め、澄んだ風が吹く頃",winter:"雪化粧の城址が白く光る、静かな頃"}[season];
 HEROINES.forEach(h=>{if(S.met[h.id]){S.aff[h.id]=clamp(S.aff[h.id]+4);S.lastMeet[h.id]=S.turn}});
 S.stats.stress=clamp(S.stats.stress-12);
 addLog("黒羽の出来事「黒羽に眠る風（ライスシャワー）」（出会ったヒロイン全員 好感度+4）");
 const L=[
 {who:"　",text:"――"+sWord+"。放課後の教室で、あかりが興奮気味に切り出した。"},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"ねえねえ、知ってる？　中野内のキャンプ場の入り口にさ、馬のお観音様があるんだって！"},
 {hero:"sakura",who:"桜井 さくら",text:"馬の……お観音様？"},
 {hero:"akari",who:"星野 あかり",text:"『競走馬観世音』って言うんだって。うちの店のお客さんが教えてくれたの。競馬の馬を供養するお堂なんだって"},
 {hero:"yuki",who:"月島 ゆき",text:"……ああ。ライスシャワーの供養塔がある場所ね"},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"ゆき、知ってるの！？"},
 {hero:"yuki",who:"月島 ゆき",text:"名前だけは。競馬に詳しいわけじゃないけど、あの馬の話は、本で読んだことがあるから"},
 {hero:"sakura",who:"桜井 さくら",text:"どんな馬なの？"},
 {hero:"yuki",who:"月島 ゆき",text:"一言で言うと、みんなに愛された、黒い馬。……ねえ、今度の日曜、行ってみない？　お堂の先は草原が広がっていて、ピクニックにもいい場所だよ"},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"行く行く！　お弁当は私が張り切っちゃうよ！"},
 {hero:"sakura",who:"桜井 さくら",variant:"smile",text:"じゃあ、お菓子は私が持っていくね。和菓子、包んでいく"},
 {hero:"rin",who:"藤原 りん",text:"私は……お花を持っていこう。供養塔があるなら、手を合わせたいから"},
 {who:"　",text:"こうして日曜日、中野内行きが決まった。馬のお観音様と、伝説の名馬の話。最初は軽い遠足のつもりだった。"},
 {who:"　",img:img,text:"――国道294号を北へ。レジャー施設の入り口の脇に、小さなお堂が静かに建っていた。"},
 {hero:"akari",who:"星野 あかり",text:"あ、あれじゃない？　ほら、入り口のところ！"},
 {hero:"sakura",who:"桜井 さくら",text:"小さいお堂……。あ、窓の形、見て"},
 {hero:"rin",who:"藤原 りん",text:"蹄鉄の形だね。馬の足につける、あの鉄"},
 {hero:"yuki",who:"月島 ゆき",text:"扉もそう。ここが『競走馬観世音』。競馬の関係者の人たちが、有志で建てたお堂だって聞いてる"},
 {hero:"sakura",who:"桜井 さくら",text:"お堂の脇の石碑……『ライスシャワー号』って、刻まれてる"},
 {hero:"yuki",who:"月島 ゆき",text:"うん。ここが、あの馬の供養塔"},
 {hero:"sakura",who:"桜井 さくら",text:"お花が……新しいのがある。昨日か今日、誰か来たんだね"},
 {hero:"rin",who:"藤原 りん",text:"命日でもないのに、花が絶えないんだ……"},
 {hero:"yuki",who:"月島 ゆき",text:"ライスシャワーはね、1989年生まれの、黒鹿毛の牡馬。黒くて大きな、長距離が得意な馬だったの"},
 {hero:"yuki",who:"月島 ゆき",text:"有名になったのは2つの大レース。1992年の菊花賞で『ミホノブルボン』の三冠を、1993年の天皇賞（春）で『メジロマックイーン』の3連覇を、いずれもレコードタイムで止めてしまったの"},
 {hero:"akari",who:"星野 あかり",text:"うわ……。勝ったのに、悪者みたいな言われよう？"},
 {hero:"yuki",who:"月島 ゆき",text:"『関東の刺客』『黒い刺客』。そんなあだ名まで付いた。でもね、憎まれ役で終わらなかったのが、この馬のすごいところ"},
 {hero:"yuki",who:"月島 ゆき",text:"その後しばらく勝てなくなっても、どのレースでも手を抜かなかった。最後の直線で必ず追い込んでくる走りを何年も見せ続けたら、いつの間にか『みんなのライスシャワー』って呼ばれるようになってた"},
 {hero:"sakura",who:"桜井 さくら",variant:"smile",text:"みんな、応援したくなっちゃうね"},
 {hero:"yuki",who:"月島 ゆき",text:"そして1995年の春、天皇賞でついに復活の優勝。何年も待ち続けたファンが、スタンドで泣いたって話が残ってる"},
 {hero:"rin",who:"藤原 りん",variant:"smile",text:"よかった……。本当に、よかったね"},
 {hero:"yuki",who:"月島 ゆき",text:"……でも、その年の6月4日。宝塚記念のレースの途中で、この馬は脚を骨折して、そのまま……安楽死になった"},
 {hero:"akari",who:"星野 あかり",text:"……え。復活した、ばっかりだったのに……"},
 {hero:"yuki",who:"月島 ゆき",text:"京都の競馬場には碑があって、『疾走の馬、青嶺の魂となり』って刻まれてる。供養してくれる場所は全国に5か所あって、ここ黒羽は、その1つなんだよ"},
 {hero:"akari",who:"星野 あかり",text:"ねえ、ずっと気になってたんだけど、なんで黒羽なの？　この馬、北海道生まれで、関東の厩舎だったんでしょ？"},
 {hero:"yuki",who:"月島 ゆき",text:"お堂は、競馬関係の有志の人たちが建てたって言われてる。そしてライスシャワー自身にも縁がある。現役の頃、休養の放牧で、この辺りの牧場に来ていたことがあるって、地元に伝わってるんだ"},
 {hero:"sakura",who:"桜井 さくら",text:"じゃあ、この馬は、本当にこの町の空気を吸ってたんだね"},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"黒羽の『黒』と、黒い刺客の『黒』……。なんか、運命みたいじゃない？"},
 {hero:"rin",who:"藤原 りん",text:"みんなで、手を合わせよう。……走りきった馬に、ありがとうって"},
 {who:"　",text:"4人と並んで、静かに目を閉じた。風が草を揺らし、お堂の絵馬がかすかに鳴った。"},
 {hero:"sakura",who:"桜井 さくら",text:"……ねえ、なんだか、風が歌ってるみたい"},
 {hero:"yuki",who:"月島 ゆき",text:"忘れないでいてくれる人がいる限り、その馬はまだ、みんなの中で走ってる。それが供養だよ、きっと"},
 {hero:"rin",who:"藤原 りん",text:"黒羽の風の中で、安らかにね"},
 {who:"　",img:img,text:"――お堂を後にして、草原へ。持ってきたお弁当を広げた。"},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"はい、みんなこっち向いて！　記念写真撮るよー！"},
 {hero:"yuki",who:"月島 ゆき",text:"……ねえ、この写真の端っこ。なんだか、黒い馬が一緒に写ってる気がしない？"},
 {hero:"rin",who:"藤原 りん",variant:"smile",text:"え……。あ、本当。光の加減かな。でも、なんだか嬉しい"},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"決まりだね。この写真のタイトルは『黒羽に眠る風』！"},
 {hero:"sakura",who:"桜井 さくら",variant:"smile",text:"今日は来てよかった。知らないまま通り過ぎちゃうところだった"},
 {hero:"rin",who:"藤原 りん",text:"6月4日……。命日の頃に、また花を持ってこようよ。みんなで"},
 {hero:"yuki",who:"月島 ゆき",text:"その頃は、もう初夏だね。……{first}、今日の話、覚えておいてね。忘れないことが、あの馬への一番の供養なんだから"},
 {player:true,text:"ああ。黒羽に眠る風の話は、ずっと覚えてる"},
 {who:"　",text:"夕日に染まる国道を、5人で歩いて帰った。背中の向こうで、今日も静かに、黒羽の風が吹いていた。"}
 ];
 playNovel(L,()=>{stopMp3File();show("screen-game");render();if(done)done()},"🐴 黒羽に眠る風");
 playMp3File("bgm/song05.mp3","event");
}
/* ================= LOCAL EVENTS（黒羽・大田原の地元ミニイベント） ================= */
/* 3.20: 制服の複数人イベント「放課後の教室」。出会ったヒロインが3人以上で
   たまに発生する。各メンバーのセリフで表情画像が出る（複数人シーンの到達手段）。
   私服デートではなく制服の場面なので、全員が表情画像になる */
function uniformGroupEvent(done,lead){
 const members=HEROINES.filter(function(h){return S.met[h.id]});
 if(members.length<3){if(done)done();return}
 const ids=members.map(function(h){return h.id});
 const LINES={
  sakura:{text:"「今日も楽しい一日だったね！　みんなでいると、教室まで明るく見えるよ」",expr22:null},
  akari:{text:"「あははは！　もう、笑いが止まらないよ！」",expr22:"smile"},
  yuki:{text:"「えへへ……。みんなと一緒だと、なんだか照れちゃうな」",expr22:"shySmile"},
  rin:{text:"「ふふ。……ね、今の見てた？　ウインクしちゃった」",expr22:"wink"}};
 members.forEach(function(m){S.aff[m.id]=clamp(S.aff[m.id]+3);S.lastMeet[m.id]=S.turn});
 S.stats.stress=clamp(S.stats.stress-6);
 addLog("放課後の教室（"+members.map(function(m){return m.short}).join("・")+"）");
 const scenes=[];
 if(lead)scenes.push({sys:true,text:lead});
 scenes.push({hero:ids[0],who:"　",variant:"normal",group:ids,text:"放課後の教室。机を並べて、ヒロインたちが集まっていた。窓から入る夕日が、制服のブレザーをほんのり染めている。"});
 members.forEach(function(m){
  const L=LINES[m.id]||{text:"「うん、今日もいい放課後だったね」",expr22:null};
  const sc={hero:m.id,who:m.name,variant:"normal",group:ids,duoVariant:"normal",text:m.short+L.text,speechHero:m.id};
  if(L.expr22)sc.expr22=L.expr22;
  scenes.push(sc);
 });
 scenes.push({hero:ids[0],who:"　",variant:"normal",group:ids,text:"みんなの笑い声が、夕日の教室に響いた。こんな放課後が、ずっと続けばいいのに――そう思った。"});
 __adminNextNo="UG-classroom";
 playNovel(scenes,function(){stopMp3File();show("screen-game");render();if(done)done()},"🏫 放課後の教室");
}
function localEvent(done,lead){
 if(typeof nurseTownIntercept==="function"&&nurseTownIntercept(done,lead))return;
 if(riceshowerTry(done))return;
 const month=dateLabel(S.turn).month;
 if(!S.localSeen)S.localSeen=[];
 const inSeason=e=>!e.months||e.months.includes(month);
 let pool=LOCAL_EVENTS.filter(e=>inSeason(e)&&!S.localSeen.includes(e.id));
 if(!pool.length){S.localSeen=S.localSeen.filter(id=>{const e=LOCAL_EVENTS.find(x=>x.id===id);return !(e&&inSeason(e))});pool=LOCAL_EVENTS.filter(e=>inSeason(e)&&!S.localSeen.includes(e.id))}
 if(!pool.length)pool=LOCAL_EVENTS.filter(inSeason);
 if(!pool.length){if(done)done();return}
 const metIds0=HEROINES.filter(h=>S.met[h.id]).map(h=>h.id);
 /* 3.20: 出会ったヒロインが3人以上なら、たまに制服の複数人イベントを出す */
 if(metIds0.length>=3&&Math.random()<0.12){uniformGroupEvent(done,lead);return}
 if(!metIds0.length){const sp=pool.filter(e=>!e.text.includes("{hero}"));if(!sp.length){const scenes=[];if(lead)scenes.push({sys:true,text:lead});scenes.push({who:"　",text:"その週は一人で黒羽の町を歩いた。知らない道の先に、まだ見ぬ出会いが待っている気がした。"});playNovel(scenes,()=>{stopMp3File();show("screen-game");render();done()},"🏮 黒羽の出来事");return}pool=sp} /* 2.59: 出会う前は一人の出来事だけ */
 const ev=pool[rnd(0,pool.length-1)];S.localSeen.push(ev.id);__adminNextNo="LC-"+ev.id;
 if(typeof localMemHook==="function")localMemHook(ev);
 const SPOT_BY_LOCAL={ozeki_kinenhi:"ozeki",ungan_zazen:"unganji",ungan_kouyou:"unganji",daioji:"daioji",yana:"nakagawa",gohou:"gohou",yoichi:"yoichi",library_seki:"library",joseki_bench:"joseki",illumi:"joseki",basho_yakata:"basho_yakata",kagetsu_mae:"kagetsu",gelato:"yoichi",ayu_shioyaki:"nakagawa",ayu_tsukami:"nakagawa",haiku:"basho_yakata",ajisai:"joseki",ajisai_light:"joseki",ajisai_sketch:"joseki",daioji_saho:"daioji",ungan_bridge:"unganji",yoichi_den:"yoichi",kurohacha:"yoichi"};visitSpot(SPOT_BY_LOCAL[ev.id]);
 const metIds=metIds0;
 if(!metIds.length){ /* 2.59: 一人の黒羽の出来事（ヒロインを登場させない） */
  S.stats.stress=clamp(S.stats.stress+((ev.fx&&ev.fx.stress)||-6));
  addLog("黒羽の出来事「"+ev.title+"」（一人で）");
  const scenes=[];
  if(lead)scenes.push({sys:true,text:lead});
  if(ev.pic)scenes.push({who:"　",img:ev.pic,text:"――"+ev.title+"。その景色を、目に焼き付けた。"});
  scenes.push({who:"　",text:ev.text});
  playNovel(scenes,()=>{stopMp3File();show("screen-game");render();done()},"🏮 黒羽の出来事");
  const LOCAL_SONGS_S={gohou:"song13",yana:"song36",ayu_shioyaki:"song36",ayu_tsukami:"song36",ozeki_kinenhi:"song30",ungan_zazen:"song37",ungan_kouyou:"song37",ungan_bridge:"song37"};if(LOCAL_SONGS_S[ev.id])playMp3File("bgm/"+LOCAL_SONGS_S[ev.id]+".mp3","local");
  return;
 }
 const hid=(ev.img&&S.met[ev.img])?ev.img:(metIds.length?metIds[rnd(0,metIds.length-1)]:"sakura");const h=hero(hid);
 const fx=ev.fx||{};const affD=fx.aff||4;
 S.aff[hid]=clamp(S.aff[hid]+affD);S.stats.stress=clamp(S.stats.stress+(fx.stress||-6));S.lastMeet[hid]=S.turn;addRel(hid,{close:2});
 addLog("黒羽の出来事「"+ev.title+"」（"+h.short+" 好感度+"+affD+"）");
 const text=ev.text.replaceAll("{hero}",h.short);
 const scenes=[];
 if(lead)scenes.push({sys:true,text:lead});
 if(ev.pic)scenes.push({who:"　",img:ev.pic,text:"――"+ev.title+"。その景色を、目に焼き付けた。"});
 const sc2={hero:hid,who:"　",variant:"smile",text,speechHero:hid};
 if(ev.expr22)sc2.expr22=ev.expr22; /* 3.20: 表情直指定をシーンへ受け渡す */
 scenes.push({hero:hid,who:"　",variant:"normal",text:"――黒羽の出来事「"+ev.title+"」"},sc2);
 playNovel(scenes,()=>{stopMp3File();show("screen-game");render();done()},"🏮 黒羽の出来事");const LOCAL_SONGS={gohou:"song13",yana:"song36",ayu_shioyaki:"song36",ayu_tsukami:"song36",ozeki_kinenhi:"song30",ungan_zazen:"song37",ungan_kouyou:"song37",ungan_bridge:"song37"};if(LOCAL_SONGS[ev.id])playMp3File("bgm/"+LOCAL_SONGS[ev.id]+".mp3","local");
}
/* ================= KUHI（松尾芭蕉の句碑めぐり・大田原市公式ページ掲載の10か所） ================= */
function kuhiEvent(done,lead){
 if(!S.kuhi)S.kuhi=[];
 const rest=KUHI.filter(k=>!S.kuhi.includes(k.no));
 if(!rest.length){localEvent(done,lead);return}
 const k=rest[0];S.kuhi.push(k.no);visitSpot("kuhi"+k.no);__adminNextNo="KB-"+k.no;
 unlockMem("mem_kuhi"+String(k.no).padStart(2,"0"));if(k.no===8)unlockMem("mem_op15");
 const metIds=HEROINES.filter(h=>S.met[h.id]).map(h=>h.id);
 if(!metIds.length){ /* 2.59: 一人の句碑めぐり */
  S.stats.stress=clamp(S.stats.stress-5);
  const doneAll=S.kuhi.length>=10;
  addLog("句碑めぐり「"+k.spot+"」（一人で、"+S.kuhi.length+"/10）");
  const scenes=[];
  if(lead)scenes.push({sys:true,text:lead});
  scenes.push({who:"　",img:KUHI_IMGS[k.no],video:KUHI_VIDEOS[k.no],text:"――"+k.spot+"。石に刻まれた句が、静かに迎えてくれた。"});
  scenes.push({who:"　",text:k.spot+"へ。一人、石に刻まれた句を声に出して読んだ。\n\n「"+k.haiku+"」\n\n"+k.note});
  scenes.push({who:"　",text:doneAll?"…これで10か所、全部回った。黒羽の町が、少しだけ自分の町になった気がする":"あと"+(10-S.kuhi.length)+"か所。全部回れたら、きっと黒羽のことがもっと好きになる"});
  if(doneAll)scenes.push({sys:true,text:"🎉 句碑10か所をすべて巡りました！実績「句碑めぐり制覇」を達成。思い出がアルバムに追加されました。"});
  playNovel(scenes,()=>{if(doneAll){unlockMem("mem_kuhi");unlockAch("kuhi_master")}show("screen-game");render();done()},"🗿 句碑めぐり");
  return;
 }
 const hid=S.met.yuki?"yuki":(metIds.length?metIds[rnd(0,metIds.length-1)]:"sakura");const h=hero(hid);
 S.aff[hid]=clamp(S.aff[hid]+5);S.stats.stress=clamp(S.stats.stress-5);S.lastMeet[hid]=S.turn;addRel(hid,{close:2});
 const doneAll=S.kuhi.length>=10;
 addLog("句碑めぐり「"+k.spot+"」（"+S.kuhi.length+"/10）");
 const scenes=[];
 if(lead)scenes.push({sys:true,text:lead});
 scenes.push({who:"　",img:KUHI_IMGS[k.no],video:KUHI_VIDEOS[k.no],text:"――"+k.spot+"。石に刻まれた句が、静かに迎えてくれた。"});
 scenes.push({hero:hid,who:"　",variant:"normal",text:"――句碑めぐり（"+S.kuhi.length+" / 10）「"+k.spot+"」"},
 {hero:hid,who:"　",variant:"normal",speechHero:null,text:k.spot+"へ。石に刻まれた句を、"+h.short+"と声に出して読んだ。\n\n「"+k.haiku+"」\n\n"+k.note},
 {hero:hid,who:h.name,variant:"smile",text:doneAll?"…これで10か所、全部回りましたね。黒羽の町が、少しだけ私たちの町になった気がします":"あと"+(10-S.kuhi.length)+"か所ですね。…全部回れたら、きっと黒羽のことがもっと好きになります"});
 if(doneAll)scenes.push({sys:true,text:"🎉 句碑10か所をすべて巡りました！実績「句碑めぐり制覇」を達成。思い出がアルバムに追加されました。"});
 playNovel(scenes,()=>{if(doneAll){unlockMem("mem_kuhi");unlockAch("kuhi_master")}show("screen-game");render();done()},"🗿 句碑めぐり");
}
/* ================= STORY ARCS（各ヒロイン8章立て） ================= */
function storyEvent(done){
 if(!S.story)S.story={sakura:0,akari:0,yuki:0,rin:0};
 const grade=gradeOf(S.turn);
 const cands=HEROINES.filter(h=>{const ci=S.story[h.id]||0;if(ci>=2&&grade<2)return false;if(ci>=3&&grade<3)return false;return S.met[h.id]&&STORY[h.id][ci]&&S.aff[h.id]>=STORY[h.id][ci].min})
  .sort((a,b)=>(S.aff[b.id]-S.aff[a.id])||(relOf(b.id).trust-relOf(a.id).trust)); /* 3.11: 好感度が同点なら信頼度が高い方を優先（全員100で先頭のさくらに固定され、他ヒロインの物語が進まなかった） */
 if(!cands.length)return false;
 const h=cands[0];const ch=STORY[h.id][S.story[h.id]||0];__adminNextNo="ST-"+h.id+"-"+((S.story[h.id]||0)+1);
 playNovel([{hero:h.id,who:"　",text:"――"+h.name+"の物語「"+ch.title+"」"}].concat(ch.scenes),
 ()=>{S.story[h.id]=(S.story[h.id]||0)+1;S.lastMeet[h.id]=S.turn;addHurt(h.id,-20);unlockMem("mem_story");if(h.id==="sakura"&&S.story.sakura===1){unlockMem("mem_op02");unlockMem("mem_op13")}
  addLog(h.short+"の物語「"+ch.title+"」が進んだ");show("screen-game");render();done()},"📖 "+h.short+"の物語");
 return true;
}
/* scheduled events keyed by turn */
function scheduledMap(){return {2:evWalkHome,3:evGymClass,4:evRooftopRumor,5:evSakuraTree,6:evSports,7:evSpeech,8:evBallGame,9:evRainyLibrary,10:evPool,11:evStudyGroup,12:evTanabata,13:evSummerPlan,14:evTest,15:evSea,16:evBirthdayAkari,17:evPhoneCall,18:evSummer,19:evPlanetarium,20:evAquariumNight,21:evSenko,22:evNurse,23:evBirthdaySakura,24:evCulturePrep,25:evShopping,26:evCulture,27:evCleanup,28:evHalloween,29:evTripPrep,30:evTrip,31:evConcert,32:evMomiji,33:evBirthdayYuki,34:evSki,35:evSnowDay,36:evXmas,37:evHatsumode,38:evMarathon,39:evIllumination,40:evExam,41:evSetsubun,42:evBirthdayRin,43:evChocoEve,44:evValentine,45:evYosegaki,46:evWhiteDay,47:evRooftopEve}}
function scheduledEvent(){
const t=turnInYear(S.turn);const g=gradeOf(S.turn);
if((t===2||t===4)&&g!==1)return null;      /* 入学直後の出来事は1年次のみ */
if((t===45||t===47)&&g!==3)return null;    /* 卒業間際の出来事は3年次のみ */
if(schedDone(g,t))return null; /* 2.91: 今年もう出た行事は出さない（年に1回） */
if(t===18&&S.flags.fireworksYear===g){markSchedDone(g,t);return null} /* 2.92: 今年花火大会を見た年は夏祭りを重ねない（旧セーブ対策） */
const M=scheduledMap();
const fn=M[t]?M[t]:null;
if(!fn)return null;
markSchedDone(g,t); /* 2.91: 発生時に記録（月曜で出れば金曜は出ない） */
/* 2.36 季節の風景：年1回必ず発生し、季節動画（season-*.mp4）が必ず見られる導入シーン */
if(fn&&SEASON_INTRO[t]){const intro=SEASON_INTRO[t];return function(done){playNovel(intro.scenes,function(){fn(done)},intro.tag)}}
return fn;
}
const SEASON_INTRO={
5:{tag:"🌸 季節の風景・桜の下",scenes:[{who:"　",img:"assets/sakura.webp",text:"――春。黒羽城址公園の桜が、今年も満開になった。"},{who:"　",img:"assets/sakura.webp",text:"花びらが風に舞う。黒羽の町の春は、いつもここから始まる気がする。"}]},
15:{tag:"🌻 季節の風景・夏",scenes:[{who:"　",img:"assets/akari-sea.webp",text:"――夏。那珂川の水面が、強い日差しに光っていた。"},{who:"　",img:"assets/akari-sea.webp",text:"鮎の季節だ。川原のやなの方から、香ばしい匂いが流れてくる。"}]},
32:{tag:"🍁 季節の風景・紅葉",scenes:[{who:"　",img:"assets/rin-date.webp",text:"――秋。那須神社の参道が、紅葉で赤く染まっていた。"},{who:"　",img:"assets/rin-date.webp",text:"落ち葉を踏む音が、やけに静かに響く。"}]},
35:{tag:"❄️ 季節の風景・雪の日",scenes:[{who:"　",img:"assets/yuki-winter.webp",text:"――冬。黒羽の町に、静かに雪が降り積もっていた。"},{who:"　",img:"assets/yuki-winter.webp",text:"羽田沼の白鳥たちは、寒くないのだろうか。"}]}
};
function evWalkHome(done){unlockMem("mem_walkhome");
playNovel([{who:"　",text:"放課後、校門でさくらと鉢合わせた。入学してまだ間もない、夕日の下校路。"},
{hero:"sakura",who:"桜井 さくら",text:"ねえ、途中まで一緒でもいい？…昔みたいにさ"},
{who:"　",text:"並んで歩く帰り道。ランドセルの頃と変わらないはずなのに、隣のさくらが少しだけ大人に見えた。",choices:[
 {label:"「毎日一緒に帰ろう」",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+7)}},
 {label:"「たまにならいいよ」",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+3)}}]},
{hero:"sakura",who:"桜井 さくら",variant:"shy",text:"…ありがとう。卒業するまで、あと何回こうして帰れるんだろうね。…大事にしなきゃね"}],
()=>{stopMp3File();S.lastMeet.sakura=S.turn;addLog("夕日の下校路をさくらと歩いた");show("screen-game");render();done()},"🌇 夕日の下校路");playMp3File("bgm/song16.mp3","event")}
function evTanabata(done){unlockMem("mem_tanabata");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("yuki");
playNovel([{who:"　",text:"七夕。校舎の笹に、みんなの短冊が揺れていた。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"願い事、書いた？…私はね、内緒。言ったら叶わなくなっちゃうから"},
{who:"　",text:"短冊を結ぶ彼女の横顔を見ながら思った。この人の願いが叶うなら、自分の願いは半分でいい、と。",choices:[
 {label:"「君の願いが叶いますように、と書いた」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9)}},
 {label:"「合格祈願にしたよ」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+4);S.stats.gakuryoku=clamp(S.stats.gakuryoku+3)}}]},
{hero:cand.id,who:cand.name,variant:"smile",text:"…ふふ、ありがとう。じゃあ私も、あなたの願いが叶うように、星にお願いしておくね"}],
()=>{S.lastMeet[cand.id]=S.turn;addLog("七夕に"+cand.short+"と短冊を結んだ");show("screen-game");render();done()},"🎋 七夕")}
function evHalloween(done){unlockMem("mem_halloween");
playNovel([{who:"　",text:"ハロウィン。生徒会主催の仮装パーティーが、夕方の校舎で始まった。"},
{hero:"rin",who:"藤原 りん",variant:"shy",text:"…どう？魔女の仮装。生徒会長らしくない？…今日くらいは、許して"},
{hero:"rin",who:"藤原 りん",text:"お菓子をくれなきゃ、イタズラするわよ。…なんて、練習してみただけ。似合ってた？",choices:[
 {label:"「すごく似合ってる」",effect:()=>{S.aff.rin=clamp(S.aff.rin+9)}},
 {label:"「お菓子、どうぞ」手作りクッキーを渡す",effect:()=>{S.aff.rin=clamp(S.aff.rin+7);S.skills.ryouri=clamp(S.skills.ryouri+3)}}]},
{who:"　",text:"カボチャの明かりに照らされた校舎は、いつもと違う顔をしていた。仮装を脱いだりんの笑顔が、一番のご褒美だった。"}],
()=>{S.lastMeet.rin=S.turn;S.met.rin=true;addLog("ハロウィンパーティー（りん 好感度アップ）");show("screen-game");render();done()},"🎃 ハロウィン")}
function evSnowDay(done){unlockMem("mem_snow");unlockMem("mem_op09");
playNovel([{who:"　",img:"assets/op09.webp",text:"朝から雪が降り積もった日。学校は静まり返り、図書室は一年で一番静かだった。"},
{hero:"yuki",who:"月島 ゆき",variant:"date",text:"…来てくれたんですね。雪の日は、みんな早く帰るから…。図書室は、私と、あなただけです"},
{hero:"yuki",who:"月島 ゆき",variant:"shy",text:"…ねえ、今日は特別に、私の小説の続き、読みますか？…雪の日の、あなたにだけ"},
{who:"　",text:"窓の外では雪が静かに降り積もり、物語の声だけが、暖かい図書室に響いていた。"}],
()=>{stopMp3File();S.aff.yuki=clamp(S.aff.yuki+9);S.lastMeet.yuki=S.turn;S.met.yuki=true;S.stats.stress=clamp(S.stats.stress-8);addLog("雪の日の図書室（ゆき 好感度+9）");show("screen-game");render();done()},"❄️ 雪の日の図書室");playMp3File("bgm/song11.mp3","snow")}
function evRooftopRumor(done){unlockMem("mem_rooftop_rumor");
playNovel([{who:"　",text:"昼休み、屋上への階段の前で、先輩たちの噂話が聞こえた。"},
{hero:"rin",who:"藤原 りん",text:"「卒業式の日、校舎の屋上で告白すると、その恋は必ず実る」――この学園に代々伝わる神話よ"},
{hero:"rin",who:"藤原 りん",text:"屋上は普段、立入禁止。でも卒業式の日だけ、生徒会が鍵を開ける決まりなの。…信じるかどうかは、あなた次第ね"},
{who:"　",text:"屋上の伝説。その言葉が、胸の奥に小さく灯った。卒業までの目標が、一つ増えた気がした。"}],
()=>{addLog("屋上の伝説を聞いた");show("screen-game");render();done()},"🏫 屋上の伝説")}
function evPool(done){unlockMem("mem_pool");const win=S.stats.undou+rnd(-8,8)>=50;
playNovel([{who:"　",text:"水泳大会。プールサイドは声援で熱気に包まれていた。"},
{hero:"akari",who:"星野 あかり",variant:"pool",text:"自由形、{call}も出るんでしょ？水の中でも負けないからね！"},
{who:"　",text:win?"号砲とともに飛び込む。結果は見事に上位入賞！クラスの人気者になった気分だ。":"懸命に泳いだが入賞は逃した。それでも、夏の始まりの水しぶきは最高に気持ちよかった。"},
{hero:"akari",who:"星野 あかり",variant:"smile",text:win?"やるじゃん！プールでも陸でも、{call}は私のライバルだね！":"お疲れ！夏はまだ始まったばかりだよ。海もプールも、今年は遊び尽くそうね！"}],
()=>{S.aff.akari=clamp(S.aff.akari+(win?9:6));S.lastMeet.akari=S.turn;S.met.akari=true;HEROINES.forEach(h=>{if(h.id!=="akari"&&S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+2)});addLog("水泳大会（活躍がみんなの評価に波及）");show("screen-game");render();done()},"🏊 水泳大会")}
function evSea(done){unlockMem("mem_sea");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
if(cand&&cand.id==="akari")unlockMem("mem_seaside");if(cand&&cand.id==="yuki")unlockMem("mem_seayuki");
playNovel([{who:"　",text:"夏休み、クラスのみんなで海へ行った。"},
{hero:cand.id,who:cand.name,variant:"sea",text:"見て見て、波！夏って感じだね。…ねえ、こういう日が、ずっと続けばいいのに"},
{hero:cand.id,who:"　",text:"スイカ割り、ビーチバレー、夕日の波打ち際。帰りのバスでは、みんなぐっすり眠っていた。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"…今日のこと、卒業しても覚えてる。私、絶対に忘れないから"}],
()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8);S.lastMeet[cand.id]=S.turn;HEROINES.forEach(h=>{if(S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+2)});addLog("海の一日（"+cand.short+" 好感度+8）");show("screen-game");render();done()},"🌊 海の一日")}
function evNurse(done){unlockMem("mem_nurse");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
if(cand&&cand.id==="akari")unlockMem("mem_nurse2");
playNovel([{who:"　",text:cand.name+"が風邪で学校を休んだ。プリントを届けに、家を訪ねることにした。"},
{hero:cand.id,who:cand.name,variant:"sick",text:"…わざわざ来てくれたの？ごめんね、こんな姿…。でも、すごく嬉しい"},
{who:"　",text:"冷えピタを貼り替えて、台所でおかゆを作る。不器用な味だったはずなのに、彼女は完食してくれた。",choices:[
 {label:"「早く元気になってね」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9)}},
 {label:"「寝てなきゃダメだよ」優しく叱る",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+11)}}]},
{hero:cand.id,who:cand.name,variant:"sick",text:"…看病してもらうの、初めて。…ねえ、元気になったら、今度は私が恩返しするね"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-5);addLog(cand.short+"の看病をした（好感度アップ）");show("screen-game");render();done()},"🤒 看病イベント")}
function birthdayEvent(h,giftLine,done){unlockMem("mem_birthday");
playNovel([{who:"　",text:"今日は"+h.name+"の誕生日（"+h.profile.birthday+"）。プロフィールで覚えていた日だ。"},
{hero:h.id,who:h.name,variant:"shy",text:"え…覚えててくれたの？"},
{who:"　",text:"何を渡そう？彼女の好物はプロフィールにあったはず…。",choices:[
 {label:"好物の「"+h.profile.giftName+"」を渡す",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+14);addRel(h.id,{trust:5,close:6});pushHistory(h.id,"birthday","誕生日に好物を贈った日")}},
 {label:"💐 小さな花束を渡す",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+9);addRel(h.id,{trust:3,close:4});pushHistory(h.id,"birthday","誕生日に花束を贈った日")}},
 {label:"用意できなかった…言葉で祝う",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+4);addRel(h.id,{trust:1});pushHistory(h.id,"birthday_light","誕生日を言葉だけで祝った日")}}]},
{hero:h.id,who:h.name,variant:"smile",text:giftLine},
{hero:h.id,who:"　",text:"誕生日を覚えていてくれること。それが何より嬉しいのだと、彼女の笑顔が語っていた。"}],
()=>{S.lastMeet[h.id]=S.turn;S.met[h.id]=true;addHurt(h.id,-20);checkProfileUnlocks();addLog(h.short+"の誕生日を祝った");show("screen-game");render();done()},"🎂 誕生日")}
function evBirthdaySakura(done){birthdayEvent(hero("sakura"),"桜の小物、探してくれたんだ…！ありがとう、大事にするね！",done)}
function evBirthdayAkari(done){birthdayEvent(hero("akari"),"スポーツドリンク一ケース！？分かってるじゃん、{call}！",done)}
function evBirthdayYuki(done){birthdayEvent(hero("yuki"),"星空の栞…。私の好きな物、覚えててくれたんですね…",done)}
function evBirthdayRin(done){birthdayEvent(hero("rin"),"高級チョコ…。ふふ、よく知ってるのね。…ありがとう",done)}
function evSki(done){unlockMem("mem_ski");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("akari");
if(cand&&cand.id==="rin")unlockMem("mem_skirin");
playNovel([{who:"　",text:"冬のスキー合宿。雪山は一面の銀世界だった。"},
{hero:cand.id,who:cand.name,variant:"ski",text:"うわっ…！ちょっと、手、貸して…！"},
{who:"　",text:"転びそうになった"+cand.short+"の手を、とっさに掴んだ。雪の冷たさの中で、その手だけが温かかった。"},
{hero:cand.id,who:"　",variant:"ski",text:"リフトに並んで座る二人。眼下に広がる銀世界と、少し曇るゴーグル。合宿の夜は、ロッジの暖炉の前で他愛ない話が続いた。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"…ありがと。…ねえ、この手、リフトが着くまで、このままでいい？"}],
()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9);S.lastMeet[cand.id]=S.turn;addLog("スキーで"+cand.short+"と接近（好感度+9）");show("screen-game");render();done()},"🎿 スキー合宿")}
function evHatsumode(done){unlockMem("mem_hatsumode");unlockMem("mem_op19");S.flags.hatsumodeDone=true;
const cand=HEROINES.filter(h=>S.met[h.id]&&S.aff[h.id]>=30).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];
if(!cand){playNovel([{who:"　",text:"初詣。家族と神社へ行き、卒業までの無事を祈った。今年は勝負の年だ。"}],()=>{show("screen-game");render();done()},"⛩️ 初詣");return}
playNovel([{who:"　",img:"assets/op19.webp",text:"新年。思い切って"+cand.name+"を初詣に誘った。"},
{hero:cand.id,who:cand.name,variant:"winter",text:"おみくじ、引こう？…私はね、恋愛成就をお願いしたの。…なんて、内緒だよ？"},
{who:"　",text:"絵馬に願い事を書く彼女の横顔。何を書いたのかは、卒業までの秘密だと言った。",choices:[
 {label:"「俺も同じ願いにした」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+10)}},
 {label:"「学業成就にしたよ」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+5);S.stats.gakuryoku=clamp(S.stats.gakuryoku+4)}}]}],
()=>{S.lastMeet[cand.id]=S.turn;rippleHurt(cand.id,6);addLog("初詣に"+cand.short+"と行った");show("screen-game");render();done()},"⛩️ 初詣")}
function evWhiteDay(done){unlockMem("mem_whiteday");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"ホワイトデー。バレンタインのお返しに、少し奮発した贈り物を用意した。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"え、私に…？こんなに素敵なの、いいの？…ありがとう。卒業まで、あと少しだね"},
{hero:cand.id,who:"　",text:"卒業は、もう目の前。伝えたい気持ちが、胸の中で静かに膨らんでいく。"}],
()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8);S.lastMeet[cand.id]=S.turn;addLog("ホワイトデーに"+cand.short+"へお返し（好感度+8）");show("screen-game");render();done()},"🤍 ホワイトデー")}
function evRooftopEve(done){
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"卒業式を明日に控えた放課後。屋上への階段の前を通ると、扉が少しだけ開いていた。"},
{hero:cand.id,who:cand.name,variant:"ending",text:"…明日の今頃、ここで何かが変わる気がするの。ねえ、卒業式の最後――屋上に、来てくれる？"},
{who:"　",text:"夕日に染まる屋上。1年間のすべてが、明日の一日に集まっていく。――神話の扉が、開こうとしていた。"}],
()=>{addLog("卒業前日、屋上への誘いを受けた");show("screen-game");render();done()},"🌇 卒業前日・屋上の誘い")}
function evSports(done){unlockMem("mem_festival_sport");const win=S.stats.undou+rnd(-8,8)>=55;
playNovel([{who:"　",text:"体育祭当日。クラス対抗リレーのアンカーに選ばれた。"},{hero:"sakura",who:"桜井 さくら",variant:"gym",text:"開会前のグラウンド。体操着姿のさくらが、ハチマキを結び直してくれた。「転んでも、最後まで走る{call}が見たいな」"},{hero:"akari",who:"星野 あかり",variant:"gym",text:"バトンは{call}に託すから！全力で走って！"},
{who:"　",text:win?"あかりからのバトンを受け取り、全力で駆け抜けた――ゴールテープを切った瞬間、クラス中が沸いた！":"懸命に走ったが、わずかの差で2位。悔しいけれど、あかりは笑った。「ナイスラン！」"},
{hero:"akari",who:"星野 あかり",variant:"gym",text:win?"やったー！！{call}最高！…ね、来年はもうないんだよね。だから今日のこと、絶対忘れない。":"負けても、いい汗かいたね！これが青春ってやつだよ！"}],
()=>{S.aff.akari=clamp(S.aff.akari+(win?10:6));S.lastMeet.akari=S.turn;S.met.akari=true;if(win)HEROINES.forEach(h=>{if(h.id!=="akari"&&S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+2)});addLog("体育祭（あかり 好感度+"+(win?10:6)+(win?"、活躍が全員の評価に波及":"")+"）");show("screen-game");render();done()},"🏃 体育祭")}
function evTest(done){unlockMem("mem_test");const good=S.stats.gakuryoku+rnd(-8,8)>=55;const red=!good&&S.stats.gakuryoku<35;
const scenes=[{who:"　",text:"期末テストの結果が返ってきた。"},{who:"　",text:good?"順位は大きくアップ！努力が実を結んだ。":red?"赤点だった…。放課後、補習が言い渡された。":"順位は伸び悩んだ…。次はもっと頑張ろう。"},
{hero:"yuki",who:"月島 ゆき",text:good?"すごいですね…。図書室で頑張っていたの、私、知ってますよ。":red?"…補習、私も付き合います。図書室で、特訓しましょう":"…大丈夫です。勉強は、裏切りませんから。次は一緒に頑張りましょう"}];
if(red)scenes.push({hero:"yuki",who:"　",text:"補習の日々。ゆきの教え方は丁寧で、夕日の図書室が少しだけ好きになった。学力も少し取り戻した。"});
playNovel(scenes,
()=>{S.aff.yuki=clamp(S.aff.yuki+(good?9:red?8:5));S.lastMeet.yuki=S.turn;S.met.yuki=true;if(red)S.stats.gakuryoku=clamp(S.stats.gakuryoku+6);addLog(red?"期末テスト赤点→補習（ゆきと特訓、学力+6）":"期末テスト（ゆき 好感度+"+(good?9:5)+"）");show("screen-game");render();done()},"📝 期末テスト")}
function evSummer(done){unlockMem("mem_summer");
const cand=HEROINES.filter(h=>S.met[h.id]&&S.aff[h.id]>=35).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];
if(!cand){playNovel([{who:"　",text:"夏祭りの夜。友達と屋台を回り、花火を見上げた。来年は誰かと来たいな、と思った。"}],()=>{show("screen-game");render();done()},"🎆 夏祭り");return}
playNovel([{who:"　",text:"夏祭りの夜。思い切って"+cand.name+"を誘った。"},{hero:cand.id,who:cand.name,variant:"yukata",text:"わあ…きれい。誘ってくれてありがとう。…ねえ、来年も、こうして見られるかな"},
{who:"　",text:"花火の音に紛れて、彼女の横顔を見た。この夏のことは、きっと忘れない。"},
{hero:cand.id,who:"　",text:"帰り道、屋台で買ったラムネを分け合った。祭りの喧騒が遠ざかるにつれて、二人の影だけが提灯の明かりに長く伸びていた。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"…ねえ、今の花火、見た？…私はずっと、横顔、見てたかも。…なんて、内緒だよ"}],
()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+10);S.lastMeet[cand.id]=S.turn;S.dates++;addLog("夏祭りに"+cand.short+"と行った（好感度+10）");show("screen-game");render();done()},"🎆 夏祭り")}
function evCulture(done){unlockMem("mem_culture");const good=S.stats.geijutsu>=50||S.stats.miryoku>=55;
playNovel([{who:"　",text:"文化祭当日。クラスの出し物は大盛況だった。午後は自由時間。誰と回るかで、放課後の空気が変わりそうだ。",choices:[
 {label:"りんと一緒に校内を回る",effect:()=>{S.aff.rin=clamp(S.aff.rin+6);rippleHurt("rin",6)}},
 {label:"クラスの出し物を最後まで手伝う",effect:()=>{HEROINES.forEach(h=>{if(S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+2)})}}]},
{hero:"rin",who:"藤原 りん",variant:"gyouji",text:good?"見事だったわ。あなたの働き、生徒会長として保証する。…個人的にも、ね。":"お疲れさま。準備は大変だったけど…悪くない文化祭だったわね"},
{who:"　",text:"夜。後夜祭の校庭では焚き火が揺れ、フォークダンスの輪ができていた。"},
{hero:"rin",who:"藤原 りん",variant:"shy",text:"…誘ってくれるの？…ふふ、いいわ。今日くらいは、生徒会長じゃなく、ただの女の子でいさせて"},
{hero:"rin",who:"藤原 りん",variant:"smile",text:"…フォークダンス、意外と上手だったのね。…来年はもうない文化祭。あなたと回れて、よかった"},
{who:"　",text:"焚き火が小さくなる頃、りんと二人、静まり返った校舎を見上げた。「祭りの後って、少しだけ卒業みたいね」りんが小さく言った。"},
{who:"　",text:"夕日の校庭で片付けを終えた時、達成感と少しの寂しさが混じった。"}],
()=>{S.aff.rin=clamp(S.aff.rin+(good?10:6));S.lastMeet.rin=S.turn;S.met.rin=true;addLog("文化祭（りん 好感度+"+(good?10:6)+"）");show("screen-game");render();done()},"🎭 文化祭")}
function evTrip(done){unlockMem("mem_trip");
playNovel([{who:"　",text:"修学旅行。班行動で古い街並みを歩いた。"},
{hero:"yuki",who:"月島 ゆき",text:"この街の本屋さん、古い文学全集があって…。…あ、ごめんなさい、私だけ楽しんで…"},
{hero:"akari",who:"星野 あかり",text:"ねえ、将来さ、{call}は何してるんだろうね。…私は、{call}の近くにいたいな。なんてね！"},
{who:"　",text:"夜、布団の中で将来の話をした。夢、進路、そして――言い出せない気持ちの話。"},
{hero:"rin",who:"藤原 りん",text:"…静かにしなさい、先生が見回りに来るわ。…でも、もう少しだけ、話していたい気もするの"},
{who:"　",text:"卒業はまだ先だと思っていたのに、時間は静かに進んでいた。"},
{who:"　",text:"翌朝の自由行動。昨夜の約束通り、古い街の小さな本屋と甘味処を回った。旅行の思い出は、予定表にない時間ほど鮮やかに残った。"}],
()=>{HEROINES.forEach(h=>{if(S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+3)});addLog("修学旅行（出会った全員 好感度+3）");show("screen-game");render();done()},"🚌 修学旅行")}
function evXmas(done){unlockMem("mem_xmas");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"クリスマスイブの放課後。イルミネーションが街を彩っていた。"},{hero:cand.id,who:cand.name,variant:"winter",text:"これ…ささやかだけど、プレゼント。開けるのは家に帰ってからね？"},
{who:"　",text:"家で包みを開けると、手編みのマフラーだった。不器用な編み目が、なんだか嬉しかった。"}],
()=>{const bonus=S.stats.miryoku>=60?3:0;S.aff[cand.id]=clamp(S.aff[cand.id]+9+bonus);S.lastMeet[cand.id]=S.turn;rippleHurt(cand.id,5);addLog("クリスマスに"+cand.short+"と贈り物交換（好感度+"+(9+bonus)+(bonus?"、身だしなみの良さも好印象":"")+"）");show("screen-game");render();done()},"🎄 クリスマス")}
function evValentine(done){
const cand=HEROINES.filter(h=>S.met[h.id]&&S.aff[h.id]>=50).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];
if(!cand){playNovel([{who:"　",text:"バレンタインデー。下駄箱には…義理チョコが一つ。来年こそは、と思ったが来年はもうないのだった。"}],()=>{show("screen-game");render();done()},"💝 バレンタイン");return}
unlockMem("mem_valentine");
playNovel([{who:"　",text:"バレンタインデー。下駄箱を開けると、手作りチョコと小さなカードがあった。"},
{who:"　",text:"カードには、少し震える字でこう書かれていた。『試作品を食べてくれた人へ。本番は、気持ちも本命です』"},{hero:cand.id,who:cand.name,variant:"shy",text:"…本命、です。受け取ってください。卒業式の日、桜の木の下で…待ってます"}],
()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8);S.lastMeet[cand.id]=S.turn;rippleHurt(cand.id,6);addLog("バレンタインに"+cand.short+"から本命チョコ（好感度+8、他の子の傷心度アップ）");show("screen-game");render();done()},"💝 バレンタイン")}

function evSpeech(done){unlockMem("mem_speech");const good=S.stats.gakuryoku>=45||S.skills.bungaku>=35;
playNovel([{who:"　",text:"弁論大会。体育館に全校生徒が集まり、クラス代表の弁論が始まった。"},
{hero:"yuki",who:"月島 ゆき",variant:"shy",text:"…私の番です。…震えてますけど、聞いててください。…私の言葉で、私の気持ちを、伝えます"},
{who:"　",text:"ゆきの弁論のテーマは『本と人をつなぐもの』。小さな声で始まった言葉は、やがて体育館中を静かにさせた。"},
{who:"　",text:good?"自分の弁論も、練習の成果が出た。言葉を磨く日々が、壇上で報われた気がした。":"自分の弁論は緊張で早口になってしまった。それでも、最後まで言い切れたことが小さな自信になった。",choices:[
 {label:"ゆきを真っ先に称える",effect:()=>{S.aff.yuki=clamp(S.aff.yuki+9)}},
 {label:"出場者全員に拍手を送る",effect:()=>{HEROINES.forEach(h=>{if(S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+3)})}}]},
{hero:"yuki",who:"月島 ゆき",variant:"smile",text:"…終わりました…。…あなたの顔が見えたから、最後まで言えたんです。…ありがとう"}],
()=>{S.lastMeet.yuki=S.turn;S.met.yuki=true;if(good)S.skills.bungaku=clamp(S.skills.bungaku+4);addLog("弁論大会（ゆきの弁論に感動"+(good?"、自分の弁論も好評":"")+"）");show("screen-game");render();done()},"🎤 弁論大会")}
function evPlanetarium(done){unlockMem("mem_planetarium");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"夏休み。市のプラネタリウムの特別投影に、"+cand.name+"を誘った。"},
{hero:cand.id,who:cand.name,variant:"planet",video:PLANET_VIDEOS[cand.id],text:"わあ…満天の星。…暗闇って、少しドキドキするね"} /* 3.29: 静止画の後にプラネタリウム動画 */,
{who:"　",text:"ドームいっぱいの星空。解説の声が遠くなり、隣の彼女の呼吸だけが近くに聞こえた。",choices:[
 {label:"そっと手を握る",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+11)}},
 {label:"星の名前を教える",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8);S.stats.gakuryoku=clamp(S.stats.gakuryoku+3)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…今日の星空、忘れない。…卒業しても、同じ星を見ようね"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-6);addLog("プラネタリウムに"+cand.short+"と行った");show("screen-game");render();done()},"🔭 プラネタリウム")}
function evIllumination(done){unlockMem("mem_illumination");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("rin");
playNovel([{who:"　",text:"冬の夕方。駅前のイルミネーションが、今年も始まった。帰り道、"+cand.name+"と光のトンネルを歩く。"},
{hero:cand.id,who:cand.name,variant:"winter",text:"…点灯の瞬間、一緒に見られてよかった。…ねえ、こういう景色って、誰と見るかで全然違うの"},
{who:"　",text:"冷たい空気の中で、白い息と温かい光。受験の重さも、卒業へのカウントダウンも、この瞬間だけは遠くに感じた。",choices:[
 {label:"「来年も一緒に見よう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+10)}},
 {label:"温かい飲み物を買って渡す",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8);S.skills.kidate=clamp(S.skills.kidate+3)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…ありがとう。…この冬の光、私の物語の、大事な場面にするね"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-7);addLog("冬のイルミネーションを"+cand.short+"と見た");show("screen-game");render();done()},"✨ 冬のイルミネーション")}
function evBallGame(done){unlockMem("mem_ballgame");const win=S.stats.undou>=45;
playNovel([{who:"　",text:"球技大会。体育館はクラス対抗の熱気に包まれていた。"},
{hero:"akari",who:"星野 あかり",variant:"gym",text:"決勝だよ！{call}のシュートが鍵だから。…緊張してる？大丈夫、私がパスを回すから！"},
{who:"　",text:"試合は一進一退。残り10秒、同点。あかりからのパスが、目の前に転がってきた。"},
{who:"　",text:win?"放ったシュートは、リングに吸い込まれた――逆転優勝！体育館の歓声が天井を揺らした。":"シュートはリングに弾かれた。あと一歩で優勝を逃し、床に座り込むクラスメイトたちと悔しさを分け合った。"},
{hero:"akari",who:"星野 あかり",variant:"smile",text:win?"やったぁ！！見た！？{call}のシュート、鳥肌立った！…ねえ、私たち、いいコンビだね":"惜しかった…！でも最後まで走り切った。{call}の頑張り、私はちゃんと見てたよ"}],
()=>{S.aff.akari=clamp(S.aff.akari+(win?9:6));S.lastMeet.akari=S.turn;S.met.akari=true;addLog("球技大会（あかり 好感度+"+(win?9:6)+"）");show("screen-game");render();done()},"🏀 球技大会")}
function evMarathon(done){unlockMem("mem_marathon");unlockMem("mem_ev03");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
const good=S.stats.tairyoku>=50;
playNovel([{who:"　",text:"冬のマラソン大会。冷たい風の中、白い息を吐きながら長いコースを走っていた。"},
{hero:cand.id,who:cand.name,variant:"winter",text:"はぁ、はぁ…。ちょっと、ペース落としてもいい…？"},
{who:"　",text:"歩きかけた"+cand.short+"の隣に、そっと並んでペースを合わせた。言葉はなくても、並んで走るだけで不思議と足が軽くなった。",choices:[
 {label:"「ゴールは二人で切ろう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9)}},
 {label:"「先に行って、ゴールで待ってる」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+4)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:good?"…ゴール、できた…。隣にいてくれたからだよ。ありがとう":"…完走できたの、あなたのペースのおかげ。…冬の空が、こんなに綺麗だったなんて"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-4);addLog("マラソン大会で"+cand.short+"と伴走した");show("screen-game");render();done()},"🏃 マラソン大会")}

function evAquariumNight(done){unlockMem("mem_aquarium");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("yuki");
playNovel([{who:"　",text:"夏休みの夜。水族館の夜間開館に、思い切って"+cand.name+"を誘った。"},
{hero:cand.id,who:cand.name,variant:"planet",text:"夜の水族館…。昼と全然違う。…クラゲが、星みたいに光ってる"},
{who:"　",text:"青い闇の中で、水槽の光だけが二人を照らしていた。誰もいない大水槽の前で、時間が止まったみたいだった。",choices:[
 {label:"「来年も、また来よう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+10)}},
 {label:"「…綺麗だね」彼女を見て言う",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+12)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…今日のこと、私の物語の、大事な1ページにする。…連れてきてくれて、ありがとう"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-6);addLog("水族館の夜間開館に"+cand.short+"と行った");show("screen-game");render();done()},"🐠 水族館の夜")}
function evMomiji(done){unlockMem("mem_momiji");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"秋の放課後。通学路の坂道が、紅葉で真っ赤に染まっていた。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"見て、すごい色…。ねえ、少しだけ、寄り道してかない？"},
{who:"　",text:"自販機で温かい缶コーヒーを買って、ベンチで分け合った他愛ない時間。卒業まで、あと何回こんな放課後があるんだろう。",choices:[
 {label:"「卒業しても、また見に来よう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9)}},
 {label:"「今の景色、写真に撮ろう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+7)}}]},
{hero:cand.id,who:cand.name,variant:"smile",text:"…うん、約束。来年の秋も、その次の秋も。…ねえ、今日は帰りたくないな、少しだけ"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-8);addLog("紅葉の坂道で"+cand.short+"と寄り道した");show("screen-game");render();done()},"🍁 紅葉の放課後")}
function evYosegaki(done){unlockMem("mem_yosegaki");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("rin");
playNovel([{who:"　",text:"卒業アルバムの寄せ書きを集める日。教室は、少しだけセンチメンタルな空気だった。"},
{hero:cand.id,who:cand.name,variant:"smile",text:"私のページ、もう書いた？…私はね、あなたのページに、一番大事な一文を書いたの"},
{who:"　",text:"こっそり覗くと、彼女の字でこう書かれていた。――『屋上で、待ってる』。たった一文が、胸を熱くした。",choices:[
 {label:"「俺も、同じ気持ちだよ」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+10)}},
 {label:"「卒業式の日、必ず行く」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+12)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…じゃあ、約束ね。アルバムに書いた言葉は、消えないんだから。…卒業式の日、屋上で"}],
()=>{S.lastMeet[cand.id]=S.turn;addHurt(cand.id,-20);addLog("卒業アルバムの寄せ書きで"+cand.short+"と約束した");show("screen-game");render();done()},"📖 卒業アルバムの寄せ書き")}

function evSakuraTree(done){unlockMem("mem_sakuratree");
playNovel([{who:"　",text:"昼休み。校庭の「伝説の桜」の下で、さくらが一人、木を見上げていた。"},
{hero:"sakura",who:"桜井 さくら",text:"この桜、小さい頃からずっと見てきたけど…卒業の年になると、見え方が違うね"},
{who:"　",text:"花びらが舞う中で、さくらが小さく笑った。",choices:[
 {label:"「卒業式の日も、ここで会おう」",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+8)}},
 {label:"「その前に、屋上だね」",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+6)}}]},
{hero:"sakura",who:"桜井 さくら",variant:"shy",text:"…うん、約束。桜の下でも、屋上でも。…{call}となら、どこでも特別だよ"}],
()=>{S.lastMeet.sakura=S.turn;addLog("伝説の桜の下でさくらと約束した");show("screen-game");render();done()},"🌸 伝説の桜の下で")}
function evCulturePrep(done){unlockMem("mem_cultureprep");
playNovel([{who:"　",text:"文化祭まで、あと少し。放課後の教室は、段ボールと絵の具の匂いがした。"},
{hero:"rin",who:"藤原 りん",variant:"gyouji",text:"準備は順調？…看板の文字、あなたの字が一番丁寧だから、任せたいの"},
{hero:"akari",who:"星野 あかり",text:"こっちは模擬店の試食係、募集中だよ！{call}、第一号ね！"},
{who:"　",text:"祭りの前のざわめき。誰と準備を進めるかで、当日の景色が変わる気がした。",choices:[
 {label:"りんと看板を仕上げる",effect:()=>{S.aff.rin=clamp(S.aff.rin+7);S.met.rin=true;S.lastMeet.rin=S.turn}},
 {label:"あかりと模擬店の試食をする",effect:()=>{S.aff.akari=clamp(S.aff.akari+7);S.met.akari=true;S.lastMeet.akari=S.turn}}]},
{who:"　",text:"夕日が差す教室で、文化祭への期待が少しずつ形になっていった。"}],
()=>{addLog("文化祭準備の放課後を過ごした");show("screen-game");render();done()},"🎨 文化祭準備")}
function evExam(done){unlockMem("mem_exam");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("yuki");
playNovel([{who:"　",text:"受験まで、あとわずか。ピリッとした空気の図書室で、"+cand.short+"が小さな包みを差し出した。"},
{hero:cand.id,who:cand.name,variant:"winter",text:"合格お守り。…私とお揃いなの。だから、絶対に一緒に受かろうね"},
{who:"　",text:"お守りを握りしめると、不思議と落ち着いた。隣で頑張る人がいる。それだけで、冬の勉強は乗り越えられた。",choices:[
 {label:"「一緒に合格しよう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9);S.stats.gakuryoku=clamp(S.stats.gakuryoku+4)}},
 {label:"「卒業式の日、屋上で報告しよう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+11)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…うん。…卒業式の日が、少しだけ楽しみになった。…ありがとう"}],
()=>{S.lastMeet[cand.id]=S.turn;addLog(cand.short+"から合格お守りをもらった");show("screen-game");render();done()},"📿 合格お守り")}
function evChocoEve(done){unlockMem("mem_chocoeve");
playNovel([{who:"　",text:"放課後、家庭科室から甘い匂い。さくらが、バレンタインのチョコ作りを練習していた。"},
{hero:"sakura",who:"桜井 さくら",variant:"shy",text:"あ、見ちゃった？…じゃあ、試食係に任命します。…本番は、もっと上手く作るからね"},
{who:"　",text:"少し焦げた試作品。でも、その不器用さごと、気持ちが伝わってくる味だった。",choices:[
 {label:"「本番が楽しみだ」",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+9)}},
 {label:"「試作品で十分美味しいよ」",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+7);S.skills.ryouri=clamp(S.skills.ryouri+2)}}]},
{hero:"sakura",who:"桜井 さくら",variant:"smile",text:"…ほんと？じゃあ本番は、もっとドキドキさせちゃうかも。…待っててね"}],
()=>{S.lastMeet.sakura=S.turn;S.met.sakura=true;addLog("バレンタイン直前、さくらのチョコ試食係になった");show("screen-game");render();done()},"🍫 チョコ作りの試食係")}

function evRainyLibrary(done){unlockMem("mem_rainylibrary");
playNovel([{who:"　",text:"梅雨入りした放課後。激しい雨で下校できず、図書室に足止めされた。"},
{hero:"yuki",who:"月島 ゆき",variant:"club",text:"…雨、止みそうにないですね。…よかったら、その本、読み終わるまで隣にいますよ"},
{who:"　",text:"雨の音だけが響く図書室。隣の席で静かにページをめくるゆきと、言葉の少ない時間を分け合った。",choices:[
 {label:"「雨の日も悪くないね」",effect:()=>{S.aff.yuki=clamp(S.aff.yuki+9)}},
 {label:"おすすめの本を教えてもらう",effect:()=>{S.aff.yuki=clamp(S.aff.yuki+7);S.skills.bungaku=clamp(S.skills.bungaku+4)}}]},
{hero:"yuki",who:"月島 ゆき",variant:"shy",text:"…雨が止むのが、少しだけ惜しいなんて…。…初めて思いました"}],
()=>{S.lastMeet.yuki=S.turn;S.met.yuki=true;S.stats.stress=clamp(S.stats.stress-7);addLog("梅雨の図書室でゆきと過ごした");show("screen-game");render();done()},"☔ 梅雨の図書室")}
function evSenko(done){unlockMem("mem_senko");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("akari");
playNovel([{who:"　",text:"夏休みも終わりに近づいた夕方。河原で"+cand.name+"と線香花火をすることになった。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"見て…小さい火花。落ちそうで、落ちない。…ねえ、この時間、なんだか私たちみたいだね"},
{who:"　",text:"線香花火の玉が、最後にぽとりと落ちるまで、二人とも息を止めて見守っていた。夏が終わる音がした。",choices:[
 {label:"「来年の夏も、一緒にやろう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+10)}},
 {label:"「卒業しても、忘れないよ」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8)}}]},
{hero:cand.id,who:cand.name,variant:"smile",text:"…約束だよ。…小さい約束ほど、大事にしたいんだ。…ありがとう、今日誘ってくれて"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-6);addLog("線香花火を"+cand.short+"とした");show("screen-game");render();done()},"🎇 線香花火の夜")}
function evConcert(done){unlockMem("mem_concert");
playNovel([{who:"　",text:"秋の放課後。音楽室からピアノの音が漏れていた。扉を開けると、りんが一人で弾いていた。"},
{hero:"rin",who:"藤原 りん",variant:"club",text:"…あら、聞いてたの？…じゃあ、特等席へどうぞ。今日の曲は、まだ誰にも聴かせていないの"},
{hero:"rin",who:"藤原 りん",variant:"club",text:"この曲、卒業式の日に弾きたいと思って練習してるの。…屋上で聴かせられたら、それが一番なんだけど"},
{who:"　",text:"夕日に染まる音楽室。ピアノの音が、卒業までの時間を静かに数えているようだった。",choices:[
 {label:"「卒業式の日、必ず聴きに行く」",effect:()=>{S.aff.rin=clamp(S.aff.rin+10)}},
 {label:"静かに最後まで聴く",effect:()=>{S.aff.rin=clamp(S.aff.rin+8);S.stats.kansei=clamp(S.stats.kansei+4)}}]},
{hero:"rin",who:"藤原 りん",variant:"shy",text:"…ありがとう。…あなたに聴いてもらうと、不思議と間違えないの。…本番も、隣で聴いててね"}],
()=>{S.lastMeet.rin=S.turn;S.met.rin=true;S.stats.stress=clamp(S.stats.stress-5);addLog("音楽室でりんのピアノを聴いた");show("screen-game");render();done()},"🎹 秋の音楽室コンサート")}
function evSetsubun(done){unlockMem("mem_setsubun");
playNovel([{who:"　",text:"節分。生徒会企画の豆まきイベントで、鬼役を引き受けることになった。"},
{hero:"rin",who:"藤原 りん",variant:"gyouji",text:"鬼は外、福は内！…逃げても無駄よ。生徒会長の豆は、本気なんだから"},
{who:"　",text:"本気の豆から本気で逃げ回り、校舎中に笑い声が響いた。卒業を前に、少しだけ子供に戻れた気がした。",choices:[
 {label:"最後は捕まって、福を分けてもらう",effect:()=>{S.aff.rin=clamp(S.aff.rin+9)}},
 {label:"鬼のまま、みんなにお菓子を配る",effect:()=>{HEROINES.forEach(h=>{if(S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+3)});S.aff.rin=clamp(S.aff.rin+6)}}]},
{hero:"rin",who:"藤原 りん",variant:"smile",text:"…ふふ、お疲れさま、鬼さん。…福はね、分け合うものよ。…あなたの分は、特別に多めにしておいたわ"}],
()=>{S.lastMeet.rin=S.turn;S.met.rin=true;addLog("節分の豆まきで鬼役をした");show("screen-game");render();done()},"👹 節分と豆まき")}
function evGymClass(done){unlockMem("mem_gymclass");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("akari");
playNovel([{who:"　",text:"体育の授業。体育祭に向けて、二人三脚の練習が始まった。ペアは、"+cand.name+"。"},
{hero:cand.id,who:cand.name,variant:"gym",text:"足首、結ぶね。…せーの、で歩くよ。右、左、右、左…！"},
{who:"　",text:"最初は息が合わず転びかけた。とっさに肩を組むと、近づいた距離に少しだけドキドキした。",choices:[
 {label:"「卒業まで、この調子で歩こう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9)}},
 {label:"「本番は優勝だね」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+6);S.stats.undou=clamp(S.stats.undou+3)}}]},
{hero:cand.id,who:cand.name,variant:"gym",text:"…やった、揃った！ねえ、体操着の私たち、なんだかいいコンビじゃない？"}],
()=>{S.lastMeet[cand.id]=S.turn;S.met[cand.id]=true;addLog("体育で"+cand.short+"と二人三脚の練習をした");show("screen-game");render();done()},"🏃 二人三脚の練習")}
function evStudyGroup(done){unlockMem("mem_study");
playNovel([{who:"　",text:"期末テストが近づき、放課後の図書室で勉強会が開かれた。"},
{hero:"yuki",who:"月島 ゆき",variant:"club",text:"…ここの公式、こう考えると分かりやすいんです。…教えるの、少しだけ楽しいかも"},
{hero:"sakura",who:"桜井 さくら",text:"休憩のお菓子、持ってきたよ！…勉強も大事だけど、息抜きも大事だからね"},
{who:"　",text:"教え合う声、シャーペンの音、窓の外の梅雨空。テスト勉強のはずの時間が、少しだけ特別だった。",choices:[
 {label:"ゆきに分からない所を教わる",effect:()=>{S.aff.yuki=clamp(S.aff.yuki+8);S.stats.gakuryoku=clamp(S.stats.gakuryoku+4)}},
 {label:"さくらのお菓子でみんなと休憩する",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+7);S.stats.stress=clamp(S.stats.stress-6)}}]}],
()=>{S.met.yuki=true;S.met.sakura=true;S.lastMeet.yuki=S.turn;addLog("期末前の勉強会に参加した");show("screen-game");render();done()},"📚 期末前の勉強会")}
function evSummerPlan(done){
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"夏休み直前。下校路で、夏の計画の話になった。"},
{hero:cand.id,who:cand.name,variant:"smile",text:"夏休み、{call}はどう過ごすの？…私はね、できれば、{call}と過ごす日を増やしたいな"},
{who:"　",text:"海、夏祭り、花火、宿題。短い夏の予定表に、二人の名前が少しずつ増えていく。",choices:[
 {label:"「夏祭り、一緒に行こう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8)}},
 {label:"「海にも行こう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+7)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…約束だよ。…この夏が、卒業しても忘れられない夏になりますように"}],
()=>{S.lastMeet[cand.id]=S.turn;addLog("夏休みの計画を"+cand.short+"と立てた");show("screen-game");render();done()},"🌻 夏休みの計画")}
function evPhoneCall(done){unlockMem("mem_phone");
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("sakura");
playNovel([{who:"　",text:"夏休みの夜。スマホが鳴った。"+cand.name+"からだった。"},
{hero:cand.id,who:cand.name,variant:"shy",text:"あ、もしもし？…ごめん、なんでもない用事なんだけど…。声、聞きたくなっちゃって"},
{who:"　",text:"他愛ない話が、気づけば1時間。花火の音、宿題の愚痴、明日の天気。切るきっかけが、なかなか見つからなかった。",choices:[
 {label:"「また明日も電話しよう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+9)}},
 {label:"「夏祭り、楽しみにしてる」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+7)}}]},
{hero:cand.id,who:cand.name,variant:"smile",text:"…うん。…ねえ、電話の向こうの{call}、なんだか近く感じるね。…おやすみ、いい夢を"}],
()=>{S.lastMeet[cand.id]=S.turn;S.stats.stress=clamp(S.stats.stress-5);addLog("夏休みの夜、"+cand.short+"と長電話した");show("screen-game");render();done()},"📱 夏休みの夜の電話")}
function evShopping(done){unlockMem("mem_op05");
playNovel([{who:"　",text:"文化祭直前。出し物の買い出しで、放課後の商店街が賑わっていた。"},
{hero:"sakura",who:"桜井 さくら",variant:"date",text:"買い出しリスト、こっちは完了！…ねえ、帰りに寄り道してかない？短い時間でも、{call}となら楽しいの"},
{hero:"rin",who:"藤原 りん",text:"予算管理は完璧よ。…でも、たまには予算外の寄り道も、悪くないわね"},
{who:"　",text:"荷物で両手が塞がった帰り道。祭りの前のざわめきが、夕日の商店街に満ちていた。",choices:[
 {label:"さくらと寄り道する",effect:()=>{S.aff.sakura=clamp(S.aff.sakura+8);S.lastMeet.sakura=S.turn}},
 {label:"りんと予算の最終確認をする",effect:()=>{S.aff.rin=clamp(S.aff.rin+7);S.lastMeet.rin=S.turn}}]}],
()=>{S.met.sakura=true;S.met.rin=true;addLog("文化祭の買い出しに行った");show("screen-game");render();done()},"🛍️ 文化祭の買い出し")}
function evCleanup(done){
const cand=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0]||hero("rin");
playNovel([{who:"　",text:"文化祭の翌週。校舎の片付けと、小さな打ち上げの日。"},
{hero:cand.id,who:cand.name,variant:"smile",text:"終わっちゃったね、文化祭。…片付けって、少し寂しいけど、悪くない時間だよね"},
{who:"　",text:"看板を外し、机を戻し、写真を見返して笑う。祭りの余韻の中で、来年はもうないのだという実感が静かに湧いた。",choices:[
 {label:"「来年はもうない分、思い出にしよう」",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+8)}},
 {label:"片付けを最後まで手伝う",effect:()=>{S.aff[cand.id]=clamp(S.aff[cand.id]+6);S.stats.moral=clamp(S.stats.moral+3)}}]},
{hero:cand.id,who:cand.name,variant:"shy",text:"…ありがとう。…ねえ、片付けの後のジュース、奢るね。…二人で、乾杯しよ"}],
()=>{S.lastMeet[cand.id]=S.turn;addLog("文化祭の片付けと打ち上げをした");show("screen-game");render();done()},"🧹 文化祭の片付け")}
function evTripPrep(done){unlockMem("mem_tripprep");
playNovel([{who:"　",text:"修学旅行を前に、班決めとしおり作りの放課後。教室は旅行への期待でざわめいていた。"},
{hero:"rin",who:"藤原 りん",variant:"gyouji",text:"しおりの表紙、あなたの案が採用されたわ。…班も同じになったし、楽しみにしてる"},
{hero:"akari",who:"星野 あかり",text:"旅行先での自由行動、{call}と回る約束、忘れてないよね？"},
{who:"　",text:"旅行は始まる前から始まっていた。しおりの余白に、小さく「屋上の伝説、現地でも有効？」と誰かが書き込んでいた。",choices:[
 {label:"りんとしおりを仕上げる",effect:()=>{S.aff.rin=clamp(S.aff.rin+7);S.lastMeet.rin=S.turn}},
 {label:"あかりと自由行動の計画を立てる",effect:()=>{S.aff.akari=clamp(S.aff.akari+7);S.lastMeet.akari=S.turn}}]}],
()=>{stopMp3File();S.met.rin=true;S.met.akari=true;addLog("修学旅行の班決めとしおり作りをした");show("screen-game");render();done()},"🗺️ 修学旅行の準備");playMp3File("bgm/song12.mp3","trip")}
/* ================= DATE ================= */
function openDate(){
const cand=HEROINES.filter(h=>S.met[h.id]&&S.aff[h.id]>=15);
if(!cand.length){toast("まだデートに誘える相手がいない。まずは会話で仲良くなろう");return}
if(S.money<500){gameBusy=true;addLog("お金が足りずデートを断念した");playNovel([{sys:true,text:"所持金が足りません…。デートを断念しました。カフェのバイトで稼ごう。"},{player:true,text:"財布が…軽い。今週はデート、無理か…。"},{who:"　",text:"お金が足りず、デートは断念した。カフェのバイトで稼ぐのも、立派な青春だ。"}],()=>{show("screen-game");render();gameBusy=false},"💸 デート断念");return}
gameBusy=true;
setStage(null,"　","誰を誘おう？（好感度が高いほどOKされやすい）","💌 デートに誘う");
const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
cand.forEach(h=>{const b=document.createElement("button");b.textContent=h.name+"（好感度 "+S.aff[h.id]+"）";
b.onclick=()=>{ch.classList.add("hidden");pickPlace(h)};ch.appendChild(b)});
const cancel=document.createElement("button");cancel.textContent="やっぱりやめる";cancel.onclick=()=>{ch.classList.add("hidden");gameBusy=false;setStage(null,"　","デートはまた今度にしよう。","📅 "+dateLabel(S.turn).text)};ch.appendChild(cancel);
}
function pickPlace(h){
setStage(h.id,"　","行き先を選ぼう。相手の好みが大事。誘いが成功するかは、好感度・信頼度・魅力で決まるよ。お金も必要だ。","💌 行き先は？");
const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
const month=dateLabel(S.turn).month;const summer=month>=6&&month<=8;
PLACES.filter(p=>((p.id!=="sea"&&p.id!=="pool"&&p.id!=="river")||summer)&&(p.id!=="room"||(S.aff[h.id]>=60&&relOf(h.id).close>=35))).forEach(p=>{const b=document.createElement("button");b.textContent=p.name+"｜"+p.desc+"（"+dateCost(p.id)+"円）";
b.onclick=()=>{ch.classList.add("hidden");runDate(h,p)};ch.appendChild(b)});
const cancel=document.createElement("button");cancel.textContent="やっぱりやめる";cancel.onclick=()=>{ch.classList.add("hidden");gameBusy=false;setStage(null,"　","デートはまた今度にしよう。","📅 "+dateLabel(S.turn).text)};ch.appendChild(cancel); /* 3.09: 行き先を選ぶ画面でもやめられるように */
}
function runDate(h,p){
const r=relOf(h.id);const cost=dateCost(p.id);
let chance=42+S.aff[h.id]*0.45+r.trust*0.25+S.stats.miryoku*0.15;
if(S.flags["planned_"+h.id]){chance+=15;delete S.flags["planned_"+h.id]}
chance=Math.max(15,Math.min(96,chance));
if(!chanceRoll(chance)){
 S.aff[h.id]=clamp(S.aff[h.id]-2);addRel(h.id,{close:2});pushHistory(h.id,"declined","誘いを断られた日");
 addLog(h.short+"をデートに誘ったが予定が合わなかった（好感度-2）");beep(392,.15);
 playNovel([
 {hero:h.id,who:"　",variant:"date",text:p.name+"へ、"+h.name+"を誘ってみた。"},
 {hero:h.id,who:h.name,variant:"shy",text:"ごめんね、その日はどうしても都合がつかなくて…。…また誘ってくれたら、嬉しいな"},
 {player:true,text:"そっか…。仕方ない。また今度、誘ってみよう。"},
 {sys:true,text:"誘いは断られました。成功率は好感度・信頼度・魅力で決まります（今回は約"+Math.round(chance)+"%）。数値を上げても必ず成功するわけではありません。"}
 ],()=>{show("screen-game");render();gameBusy=false;nextTurn()},"💌 デートの誘い");
 return;
}
if(S.money<cost){toast("お金が足りない！（必要 "+cost+"円／所持 "+S.money+"円）バイトで稼ごう");gameBusy=false;setStage(h.id,"　","財布の中身が足りなかった…。バイトで稼いでから誘おう。","💸 お金不足");return}
S.money-=cost;
const liked=h.like.includes(p.id);
S.lastMeet[h.id]=S.turn;S.dates++;S.stats.stress=clamp(S.stats.stress-6);addHurt(h.id,-15);rippleHurt(h.id,6);
if(S.dates===1){unlockMem("mem_date1");unlockAch("first_date")}
pushHistory(h.id,"date",p.name+"デート");
 const SPOT_BY_PLACE={park:"joseki",library:"library",museum:"basho_yakata",river:"nakagawa"};visitSpot(SPOT_BY_PLACE[p.id]);
if(p.id==="room"){
 const delta=6;S.aff[h.id]=clamp(S.aff[h.id]+delta);addRel(h.id,{trust:4,close:6}); /* 2.82: 週2回選択に合わせ約半分 */
 unlockMem("mem_room");unlockAch("room");unlockCasualMem(h.id);
 addLog("お部屋デートに"+h.short+"を招いた（好感度+"+delta+"、信頼・親密アップ、"+cost+"円）");chime();
 const cookOk=S.skills.ryouri+rnd(-10,10)>=45;
 playNovel([
 {img:"assets/room-date.webp",who:"　",text:"日曜日。"+h.name+"が、少し緊張した顔で自宅の玄関に立っていた。――初めてのお部屋デート。"},
 {hero:h.id,who:h.name,variant:"date",text:"お、お邪魔します…。…へえ、これが"+pCall(h.id)+"の部屋かあ。…なんだか、ドキドキするね"},
 {player:true,text:"散らかってるけど、適当に座って。お昼、一緒に作ろうか？"},
 {hero:h.id,who:"　",variant:"date",text:cookOk?"キッチンに並んで立つ二人。手際よくできた手作りランチに、彼女の目が輝いた。":"慣れない二人での料理は少し焦げてしまったけれど、笑いながらのランチは格別だった。"},
 {hero:h.id,who:h.name,variant:"shy",text:"…ねえ、こういう休日もいいね。…また、来てもいい？"},
 {sys:true,text:"お部屋デートで親密度と信頼度が大きく上がりました。"}
 ],()=>{show("screen-game");render();gameBusy=false;nextTurn()},"🏠 お部屋デート");
 checkProfileUnlocks();return;
}
if(p.id==="tenmonkan"){ /* 2.76 ふれあいの丘天文館：ヒロインごとの星空デート（文字だけ） */
 const delta=liked?7:5;
 S.aff[h.id]=clamp(S.aff[h.id]+delta);addRel(h.id,{trust:3,close:4}); /* 2.82: 約半分 */
 unlockMem("mem_tenmonkan_"+h.id);unlockCasualMem(h.id);
 addLog("ふれあいの丘天文館へ"+h.short+"と星空デート（好感度+"+delta+"、"+cost+"円）");chime();
 const TM={
 sakura:[
  {hero:h.id,who:"　",variant:"planet",text:"日曜日。大田原市のふれあいの丘天文館。丘の上の天文台で、星空観望の夜が始まる。"},
  {hero:h.id,who:h.name,variant:"planet",video:PLANET_VIDEOS[h.id],text:"わあ、星が近い…！ねえ、あの明るいの、何座かな"},
  {player:true,text:"天文館の中に、天体シミュレーションの凄いソフトがあるみたい。知ってる？"},
  {hero:h.id,who:h.name,variant:"shy",text:"へえ、そんなのあるんだ。今度は昼間に来て、見てみようよ。…でも今は、本物の星がいいな。隣にいるし"},
  {hero:h.id,who:"　",variant:"smile",text:"望遠鏡をのぞく横顔と、降るような星空。帰り道、"+h.short+"が言った。「また来ようね、約束」"}],
 akari:[
  {hero:h.id,who:"　",variant:"planet",text:"日曜日。大田原市のふれあいの丘天文館。丘の上の天文台で、星空観望の夜が始まる。"},
  {hero:h.id,who:h.name,variant:"planet",video:PLANET_VIDEOS[h.id],text:"星空って、走った後の空みたいに澄んでるね！深呼吸すると、星の匂いがしそう"},
  {player:true,text:"天文館の中に、天体シミュレーションの凄いソフトがあるみたい。知ってる？"},
  {hero:h.id,who:h.name,variant:"smile",text:"シミュレーションかあ。でもさ、本物の空の下で深呼吸するのが一番だと思うな。…あ、流れ星！願い事、間に合った？"},
  {hero:h.id,who:"　",variant:"shy",text:"願い事は内緒、と笑う横顔。星空の下の"+h.short+"は、いつもより少しだけ静かだった。"}],
 yuki:[
  {hero:h.id,who:"　",variant:"planet",text:"日曜日。大田原市のふれあいの丘天文館。丘の上の天文台で、星空観望の夜が始まる。"},
  {hero:h.id,who:h.name,variant:"planet",video:PLANET_VIDEOS[h.id],text:"…星の光って、何年も前の光なんですよね。…不思議です。遠い昔の光が、今ここに届くなんて"},
  {player:true,text:"天文館の中に、天体シミュレーションの凄いソフトがあるみたい。知ってる？"},
  {hero:h.id,who:h.name,variant:"shy",text:"知ってます。…でも、画面の中の星より、今こうして隣で見る星の方が…ずっと、綺麗です"},
  {hero:h.id,who:"　",variant:"smile",text:"静かな丘の上、二人で見上げる星空。"+h.short+"の小さな声が、星明かりに溶けていった。"}],
 rin:[
  {hero:h.id,who:"　",variant:"planet",text:"日曜日。大田原市のふれあいの丘天文館。丘の上の天文台で、星空観望の夜が始まる。"},
  {hero:h.id,who:h.name,variant:"planet",video:PLANET_VIDEOS[h.id],text:"生徒会長として、たまには空を見上げる時間も必要ね。…ふふ、星がこんなに多いなんて"},
  {player:true,text:"天文館の中に、天体シミュレーションの凄いソフトがあるみたい。知ってる？"},
  {hero:h.id,who:h.name,variant:"shy",text:"あら、詳しいのね。…でも今夜は、知識より景色を楽しみましょう。…あなたの隣で"},
  {hero:h.id,who:"　",variant:"smile",text:"望遠鏡の向こうの土星と、隣の"+h.short+"の笑顔。どちらも、忘れられない夜になった。"}]
 };
 playNovel(TM[h.id]||TM.sakura,()=>{show("screen-game");render();gameBusy=false;nextTurn()},"🔭 ふれあいの丘天文館");
 checkProfileUnlocks();return;
}
const delta=liked?7:4;
S.aff[h.id]=clamp(S.aff[h.id]+delta);addRel(h.id,{trust:2,close:4}); /* 2.82: 約半分 */
addLog(p.name+"へ"+h.short+"とデート（好感度+"+delta+"、"+cost+"円）");chime();unlockCasualMem(h.id);
const dv=p.id==="sea"?"sea":p.id==="pool"?"pool":p.id==="river"?"sea":p.id==="planetarium"?"planet":"date";
playNovel([
{hero:h.id,who:"　",variant:dv,text:"日曜日。待ち合わせ場所に、少しおしゃれした"+h.name+"が現れた。"},
{hero:h.id,who:h.name,variant:dv,video:(p.id==="planetarium"?PLANET_VIDEOS[h.id]:undefined),text:liked?"ここ、来てみたかったの！誘ってくれてありがとう！":"今日はありがとう。あなたとだと、どこでも楽しいね"} /* 3.29: プラネタリウムデートは静止画の後に動画 */,
...(groupOutingScenes(h,p,dv)||doubleDateScenes(h,p,dv)||dateEncounterScenes(h,p,dv)),
{hero:h.id,who:"　",variant:dv,text:p.name+"で過ごした休日。帰り道、"+h.short+"が言った。"},
{hero:h.id,who:h.name,variant:"smile",text:liked?"今日のこと、ずっと覚えてる。…また誘ってね？":"また今度、別の場所にも行ってみたいな"}
],()=>{show("screen-game");render();gameBusy=false;nextTurn()},"💌 デート");
checkProfileUnlocks();
}

/* ================= NEW SYSTEMS（関係値・通知・履歴・実績・病気・連絡・追加イベント） ================= */
function kurobaneCount(){return S&&S.spots?Object.keys(S.spots).length:0}
function visitSpot(id){if(!id||!S)return;if(!S.spots)S.spots={};if(S.spots[id])return;S.spots[id]=true;const n=kurobaneCount();
 if(n>=5)unlockAch("kurobane1");if(n>=15)unlockAch("kurobane2");if(n>=KUROBANE_SPOTS.length)unlockAch("kurobane_full");
 if(id==="library")unlockMem("mem_op04");addLog("黒羽めぐり "+n+"/"+KUROBANE_SPOTS.length+" か所")}
function unlockAch(id){if(!S)return;if(!S.ach)S.ach=[];META.ach.add(id);persistMeta();if(S.ach.includes(id))return;S.ach.push(id);const a=ACHIEVEMENTS.find(x=>x.id===id);if(a)sysNotify("🏆 実績解除：「"+a.name+"」 "+a.desc,1)}
function relOf(hid){if(!S.rel)S.rel={};if(!S.rel[hid])S.rel[hid]={trust:10,close:5,jealous:0};return S.rel[hid]}
function addRel(hid,d){const r=relOf(hid);["trust","close","jealous"].forEach(k=>{if(d[k])r[k]=clamp(r[k]+d[k])});if(d.aff)S.aff[hid]=clamp(S.aff[hid]+d.aff)}
function rippleJealous(exceptId,d){HEROINES.forEach(h=>{if(h.id!==exceptId&&S.met[h.id]&&S.aff[h.id]>=40)addRel(h.id,{jealous:d})})}
function chanceRoll(pct){return Math.random()*100<pct}
function dateCost(pid){return {room:500,park:800,library:800,cafe:1200,movie:1800,amuse:3000,museum:1500,sports:2000,concert:2500,planetarium:2200,tenmonkan:1500,aquarium:2000,sea:1500,pool:1000,river:1200}[pid]||1500}
function pushHistory(hid,tag,label){if(!S.history)S.history={};if(!S.history[hid])S.history[hid]=[];S.history[hid].unshift({tag:tag,label:label,turn:S.turn});S.history[hid]=S.history[hid].slice(0,6)}
function lastHistoryLabel(hid){const hh=S.history&&S.history[hid];return hh&&hh.length?hh[0].label:null}
function profStageOf(hid){if(!S||!S.met[hid])return 0;const a=S.aff[hid];return a>=85?5:a>=70?4:a>=50?3:a>=30?2:1}
function checkProfileUnlocks(){if(!S)return;HEROINES.forEach(h=>{if(!S.met[h.id])return;const st=profStageOf(h.id);const prev=(S.profStage&&S.profStage[h.id])||0;if(st>prev){if(!S.profStage)S.profStage={};S.profStage[h.id]=st;if(prev>=1)sysNotify("📋 "+h.name+"さんのプロフィールで見られる項目が増えました！（開放度 Lv"+st+"）",1);if(st>=4)unlockAch("tel")}})}
let sysLineSeen=""; /* 2.79: タップで消した最新の通知（同じ通知は render で再表示しない） */
function sysNotify(msg,imp){if(!S)return;if(!S.notices)S.notices=[];if(S.notices[0]!==msg){S.notices.unshift(msg);S.notices=S.notices.slice(0,6)}if(imp)toast(msg);renderSys()}
function renderSys(){const el=$("sys-line");if(!el)return;const msg=(S&&S.notices&&S.notices[0])||"";if(!msg||msg===sysLineSeen){el.classList.add("hidden");return}el.textContent="🔔 "+msg;el.classList.remove("hidden")}
if($("sys-line"))$("sys-line").addEventListener("click",ev=>{ev.stopPropagation();if(S&&S.notices&&S.notices[0])sysLineSeen=S.notices[0];renderSys()});
function weeklyChecks(){
 if(!S)return;if(!S.prevAff)S.prevAff={};
 HEROINES.forEach(h=>{if(!S.met[h.id]){S.prevAff[h.id]=S.aff[h.id];return}
  const d=S.aff[h.id]-(S.prevAff[h.id]||0);
  if(d>=10)sysNotify("💗 "+h.name+"さんの好感度が急上昇中です！（この1週間で+"+d+"）",1);
  else if(d<=-6)sysNotify("💔 "+h.name+"さんの好感度が下がりました…（この1週間で"+d+"）",1);
  S.prevAff[h.id]=S.aff[h.id];
  const r=relOf(h.id);if(r.jealous>0)r.jealous=clamp(r.jealous-2);
  if(S.turn-S.lastMeet[h.id]>=6&&r.close>0)r.close=clamp(r.close-2);
 });
 checkProfileUnlocks();
 if(!S.sick){
  if(S.stats.tairyoku<=18)sysNotify("⚠ プレイヤーの体力が落ちています…放置すると病気で寝込んでしまいます。「休養する」で回復しましょう",1);
  else if(S.stats.stress>=85)sysNotify("⚠ プレイヤーのストレスが限界に近いです…放置すると寝込んでしまいます",1);
 }
 if(HEROINES.every(h=>S.met[h.id]))unlockAch("meet_all");
 if(HEROINES.some(h=>S.aff[h.id]>=100))unlockAch("aff100");
 weeklyHints();
}
/* 2.62 お知らせのヒント（評価No.5対応：条件が近い時だけ、週に1つまで・控えめに） */
function weeklyHints(){
 if(!S)return;let key=null,msg=null;
 let best=null;
 HEROINES.forEach(h=>{if(!S.met[h.id])return;const ci=(S.story&&S.story[h.id])||0;const grade=gradeOf(S.turn);if(ci>=2&&grade<2)return;if(ci>=3&&grade<3)return;const ch=(typeof STORY!=="undefined"&&STORY[h.id]&&STORY[h.id][ci])||null;if(!ch||typeof ch.min!=="number")return;const gap=ch.min-(S.aff[h.id]||0);if(gap>0&&gap<=8&&(!best||gap<best.gap))best={h,gap}});
 if(best){key="chap:"+best.h.id+":"+best.gap;msg="💡 ヒント："+best.h.name+"さんの次の物語まで、好感度あと"+best.gap+"です"}
 else if(S.turn>=97){const top=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];if(top&&S.aff[top.id]>=70&&relOf(top.id).trust<50){key="trust:"+top.id;msg="💡 ヒント：卒業の告白には、好感度だけでなく信頼度も必要です。"+top.name+"さんと本音で話す時間も大切に"}}
 if(!msg){const hh=HEROINES.filter(h=>S.met[h.id]&&(S.hurt[h.id]||0)>=60).sort((a,b)=>(S.hurt[b.id]||0)-(S.hurt[a.id]||0))[0];if(hh){key="hurt:"+hh.id;msg="💡 ヒント："+hh.name+"さんの傷心度が高まっています…会いに行くと喜んでくれそうです"}}
 if(msg&&S._hintKey!==key){S._hintKey=key;sysNotify(msg)}
}
/* ---------- 病気・見舞い ---------- */
function sickRest(done){
 S.sick=false;S.flags.sickRestTurn=S.turn;S.stats.tairyoku=clamp(S.stats.tairyoku+30);S.stats.stress=clamp(S.stats.stress-30);
 const vis=HEROINES.filter(h=>S.met[h.id]&&S.aff[h.id]>=55&&relOf(h.id).trust>=35).sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];
 if(vis){addRel(vis.id,{aff:6,trust:8,close:8});S.lastMeet[vis.id]=S.turn;addHurt(vis.id,-15);pushHistory(vis.id,"visit","見舞いに来てくれた日");unlockMem("mem_visit");unlockAch("visit");addLog(vis.short+"が見舞いに来てくれた。体力が回復した");
  playNovel([
   {who:"　",text:"休養中――インターホンが鳴りました。"},
   {player:true,img:"assets/sick-bed.webp",text:"…誰だろう。こんな時に…"},
   {hero:vis.id,who:vis.name,variant:"sick",text:"お見舞いに来たよ。…ほら、おかゆとスポーツドリンク。無理ばっかりして…心配したんだから"},
   {player:true,text:"ありがとう…。来てくれて、本当に嬉しい。"},
   {hero:vis.id,who:vis.name,variant:"shy",text:"早く元気になってね。…元気になったら、また一緒に帰ろう？"},
   {who:"　",text:"見舞いの温かさが、何よりの薬だった。体力もだいぶ戻ってきた。"}
  ],()=>{show("screen-game");render();done()},"🤒 お見舞い");
 }else{addLog("誰も見舞いに来ず、静かに休養した。体力は回復した");
  playNovel([
   {player:true,img:"assets/sick-bed.webp",text:"…結局、誰も見舞いには来なかったな。"},
   {who:"　",text:"静かな部屋で一人、天井を見上げた。…もっと、みんなと仲良くなっておけばよかった。"},
   {sys:true,text:"見舞いに来る相手がいませんでした…。好感度55以上・信頼度35以上のヒロインが見舞いに来てくれます。体力は回復しました。"}
  ],()=>{show("screen-game");render();done()},"🤒 一人の休養");
 }
}
/* ---------- 電話・メール ---------- */
function contactCancel(ch){const cancel=document.createElement("button");cancel.textContent="やっぱりやめる";cancel.onclick=()=>{ch.classList.add("hidden");gameBusy=false;setStage(null,"　","連絡はまた今度にしよう。","📅 "+dateLabel(S.turn).text)};ch.appendChild(cancel)}
function openContact(){
 const cand=HEROINES.filter(h=>S.met[h.id]&&profStageOf(h.id)>=3);
 if(!cand.length){toast("まだ連絡先を知っている相手がいない。好感度50でメール、70で電話番号がプロフィールに開くよ");return}
 gameBusy=true;
 setStage(null,"【システム】","誰に連絡する？（メール：好感度50以上／電話：好感度70以上で開放）","📱 電話・メール");setStageSceneFile("contact-phone.webp"); /* 2.60 */
 const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
 cand.forEach(h=>{const st=profStageOf(h.id);const b=document.createElement("button");b.textContent=h.name+"（"+(st>=4?"📱電話・✉️メール可":"✉️メールのみ")+"）";b.onclick=()=>{pickContactMethod(h)};ch.appendChild(b)});
 contactCancel(ch);
}
function pickContactMethod(h){
 const st=profStageOf(h.id);
 setStage(h.id,"　","どうやって連絡する？","📱 電話・メール");
 const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
 if(st>=4){const b=document.createElement("button");b.textContent="📱 電話をかける";b.onclick=()=>{pickContactTopic(h,"tel")};ch.appendChild(b)}
 const b2=document.createElement("button");b2.textContent="✉️ メールを送る";b2.onclick=()=>{pickContactTopic(h,"mail")};ch.appendChild(b2);
 contactCancel(ch);
}
function pickContactTopic(h,method){
 setStage(h.id,"　",method==="tel"?"電話がつながった。何を話そう？":"メールを書いている。何を送ろう？","📱 電話・メール");
 const ch=$("game-choices");ch.innerHTML="";ch.classList.remove("hidden");
 CONTACT_TOPICS.forEach(t=>{const b=document.createElement("button");b.textContent=t.name;b.onclick=()=>{ch.classList.add("hidden");runContact(h,method,t)};ch.appendChild(b)});
 contactCancel(ch); /* 3.09: 話題を選ぶ画面でもやめられるように */
}
function runContact(h,method,topic){
 if(S.flags)S.flags.talk=(S.flags.talk||0)+1;
 const prevH=(S.history&&S.history[h.id]&&S.history[h.id][0])||null;
 const eff=method==="tel"?{close:3,trust:2,aff:2}:{close:2,trust:1,aff:1}; /* 2.82: 週2回選択に合わせ約半分 */
 if(topic.id==="worry")eff.trust+=2;
 if(topic.id==="plan")S.flags["planned_"+h.id]=true;
 addRel(h.id,eff);S.lastMeet[h.id]=S.turn;addHurt(h.id,-8);
 if(method==="tel"){unlockMem("mem_phone2");unlockAch("tel")}else unlockMem("mem_mail");
 pushHistory(h.id,method==="tel"?"phone":"mail",method==="tel"?"電話で話した日":"メールをやりとりした日");
 addLog(h.short+"に"+(method==="tel"?"電話":"メール")+"した（親密度・信頼度アップ）");chime();checkProfileUnlocks();
 const scenes=[
  {who:"　",text:method==="tel"?"電話をかけた。数コールで、彼女が出た。":"メールを送った。しばらくして、返信が来た。"},
  {player:true,text:topic.player},
  {hero:h.id,who:h.name,variant:method==="tel"?"smile":"shy",text:CONTACT_REPLIES[h.id][topic.id]}
 ];
 if(prevH)scenes.push({who:"　",text:"話の流れで、この前の「"+prevH.label+"」の話題になった。彼女はよく覚えていた。"});
 scenes.push({sys:true,text:(method==="tel"?"電話":"メール")+"で親密度と信頼度が上がりました。"+(topic.id==="plan"?"次のデートの誘いの成功率も少し上がります。":"")});
 playNovel(scenes,()=>{show("screen-game");render();gameBusy=false;nextTurn()},"📱 "+(method==="tel"?"電話":"メール"));
}
/* ---------- 追加イベント（月→好感度→能力値の入れ子条件＋成功率） ---------- */
function bonusEvent(cmdId,done){
 /* 2.92: 固定行事の直後に大イベント（特別イベント・レア）を重ねない。小さな出来事だけ */
 if(Math.random()>=0.35){done();return}
 const roll=Math.random();
 if(roll<0.35){if(!hokkoriEvent(done))done();return} /* 2.89: ほっこりが出なかった時も進む（週内出尽くし時の立ち往生防止） */
 if(roll<0.75){encounter(cmdId,done);return}
 if(S.kuhi&&S.kuhi.length<10&&Math.random()<0.5){kuhiEvent(done,null)}else{localEvent(done,null)}
}
function evBlackSwan(done){S.flags.swanDone=true;unlockMem("mem_swan");const h=hero("yuki");
 playNovel([{who:"　",img:"assets/op03.webp",text:"ある月夜のこと――満月の光に誘われるように、羽田沼のほとりまで足を延ばした。隣には、月島ゆき。"},
 {hero:"yuki",who:"月島 ゆき",variant:"smile",text:"静かだね……。水面が、月を映して銀色に揺れてる"},
 {hero:"yuki",who:"月島 ゆき",text:"……見て。あれ、白鳥……でも、黒い…？"},
 {who:"　",img:"assets/op03.webp",text:"月明かりの中、黒い白鳥が一羽、音もなく水面を滑っていた。白鳥は白いものだと思っていた。でも、確かに――黒い。"},
 {hero:"yuki",who:"月島 ゆき",text:"羽田沼の黒い白鳥は、見た人に幸運を運ぶって言い伝えがあるんです。……ふふ、内緒だよ。騒ぐと、逃げちゃうから"},
 {player:true,text:"……じゃあ、俺たち、運がいいんだな"},
 {hero:"yuki",who:"月島 ゆき",variant:"shy",text:"うん。……今日のことは、二人だけの秘密です"},
 {who:"　",img:"assets/op03.webp",text:"黒い白鳥は一度だけこちらを見て、月を映す水面の向こうへ消えた。――黒羽の森の奥には、まだ誰も知らない物語がある。"}],
 ()=>{stopMp3File();S.aff.yuki=clamp(S.aff.yuki+5);addRel("yuki",{close:5,trust:3});S.lastMeet.yuki=S.turn;pushHistory("yuki","swan","羽田沼の黒い白鳥");addLog("羽田沼で、ゆきと黒い白鳥を見た");show("screen-game");render();done()},"🦢 黒羽の森");playMp3File("bgm/song14.mp3","night");
}
function extraEvent(done){
 const month=dateLabel(S.turn).month;
 const met=HEROINES.filter(h=>S.met[h.id]);
 if(!met.length)return false;
 const top=met.slice().sort((a,b)=>S.aff[b.id]-S.aff[a.id])[0];
 const fightH=met.find(h=>S.flags["fight_"+h.id]);
 if(fightH&&!weekEvUsed("makeup:"+fightH.id)){weekEvMark("makeup:"+fightH.id);evMakeup(fightH,done);return true} /* 2.89: 今週すでに出た仲直りは出さない（下の候補へ） */
 const jH=met.filter(h=>relOf(h.id).jealous>=55).sort((a,b)=>relOf(b.id).jealous-relOf(a.id).jealous)[0];
 if(jH&&!weekEvUsed("jealous:"+jH.id)&&(typeof S.flags.jealousLastTurn!=="number"||S.turn-S.flags.jealousLastTurn>=4)){weekEvMark("jealous:"+jH.id);S.flags.jealousLastTurn=S.turn;evJealous(jH,done);return true} /* 2.92: 嫉妬イベントは4週あける（同じ月の繰り返し防止） */ /* 2.89: 今週すでに出た嫉妬は出さない（嫉妬度が高い間くり返し出るのを防ぐ） */
 const cands=[];
 if(!S.flags.umbrellaDone)cands.push({ok:(month===6||month===9),fn:()=>evUmbrella(top,done)});
 cands.push({ok:month>=6&&month<=9&&!S.flags.shelterDone,fn:()=>evRainShelter(top,done)});
 cands.push({ok:(month===7||month===8)&&!S.flags.riverDone&&!!top,fn:()=>evRiver(top,done)});
 cands.push({ok:(month===7||month===8)&&S.met.akari&&!S.flags.campDone,fn:()=>evCamp(done)});
 cands.push({ok:!S.flags.lostDone&&(S.stats.moral>=35||S.skills.kidate>=35),fn:()=>evLostChild(top,done)});
 const misH=met.find(h=>relOf(h.id).jealous>=25&&S.aff[h.id]>=40);
 if(misH)cands.push({ok:!S.flags["mis_"+misH.id],fn:()=>evMisunderstand(misH,done)});
 if(top&&S.aff[top.id]>=60&&relOf(top.id).trust>=50&&!S.flags["secret_"+top.id])cands.push({ok:true,fn:()=>evSecret(top,done)});
 if(month>=10&&!S.flags.dreamDone&&top)cands.push({ok:true,fn:()=>evDream(top,done)});
 const bestStat=Math.max(S.stats.gakuryoku,S.stats.undou,S.stats.geijutsu,S.stats.miryoku);
 if(bestStat>=72&&!S.flags.effortDone)cands.push({ok:true,fn:()=>evEffort(done)});
 if(S.stats.gakuryoku<=28&&S.met.yuki&&!S.flags.remedialDone)cands.push({ok:true,fn:()=>evRemedial(done)});
 if(month>=9&&!S.flags.rival&&top)cands.push({ok:true,fn:()=>evRival(top,done)});
 if(S.met.yuki&&(month>=10||month<=2)&&!S.flags.swanDone)cands.push({ok:true,fn:()=>evBlackSwan(done)});
 const avail=cands.filter(c=>c.ok);
 if(!avail.length)return false;
 avail[rnd(0,avail.length-1)].fn();
 return true;
}
function evUmbrella(h,done){S.flags.umbrellaDone=true;unlockMem("mem_umbrella");
 const a=S.aff[h.id];
 const scenes=[{who:"　",text:"夕方、突然の雨。傘は一本しか持っていない。"},
 {hero:h.id,who:"　",variant:"shy",text:"帰り道、"+h.name+"が軒下で雨宿りをしていた。傘は、持っていないようだ。"},
 {player:true,text:"…ねえ、よかったら、半分入る？"}];
 if(a<30){scenes.push({hero:h.id,who:h.name,text:"…ううん、大丈夫。もうすぐ止むと思うから。…ありがとう、気持ちだけ"},
  {who:"　",text:"彼女は笑って断った。まだ、二人の距離はそこまで近くなかった。"},
  {sys:true,text:"相合傘は断られました…。好感度を上げると、同じイベントでも展開が変わります。"});
 }else if(a<60){scenes.push({hero:h.id,who:h.name,variant:"shy",text:"…いいの？ありがとう。…じゃあ、お言葉に甘えて"},
  {who:"　",text:"一本の傘で並んで歩く帰り道。肩が少し濡れたけど、それも悪くないと思った。"},
  {sys:true,text:"普通に相合傘ができた。好感度+5、親密度+5。"});
 }else if(a<85){scenes.push({hero:h.id,who:h.name,variant:"shy",text:"…ありがとう。…あの、もう少し、そっちに寄ってもいい？"},
  {who:"　",text:"歩くたびに、肩がそっと触れる。そのたびに、彼女の頬が少し赤くなった気がした。"},
  {hero:h.id,who:h.name,variant:"shy",text:"…ねえ、雨の日って、嫌いじゃないかも"},
  {sys:true,text:"肩が触れて照れる相合傘になった。好感度+8、親密度+8。"});
 }else{scenes.push({hero:h.id,who:h.name,variant:"shy",text:"…うん！…あのね、濡れちゃうから…手、つないでもいい？"},
  {who:"　",text:"彼女の方から、そっと手をつないできた。雨の音が、急に遠くなった。"},
  {sys:true,text:"相手から手をつないでくる、最高の相合傘になった！好感度+12、親密度+12、信頼度+5。"});
 }
 playNovel(scenes,()=>{
  if(a<30){S.aff[h.id]=clamp(S.aff[h.id]-2)}else if(a<60){S.aff[h.id]=clamp(S.aff[h.id]+5);addRel(h.id,{close:5})}else if(a<85){S.aff[h.id]=clamp(S.aff[h.id]+8);addRel(h.id,{close:8})}else{S.aff[h.id]=clamp(S.aff[h.id]+12);addRel(h.id,{close:12,trust:5});unlockAch("umbrella_max")}
  S.lastMeet[h.id]=S.turn;pushHistory(h.id,"umbrella","雨の日の相合傘");addLog("雨の日に"+h.short+"と相合傘（好感度"+a+"での分岐）");show("screen-game");render();done()},"☂️ 雨の日の相合傘");
}
function evRiver(h,done){S.flags.riverDone=true;visitSpot("nakagawa");unlockMem("mem_river");unlockMem("mem_op03");
 playNovel([{who:"　",text:"真夏の日曜日。黒羽の那珂川へ、川遊びに行くことになった。",img:"assets/op03.webp"},
 {hero:h.id,who:"　",variant:"sea",text:"澄んだ流れと、緑の山々。河原に着くなり、"+h.short+"の目が輝いた。"},
 {hero:h.id,who:h.name,variant:"sea",text:"見て見て！水、すっごく冷たくて気持ちいい！…ねえ、向こうで鮎の塩焼き売ってるよ？"},
 {who:"　",text:"どうする？",choices:[
  {label:"鮎の塩焼きを二人分買う（800円）",effect:()=>{if(S.money>=800){S.money-=800;S.aff[h.id]=clamp(S.aff[h.id]+8);addRel(h.id,{close:6})}else{S.aff[h.id]=clamp(S.aff[h.id]+4)}}},
  {label:"川遊びを思い切り楽しむ",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+5);addRel(h.id,{close:5});S.stats.stress=clamp(S.stats.stress-8)}}]},
 {hero:h.id,who:h.name,variant:"smile",text:"黒羽の鮎って、やっぱり格別だね。…今日は誘ってくれてありがとう。また来年も、来ようね"}],
 ()=>{S.lastMeet[h.id]=S.turn;pushHistory(h.id,"river","那珂川で川遊びした日");addLog("那珂川へ"+h.short+"と川遊びに行った（鮎の塩焼き）");show("screen-game");render();done()},"🎣 那珂川の川遊び")}
function evCamp(done){S.flags.campDone=true;visitSpot("kagetsu");unlockMem("mem_camp");const h=hero("akari");
 playNovel([{who:"　",text:"夏休み。あかりのテニス部は、町内のホテル花月で合宿をしている。"},
 {hero:"akari",who:"　",variant:"gym",text:"練習帰りのあかりと、ホテル花月の前でばったり会った。"},
 {hero:"akari",who:"星野 あかり",variant:"gym",text:"あ、"+pCall("akari")+"！見て見て、合宿で真っ黒に日焼けしちゃった。花月のご飯が美味しくて、つい食べすぎちゃうんだよね"},
 {who:"　",text:"どうする？",choices:[
  {label:"差し入れのスポーツドリンクを渡す",effect:()=>{S.aff.akari=clamp(S.aff.akari+7);addRel("akari",{trust:4,close:5})}},
  {label:"「最終日、応援に行くよ」と伝える",effect:()=>{S.aff.akari=clamp(S.aff.akari+5);addRel("akari",{close:6})}}]},
 {hero:"akari",who:"星野 あかり",variant:"smile",text:"へへ、ありがとう。…合宿終わったらさ、那珂川に鮎食べに行こうよ。約束ね！"}],
 ()=>{S.lastMeet.akari=S.turn;pushHistory("akari","camp","ホテル花月の合宿");addLog("ホテル花月で合宿中のあかりに会った");show("screen-game");render();done()},"🏨 ホテル花月の合宿")}
/* ================= 2.80 花火大会の打ち上げ花火演出 =================
   単独版「打ち上げ花火」(hanabi Ver.20261206.1.2) からの移植。
   地平線の中央から垂直に打ち上げ、牡丹・菊・柳・千輪・リングが開く。
   残像表現と光の加算合成も単独版と同じ。
   ゲーム側のBGM・効果音と競合しないよう、こちらは無音（音は出さない）。
   「もどる」を押すまで自動で上がり続け、タップでその高さに1発追加できる。
   終了時はアニメーションループ・タイマー・粒をすべて片付ける。 */
const FireworksShow=(()=>{
let cv=null,cx=null,W=0,H=0,DPR=1,bg=null;
let rockets=[],sparks=[];
const MAX_SPARKS=2600; /* 重くならない上限（単独版と同じ） */
let running=false,rafId=0,autoTimer=0,subTimer=0,initTimers=[],doneCb=null,last=0;
function el(id){return document.getElementById(id)}
/* 星空と地面（静止画レイヤー） */
function drawGround(){
  bg=document.createElement("canvas");
  bg.width=W*DPR;bg.height=H*DPR;
  const b=bg.getContext("2d");
  b.setTransform(DPR,0,0,DPR,0,0);
  const g=b.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"#04060f");g.addColorStop(.55,"#0a1230");g.addColorStop(1,"#16224d");
  b.fillStyle=g;b.fillRect(0,0,W,H);
  for(let i=0;i<130;i++){
    const x=Math.random()*W,y=Math.random()*H*.62,r=Math.random()*1.2+.3;
    b.globalAlpha=Math.random()*.55+.15;
    b.fillStyle="#dfe8ff";
    b.beginPath();b.arc(x,y,r,0,6.2832);b.fill();
  }
  b.globalAlpha=1;
  b.fillStyle="#f4f1de";
  b.beginPath();b.arc(W-64,62,21,0,6.2832);b.fill();
  b.fillStyle="#0a1230";
  b.beginPath();b.arc(W-74,54,18,0,6.2832);b.fill();
  b.fillStyle="#060a18";
  b.beginPath();
  b.moveTo(0,H);
  b.lineTo(0,H-56);
  b.quadraticCurveTo(W*.25,H-108,W*.52,H-62);
  b.quadraticCurveTo(W*.78,H-30,W,H-74);
  b.lineTo(W,H);b.closePath();b.fill();
  b.fillStyle="rgba(255,196,86,.85)";
  const homes=Math.floor(W/130);
  for(let j=0;j<homes;j++){
    const hx=26+j*130+Math.random()*40,hy=H-20-Math.random()*12;
    b.fillRect(hx,hy,5,4);b.fillRect(hx+11,hy-3,4,3);
  }
}
function resize(){
  if(!cv)return;
  DPR=Math.min(window.devicePixelRatio||1,2);
  W=window.innerWidth;H=window.innerHeight;
  cv.width=W*DPR;cv.height=H*DPR;
  cv.style.width=W+"px";cv.style.height=H+"px";
  cx.setTransform(DPR,0,0,DPR,0,0);
  drawGround();
}
/* 花火の粒 */
function Spark(x,y,vx,vy,hue,opt){
  this.x=x;this.y=y;this.px=x;this.py=y;
  this.vx=vx;this.vy=vy;
  this.hue=hue;
  this.life=1;
  this.decay=opt.decay;
  this.grav=opt.grav;
  this.drag=opt.drag;
  this.size=opt.size;
  this.trail=opt.trail;
  this.flicker=opt.flicker;
  this.sat=opt.sat||100;
  this.light=opt.light||62;
}
Spark.prototype.step=function(){
  this.px=this.x;this.py=this.y;
  this.vx*=this.drag;this.vy=this.vy*this.drag+this.grav;
  this.x+=this.vx;this.y+=this.vy;
  this.life-=this.decay;
  return this.life>0;
};
Spark.prototype.draw=function(){
  let a=Math.max(this.life,0);
  if(this.flicker&&Math.random()<.35)a*=.25;
  cx.strokeStyle="hsla("+this.hue+","+this.sat+"%,"+this.light+"%,"+a+")";
  cx.lineWidth=this.size*a+.4;
  cx.beginPath();
  if(this.trail){cx.moveTo(this.px,this.py);cx.lineTo(this.x,this.y)}
  else{cx.moveTo(this.x-this.vx*.6,this.y-this.vy*.6);cx.lineTo(this.x,this.y)}
  cx.stroke();
};
/* 玉（打ち上げ）：発射位置は地平線の中央で固定、まっすぐ上に昇る */
function Rocket(ty,type,hue){
  this.x=W/2;
  this.y=H-8;
  this.ty=ty;
  this.type=type;this.hue=hue;
  const dy=this.y-ty;
  this.T=Math.max(34,Math.min(62,Math.round(dy/13)));
  this.t=0;
  this.vx=0;
  this.vy=-dy/this.T-0.03*this.T;
  this.trailT=0;
}
Rocket.prototype.step=function(){
  this.t++;
  this.x+=this.vx;this.y+=this.vy;
  this.vy+=.06;
  this.trailT++;
  if(this.trailT%2===0&&sparks.length<MAX_SPARKS){
    sparks.push(new Spark(this.x,this.y,(Math.random()-.5)*.8,Math.random()*1.2,
      42,{decay:.03+Math.random()*.03,grav:.02,drag:.99,size:1.1,trail:false,light:58}));
  }
  const reached=(this.t>=this.T)||(this.y<=this.ty&&this.vy>-2);
  if(reached){burst(this);return false}
  cx.strokeStyle="hsla(44,95%,72%,.9)";
  cx.lineWidth=2;
  cx.beginPath();cx.moveTo(this.x-this.vx*1.6,this.y-this.vy*1.6);
  cx.lineTo(this.x,this.y);cx.stroke();
  return true;
};
/* 開く（玉の種類ごと） */
const FW_TYPES=["peony","chrys","willow","ring","senrin"];
function burst(r){
  const x=r.x,y=r.y,hue=r.hue;
  let i,n,ang,spd;
  if(r.type==="willow"){
    n=130;
    for(i=0;i<n;i++){
      ang=Math.random()*6.2832;spd=Math.pow(Math.random(),.5)*6.4+1;
      sparks.push(new Spark(x,y,Math.cos(ang)*spd,Math.sin(ang)*spd-1,43,
        {decay:.0038+Math.random()*.002,grav:.055,drag:.985,size:1.6,trail:true,light:66}));
    }
  }else if(r.type==="chrys"){
    n=170;
    for(i=0;i<n;i++){
      ang=Math.random()*6.2832;spd=Math.pow(Math.random(),.35)*9.6+1.4;
      sparks.push(new Spark(x,y,Math.cos(ang)*spd,Math.sin(ang)*spd,hue,
        {decay:.008+Math.random()*.005,grav:.03,drag:.985,size:1.7,trail:true}));
    }
    for(i=0;i<60;i++){
      ang=Math.random()*6.2832;spd=Math.random()*3.6;
      sparks.push(new Spark(x,y,Math.cos(ang)*spd,Math.sin(ang)*spd,(hue+40)%360,
        {decay:.012,grav:.02,drag:.98,size:1.5,trail:false,flicker:true}));
    }
  }else if(r.type==="ring"){
    n=90;
    for(i=0;i<n;i++){
      ang=(i/n)*6.2832;spd=6.6;
      sparks.push(new Spark(x,y,Math.cos(ang)*spd,Math.sin(ang)*spd,hue,
        {decay:.009,grav:.028,drag:.988,size:1.8,trail:true}));
    }
  }else if(r.type==="senrin"){
    n=26;
    for(i=0;i<n;i++){
      ang=Math.random()*6.2832;spd=Math.random()*5.6+1.6;
      const mx=x+Math.cos(ang)*spd*7,my=y+Math.sin(ang)*spd*7;
      const h2=Math.floor(Math.random()*360);
      for(let k=0;k<12;k++){
        const a2=Math.random()*6.2832,s2=Math.random()*2.2+.4;
        sparks.push(new Spark(mx,my,Math.cos(a2)*s2,Math.sin(a2)*s2,h2,
          {decay:.014+Math.random()*.008,grav:.03,drag:.98,size:1.3,trail:false}));
      }
    }
  }else{
    n=190;
    for(i=0;i<n;i++){
      ang=Math.random()*6.2832;spd=Math.pow(Math.random(),.32)*10.6+1.2;
      sparks.push(new Spark(x,y,Math.cos(ang)*spd,Math.sin(ang)*spd,hue,
        {decay:.0085+Math.random()*.005,grav:.032,drag:.984,size:1.9,trail:false}));
    }
  }
  if(sparks.length>MAX_SPARKS)sparks.splice(0,sparks.length-MAX_SPARKS);
}
function launch(ty,type,hue){
  if(!running)return;
  if(rockets.length>14)return;
  if(ty===undefined)ty=H*(.10+Math.random()*.28);
  if(!type)type=FW_TYPES[Math.floor(Math.random()*FW_TYPES.length)];
  if(hue===undefined)hue=Math.floor(Math.random()*360);
  rockets.push(new Rocket(ty,type,hue));
}
function frame(t){
  if(!running)return;
  rafId=requestAnimationFrame(frame);
  if(t-last<15)return;
  last=t;
  cx.globalCompositeOperation="source-over";
  cx.drawImage(bg,0,0,W,H);
  cx.fillStyle="rgba(4,6,15,.30)";
  cx.fillRect(0,0,W,H);
  cx.globalCompositeOperation="lighter";
  rockets=rockets.filter(r=>r.step());
  sparks=sparks.filter(s=>{const ok=s.step();if(ok)s.draw();return ok});
  cx.globalCompositeOperation="source-over";
}
function autoLoop(){
  if(!running)return;
  launch();
  if(Math.random()<.3)subTimer=setTimeout(()=>{if(running)launch()},260);
  autoTimer=setTimeout(autoLoop,700+Math.random()*1300);
}
function onTap(e){
  if(!running)return;
  /* タップした高さに1発追加（地面や最上部に寄りすぎないよう範囲だけ丸める） */
  const y=Math.max(H*.08,Math.min(H*.72,e.clientY));
  launch(y);
}
function start(cb){
  if(running){if(cb)doneCb=cb;return}
  const ov=el("fireworks-overlay");
  cv=el("fireworks-canvas");
  if(!ov||!cv){if(cb)cb();return}
  cx=cv.getContext?cv.getContext("2d"):null;
  if(!cx){if(cb)cb();return}
  doneCb=cb||null;
  rockets=[];sparks=[];last=0;
  running=true;
  ov.classList.remove("hidden");
  resize();
  window.addEventListener("resize",resize);
  cv.addEventListener("pointerdown",onTap);
  rafId=requestAnimationFrame(frame);
  initTimers=[setTimeout(()=>launch(undefined,"chrys"),450),
              setTimeout(()=>launch(undefined,"peony"),1050),
              setTimeout(()=>launch(undefined,"willow"),1650)];
  autoLoop();
}
function stop(){
  if(!running)return;
  running=false;
  cancelAnimationFrame(rafId);
  clearTimeout(autoTimer);clearTimeout(subTimer);
  initTimers.forEach(clearTimeout);initTimers=[];
  rockets=[];sparks=[];
  window.removeEventListener("resize",resize);
  if(cv)cv.removeEventListener("pointerdown",onTap);
  const ov=el("fireworks-overlay");
  if(ov)ov.classList.add("hidden");
  const cb=doneCb;doneCb=null;
  if(cb)cb();
}
const backBtn=el("fireworks-back");
if(backBtn)backBtn.addEventListener("click",e=>{e.stopPropagation();stop()});
return {start:start,stop:stop};
})();
/* 花火演出の開始（万一演出を出せない環境でも、イベント完了処理だけは必ず進める） */
function startFireworksShow(cb){
  try{FireworksShow.start(cb)}
  catch(e){if(cb)cb()}
}
function evFireworks(h,done){S.flags.fireworksDone=true;S.flags.fireworksYear=gradeOf(S.turn); /* 2.91: 花火大会は年に1回 */visitSpot("fireworks");unlockMem("mem_fireworks");unlockMem("mem_op07");unlockMem("mem_summer"); /* 3.11: 夏祭りの週は花火大会が夏祭りを兼ねるため「夏祭りの夜」も解放（evSummer単独では到達不能だった） */
 playNovel([{who:"　",img:"assets/op07.webp",text:"8月。芭蕉の里くろばね夏まつりの夜。フィナーレは市民花火大会だ。"},
 {hero:h.id,who:"　",variant:"yukata",text:"浴衣姿の"+h.name+"と、那珂川の河原へ。人混みの中、はぐれないよう自然と距離が近づく。"},
 {hero:h.id,who:h.name,variant:"yukata",text:"ねえ、花火が始まったら…あそこの土手がよく見えるんだよ。…二人で、行こう？"},
 {who:"　",text:"どうする？",choices:[
  {label:"彼女の手を引いて土手へ向かう",effect:()=>{S.aff[h.id]=clamp(S.aff[h.id]+10);addRel(h.id,{close:8,trust:3})}},
  {label:"屋台で焼きそばと鮎の塩焼きを買う",effect:()=>{if(S.money>=600)S.money-=600;S.aff[h.id]=clamp(S.aff[h.id]+7);addRel(h.id,{close:6})}}]},
 {hero:h.id,who:"　",variant:"yukata",text:"――大輪の花火が、那珂川の水面にもう一つ咲いた。歓声と、火薬の匂いと、隣の笑顔。"},
 {hero:h.id,who:h.name,variant:"shy",text:"…ねえ、今の花火、見た？…ううん、なんでもない。…来年も、同じ場所で見たいな"}],
 /* 2.80: 会話が終わったら打ち上げ花火の演出を挟み、「もどる」で戻ってから完了処理（週の進行）へ進む */
 ()=>{startFireworksShow(()=>{S.lastMeet[h.id]=S.turn;pushHistory(h.id,"fireworks","くろばね夏まつりの花火");addLog("芭蕉の里くろばね夏まつり・市民花火大会に"+h.short+"と行った");show("screen-game");render();done()})},"🎆 くろばね夏まつり・市民花火大会")}
function evRainShelter(h,done){S.flags.shelterDone=true;
 playNovel([{who:"　",text:"急な夕立。駅前の軒下で雨宿りすることになった。"},
 {hero:h.id,who:h.name,variant:"shy",text:"わあ…すごい雨。…しばらく止みそうにないね"},
 {who:"　",text:"どうする？",choices:[
  {label:"温かい飲み物を買ってくる（300円）",effect:()=>{if(S.money>=300){S.money-=300;S.aff[h.id]=clamp(S.aff[h.id]+6);addRel(h.id,{close:5})}else{S.aff[h.id]=clamp(S.aff[h.id]+3)}}},
  {label:"雨が止むまで、他愛ない話をする",effect:()=>{addRel(h.id,{trust:4,close:3});S.aff[h.id]=clamp(S.aff[h.id]+4)}}]},
 {hero:h.id,who:h.name,variant:"smile",text:"…ねえ、雨宿りって、なんだか秘密の時間みたいだね"}],
 ()=>{S.lastMeet[h.id]=S.turn;pushHistory(h.id,"shelter","雨宿りをした日");addLog("急な雨で"+h.short+"と雨宿りした");show("screen-game");render();done()},"🌧️ 雨宿り")}
function evLostChild(h,done){S.flags.lostDone=true;
 const chance=Math.max(20,Math.min(95,35+S.skills.kidate*0.5+S.stats.moral*0.4));const ok=chanceRoll(chance);
 playNovel([{who:"　",text:"駅前で、泣いている小さな子供を見つけた。迷子のようだ。"},
 {hero:h.id,who:h.name,text:"どうしよう…。ねえ、私たちで、助けてあげよう？"},
 {who:"　",text:ok?"子供の手を引いて交番へ。ほどなくお母さんが駆けつけ、涙ながらに何度も頭を下げた。":"交番に届けると、すぐに保護者と連絡がついた。少し時間はかかったけれど、無事に解決した。"},
 {hero:h.id,who:h.name,variant:"smile",text:ok?"…あなたって、困ってる人を見ると放っておけないんだね。…そういう所、好きだな":"一緒にいてくれて、ありがとう。一人じゃ心細かったと思う"}],
 ()=>{stopMp3File();S.aff[h.id]=clamp(S.aff[h.id]+(ok?6:3));addRel(h.id,{trust:ok?8:4});unlockMem("mem_lostchild");pushHistory(h.id,"lostchild","迷子の子供を助けた日");addLog("迷子の子供を助けた（成功率"+Math.round(chance)+"%→"+(ok?"成功":"解決")+"、"+h.short+"の信頼度アップ）");show("screen-game");render();done()},"🧒 迷子の子供");playMp3File("bgm/song06.mp3","event")}
function evMisunderstand(h,done){S.flags["mis_"+h.id]=true;
 playNovel([{who:"　",text:"放課後、"+h.name+"の様子がいつもと違う。視線が、少し冷たい。"},
 {hero:h.id,who:h.name,text:"…この前、駅前で女の子と笑ってたよね。…あれ、誰？"},
 {player:true,text:"あれは従姉妹だよ。買い物に付き合ってただけで…"},
 {who:"　",text:"どう伝える？",choices:[
  {label:"その場で誠実に説明する",effect:()=>{const ok=chanceRoll(35+S.stats.shakou*0.5+relOf(h.id).trust*0.3);if(ok){addRel(h.id,{trust:5,jealous:-30});S.aff[h.id]=clamp(S.aff[h.id]+3)}else{S.flags["fight_"+h.id]=true;addRel(h.id,{jealous:-10,trust:-5});S.aff[h.id]=clamp(S.aff[h.id]-6)}}},
  {label:"後で手紙で丁寧に伝える",effect:()=>{addRel(h.id,{trust:2,jealous:-15})}}]},
 {hero:h.id,who:h.name,variant:"shy",text:"…今日は、帰るね。…ちゃんと話してくれて、ありがとう"}],
 ()=>{pushHistory(h.id,"mis","勘違いがあった日");addLog(h.short+"との勘違い・誤解イベント"+(S.flags["fight_"+h.id]?"（ケンカになってしまった）":""));show("screen-game");render();done()},"💭 勘違い・誤解")}
function evMakeup(h,done){delete S.flags["fight_"+h.id];
 playNovel([{who:"　",text:"この前のケンカ以来、どこかギクシャクしていた。今日こそ、仲直りしよう。"},
 {player:true,text:"この前のこと、ごめん。ちゃんと話したくて"},
 {hero:h.id,who:h.name,variant:"shy",text:"…私も、意地張ってた。ごめんね。…ねえ、これで仲直り、だよね？"},
 {who:"　",text:"笑い合えた帰り道。ケンカした分だけ、二人の距離は少し縮まった気がした。"}],
 ()=>{S.aff[h.id]=clamp(S.aff[h.id]+6);addRel(h.id,{trust:6,close:4});addHurt(h.id,-20);unlockMem("mem_fight");unlockAch("fight_fix");pushHistory(h.id,"makeup","ケンカして仲直りした日");addLog(h.short+"と仲直りした（信頼度アップ）");show("screen-game");render();done()},"🕊️ ケンカ・仲直り")}
function evJealous(h,done){
 playNovel([{sys:true,text:h.name+"の嫉妬度が高まっています…。"},
 {hero:h.id,who:h.name,variant:"shy",text:"…ねえ、最近、他の子と仲良すぎない？…私、別に、気にしてないけど。…気にしてない、けど…"},
 {who:"　",text:"どう答える？",choices:[
  {label:"誠実に謝って説明する",effect:()=>{const ok=chanceRoll(40+S.stats.shakou*0.4+relOf(h.id).trust*0.3);addRel(h.id,{jealous:-40,trust:ok?5:-2});S.aff[h.id]=clamp(S.aff[h.id]+(ok?2:-3))}},
  {label:"「一番大事なのは君だよ」と伝える",effect:()=>{addRel(h.id,{jealous:-35,close:4});S.aff[h.id]=clamp(S.aff[h.id]+4)}},
  {label:"開き直る",effect:()=>{addRel(h.id,{jealous:-20,trust:-8});S.aff[h.id]=clamp(S.aff[h.id]-8);addHurt(h.id,15)}}]},
 {hero:h.id,who:h.name,variant:"shy",text:"…もう、知らない。…でも、ちゃんと私の事も見ててよね"}],
 ()=>{pushHistory(h.id,"jealous","やきもちを焼かれた日");addLog(h.short+"のやきもちイベント");show("screen-game");render();done()},"💢 やきもち")}
function evSecret(h,done){S.flags["secret_"+h.id]=true;
 playNovel([{who:"　",text:"夕方の教室で二人きり。"+h.name+"が、意を決したように口を開いた。"},
 {hero:h.id,who:h.name,variant:"shy",text:"…ねえ、これ、誰にも言わないでね。"+h.profile.secret},
 {player:true,text:"うん、絶対に誰にも言わない。話してくれてありがとう"},
 {hero:h.id,who:h.name,variant:"smile",text:"…ありがとう。あなたにだけは、知っててほしかったの"},
 {sys:true,text:"秘密を共有したことで、信頼度が大きく上がりました。プロフィールにも「秘密の一面」が開放されました。"}],
 ()=>{addRel(h.id,{trust:10,close:5});S.aff[h.id]=clamp(S.aff[h.id]+4);S.lastMeet[h.id]=S.turn;unlockMem("mem_secret");unlockAch("secret");pushHistory(h.id,"secret","秘密を教えてもらった日");addLog(h.short+"の秘密を知った（信頼度+10）");show("screen-game");render();done()},"🤫 秘密")}
function evDream(h,done){S.flags.dreamDone=true;
 playNovel([{who:"　",text:"放課後、進路の話になった。卒業後の未来が、少しずつ現実味を帯びてくる季節。"},
 {hero:h.id,who:h.name,text:"ねえ、卒業したら、どうするの？…将来の夢とか、ある？"},
 {who:"　",text:"どう答える？",choices:[
  {label:"自分の夢を真剣に語る",effect:()=>{addRel(h.id,{trust:5,close:4});S.aff[h.id]=clamp(S.aff[h.id]+4)}},
  {label:"彼女の夢をじっくり聞く",effect:()=>{addRel(h.id,{trust:7,close:3});S.aff[h.id]=clamp(S.aff[h.id]+5)}},
  {label:"「まだ分からない」と正直に言う",effect:()=>{addRel(h.id,{trust:3});S.aff[h.id]=clamp(S.aff[h.id]+2)}}]},
 {hero:h.id,who:h.name,variant:"smile",text:"…そっか。卒業しても、それぞれの夢、応援し合えたらいいね"}],
 ()=>{stopMp3File();S.lastMeet[h.id]=S.turn;unlockMem("mem_dream");pushHistory(h.id,"dream","将来の夢を語り合った日");addLog(h.short+"と進路・将来の夢を語り合った");show("screen-game");render();done()},"🌱 進路・将来の夢");playMp3File("bgm/song28.mp3","story")}
function evEffort(done){S.flags.effortDone=true;
 playNovel([{sys:true,text:"努力が認められました！"},
 {hero:"rin",who:"藤原 りん",variant:"smile",text:"全校集会で、あなたの名前が呼ばれたわ。日々の努力が、表彰という形になったのね。おめでとう"},
 {who:"　",text:"積み重ねてきた努力は、ちゃんと誰かが見ていてくれた。クラスメイトからの拍手が、少し照れくさかった。"}],
 ()=>{HEROINES.forEach(h=>{if(S.met[h.id])S.aff[h.id]=clamp(S.aff[h.id]+2)});addLog("努力が認められて表彰された（全員の好感度+2）");sysNotify("🏅 努力が認められました！みんなの評価が上がっています",1);show("screen-game");render();done()},"🏅 努力が認められる")}
function evRemedial(done){S.flags.remedialDone=true;
 playNovel([{sys:true,text:"学力が不足しています…補習が言い渡されました。"},
 {hero:"yuki",who:"月島 ゆき",text:"…補習、私も付き合います。図書室で、特訓しましょう"},
 {who:"　",text:"夕日の図書室での特訓。教え方は丁寧で、苦手な所が少しずつ解けていった。"}],
 ()=>{S.stats.gakuryoku=clamp(S.stats.gakuryoku+6);S.stats.stress=clamp(S.stats.stress+5);S.aff.yuki=clamp(S.aff.yuki+4);addRel("yuki",{trust:3,close:3});S.lastMeet.yuki=S.turn;addLog("補習で特訓（学力+6、ゆき好感度+4）");show("screen-game");render();done()},"📚 補習")}
function evRival(h,done){S.flags.rival=true;
 playNovel([{sys:true,text:"転校生がやってきました。"},
 {who:"　",text:"2学期、転校生・蒼井翼がやってきた。爽やかで、誰にでも優しくて、あっという間にクラスの人気者になった。"},
 {hero:h.id,who:h.name,text:"…あの人、なんだかすごい人気だね。…ねえ、あなたはどう思う？"},
 {player:true,text:"（…少し、嫌な予感がする。油断はできないな）"},
 {sys:true,text:"ライバル「蒼井翼」が登場しました。信頼度が低いまま卒業を迎えると、想いがライバルに届いてしまうかもしれません…。"}],
 ()=>{if(h)addRel(h.id,{jealous:10});addLog("ライバル・蒼井翼が転校してきた");show("screen-game");render();done()},"⚔️ ライバル登場")}

/* ================= TURN / ENDING ================= */
/* ================= 2.82 週2回選択（月曜・金曜） =================
   1週間に2回、普通のコマンドを選ぶ。月曜の行動・イベントが終わったら
   金曜の選択へ進み、金曜が終わったら翌週（月曜）へ進む。
   イベントは月曜・金曜とも普通に発生する。 */
function nextTurn(){
if(!S||S.ended)return;
if(phaseOf()===0){ /* 月曜が終わった → 金曜の選択へ */
 S.flags.phase=1;gameBusy=false;show("screen-game");render();
 setStage(null,"　","金曜日の放課後。一週間も後半戦。もうひとつ、行動を選ぼう。","📅 "+dateLabel(S.turn).text+"・金曜");
 return}
S.flags.phase=0; /* 金曜が終わった → 翌週へ */
if(S.turn>=TOTAL_TURNS){graduation();return}
advanceTurn();
}
function advanceTurn(){
weeklyChecks();
const prevTitle=S._lastEvent?String(S._lastEvent).replace(/^[^ぁ-んァ-ヶ一-龥Ａ-Ｚａ-ｚA-Za-z0-9]+/,""):null;S._lastEvent=null;
S.turn++;render();
const d=dateLabel(S.turn);
setStage(null,"　",(prevTitle?("先週の「"+prevTitle+"」の余韻を胸に、"):"")+d.text+"・月曜日の朝。新しい1週間が始まった。","📅 "+d.text+"・月曜 "+d.season);
}
function judgeEnding(){
const sorted=HEROINES.filter(h=>S.met[h.id]).sort((a,b)=>(S.aff[b.id]-S.aff[a.id])||(relOf(b.id).trust-relOf(a.id).trust)); /* 3.11: 同点は信頼度優先（ゆき等が同点100でも告白相手になれなかった） */
const top=sorted[0];
const st=S.stats;
const bestClose=sorted.slice().sort((a,b)=>relOf(b.id).close-relOf(a.id).close)[0];
if(top){const r=relOf(top.id);const topHurt=(S.hurt&&S.hurt[top.id])||0;
if(S.aff[top.id]>=80&&S.stats[top.stat]>=55&&topHurt<70&&r.trust>=50&&r.jealous<80)return {type:"love",h:top};
if(st.gakuryoku>=70&&st.undou>=70&&st.miryoku>=70&&st.geijutsu>=70&&st.shakou>=70&&(S.dates||0)<=5)return {type:"life",life:"free"}; /* まんべんなく育てた場合。特化型は下の各エンドへ */
if(S.aff[top.id]>=70&&r.trust<40&&S.flags.rival)return {type:"rival",h:top};
}
/* 3.12: 特殊・人生型エンドは「もう少しだった春」より先に判定する。
   好感度は行事等で全員ほぼ100まで上がるため、従来順序では特殊エンドが
   実プレイでほぼ出なかった。閾値は「狙った遊び方でだけ届く」水準に調整
   （通常の集中攻略・社交プレイでは恋愛／もう少し／親友が優先される）。 */
if((S.money||0)>=250000)return {type:"money"}; /* バイト中心で約28万円。デート等で使うと届かない */
if(((S.flags&&S.flags.talk)||0)>=200)return {type:"host"}; /* 会話・連絡を重ねた時だけ届く（通常プレイは100前後） */
if(st.gakuryoku>=90)return {type:"life",life:"work"}; /* 勉強中心で100。行事だけでは60台 */
if(st.geijutsu>=90)return {type:"life",life:"hobby"}; /* 芸術中心で100 */
if(st.miryoku>=90&&st.kihin>=80)return {type:"star"}; /* 身だしなみ中心で魅力・気品とも100。友達・バイトでは気品が伸びない */
if(st.shakou>=90&&(S.dates||0)<=5)return {type:"life",life:"friends"}; /* 友達と過ごす中心（デート少なめ）で社交100 */
if(bestClose&&relOf(bestClose.id).close>=70&&st.shakou>=60&&(S.dates||0)>=20)return {type:"friend",h:bestClose}; /* みんなと何度も出かけて親密になった場合 */
const maxMain=Math.max(st.gakuryoku,st.undou,st.miryoku,st.geijutsu,st.shakou);
if(maxMain<60&&(S.dates||0)<=5)return {type:"life",life:"none"}; /* 3.12: 行事だけでも学力が60前後まで伸びるため、旧「全て35未満」は到達不能だった */
if(maxMain<75&&(S.dates||0)<=5)return {type:"journey"};
if(top&&S.aff[top.id]>=65)return {type:"almost",h:top};
if(bestClose&&relOf(bestClose.id).close>=55&&st.shakou>=45)return {type:"friend",h:bestClose};
return {type:"life",life:"free"};
}
function graduation(){
S.ended=true;if(typeof __nurseReady==="function"&&__nurseReady()){__nurseEnding();return}
const e=judgeEnding();
if(e.type==="love"){const h=e.h;
playNovel([
{who:"　",img:"assets/op10.webp",text:"卒業式が終わった。ざわめく校舎を抜け、約束の場所へ向かう。――校舎の屋上。"},
{hero:h.id,who:"　",variant:"grad",text:"生徒会が開けた屋上の扉。夕日の中、フェンスにもたれて"+h.name+"が待っていた。"},
{hero:h.id,who:h.name,variant:"ending",text:"来てくれたんだ…。ねえ、覚えてる？「卒業式の日、屋上で告白すると恋が実る」って神話"},
{who:"　",text:"屋上のフェンスの向こうでは、桜の花びらが夕日に透けていた。3年分の放課後、行事、他愛ない会話が、一気に胸に押し寄せた。"},
{hero:h.id,who:h.name,variant:"shy",text:"私ね、ずっと言いたかったの。"+pCall(h.id)+"と過ごしたこの3年間、私の宝物だよ。…だから、神話に頼るんじゃなくて、自分の言葉で言うね"},
{hero:h.id,who:h.name,variant:"ending",text:"好きです。――卒業しても、その先も、ずっと隣にいてください"},
{who:"　",text:"夕日と、舞い始めた桜の花びら。差し出された手を、しっかりと握った。\n――神話は本当だった。少なくとも、この二人にとっては。"}
],()=>{showEndingScreen(e)},"🌇 卒業式・屋上の告白");
return}
showEndingScreen(e);
}
/* 2.48：エンディングロール（エンディング画面の後・スター・ウォーズ風クロール）
   文章は別ファイル endroll.txt から読み込む（手直しは txt を直すだけ・URLも書ける）。
   txt 内の {主人公} は主人公の名前に置き換わる。読み込めない時は内蔵文を使う。 */
const ENDROLL_FALLBACK="桜色メモリアル\n〜ときめき学園物語〜\n\n\n\n― 出演 ―\n桜井 さくら\n星野 あかり\n月島 ゆき\n藤原 りん\n藤原 千鶴\n蒼井 翼\n\n主人公\n{主人公}\n\n\n\n― 舞台 ―\n栃木県 大田原市・黒羽\n黒羽城址公園\n雲巌寺\n芭蕉の館\n羽田沼\n那珂川 ほか\n\n\n\n― 音楽 ―\n主題歌「さくらのむこうへ」\n\nSnow Moon\n\n\n\n企画・制作\nSnow Moon Games\n\n\n\n― 公式ページ ―\nゲーム本編\nhttps://xsnowmoon.github.io/sakurairo-memorial-kurobane/\n主題歌（YouTube）\nhttps://youtu.be/_cBvtVPp7q0\nブログ「らぶあげ」\nhttps://xsnowmoon.blogspot.com/\n\n\n\nSpecial Thanks\n黒羽の町のみなさま\nそして、プレイしてくれた あなた\n\n\n\nおわり\n\n― また、黒羽で会いましょう ―";
let rollTimer=null,rollPhase=0;
function playEndRoll(){
 const m=$("modal-endroll"),t=$("endroll-text");if(!m||!t)return;
 const bar=$("endroll-bar"),act=$("endroll-actions"),cl=$("endroll-closing"),ci=$("endroll-closing-img");
 const showActions=function(){
  clearTimeout(rollTimer);rollPhase=3;
  t.style.animation="none";t.style.display="none";
  if(cl)cl.classList.add("hidden");
  if(bar)bar.classList.add("hidden");
  if(act)act.classList.remove("hidden");
 };
 const showClosing=function(step){
  clearTimeout(rollTimer);
  t.style.animation="none";t.style.display="none";
  if(step===0){rollPhase=1;if(ci){ci.onerror=()=>showClosing(1);ci.src="assets/snow-moon-logo.webp"}if(cl)cl.classList.remove("hidden");rollTimer=setTimeout(()=>showClosing(1),4500)}
  else{rollPhase=2;if(ci){ci.onerror=()=>showActions();ci.src="assets/kurobane-forest-channel.webp"}if(cl)cl.classList.remove("hidden");rollTimer=setTimeout(showActions,5500)}
 };
 const finishRoll=function(){showClosing(0)};
 const start=function(txt){
  rollPhase=0;
  t.style.display="";
  t.textContent=txt.split("{主人公}").join(S?pName():"黒羽 白夜");
  if(act)act.classList.add("hidden");
  if(cl)cl.classList.add("hidden");
  if(bar)bar.classList.remove("hidden");
  m.classList.remove("hidden");
  ["assets/snow-moon-logo.webp","assets/kurobane-forest-channel.webp"].forEach(s=>{const im=new Image();im.src=s});
  if(!playMp3File(adminBgmUrl("ending")||"bgm/ed01.mp3","ending"))setBGM("ending");
  t.style.animation="none";void t.offsetWidth;t.style.animation="";
  const reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  clearTimeout(rollTimer);
  rollTimer=setTimeout(finishRoll,reduced?16000:74000);
 };
 const advance=function(){if(rollPhase===0)finishRoll();else if(rollPhase===1)showClosing(1);else if(rollPhase===2)showActions()};
 const sk=$("btn-roll-skip");if(sk)sk.onclick=e=>{e.stopPropagation();advance()};
 const bt=$("btn-roll-title");if(bt)bt.onclick=()=>{clearTimeout(rollTimer);m.classList.add("hidden");show("screen-title")};
 const bs=$("btn-roll-save");if(bs)bs.onclick=()=>{clearTimeout(rollTimer);m.classList.add("hidden");openModal("save")};
 m.onclick=()=>{if(act&&act.classList.contains("hidden"))advance()};
 if(window.fetch){
  fetch("endroll.txt",{cache:"no-store"}).then(r=>{if(!r.ok)throw 0;return r.text()}).then(txt=>start(txt&&txt.trim()?txt:ENDROLL_FALLBACK)).catch(()=>start(ENDROLL_FALLBACK));
 }else start(ENDROLL_FALLBACK);
}
function showEndingScreen(e){
let title,text,img="assets/sakura.webp",endMem="end_solo";
if(!S._endCounted){S._endCounted=true;META.clears++;META.endings.add(e.type==="life"?("life_"+e.life):e.type);S.clears=META.clears;persistMeta();unlockAch("grad")}
if(e.type==="love"){const h=e.h;img=heroImgBy(h,"ending");endMem="end_"+h.id;S.endingId=endMem;
title="卒業 ― 屋上の告白／"+h.name+" エンディング";
text="卒業式の最後、校舎の屋上。\n\n「卒業式の日、屋上で告白すると、その恋は実る」――桜丘黒羽学園に伝わる神話の場所で、"+h.name+"は自分の言葉で想いを伝えてくれた。\n\n夕日の中で手をつないだ二人に、桜の花びらが舞い落ちる。\n\n――神話は本当だった。少なくとも、この二人にとっては。\n\n春から新しい街へ進んだ二人は、今も桜の季節になると、この屋上と桜の木を思い出すという。";
unlockMem("mem_rooftop");
}else if(e.type==="almost"){const h=e.h;img=heroImgBy(h,"shy");S.endingId="end_solo";
title="卒業 ― もう少しだった春";
text="卒業式の日。屋上へ向かう階段の前で、"+h.name+"とすれ違った。\n\n「…屋上、行く？」一瞬、目が合って、二人とも笑った。あと少し、勇気があれば。\n\n連絡先を交換して、笑って別れた。恋には届かなかったけれど、この3年間は確かに二人を近づけた。\n\n――物語は、ここから始まるのかもしれない。";
}else if(e.type==="rival"){const h=e.h;img=heroImgBy(h,"shy");endMem="end_rival";S.endingId=endMem;
title="卒業 ― ライバルに託された想い";
text="卒業式の日。屋上へ向かう途中、"+h.name+"と、転校生の蒼井翼が並んで歩く姿を見た。\n\n好感度は高かった。けれど、本音を話し合う「信頼」を育てる時間が、少し足りなかったのかもしれない。\n\n「…ごめんね。翼くんが、私の話をよく聞いてくれたから」\n\n恋は、好意だけでは届かない。――そのことを、最後の日に教わった。";
}else if(e.type==="friend"){const h=e.h;img=heroImgBy(h,"smile");endMem="end_friend";S.endingId=endMem;
title="卒業 ― 親友エンド／"+h.name;
text="卒業式。恋人にはならなかったけれど、"+h.name+"とは誰より深い「親友」になっていた。\n\n一緒に過ごした時間の多さが、二人の距離を恋とは違う形で縮めていたのだ。\n\n「卒業しても、絶対連絡してよね。一生の親友なんだから」\n\n――この関係もまた、青春の立派な答えだった。";
}else if(e.type==="life"){S.endingId="end_life_"+e.life;endMem=S.endingId;img=heroImgBy(hero("sakura"),"grad");
const LT={work:["仕事成功型","学業に打ち込んだ3年間は、推薦と実績という形で実を結んだ。恋は実らなかったけれど、自分の足で未来を掴んだ春だった。"],hobby:["趣味没頭型","芸術と趣味に没頭した3年間。卒業式の帰り道、鞄の中の作品ノートがずっしり重かった。好きな事に生きる人生が、ここから始まる。"],friends:["友人関係充実型","恋人はできなかったけれど、友達に囲まれた最高の3年間だった。卒業写真の真ん中で笑う自分を見て、悪くない青春だったと思えた。"],free:["独身自由人型","誰にも縛られず、自分のペースで過ごした3年間。卒業は終わりではなく、自由な人生の始まりだった。"],none:["何も成し遂げられなかった型","振り返れば、何に打ち込むでもなく過ぎた3年間だった。…けれど、後悔があるということは、次は変えられるということだ。人生は、まだ始まったばかり。"]};
const lt=LT[e.life]||LT.free;title="卒業 ― 人生型エンディング（"+lt[0]+"）";text="卒業式。屋上に、待つ人はいなかった。\n\n"+lt[1]+"\n\n――"+pName()+"の物語は、ここからが本番だ。";
}else if(e.type==="nurse"){img="assets/nurse10.webp";endMem="mem_nurse10";S.endingId="end_nurse";
title="卒業 ― 保健室の先生／隠しエンディング";
text="卒業式の日、保健室の先生の正体が明かされた。\n\n黒髪は学校での姿。街で出会った金髪の女性こそ、彼女の素顔――そして、藤原りんの義理の姉、藤原千鶴だった。\n\n千鶴が看護の道を選んだのは、遠い親戚にあたる大関和への憧れだった。「明治のナイチンゲール」と呼ばれた黒羽の偉人の生き方に、いつか自分も――そう願い続けた彼女を、この街の保健室が待っていたのだ。\n\n屋上の伝説は、先生にも届いた。夕日の中、差し出された手を握る。\n\n――3年間の、誰も知らないもう一つの物語が、ここから始まる。";
}else if(e.type==="money"){img=heroImgBy(hero("sakura"),"grad");endMem="end_money";S.endingId=endMem;
title="卒業 ― 億万長者エンド";
text="卒業式。屋上に、待つ人はいなかった。\n\nけれど、帰り道に立ち寄った銀行で確認した残高は――"+(S.money||0).toLocaleString()+"円。3年間、放課後のほぼ全てをバイトに捧げた結晶だった。\n\n恋はなかった。だが、金はある。\n\n――10年後、黒羽の商店街に新しい店がオープンした。若きオーナーの名は、"+pName()+"。地元紙は彼をこう呼んだ。「羽田沼から羽ばたいた億万長者」と。";
}else if(e.type==="host"){img=heroImgBy(hero("sakura"),"grad");endMem="end_host";S.endingId=endMem;
title="卒業 ― 将来のホストエンド";
text="卒業式。特定の誰かとは結ばれなかったけれど、この3年間で声をかけ、話し込んだ相手は数えきれない。誰とでもすぐ打ち解けるのが、"+pName()+"の才能だった。\n\n卒業後、東京へ出た彼は、ひょんなことからホストクラブで働き始める。\n\n――数年後。新宿の夜に、その名を知らない者はいなかった。「黒羽から来た星」と呼ばれる、No.1ホストの伝説は、ここから始まった。";
}else if(e.type==="star"){img=heroImgBy(hero("sakura"),"grad");endMem="end_star";S.endingId=endMem;
title="卒業 ― 芸能人エンド";
text="卒業式の数日前。黒羽駅前で、芸能事務所のスカウトに声をかけられた。\n\n「身だしなみへの意識の高さが、素人離れしている」――3年間、欠かさず続けた身だしなみの積み重ねが、卒業間際に思わぬ形で花開いたのだ。\n\n――数年後。テレビのCMで笑うその顔を、黒羽の誰もが見上げることになる。桜丘黒羽学園初の芸能人の物語は、ここから始まった。";
}else if(e.type==="journey"){img=heroImgBy(hero("sakura"),"grad");endMem="end_journey";S.endingId=endMem;
title="卒業 ― 自分探しの旅（バッドエンド）";
text="卒業式。振り返れば、何に打ち込むでもなく、誰と深く関わるでもなく過ぎた3年間だった。\n\n卒業式の翌日。"+pName()+"はリュック1つを背負い、黒羽駅の始発に乗った。行き先は決めていない。――自分探しの旅だ。\n\n何者にもなれなかった春。けれど、旅の先で何者かになれるかどうかは、まだ誰にも分からない。\n\n――この物語の続きは、きっとどこかの町で始まっている。";
}else{S.endingId="end_solo";
title="卒業 ― それぞれの春";
text="卒業式。屋上にも、桜の木の下にも、待つ人はいなかった。\n\nけれど、この3年間は確かに自分のものだった。友達と笑い合って校門を出る。恋だけが青春じゃない。\n\n――"+pName()+"の春は、これから始まる。";
}
unlockMem(endMem);unlockMem("mem_op10");if(typeof __v2Ending==="function")__v2Ending(e);addLog("卒業を迎えた");
$("ending-title").textContent=title;$("ending-img").src=(S&&S.flags&&S.flags.badImg)||img;$("ending-text").textContent=text;
$("ending-stats").innerHTML="<h3 class='mincho' style='margin:6px 0'>📊 最終パラメータ（全21項目）</h3>"+
fullStatsHTML()+
HEROINES.map(h=>'<div class="kv"><span>'+h.name+" 好感度</span><span>"+(S.met[h.id]?S.aff[h.id]:"―（未出会）")+"</span></div>").join("")+
'<div class="kv"><span>デート回数</span><span>'+S.dates+"回</span></div>"+'<div class="kv"><span>集めた思い出</span><span>'+S.memories.length+" / "+ALL_MEMORIES.length+"</span></div>"+
HEROINES.map(h=>'<div class="kv"><span>'+h.name+" 信頼／親密／嫉妬</span><span>"+relOf(h.id).trust+"／"+relOf(h.id).close+"／"+relOf(h.id).jealous+"</span></div>").join("")+'<div class="kv"><span>🏆 実績</span><span>'+S.ach.length+" / "+ACHIEVEMENTS.length+"</span></div>"+'<div class="kv"><span>🌸 周回</span><span>'+META.clears+"周目クリア</span></div>";
chime();show("screen-ending");
}
$("btn-ending-title").onclick=()=>show("screen-title");
$("btn-ending-replay").onclick=()=>{S=null;show("screen-name")};
$("btn-ending-album").onclick=()=>{albumReturn="ending";openAlbum()};
const _br=$("btn-ending-roll");if(_br)_br.onclick=()=>playEndRoll();
$("btn-to-title").onclick=()=>{resetPlayState();show("screen-title")};
/* 2.76 設定パネル（音量・文字・読上・動き・今の場面の操作を集約） */
function updateSettingsBadge(){const gv=$("game-video"),gm=$("game-map"),sk=$("set-skip");const any=(gv&&!gv.classList.contains("hidden"))||(gm&&!gm.classList.contains("hidden"))||(sk&&!sk.classList.contains("hidden"));document.querySelectorAll(".btn-settings").forEach(function(b){let d=b.querySelector(".badge-dot");if(any&&!d){d=document.createElement("span");d.className="badge-dot";b.appendChild(d)}else if(!any&&d)d.remove()});const note=$("set-scene-note");if(note)note.classList.toggle("hidden",!!any)}
function openSettings(){setBgmVolume(bgmVolume);applyTextSize();refreshSpeakBtns();refreshSpeakRateBtns();refreshKbBtns();updateSettingsBadge();$("modal-settings").classList.remove("hidden");beep(700,.07)}
if($("btn-settings"))$("btn-settings").onclick=openSettings;
if($("btn-settings-novel"))$("btn-settings-novel").onclick=openSettings;
if($("settings-close"))$("settings-close").onclick=()=>$("modal-settings").classList.add("hidden");
if($("modal-settings"))$("modal-settings").addEventListener("click",e=>{if(e.target.id==="modal-settings")$("modal-settings").classList.add("hidden")});
/* ================= TEXT SIZE（2.50: 文字サイズ設定・スライダー式） ================= */
function applyTextSize(){const v=(typeof META!=="undefined"&&META.textSize)||100;document.documentElement.style.setProperty("--ts",String(v/100));const r=$("set-ts-range");if(r)r.value=String(v);const l=$("set-ts-val");if(l)l.textContent=v+"%"}
if($("set-ts-range"))$("set-ts-range").addEventListener("input",e=>{META.textSize=+e.target.value;applyTextSize();persistMeta()});
if($("ts-reset"))$("ts-reset").onclick=()=>{META.textSize=100;applyTextSize();persistMeta();toast("文字サイズを標準（100%）に戻しました")};

/* ================= ADMIN (maintenance) ================= */
let ADMIN={bgm:{},overrides:{},custom:[],bgmMode:"rec"};
let __adminNextNo=null,__adminCurNo=null;
const BGM_LABELS={opening:"オープニング（プロローグ）",title:"タイトル",daily:"通常（本編）",daily_spring:"通常・春",daily_summer:"通常・夏",daily_autumn:"通常・秋",daily_winter:"通常・冬",event:"イベント",choice:"選択肢・ドキドキ",date:"デート",sad:"悲しい場面",ending:"エンディング",hokkori:"ほっこり",local:"黒羽の出来事（地元イベント）",kuhi:"句碑めぐり",story:"個別ストーリー",matsuri:"夏祭り",sports:"スポーツ行事",culture:"文化祭",sea:"海・夏",snow:"雪・冬",sakura:"桜",rain:"梅雨・雨",tanabata:"七夕",xmas:"クリスマス",illumination:"イルミネーション",newyear:"初詣・正月",valentine:"バレンタイン",halloween:"ハロウィン",trip:"修学旅行",concert:"コンサート",exam:"テスト・受験",birthday:"誕生日",night:"夜",pool:"プール",summer:"夏休み",rooftop:"屋上",sick:"看病",phone:"電話・メール",memory:"回想"};
const bgmAudio=new Audio();bgmAudio.loop=true;bgmAudio.volume=bgmVolume;
const bgmFailedUrls=new Set();
function adminBgmUrl(name){/* 2.70: 汎用イベントは cafe BGM を週替わりで回す（管理画面で個別設定があればそちら優先） */if(name==="event"&&ADMIN.bgmMode!=="light"&&!(ADMIN.bgm&&ADMIN.bgm.event)){const cn=(((typeof S!=="undefined"&&S&&S.turn)||0)%34)+1;const cu="bgm/cafe"+String(cn).padStart(2,"0")+".mp3";return bgmFailedUrls.has(cu)?"":cu}if(ADMIN.bgmMode==="light")return "";let u;if(ADMIN.bgm&&Object.prototype.hasOwnProperty.call(ADMIN.bgm,name))u=(ADMIN.bgm[name]||"").trim();else if(typeof RECOMMENDED_BGM!=="undefined"&&RECOMMENDED_BGM[name])u=RECOMMENDED_BGM[name];else u="";return bgmFailedUrls.has(u)?"":u} /* 2.57: 未設定の場面は推奨BGMが既定。軽量モードではMP3なし */
function fixBgmPath(v){if(typeof v!=="string")return v;let u=v.trim();u=u.replace(/^assets\/(bgm\/)/i,"$1");u=u.replace(/^assets\/(bgm\d+\.mp3)$/i,"bgm/$1");return u}
function migrateBgmPaths(){if(!ADMIN.bgm)return;let changed=false;Object.keys(ADMIN.bgm).forEach(k=>{let f=fixBgmPath(ADMIN.bgm[k]);if(f==="bgm/bgm01.mp3")f="bgm/op01.mp3";if(f!==ADMIN.bgm[k]){ADMIN.bgm[k]=f;changed=true}});if(changed)persistAdmin()}
function adminStopMp3(){try{bgmAudio.pause()}catch(e){}}
const RECOMMENDED_BGM={opening:"bgm/op01.mp3",title:"bgm/op01.mp3",ending:"bgm/ed01.mp3",trip:"bgm/song01.mp3",date:"bgm/song09.mp3",choice:"bgm/song18.mp3",phone:"bgm/song10.mp3",memory:"bgm/song03.mp3",sakura:"bgm/op02.mp3",tanabata:"bgm/song17.mp3",hokkori:"bgm/song19.mp3",night:"bgm/song20.mp3",story:"bgm/song21.mp3",sad:"bgm/song22.mp3",snow:"bgm/song23.mp3",daily_winter:"bgm/song23.mp3",rooftop:"bgm/song24.mp3",culture:"bgm/song25.mp3",daily_spring:"bgm/song32.mp3",daily_summer:"bgm/song26.mp3",daily_autumn:"bgm/song31.mp3",rain:"bgm/song33.mp3",birthday:"bgm/song34.mp3",exam:"bgm/song35.mp3",local:"bgm/song38.mp3",kuhi:"bgm/song15.mp3",matsuri:"bgm/song27.mp3",newyear:"bgm/song29.mp3",xmas:"bgm/song08.mp3",illumination:"bgm/song07.mp3",sick:"bgm/cafe13.mp3",valentine:"bgm/cafe10.mp3",halloween:"bgm/cafe16.mp3",concert:"bgm/cafe02.mp3",sea:"bgm/cafe29.mp3",pool:"bgm/cafe21.mp3",summer:"bgm/cafe22.mp3",sports:"bgm/cafe07.mp3"}; /* v2: BGM wa bgm folder no soutai pass de shitei (full URL demo ka. sono mama audio no src ni hairu) */
function refreshBgmNow(){adminStopMp3();bgmAudio.dataset.track="";const cur=bgmName;bgmName=null;if(cur)setBGM(cur)}
function setBgmVolume(v){bgmVolume=Math.min(1,Math.max(0,+v||0));try{bgmAudio.volume=bgmVolume}catch(e){}bgmAmbienceUpdateVolume();lsSet("sakura-memorial-vol-v1",bgmVolume);const pct=Math.round(bgmVolume*100)+"%";const l=$("vol-label");if(l)l.textContent=pct;const s1=$("vol-slider");if(s1)s1.value=Math.round(bgmVolume*100);const s2=$("set-vol-range");if(s2)s2.value=Math.round(bgmVolume*100);const gv=$("set-vol-val");if(gv)gv.textContent=pct}
function applyBgmSettings(){adminCollectBgm();persistAdmin();refreshBgmNow();toast("BGM設定を反映しました")}
function applyRecommendedBgm(){ADMIN.bgmMode="rec";Object.keys(BGM_LABELS).forEach(k=>{ADMIN.bgm[k]=""});Object.keys(RECOMMENDED_BGM).forEach(k=>{ADMIN.bgm[k]=RECOMMENDED_BGM[k]});persistAdmin();refreshBgmNow();refreshBgmModeUI();toast("推奨BGMを設定しました（全場面に歌を割り当てました）")}
function setBgmMode(m){ADMIN.bgmMode=(m==="light")?"light":"rec";persistAdmin();refreshBgmNow();refreshBgmModeUI();toast(ADMIN.bgmMode==="light"?"🎹 シンセBGM（軽量）に切り替えました。曲ファイルは読み込みません":"🎵 推奨BGM（標準）に切り替えました")} /* 2.57 */
function refreshBgmModeUI(){const r=$("btn-bgm-recommend"),d=$("btn-bgm-default");if(typeof ADMIN==="undefined")return;const light=ADMIN.bgmMode==="light";if(r)r.textContent="🎵 推奨BGM（標準）"+(light?"":" ● 使用中");if(d)d.textContent="🎹 シンセBGM（軽量）"+(light?" ● 使用中":"")} /* 2.57 */
function resetBgmToDefault(){setBgmMode("light")} /* 2.57: 「元に戻す」は軽量（シンセ）モードとして扱う */
function adminPlayMp3(name){
 slotToken++;
 const u=adminBgmUrl(name);if(!u)return false;
 if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}
 try{
  bgmEnsureAudio(); /* 3.25: MP3も新しい音の通り道（残響つき）に通す */
  if(bgmAudio.dataset.track!==u){bgmAudio.src=u;bgmAudio.dataset.track=u}
  if(soundOn&&!bgmBlocked){const pr=bgmAudio.play();if(pr&&pr.catch)pr.catch(()=>{bgmFailedUrls.add(u);toast("BGMファイル「"+u+"」を読み込めなかったため、標準BGMで再生します");bgmAudio.dataset.track="";const cur=bgmName;bgmName=null;if(cur)setBGM(cur)})}
  return true;
 }catch(e){return false}
}
/* 2.50: ファイル直指定のMP3再生（エンディングロール・楽曲ライブラリ・特別な場面用）。fallbackは読み込めなかった時に戻すシンセBGM名 */
let mp3FilePlaying="";
function playMp3File(u,fallback){
 if(!u)return false;
 slotToken++;
 if(typeof ADMIN!=="undefined"&&ADMIN.bgmMode==="light"){if(fallback){bgmName=null;setBGM(fallback)}return true} /* 2.57: 軽量モードでは曲ファイルを読み込まない */
 if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}
 if(bgmFailedUrls.has(u)){if(fallback){bgmName=null;setBGM(fallback)}return false}
 try{
  bgmEnsureAudio(); /* 3.25: MP3も新しい音の通り道（残響つき）に通す */
  if(bgmAudio.dataset.track!==u){bgmAudio.src=u;bgmAudio.dataset.track=u}
  bgmAudio.loop=true;mp3FilePlaying=u;
  if(soundOn&&!bgmBlocked){const pr=bgmAudio.play();if(pr&&pr.catch)pr.catch(()=>{bgmFailedUrls.add(u);bgmAudio.dataset.track="";mp3FilePlaying="";if(fallback){bgmName=null;setBGM(fallback)}})}
  return true;
 }catch(e){return false}
}
function stopMp3File(){slotToken++;mp3FilePlaying="";bgmAmbienceStop();adminStopMp3();if(bgmAudio)bgmAudio.dataset.track="";bgmName=null}
/* 2.57: コマンド画面の四季スロット（3年×4季=12曲）。ファイルが bgm フォルダにあれば自動で流れ、無ければ従来のBGMに落ちる */
let slotToken=0;
const SEASON_SLOT_SONGS={"1-spring":"bgm/op02.mp3","1-summer":"bgm/song26.mp3","1-autumn":"bgm/song31.mp3","1-winter":"bgm/song23.mp3","2-spring":"bgm/song32.mp3","2-summer":"bgm/song36.mp3","2-autumn":"bgm/song15.mp3","2-winter":"bgm/song07.mp3","3-spring":"bgm/song03.mp3","3-summer":"bgm/song16.mp3","3-autumn":"bgm/song21.mp3","3-winter":"bgm/song22.mp3"}; /* 2.60: 既存の歌41曲から、年×季節に合う12曲を選曲 */
function seasonSlotFile(key){if(typeof S==="undefined"||!S)return "";const season=String(key).replace("daily_","");if(["spring","summer","autumn","winter"].indexOf(season)<0)return "";const y=Math.min(3,Math.max(1,S.year||1));return SEASON_SLOT_SONGS[y+"-"+season]||""}
function trySeasonSlot(slot,key){
 if(bgmAudio.dataset.track===slot&&!bgmAudio.paused)return;
 const tk=slotToken;
 if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}
 adminStopMp3();mp3FilePlaying=slot;
 bgmAudio.src=slot;bgmAudio.loop=true;bgmAudio.dataset.track=slot;setBgmVolume(bgmVolume);
 const fail=()=>{if(tk!==slotToken)return;bgmFailedUrls.add(slot);if(bgmAudio.dataset.track===slot){bgmAudio.dataset.track="";mp3FilePlaying=""}if(bgmName===key){bgmName=null;setBGM(key)}};
 bgmAudio.onerror=()=>{if(bgmAudio.dataset.track===slot)fail()};
 bgmEnsureAudio(); /* 3.25: MP3も新しい音の通り道（残響つき）に通す */
 try{const pr=bgmAudio.play();if(pr&&pr.catch)pr.catch(fail)}catch(e){fail()}
}
function deriveStoryNo(tag){
 if(!tag)return "ETC-000";
 if(tag.indexOf("プロローグ")>=0)return "P-001";
 let h=0;for(let i=0;i<tag.length;i++){h=(h*31+tag.charCodeAt(i))>>>0}
 return "S-"+String(h%900+100);
}
function updateStoryBadge(){
 const b=$("story-no-badge");if(!b)return;
 const pg=$("page-no-badge");
 if(!__adminCurNo||$("screen-novel").classList.contains("hidden")){b.classList.add("hidden");if(pg&&S&&!$("screen-game").classList.contains("hidden")){pg.textContent="第"+S.turn+"週／全"+TOTAL_TURNS+"週 ・ "+dateLabel(S.turn).text;pg.classList.remove("hidden")}else if(pg)pg.classList.add("hidden");return}
 b.textContent="No."+__adminCurNo+" ・ "+Math.min(novelIdx+1,Math.max(novelQueue.length,1))+"/"+novelQueue.length;
 b.classList.remove("hidden");
 if(pg){pg.textContent="No."+__adminCurNo+" ・ ページ "+Math.min(novelIdx+1,Math.max(novelQueue.length,1))+"/"+novelQueue.length;pg.classList.remove("hidden")}
}
function applyAdminFx(fx){
 if(!fx||!S)return;
 try{
  if(fx.aff)for(const k in fx.aff){if(S.aff[k]!=null)S.aff[k]=clamp(S.aff[k]+(+fx.aff[k]||0))}
  if(fx.rel)for(const k in fx.rel){if(S.aff[k]!=null)addRel(k,fx.rel[k])}
  if(fx.stats)for(const k in fx.stats){if(S.stats[k]!=null)S.stats[k]=clamp(S.stats[k]+(+fx.stats[k]||0))}
  if(fx.skills)for(const k in fx.skills){if(S.skills[k]!=null)S.skills[k]=clamp(S.skills[k]+(+fx.skills[k]||0))}
  if(fx.money)S.money=(S.money||0)+(+fx.money||0);
 }catch(e){}
}
function customStoryEvent(done){
 if(!S||!ADMIN.custom||!ADMIN.custom.length)return false;
 const month=dateLabel(S.turn).month;
 for(const cs of ADMIN.custom){
  if(!cs||!Array.isArray(cs.scenes)||!cs.scenes.length)continue;
  const key="custom_"+(cs.no||cs.title||"x");
  if(cs.once!==false&&S.flags&&S.flags[key])continue;
  if(cs.turn&&S.turn!==+cs.turn)continue;
  if(!cs.turn&&cs.month&&month!==+cs.month)continue;
  if(cs.hero&&cs.minAff!=null&&(!S.met[cs.hero]||S.aff[cs.hero]<+cs.minAff))continue;
  if(S.flags)S.flags[key]=true;
  const scenes=cs.scenes.map(sc=>({hero:sc.hero||cs.hero||undefined,who:sc.who||undefined,variant:sc.variant||undefined,img:sc.img||undefined,sys:!!sc.sys,player:!!sc.player,text:sc.text||"",choices:Array.isArray(sc.choices)?sc.choices.map(c=>({label:c.label||"つぎへ",effect:()=>applyAdminFx(c.fx)})):undefined}));
  scenes.__no=cs.no||"CU-001";
  playNovel(scenes,()=>{applyAdminFx(cs.fx);addLog("カスタムストーリー「"+(cs.title||cs.no||"")+"」");show("screen-game");render();done()},"✒️ "+(cs.title||"カスタムストーリー"));
  return true;
 }
 return false;
}
/* ---- admin UI ---- */
function adminCollectBgm(){document.querySelectorAll("[data-bgm-key]").forEach(inp=>{ADMIN.bgm[inp.dataset.bgmKey]=inp.value.trim()})}
function adminRenderLists(){
 const ov=$("adm-ov-list");
 if(ov){const ks=Object.keys(ADMIN.overrides);ov.innerHTML=ks.length?ks.map(k=>'<div class="kv"><span>No.'+esc(k)+'</span><span>'+esc([ADMIN.overrides[k].img?"絵URL":"",ADMIN.overrides[k].variant?"差分":"",ADMIN.overrides[k].texts?"セリフ":"",ADMIN.overrides[k].fx?"効果":""].filter(Boolean).join("・"))+'</span></div>').join(""):'<div class="kv"><span>上書きなし</span><span>―</span></div>'}
 const cu=$("adm-cu-list");
 if(cu){cu.innerHTML=ADMIN.custom.length?ADMIN.custom.map((c,i)=>'<div class="kv"><span>No.'+esc(c.no||("CU-"+(i+1)))+' '+esc(c.title||"")+'</span><span><button class="btn small" data-cu-del="'+i+'">削除</button></span></div>').join(""):'<div class="kv"><span>カスタムなし</span><span>―</span></div>';
 cu.querySelectorAll("[data-cu-del]").forEach(b=>{b.onclick=()=>{ADMIN.custom.splice(+b.dataset.cuDel,1);persistAdmin();adminRenderLists();toast("カスタムストーリーを削除しました")}})}
 /* 2.73: 回想連動の動画（ls-op01シリーズ）一覧。data.js の video 付き思い出から自動生成。管理用なので解放状態に関係なく全本再生できる */
 const vd=$("adm-video-list");
 if(vd){const vs=(typeof ALL_MEMORIES!=="undefined"?ALL_MEMORIES:[]).filter(m=>m.video).filter((m,i,a)=>a.findIndex(x=>x.video===m.video)===i); /* 3.29: 同じ動画ファイルは一覧に1回だけ */
  vd.innerHTML=vs.length?vs.map((m,i)=>{const img=(window.albumImgOf?window.albumImgOf(m):(m.img||""));return '<div style="display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #f3b8cc;border-radius:10px;padding:8px;margin:6px 0"><img src="'+img+'" loading="lazy" onerror="this.style.visibility=\'hidden\'" style="width:64px;height:48px;object-fit:cover;border-radius:8px;flex:none"><div style="flex:1"><div style="font-weight:700">'+esc(m.title)+'</div><div style="font-size:12px;color:var(--muted)">'+esc(m.video)+'</div></div><button class="btn small" data-adm-video="'+i+'">▶ 再生</button></div>'}).join(""):'<div class="kv"><span>動画なし</span><span>―</span></div>';
  vd.querySelectorAll("[data-adm-video]").forEach(b=>{b.onclick=()=>{const m=vs[+b.dataset.admVideo];if(!m)return;const f=String(m.video);adminCollectBgm(); /* 3.32: my/ パス保持 */$("modal-admin").classList.add("hidden");videoDisplay=[[f,"回想動画　"+m.title]];playSpecialAt(0)}});
 }
}
function openAdmin(){
 const list=$("adm-bgm-list");list.innerHTML="";
 Object.keys(BGM_LABELS).forEach(k=>{
  const row=document.createElement("div");row.className="field";
  const lab=document.createElement("label");lab.textContent=BGM_LABELS[k]+"（"+k+"）";row.appendChild(lab);
  const inp=document.createElement("input");inp.type="text";inp.placeholder=(typeof RECOMMENDED_BGM!=="undefined"&&RECOMMENDED_BGM[k])?("未設定なら推奨： "+RECOMMENDED_BGM[k]):"MP3のURL（空欄＝標準の合成BGM）";inp.value=(ADMIN.bgm||{})[k]||"";inp.dataset.bgmKey=k;row.appendChild(inp);
  const btns=document.createElement("div");btns.style.cssText="display:flex;gap:6px;margin-top:6px";
  const t=document.createElement("button");t.className="btn small";t.textContent="▶ 試聴";
  t.onclick=()=>{adminCollectBgm();bgmAudio.dataset.track="";const cur=bgmName;bgmName=null;setBGM(k);toast(adminBgmUrl(k)?"MP3で試聴中です":"標準BGMで試聴中です")};
  const st=document.createElement("button");st.className="btn small ghost";st.textContent="■ 停止";
  st.onclick=()=>{adminStopMp3();bgmAudio.dataset.track="";if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}};
  btns.append(t,st);row.appendChild(btns);list.appendChild(row);
 });
 adminRenderLists();
 $("modal-admin").classList.remove("hidden");
}
function adminParseJson(txt,label){if(!txt||!txt.trim())return undefined;try{return JSON.parse(txt)}catch(e){toast(label+"のJSONが正しくありません");throw e}}
$("adm-ov-save").onclick=()=>{
 const no=$("adm-ov-no").value.trim();if(!no){toast("ストーリーNoを入力してください");return}
 try{
  const ov={};
  const img=$("adm-ov-img").value.trim();if(img)ov.img=img;
  const variant=$("adm-ov-variant").value.trim();if(variant)ov.variant=variant;
  const texts=adminParseJson($("adm-ov-texts").value,"セリフ差替");if(texts)ov.texts=texts;
  const fx=adminParseJson($("adm-ov-fx").value,"効果");if(fx)ov.fx=fx;
  if(!Object.keys(ov).length){toast("上書き内容が空です");return}
  ADMIN.overrides[no]=ov;persistAdmin();adminRenderLists();toast("No."+no+" の上書きを登録しました");
 }catch(e){}
};
$("adm-ov-del").onclick=()=>{const no=$("adm-ov-no").value.trim();if(no&&ADMIN.overrides[no]){delete ADMIN.overrides[no];persistAdmin();adminRenderLists();toast("No."+no+" の上書きを削除しました")}else toast("そのNoの上書きはありません")};
$("adm-cu-template").onclick=()=>{$("adm-cu-json").value=JSON.stringify({no:"CU-001",title:"放課後の約束",turn:20,hero:"sakura",minAff:30,fx:{aff:{sakura:5}},scenes:[{hero:"sakura",variant:"smile",text:"放課後、教室にさくらが戻ってきた。"},{hero:"sakura",variant:"shy",text:"「ねえ、今日は一緒に帰ろう？」",choices:[{label:"「いいよ」",fx:{aff:{sakura:3}}},{label:"「用事がある」",fx:{aff:{sakura:-2}}}]}]},null,1)};
$("adm-cu-json").addEventListener("input",()=>{const st=$("adm-cu-status");if(!st)return;const v=$("adm-cu-json").value.trim();if(!v){st.textContent="";return}try{JSON.parse(v);st.textContent="✅ JSONの形式は正しいです";st.style.color="#2e7d32"}catch(e){st.textContent="⚠️ JSONの形式エラー："+e.message;st.style.color="#c62828"}});
$("adm-cu-add").onclick=()=>{
 try{const cs=JSON.parse($("adm-cu-json").value);if(!cs||!Array.isArray(cs.scenes)||!cs.scenes.length){toast("scenesが空です");return}
  if(!cs.no)cs.no="CU-"+String(ADMIN.custom.length+1).padStart(3,"0");
  ADMIN.custom.push(cs);persistAdmin();adminRenderLists();toast("カスタムストーリー No."+cs.no+" を追加しました");
 }catch(e){toast("カスタムストーリーのJSONが正しくありません")}
};
$("adm-export").onclick=()=>{adminCollectBgm();const data={app:"sakura-memorial-admin",version:1,savedAt:new Date().toISOString(),admin:ADMIN};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="sakura-memorial-admin.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast("管理データを保存しました")};
$("adm-file").addEventListener("change",e=>{
 const f=e.target.files[0];if(!f)return;
 const r=new FileReader();
 r.onload=()=>{try{const d=JSON.parse(r.result);const ad=d.admin||d;if(!ad||typeof ad!=="object")throw 0;
  ADMIN={bgm:ad.bgm||{},overrides:ad.overrides||{},custom:Array.isArray(ad.custom)?ad.custom:[],bgmMode:ad.bgmMode==="light"?"light":"rec"};
  migrateBgmPaths();persistAdmin();refreshBgmModeUI();adminStopMp3();bgmAudio.dataset.track="";const cur=bgmName;bgmName=null;if(cur)setBGM(cur);
  openAdmin();toast("管理データを読み込みました");
 }catch(err){toast("読み込めない管理データでした")}};
 r.readAsText(f);e.target.value="";
});
$("adm-reset").onclick=()=>{if(!confirm("管理データをすべて初期化しますか？（BGM設定・上書き・カスタムが消えます）"))return;ADMIN={bgm:{},overrides:{},custom:[],bgmMode:"rec"};persistAdmin();refreshBgmModeUI();adminStopMp3();bgmAudio.dataset.track="";const cur=bgmName;bgmName=null;if(cur)setBGM(cur);openAdmin();toast("管理データを初期化しました")};
$("adm-bgm-apply").onclick=()=>{applyBgmSettings()};
if($("btn-bgm-recommend"))$("btn-bgm-recommend").onclick=()=>{applyRecommendedBgm()};
const __vs=$("vol-slider");if(__vs){__vs.value=Math.round(bgmVolume*100);const __vl=$("vol-label");if(__vl)__vl.textContent=Math.round(bgmVolume*100)+"%";__vs.addEventListener("input",e=>setBgmVolume(e.target.value/100))}
const __gv=$("set-vol-range");if(__gv)__gv.addEventListener("input",e=>setBgmVolume(e.target.value/100));
if($("gvol-test"))$("gvol-test").onclick=()=>{beep(660,.15);setTimeout(()=>beep(880,.15),180);setTimeout(()=>beep(1174,.28),360)};
if($("gvol-tts"))$("gvol-tts").onclick=()=>{if(!speakJa("音量の確認です。この大きさで読み上げます"))toast("この端末・ブラウザでは読み上げが使えません")};
if(__gv)__gv.addEventListener("change",()=>beep(760,.12));
setBgmVolume(bgmVolume);
$("btn-bgm-default").onclick=()=>{resetBgmToDefault()};
$("adm-bgm-default").onclick=()=>{resetBgmToDefault();openAdmin()};
$("adm-bgm-recommend").onclick=()=>{applyRecommendedBgm();openAdmin()};
$("adm-readme-link").onclick=e=>{e.preventDefault();$("modal-admin").classList.add("hidden");showDoc("doc-readme")};
$("adm-close").onclick=()=>{adminCollectBgm();persistAdmin();$("modal-admin").classList.add("hidden");const cur=bgmName;if(cur){bgmName=null;setBGM(cur)}};
$("modal-admin").addEventListener("click",e=>{if(e.target.id==="modal-admin")$("adm-close").onclick()});
if($("btn-about-open"))$("btn-about-open").onclick=()=>{beep(660,.08);$("modal-about").classList.remove("hidden")};
/* 2.61 作品情報モーダルと管理者メニュー入口（⚠️→進みます→選択） */
$("about-close").onclick=()=>$("modal-about").classList.add("hidden");
$("btn-qr").onclick=()=>{beep(660,.08);$("modal-qr").classList.remove("hidden")};
$("qr-close").onclick=()=>$("modal-qr").classList.add("hidden");
$("modal-qr").addEventListener("click",e=>{if(e.target.id==="modal-qr")$("modal-qr").classList.add("hidden")});
$("qr-img").addEventListener("error",()=>{$("qr-img").classList.add("hidden");$("qr-missing").classList.remove("hidden")});
$("modal-about").addEventListener("click",e=>{if(e.target.id==="modal-about")$("modal-about").classList.add("hidden")});
function openAdminGate(){$("gate-step1").classList.remove("hidden");$("gate-step2").classList.add("hidden");$("modal-admin-gate").classList.remove("hidden")}
$("about-admin").onclick=()=>{$("modal-about").classList.add("hidden");openAdminGate()};
$("gate-cancel").onclick=()=>$("modal-admin-gate").classList.add("hidden");
$("gate-next").onclick=()=>{beep(660,.06);$("gate-step1").classList.add("hidden");$("gate-step2").classList.remove("hidden")};
$("gate-back").onclick=()=>{$("gate-step2").classList.add("hidden");$("gate-step1").classList.remove("hidden")};
$("gate-maint").onclick=()=>{$("modal-admin-gate").classList.add("hidden");openAdmin()};
$("gate-debug").onclick=()=>{$("modal-admin-gate").classList.add("hidden");window.open("sakumemo-pilgrim-check.html","_blank")};
$("modal-admin-gate").addEventListener("click",e=>{if(e.target.id==="modal-admin-gate")$("modal-admin-gate").classList.add("hidden")});

/* ---- debug（⑭） ---- */
function ensureDebugState(){if(!S){S=defaultState("黒羽","白夜","グレイ","4月","love");HEROINES.forEach(h=>{S.met[h.id]=true})}if(S.ended)S.ended=false}
function dbgDone(){if(S&&!S.ended){show("screen-game");render()}else show("screen-title")}
function debugPlayNo(raw){
 const no=(raw||"").trim().toUpperCase();if(!no){toast("ストーリーNoを入力してください");return}
 ensureDebugState();$("modal-admin").classList.add("hidden");
 const done=()=>dbgDone();let m;
 if(no==="P-001"){__adminNextNo="P-001";playNovel(prologueScenes(),done,"🌸 プロローグ");return}
 if(no==="EX-SWAN"){evBlackSwan(done);return}
 if(no==="RS-001"){riceshowerEvent(done);return}
 if(no==="FW-001"){__adminNextNo="FW-001";evFireworks(hero("sakura"),done);return}
 if(m=no.match(/^EV-(\d+)$/)){const fn=scheduledMap()[+m[1]];if(!fn){toast("その週の行事はありません");show("screen-game");render();return}__adminNextNo="EV-"+String(+m[1]).padStart(2,"0");fn(done);return}
 if(m=no.match(/^ST-(SAKURA|AKARI|YUKI|RIN)-(\d+)$/)){const hid=m[1].toLowerCase();const ch=(STORY[hid]||[])[+m[2]-1];if(!ch){toast("その章はありません");return}__adminNextNo="ST-"+hid+"-"+m[2];playNovel([{hero:hid,who:"　",text:"――"+hero(hid).name+"の物語「"+ch.title+"」"}].concat(ch.scenes),done,"📖 "+hero(hid).short+"の物語");return}
 if(m=no.match(/^HK-(.+)$/)){const ev=HOKKORI.find(x=>x.id===m[1].toLowerCase());if(!ev){toast("そのイベントはありません");return}const h=hero(ev.img||"sakura");__adminNextNo="HK-"+ev.id;playNovel([{hero:h.id,who:"　",variant:"smile",text:"――「"+ev.title+"」"},{hero:h.id,who:"　",variant:"smile",text:ev.text.replaceAll("{hero}",h.short),speechHero:["hok_granny","hok_dagashi","hok_umbrella","hok_ice"].includes(ev.id)?null:h.id}],done,"♡ イベント");return}
 if(m=no.match(/^LC-(.+)$/)){const ev=LOCAL_EVENTS.find(x=>x.id===m[1].toLowerCase());if(!ev){toast("その地域イベントはありません");return}const h=hero(ev.img||"sakura");__adminNextNo="LC-"+ev.id;playNovel([{hero:h.id,who:"　",variant:"normal",text:"――黒羽の出来事「"+ev.title+"」"},{hero:h.id,who:"　",variant:"smile",text:ev.text.replaceAll("{hero}",h.short),speechHero:h.id}],done,"🏮 黒羽の出来事");return}
 if(m=no.match(/^KB-(\d+)$/)){S.kuhi=KUHI.slice(0,Math.max(0,+m[1]-1)).map(k=>k.no);kuhiEvent(done,null);return}
 if(m=no.match(/^KV-(\d+)$/)){const __kn=+m[1];if(!KUHI_VIDEOS[__kn]){toast("その句碑動画はありません（KV-1〜KV-10）");return}videoDisplay=Object.keys(KUHI_VIDEOS).map(k=>[KUHI_VIDEOS[k],"句碑読み上げ　"+KUHI[k-1].spot]);$("modal-admin").classList.add("hidden");playSpecialAt(__kn-1);return} /* 3.28: 句碑読み上げ動画の管理者確認用 */
 if(m=no.match(/^PV-(.+)$/)){const __pvIds=["sakura","akari","yuki","rin"];let __pi=__pvIds.indexOf(m[1].toLowerCase());if(__pi<0)__pi=+m[1]-1;if(!__pvIds[__pi]){toast("そのプラネタリウム動画はありません（PV-1〜PV-4：さくら・あかり・ゆき・りん）");return}videoDisplay=__pvIds.map(id=>[PLANET_VIDEOS[id],"プラネタリウムデート　"+hero(id).name]);$("modal-admin").classList.add("hidden");playSpecialAt(__pi);return} /* 3.29: プラネタリウム動画の管理者確認用 */ if(m=no.match(/^MY-(\d+)$/)){const __mn=+m[1];if(__mn<1||__mn>6){toast("その休養の夢動画はありません（MY-1〜MY-6）");return}videoDisplay=MY_VIDEOS.map((f,i)=>[f,"休養の夢 "+(i+1)]);$("modal-admin").classList.add("hidden");playSpecialAt(__mn-1);return} /* 3.32: 休養の夢動画の管理者確認用 */
 if(m=no.match(/^SC-(.+)$/)){const ev=SECRET_EVENTS.find(x=>x.id===m[1].toLowerCase());if(!ev){toast("そのレアイベントはありません");return}const h=hero(ev.img||"sakura");__adminNextNo="SC-"+ev.id;playNovel([{hero:h.id,who:"　",variant:"normal",text:"――レアな出会い「"+ev.title+"」"},{hero:h.id,who:"　",variant:"smile",text:ev.text,speechHero:null}],done,"✨ レアな出会い");return}
 if(m=no.match(/^CU-(.+)$/)){const cs=(ADMIN.custom||[]).find(c=>(c.no||"").toUpperCase()===no);if(!cs){toast("そのカスタムストーリーはありません");return}const scenes=cs.scenes.map(sc=>({hero:sc.hero||cs.hero||undefined,who:sc.who||undefined,variant:sc.variant||undefined,img:sc.img||undefined,sys:!!sc.sys,player:!!sc.player,text:sc.text||"",choices:Array.isArray(sc.choices)?sc.choices.map(c=>({label:c.label||"つぎへ",effect:()=>applyAdminFx(c.fx)})):undefined}));scenes.__no=cs.no;playNovel(scenes,done,"✒️ "+(cs.title||"カスタムストーリー"));return}
 if(m=no.match(/^N-0([1-5])$/)){
  const n=nurseState();const k=+m[1];
  if(k===1){n.stage=0;n.visits=0;n.saw=0;n.solo=0;nurseTryInjury(done)}
  else if(k===2){n.stage=1;n.visits=0;nurseTryOffice(done)}
  else if(k===3){n.stage=2;n.saw=0;nurseSister(done)}
  else if(k===4){n.stage=3;n.solo=0;nurseSolo(done)}
  else{n.stage=4;n.aff=Math.max(n.aff,50);__nurseEnding()}
  return}
 if(m=no.match(/^E-(\d+)$/)){
  const EM={1:["love","sakura"],2:["love","akari"],3:["love","yuki"],4:["love","rin"],6:["rival"],7:["almost"],8:["friend"],9:["life"],10:["hobby"],11:["friends"],12:["free"],13:["none"],14:["money"],15:["host"],16:["star"],17:["journey"]};
  if(+m[1]===5){S=defaultState("黒羽","白夜","グレイ","4月","love");HEROINES.forEach(h=>{S.met[h.id]=true});S.turn=TOTAL_TURNS;const nn=nurseState();nn.stage=4;nn.aff=50;$("modal-admin").classList.add("hidden");graduation();return}
  const e=EM[+m[1]];if(!e){toast("そのエンディングはありません");return}
  debugEnding(e[0],e[1]);return}
 if(m=no.match(/^DT-(SAKURA|AKARI|YUKI|RIN)$/)){
  const hid=m[1].toLowerCase();const h=hero(hid);
  S.met[hid]=true;S.aff[hid]=Math.max(S.aff[hid],70);S.money=Math.max(S.money,8000);
  $("modal-admin").classList.add("hidden");show("screen-game");render();gameBusy=true;pickPlace(h);return}
 if(m=no.match(/^VD-(\d+)$/)){
  const cat=window.SAKURA_SPECIAL_VIDEOS||[];const idx=+m[1]-1;
  if(!cat[idx]){toast("その動画はありません");return}
  videoDisplay=cat.map(v=>[v[1],v[0]+"　"+v[2]]);
  $("modal-admin").classList.add("hidden");playSpecialAt(idx);return}
 toast("対応していない形式のNoです");
}
$("adm-dbg-play").onclick=()=>debugPlayNo($("adm-dbg-no").value);
if($("adm-dbg-rice"))$("adm-dbg-rice").onclick=()=>debugPlayNo("RS-001");
$("adm-dbg-goto").onclick=()=>{if(!S){toast("プレイ中ではありません");return}const t=Math.max(1,Math.min(TOTAL_TURNS,+$("adm-dbg-turn").value||1));S.turn=t;$("modal-admin").classList.add("hidden");show("screen-game");render();toast("第"+t+"週（"+dateLabel(t).text+"）へ移動しました")};
function debugEnding(kind,heroId){
 S=defaultState("黒羽","白夜","グレイ","4月","love");HEROINES.forEach(h=>{S.met[h.id]=true});S.turn=TOTAL_TURNS;
 const top=heroId||"sakura";
 if(kind==="love"){S.aff[top]=92;S.stats[hero(top).stat]=70;const r=relOf(top);r.trust=65;r.close=65;r.jealous=0;S.hurt[top]=0}
 else if(kind==="almost"){S.aff[top]=68;S.dates=10}
 else if(kind==="rival"){S.aff[top]=76;relOf(top).trust=30;S.flags.rival=true}
 else if(kind==="friend"){HEROINES.forEach(h=>S.aff[h.id]=45);relOf(top).close=80;S.stats.shakou=70;S.dates=25}
 else if(kind==="life"){HEROINES.forEach(h=>S.aff[h.id]=10);S.stats.gakuryoku=95}
 else if(kind==="money"){HEROINES.forEach(h=>S.aff[h.id]=10);S.money=260000}
 else if(kind==="host"){HEROINES.forEach(h=>S.aff[h.id]=10);S.flags.talk=210}
 else if(kind==="star"){HEROINES.forEach(h=>S.aff[h.id]=10);S.stats.miryoku=95;S.stats.kihin=90}
 else if(kind==="journey"){HEROINES.forEach(h=>S.aff[h.id]=10);S.stats.gakuryoku=65}
 else if(kind==="none"){HEROINES.forEach(h=>S.aff[h.id]=10)}
 else if(kind==="hobby"){HEROINES.forEach(h=>S.aff[h.id]=10);S.stats.geijutsu=95}
 else if(kind==="friends"){HEROINES.forEach(h=>S.aff[h.id]=10);S.stats.shakou=95}
 else if(kind==="free"){HEROINES.forEach(h=>S.aff[h.id]=10);["gakuryoku","undou","miryoku","geijutsu","shakou"].forEach(k=>{if(S.stats[k]!=null)S.stats[k]=75})}
 $("modal-admin").classList.add("hidden");graduation();
}
document.querySelectorAll("[data-dbg-end]").forEach(b=>{b.onclick=()=>{if(!confirm("エンディング確認用の仮の状態で上書きします。現在のプレイは失われますが、よろしいですか？"))return;debugEnding(b.dataset.dbgEnd)}});




/* ================= SAVE / LOAD ================= */
let modalMode="save";
function openModal(mode){
 modalMode=mode;$("modal-title").textContent=mode==="save"?"💾 セーブ":"📂 ロード";
 renderSlots();$("modal-save").classList.remove("hidden");
}
function slotMeta(s){
 if(!s)return "（空き）";
 const d=dateLabel(s.turn);
 return esc(s.last)+" "+esc(s.first)+"／"+d.text+"／思い出 "+s.memories.length+"件";
}
function renderSlots(){
 $("slot-list").innerHTML="";
 slots.forEach((s,i)=>{
  const div=document.createElement("div");div.className="slot";
  div.innerHTML='<div><div class="ttl">スロット '+(i+1)+'</div><div class="meta">'+slotMeta(s)+'</div></div>';
  const btns=document.createElement("div");btns.className="slot-btns";
  if(modalMode==="save"){
   const b1=document.createElement("button");b1.className="btn small primary";b1.textContent=S?"ここにセーブ":"セーブ不可";b1.disabled=!S;
   b1.onclick=()=>{slots[i]=JSON.parse(JSON.stringify(S));if(persistSlots()){renderSlots();toast("スロット"+(i+1)+"にセーブしました")}else{toast("⚠️ セーブに失敗しました（ブラウザの保存容量不足の可能性があります）。ファイル書き出しもお試しください")}beep(784,.12)};
   const b2=document.createElement("button");b2.className="btn small";b2.textContent="📄 ファイルに保存";b2.disabled=!S;
   b2.onclick=()=>downloadSave(S,i+1);
   btns.append(b1,b2);
  }else{
   const b1=document.createElement("button");b1.className="btn small primary";b1.textContent="ロードする";b1.disabled=!s;
   b1.onclick=()=>{loadState(slots[i])};
   btns.append(b1);
   if(s){const b2=document.createElement("button");b2.className="btn small";b2.textContent="📄 ファイルに保存";b2.onclick=()=>downloadSave(s,i+1);btns.append(b2)}
  }
  if(s){const bd=document.createElement("button");bd.className="btn small";bd.textContent="🗑 削除";bd.onclick=()=>{if(!confirm("スロット"+(i+1)+"のセーブを削除しますか？"))return;slots[i]=null;persistSlots();renderSlots();toast("スロット"+(i+1)+"を削除しました")};btns.append(bd)}
  div.appendChild(btns);$("slot-list").appendChild(div);
 });
}
function downloadSave(state,slotNo){
 const data={app:"sakura-memorial",version:1,savedAt:new Date().toISOString(),state};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download="sakura-memorial-save"+(slotNo||"")+"-"+state.last+state.first+".json";a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast("セーブファイルを保存しました");
}
function resetPlayState(){try{gameBusy=false;igActive=false;igQueue=[];igDone=null;novelQueue=[];novelDone=null;const b=$("story-no-badge");if(b)b.classList.add("hidden")}catch(e){}}
function loadState(state){
 resetPlayState();
 S=migrateState(JSON.parse(JSON.stringify(state)));
 S.memories.forEach(id=>albumUnlocked.add(id));persistAlbum();if(S.clears&&S.clears>META.clears){META.clears=S.clears;persistMeta()}
 $("modal-save").classList.add("hidden");chime();
 if(S.ended){graduation();return}
 show("screen-game");render();setStage(null,"　","セーブデータを読み込んだ。"+dateLabel(S.turn).text+"から再開！","📂 ロード完了");
 toast("ロードしました："+pName());
}
$("file-load").addEventListener("change",e=>{
 const f=e.target.files[0];if(!f)return;
 const r=new FileReader();
 r.onload=()=>{try{const d=JSON.parse(r.result);if(d.app!=="sakura-memorial"||!d.state)throw 0;loadState(d.state)}catch(err){toast("読み込めないファイルでした")}};
 r.readAsText(f);e.target.value="";
});
$("btn-save-open").onclick=()=>openModal("save");
$("btn-load-open").onclick=()=>openModal("load");
$("btn-continue").onclick=()=>{albumReturn="title";openModal("load")};
$("modal-close").onclick=()=>$("modal-save").classList.add("hidden");
$("modal-save").addEventListener("click",e=>{if(e.target.id==="modal-save")$("modal-save").classList.add("hidden")});
restorePersisted();ADMIN.bgmMode="rec";ADMIN.bgm={};Object.keys(RECOMMENDED_BGM).forEach(k=>{ADMIN.bgm[k]=RECOMMENDED_BGM[k]});persistAdmin();migrateBgmPaths();applyTextSize();refreshBgmModeUI();

/* ================= ALBUM ================= */
function openAlbum(){
 albumTab="none";show("screen-album");renderAlbum();renderBgmAlbum();renderSongLibrary();renderVideoList();setAlbumTab("none");
}
function renderAlbumGrid(){
 $("album-grid").innerHTML="";
 ALL_MEMORIES.forEach(m=>{
  const un=albumUnlocked.has(m.id)||(m.secret&&["end_sakura","end_akari","end_yuki","end_rin"].every(id=>albumUnlocked.has(id)));const h=hero(m.hero);const mImg=albumImgOf(m);
  const b=document.createElement("button");b.className="mem"+(un?"":" locked")+((!un&&m.tag==="エンディング")?" end-locked":"")+((!un&&m.secret)?" secret-locked":"");
  b.innerHTML=(!un&&m.secret)?'<div class="mem-secret">？</div><div class="pad"><span class="tag">隠し</span><div class="t">？？？</div><div class="d">まだ集まっていない思い出</div></div>':'<div class="mem-imgwrap" style="--mem-bg:url('+mImg+')"><img src="'+mImg+'" alt=""></div><div class="pad"><span class="tag '+(m.tag==="ほっこり"?"hokkori":m.tag==="エンディング"?"ending":"")+'">'+m.tag+'</span><div class="t">'+(un?m.title:"？？？")+'</div><div class="d">'+(un?m.date+"／"+h.name:"まだ集まっていない思い出")+'</div></div>';
  b.onclick=()=>{if(!un){toast("まだ集まっていない思い出です");return}
   $("album-detail").classList.remove("hidden");
   $("detail-tag").textContent=m.tag+"｜"+m.date;$("detail-title").textContent=m.title;
   $("detail-img").src=mImg;const __pq2=placeOf(mImg);const __dm=$("detail-map");if(__dm){__dm.classList.toggle("hidden",!__pq2);__dm.setAttribute("data-q",__pq2||"")}$("detail-text").textContent=m.text+(m.cond?"\n\n【解放条件】"+m.cond:"");
   const __dv=$("detail-video");if(__dv){if(m.video){__dv.classList.remove("hidden");__dv.onclick=()=>{const f=String(m.video);videoDisplay=[[f,"回想動画　"+m.title]];playSpecialAt(0) /* 3.32: my/ パス保持 */}}else{__dv.classList.add("hidden");__dv.onclick=null}}
   $("album-detail").scrollIntoView({behavior:"smooth",block:"nearest"});beep(700,.08)};
  $("album-grid").appendChild(b);
 });
}
function renderAlbum(){
 const total=ALL_MEMORIES.length,got=ALL_MEMORIES.filter(m=>albumUnlocked.has(m.id)).length;
 $("album-prog").textContent="収集中 "+got+" / "+total+"（コンプリート率 "+Math.round(got/total*100)+"%）";
 const achBox=$("album-ach");
 if(achBox){const myAch=new Set([].concat(S?S.ach:[],Array.from(META.ach)));const ends=Array.from(META.endings);
 achBox.classList.remove("hidden");
 achBox.innerHTML="<h3 class='mincho' style='margin:0 0 8px'>🏆 実績 "+myAch.size+" / "+ACHIEVEMENTS.length+" ・ 🌸 "+META.clears+"周クリア</h3>"+
  ACHIEVEMENTS.map(a=>'<div class="kv"><span>'+(myAch.has(a.id)?"✅ ":"🔒 ")+a.name+"</span><span>"+a.desc+"</span></div>").join("")+
  "<h3 class='mincho' style='margin:12px 0 8px'>🎓 到達エンディング "+ends.length+"種</h3>"+
  (ends.length?ends.map(k=>'<div class="kv"><span>'+(ENDING_LABELS[k]||k)+"</span><span>到達済み</span></div>").join(""):'<div class="kv"><span>まだ卒業していない</span><span>―</span></div>');
 achBox.innerHTML+="<h3 class='mincho' style='margin:14px 0 8px'>🏮 黒羽めぐり "+kurobaneCount()+" / "+KUROBANE_SPOTS.length+" か所</h3>"+KUROBANE_SPOTS.map(sp=>'<div class="kv"><span>'+(S&&S.spots&&S.spots[sp.id]?"✅ ":"🔒 ")+sp.name+'</span><span>'+(S&&S.spots&&S.spots[sp.id]?"訪問済み":"まだ")+'</span></div>').join("");
 }
 const sum=$("album-summary");
 if(S&&S.ended){
  sum.classList.remove("hidden");
  sum.innerHTML="<h3 class='mincho' style='margin:0 0 8px'>🎓 卒業アルバム ― "+esc(pName())+" の3年間</h3>"+
   fullStatsHTML()+
   HEROINES.map(h=>'<div class="kv"><span>'+h.name+'</span><span>'+(S.met[h.id]?"好感度 "+S.aff[h.id]+"（"+affState(S.aff[h.id])+"）":"出会わなかった")+"</span></div>").join("")+
   '<div class="kv"><span>デート</span><span>'+S.dates+'回</span></div><div class="kv"><span>思い出</span><span>'+got+" / "+total+"</span></div>"+
   "<p style='font-weight:500;line-height:1.9'>入学の日の桜から、卒業の日の桜まで。下のカードをタップすると、あの日の場面をもう一度読めます。</p>";
 }else sum.classList.add("hidden");
 if(albumTab==="pic")renderAlbumGrid();
 /* perfect tokuten (v2 tougou) */
 if(["end_sakura","end_akari","end_yuki","end_rin"].every(id=>albumUnlocked.has(id))){["mem_perfect01","mem_perfect02","mem_perfect03","mem_perfect04"].forEach(id=>{if(!albumUnlocked.has(id)){albumUnlocked.add(id);persistAlbum()}})}
}
$("detail-close").onclick=()=>$("album-detail").classList.add("hidden");

/* ================= LOADING & OPENING（①⑧） ================= */
const OP_MAX=10;
let opImages=[],opTimer=null,opIdx=0,opFront="a",openingActive=false;
function stopOpening(){if(opTimer){clearInterval(opTimer);opTimer=null}openingActive=false;try{bgmAudio.pause()}catch(e){}bgmAudio.onended=null;bgmAudio.loop=true;bgmAudio.dataset.track="";bgmName=null}
function goTitle(){resetPlayState();stopOpening();show("screen-title")}
function startOpening(){
 show("screen-opening");openingActive=true;
 const A=$("op-img-a"),B=$("op-img-b");opIdx=0;opFront="a";
 A.classList.remove("hidden-op");B.classList.add("hidden-op");
 /* v2 fix: 先読み結果が空でも、固定のURL一覧でスライドショーを試みる（読み込めない画像は隠す） */
 const slides=opImages.length?opImages:Array.from({length:OP_MAX},(_,i)=>"assets/op"+String(i+1).padStart(2,"0")+".webp");
 A.onerror=()=>A.classList.add("hidden-op");B.onerror=()=>B.classList.add("hidden-op");
 const __opStage=document.querySelector(".op-stage");if(slides.length){A.src=slides[0];if(__opStage)__opStage.style.setProperty("--op-bg","url('"+slides[0]+"')");
  if(slides.length>1){opTimer=setInterval(()=>{opIdx=(opIdx+1)%slides.length;const showEl=opFront==="a"?B:A,hideEl=opFront==="a"?A:B;showEl.src=slides[opIdx];if(__opStage)__opStage.style.setProperty("--op-bg","url('"+slides[opIdx]+"')");showEl.classList.remove("hidden-op");hideEl.classList.add("hidden-op");opFront=opFront==="a"?"b":"a"},4200)}
 }else{A.removeAttribute("src");B.removeAttribute("src")}
 const url=(window.__MUSIC_BLOB_URL&&(adminBgmUrl("opening")||adminBgmUrl("title")||"bgm/op01.mp3")===window.__MUSIC_SRC_URL)?window.__MUSIC_BLOB_URL:(adminBgmUrl("opening")||adminBgmUrl("title")||"bgm/op01.mp3"); /* 3.19: ストリーミング再生。直接URLを渡す（全量DL済みのblobがあればそちらを使う） */
 if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}
 bgmName="opening";markBgmHeard("opening");
 try{bgmAudio.loop=false;bgmAudio.src=url;bgmAudio.dataset.track="opening";
  bgmAudio.onended=()=>{if(openingActive)goTitle()};
  bgmAudio.onerror=()=>{if(openingActive&&!opImages.length)goTitle()};
  const pr=bgmAudio.play();if(pr&&pr.catch)pr.catch(()=>{});
 }catch(e){}
}
$("btn-op-title").onclick=()=>{beep(660,.08);goTitle()};
$("btn-to-title2").onclick=()=>{beep(660,.08);goTitle()};
$("btn-opening").onclick=()=>{beep(784,.1);startOpening()};
if($("btn-opening-title"))$("btn-opening-title").onclick=()=>{beep(784,.1);startOpening()};
/* 2.76: 手動更新ボタンは廃止。開く時の自動バージョンチェック（index.html head）だけ残す */
const BGM_ALBUM_LIST=[["opening","オープニング","プロローグ","assets/op01.webp"],["title","タイトル","タイトル画面","assets/op10.webp"],["daily","通常（原曲）","本編の通常週（季節で下の4曲に変化）","assets/op16.webp"],["daily_spring","通常・春","春（3〜5月）のメイン画面","assets/sakura-smile.webp"],["daily_summer","通常・夏","夏（6〜8月）のメイン画面","assets/akari-sea.webp"],["daily_autumn","通常・秋","秋（9〜11月）のメイン画面","assets/op08.webp"],["daily_winter","通常・冬","冬（12〜2月）のメイン画面","assets/rin-winter.webp"],["event","イベント","行事などのイベント全般","assets/op22.webp"],["choice","選択肢・ドキドキ","選択肢・やきもち・秘密の場面","assets/rin.webp"],["date","デート","デート・お部屋デート","assets/sakura-date.webp"],["sad","悲しい場面","病気・別れの場面","assets/yuki-sick.webp"],["ending","エンディング","卒業・告白の場面","assets/sakura-ending.webp"],["hokkori","ほっこり","心温まる場面","assets/akari-smile.webp"],["local","黒羽の出来事","地域イベント","assets/basho-yakata.webp"],["kuhi","句碑めぐり","芭蕉の句碑めぐり","assets/kuhi01.webp"],["story","個別ストーリー","ヒロインの物語（章）","assets/yuki.webp"],["matsuri","夏祭り","夏祭り・花火大会・線香花火","assets/sakura-yukata.webp"],["sports","スポーツ行事","体育祭・球技大会・マラソン","assets/akari-gym.webp"],["culture","文化祭","文化祭と準備・片付け","assets/rin-gyouji.webp"],["sea","海・夏","海の一日","assets/sakura-sea.webp"],["snow","雪・冬","スキー合宿・雪の日","assets/akari-ski.webp"],["sakura","桜","伝説の桜の下で","assets/sakura-shy.webp"],["rain","梅雨・雨","梅雨の図書室","assets/yuki-smile.webp"],["tanabata","七夕","七夕","assets/rin-planet.webp"],["xmas","クリスマス","クリスマス","assets/sakura-winter.webp"],["illumination","イルミネーション","冬のイルミネーション","assets/rin-date.webp"],["newyear","初詣・正月","初詣・合格お守り","assets/yuki-yukata.webp"],["valentine","バレンタイン","バレンタイン・ホワイトデー・チョコ作り","assets/rin-shy.webp"],["halloween","ハロウィン","ハロウィン","assets/op20.webp"],["trip","修学旅行","修学旅行とその準備","assets/op18.webp"],["concert","コンサート","秋の音楽室コンサート","assets/rin-club.webp"],["exam","テスト・受験","期末テスト・勉強会","assets/sakura-gyouji.webp"],["birthday","誕生日","ヒロインの誕生日","assets/akari-date.webp"],["night","夜","夏休みの夜の電話・水族館の夜・プラネタリウム","assets/akari-planet.webp"],["pool","プール","水泳大会・プール","assets/akari-club.webp"],["summer","夏休み","夏休みの計画","assets/op06.webp"],["rooftop","屋上","屋上の伝説・卒業前日の屋上","assets/rin-grad.webp"],["sick","看病","看病の場面","assets/rin-sick.webp"],["phone","電話・メール","電話・メールの場面","assets/akari.webp"],["memory","回想","回想アルバムを開いている時","assets/op21.webp"]];
function bgmStopAll(){if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}bgmName=null;mp3FilePlaying="";bgmAmbienceStop();bgmPadClear();try{adminStopMp3()}catch(e){}if($("album-song-list"))renderSongLibrary()}
function renderBgmAlbum(){
 const list=$("album-bgm-list");if(!list)return;
 const cnt=$("album-bgm-count");if(cnt)cnt.textContent="（解放 "+BGM_ALBUM_LIST.filter(function(t){return bgmHeardSet.has(t[0])}).length+" / "+BGM_ALBUM_LIST.length+"）";
 list.innerHTML=BGM_ALBUM_LIST.map(function(t){
  const heard=bgmHeardSet.has(t[0]);
  const img='<img src="'+t[3]+'" loading="lazy" onerror="this.style.visibility=\'hidden\'" style="width:64px;height:48px;object-fit:cover;border-radius:8px;flex:none'+(heard?'':' ;filter:grayscale(1);opacity:.45')+'">';
  const btn=heard?'<button class="btn small" data-bgm-play="'+t[0]+'">▶</button>':'<button class="btn small" disabled style="opacity:.55">🔒</button>';
  const note=heard?t[2]:'🔒 ゲームの中で流れると解放されます';
  return '<div style="display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #f3b8cc;border-radius:10px;padding:8px;margin:6px 0">'+img+btn+'<div><div style="font-weight:700">'+t[1]+'</div><div style="font-size:12px;color:var(--muted)">'+note+'</div></div></div>';
 }).join("");
 list.querySelectorAll("[data-bgm-play]").forEach(function(b){b.onclick=function(){setBGM(b.getAttribute("data-bgm-play"));renderSongLibrary()}});
}
/* 2.50: Snow Moon楽曲ライブラリ（SNS公開済みの曲なので、解放条件なしで全曲いつでも試聴可） */
function renderSongLibrary(){
 const list=$("album-song-list");if(!list||typeof SONG_LIBRARY==="undefined")return;
 list.innerHTML=SONG_LIBRARY.map(function(s){
  const playing=mp3FilePlaying==="bgm/"+s[0]+".mp3";
  return '<div style="display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #b8d8f3;border-radius:10px;padding:8px;margin:6px 0"><button class="btn small" data-song-play="'+s[0]+'">'+(playing?"⏹ 停止":"▶")+'</button><div><div style="font-weight:700">'+s[0]+'.mp3「'+s[1]+'」</div>'+(s[2]?'<div style="font-size:12px;color:var(--muted)">'+s[2]+'</div>':"")+'</div></div>';
 }).join("");
 list.querySelectorAll("[data-song-play]").forEach(function(b){b.onclick=function(){
  const f="bgm/"+b.getAttribute("data-song-play")+".mp3";
  if(mp3FilePlaying===f){stopMp3File();setBGM("memory")}
  else playMp3File(f,"memory");
  renderSongLibrary();
 }});
}
renderBgmAlbum();renderSongLibrary();
if($("btn-album-bgm-stop"))$("btn-album-bgm-stop").onclick=()=>{bgmStopAll()};
function bootLoading(){
 const base=["assets/sakura.webp","assets/akari.webp","assets/yuki.webp","assets/rin.webp"];
 const variants=["assets/sakura-smile.webp","assets/sakura-shy.webp","assets/sakura-date.webp","assets/sakura-yukata.webp","assets/sakura-gyouji.webp","assets/sakura-club.webp","assets/sakura-winter.webp","assets/sakura-ski.webp","assets/sakura-sick.webp","assets/sakura-planet.webp","assets/sakura-grad.webp","assets/sakura-ending.webp","assets/akari-smile.webp","assets/akari-shy.webp","assets/akari-date.webp","assets/akari-yukata.webp","assets/akari-gyouji.webp","assets/akari-club.webp","assets/akari-winter.webp","assets/akari-ski.webp","assets/akari-grad.webp","assets/akari-ending.webp","assets/yuki-smile.webp","assets/yuki-shy.webp","assets/yuki-date.webp","assets/yuki-yukata.webp","assets/yuki-gyouji.webp","assets/yuki-club.webp","assets/yuki-winter.webp","assets/yuki-grad.webp","assets/yuki-ending.webp","assets/rin-smile.webp","assets/rin-shy.webp","assets/rin-date.webp","assets/rin-yukata.webp","assets/rin-gyouji.webp","assets/rin-club.webp","assets/rin-winter.webp","assets/rin-grad.webp","assets/rin-ending.webp","assets/sakura-gym.webp","assets/akari-gym.webp","assets/yuki-gym.webp","assets/rin-gym.webp","assets/akari-planet.webp","assets/yuki-planet.webp","assets/rin-planet.webp","assets/yuki-ski.webp","assets/sakura-sea.webp","assets/akari-sick.webp","assets/akari-sea.webp","assets/yuki-sick.webp","assets/yuki-sea.webp","assets/rin-ski.webp","assets/rin-sick.webp","assets/rin-sea.webp"];
 const withTimeout=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
 const imgTask=src=>withTimeout(new Promise(res=>{const im=new Image();im.onload=()=>res(src);im.onerror=()=>res(null);im.src=src}),9000);
 const opSrcs=[];for(let i=1;i<=OP_MAX;i++)opSrcs.push("assets/op"+String(i).padStart(2,"0")+".webp");
 const opTasks=opSrcs.map(imgTask);
 const baseTasks=base.map(imgTask);
 /* v2 fix: オープニング音楽を最優先で「全量」ダウンロードし、終わるまで選択画面を出さない。
    残りの画像は選択画面の後ろで読み込む（第2段階）。 */
 /* 3.19: 音楽はストリーミング再生に変更。全量ダウンロードせず、再生できる分だけ先読みして選択画面を出す */
 const musicUrl=(typeof adminBgmUrl==="function"&&(adminBgmUrl("opening")||adminBgmUrl("title")))||"bgm/op01.mp3";
 const phase1Units=1+opSrcs.length+base.length;
 let doneUnits=0,musicFrac=0;
 const upd=()=>{const cur=Math.min(phase1Units,doneUnits+musicFrac);const pct=Math.min(100,Math.round(cur/phase1Units*100));const f=$("load-bar-fill"),t=$("load-pct");if(f)f.style.width=pct+"%";if(t)t.textContent=pct+"%（音楽＋基本画像 "+Math.floor(cur)+" / "+phase1Units+"）"};
 const musicTask=(async()=>{
  /* 3.19: 音楽はストリーミング再生。fetchで全量を取らず、Audioタグに直接URLを渡して少しずつ読み込む。
     再生できる分（canplay）まで先読みしたら選択画面を出す。遅い回線でも15秒で先に進む */
  window.__MUSIC_SRC_URL=musicUrl;
  await withTimeout(new Promise(res=>{
   const a=new Audio();a.preload="auto";
   const done=()=>res(1);
   a.addEventListener("canplay",done,{once:true});
   a.addEventListener("error",done,{once:true});
   a.addEventListener("progress",()=>{try{if(a.buffered&&a.buffered.length&&a.duration&&isFinite(a.duration)){musicFrac=Math.min(1,a.buffered.end(a.buffered.length-1)/a.duration);upd()}}catch(e){}});
   a.src=musicUrl;
  }),15000);
  musicFrac=1;upd();
 })();
 [...opTasks,...baseTasks].forEach(pr=>pr.then(()=>{doneUnits++;upd()}));
 upd();
 Promise.all(opTasks).then(r=>{opImages=r.filter(Boolean)});
 Promise.all([musicTask,...opTasks,...baseTasks]).then(()=>{
  const n=$("load-now");if(n)n.textContent="ローディング完了（残りの画像は裏で読み込みます）";
  const c=$("load-choice");if(c)c.classList.remove("hidden");
  try{const __pp=new URLSearchParams(location.search).get("play");if(__pp)setTimeout(()=>{try{debugPlayNo(__pp)}catch(e){}},60)}catch(e){}
  variants.forEach(src=>{const im=new Image();im.src=src});
  const bgmUrls=new Set();Object.keys(ADMIN.bgm||{}).forEach(k=>{const u=(ADMIN.bgm[k]||"").trim();if(u&&u!==musicUrl)bgmUrls.add(u)});
  bgmUrls.forEach(u=>{const a=new Audio();a.preload="auto";a.src=u});
 });
}
if(!window.__SAKURA_BOOT){window.__SAKURA_BOOT=true;bootLoading()}
$("btn-album-title").onclick=()=>{albumReturn="title";openAlbum()};

$("btn-album-game").onclick=()=>{albumReturn="game";openAlbum()};
$("btn-album-back").onclick=()=>{
 if(albumReturn==="game"&&S&&!S.ended)show("screen-game");
 else if(albumReturn==="ending"&&S&&S.ended)show("screen-ending");
 else show("screen-title");
};


/* ================= v2 追加エンジン（engine.js 追記分） ================= */
if(!window.__SAKURA_V2){window.__SAKURA_V2=true;
/* 隠しエンディングのラベル */
ENDING_LABELS.nurse="保健室の先生エンド";
/* アルバム画像の解決：専用画像（img）があればそれを、無ければヒロイン差分を使う */
function albumImgOf(m){return m.img?m.img:heroImgBy(hero(m.hero),m.variant)}
window.albumImgOf=albumImgOf;
/* ===== BGM二重再生防止ガード =====
   - MP3再生は土台の単一 Audio インスタンス（bgmAudio）だけを使う
   - MP3を鳴らす前に、合成BGMタイマーを必ず止める
   - 合成BGMが鳴っている間は bgmAudio を止める（setBGM 側でも実施済み。二重の安全策） */
if(typeof adminPlayMp3==="function"){
 const __adminPlayMp3Orig=adminPlayMp3;
 adminPlayMp3=function(name){
   if(bgmTimer){clearTimeout(bgmTimer);bgmTimer=null}
   try{bgmAudio.pause()}catch(e){}
   return __adminPlayMp3Orig(name);
 };
}
/* ===== ⑳ 演出：ノベルの最初のヒロイン場面にスライドインを自動付与 ===== */
if(typeof playNovel==="function"){
const __playNovelOrig=playNovel;
playNovel=function(scenes,done,tag){
if(Array.isArray(scenes)){let seen=false;
scenes.forEach(sc=>{if(sc&&sc.hero&&!sc.motion&&!seen){sc.motion="slide";seen=true}});
}
/* v2 fix: プレイ中（ゲーム画面表示中）のイベントは、画面を切り替えずゲーム画面の中で再生する */
if(window.__igRouteOk&&S&&$("screen-game")&&!$("screen-game").classList.contains("hidden")){playNovelInGame(scenes,done,tag);return}
return __playNovelOrig(scenes,done,tag);
};
}
/* ===== ゲーム画面内ノベル再生（サイズを変えず、その場でイベントを進める） ===== */
let igQueue=[],igIdx=0,igDone=null,igActive=false;
function playNovelInGame(scenes,done,tag){
const no=scenes.__no||__adminNextNo||deriveStoryNo(tag);__adminNextNo=null;__adminCurNo=no;
const ov=ADMIN.overrides[no];let scs=scenes;
if(ov){scs=scenes.map((sc,i)=>{const c=Object.assign({},sc);if(ov.img)c.img=ov.img;if(ov.variant&&c.hero)c.variant=ov.variant;if(ov.texts&&ov.texts[i]!=null)c.text=ov.texts[i];return c})}
scs=applyOpImg(scs,no);
const __g0=scs[0];if(__g0&&!__g0.img&&!__g0.hero){const __rain=tag&&(tag.indexOf("雨")>=0||tag.indexOf("梅雨")>=0);$("game-img").src=__rain?"assets/scene-rain.webp":(lastStageSrc||"assets/op01.webp");$("game-img-chip").classList.add("hidden")} /* 2.60: 雨の物語は雨の風景から */
igQueue=scs;igIdx=0;igDone=done||null;igActive=true;const __sk=$("set-skip");if(__sk)__sk.classList.remove("hidden");
if(ov&&ov.fx){const d0=igDone;igDone=()=>{applyAdminFx(ov.fx);if(d0)d0()}}
setImgPattern(tag);$("game-tag").textContent=tag||"物語";igTag=tag||"";const __fh=(scs.find(function(x){return x&&x.hero})||{}).hero||null;igVideoFile=scs.some(function(x){return x&&x.video})?null:videoForNovel(igTag,__fh); /* 3.29: シーン指定動画（句碑・プラネタリウム）がある列ではタグ連動動画を出さず、静止画シーンで切り替える */const __gv=$("game-video");if(__gv)__gv.classList.toggle("hidden",!igVideoFile);updateSettingsBadge();setBGM(bgmForNovel(tag));igVideoAutoDone=false;renderNovelInGame(); /* 2.92: 動画は自動再生せず、つぎへ／画面タップで開始する */
}
function renderNovelInGame(){
stopSpeak();
const sc=igQueue[igIdx];if(!sc){finishNovelInGame();return}
if(sc.video){igVideoFile=sc.video;igVideoAutoDone=false;const __gv3=$("game-video");if(__gv3)__gv3.classList.remove("hidden")} /* 3.28: 静止画の後に続けて動画 */
if(sc.enter&&!sc._entered){sc._entered=true;sc.enter()}
igPlaceQuery=(sc&&sc.img)?placeOf(sc.img):null;const __gm=$("game-map");if(__gm)__gm.classList.toggle("hidden",!igPlaceQuery);updateSettingsBadge();
const h=sc.hero?hero(sc.hero):null;
if(sc.img){$("game-img").src=sc.img;lastStageSrc=sc.img;$("game-img-chip").classList.add("hidden")}
else if(h){applyStageImg($("game-img"),$("game-img-chip"),h.id,pickVariant(h.id,sc.variant))}
else if(!$("game-img").src){$("game-img").src="assets/op01.webp";lastStageSrc="assets/op01.webp";$("game-img-chip").classList.add("hidden")} /* 地の文では絵を変えない（2.56） */
if(h&&!sc.img)tuberShow("game",h.id,sc,$("game-img"),$("game-img-chip"));else tuberHide("game");
applyDuo("game",sc);
const gi=$("game-img");gi.classList.remove("motion-slide","motion-shake","motion-jump");if(sc.motion){void gi.offsetWidth;gi.classList.add("motion-"+sc.motion)}
applyImgMotion(gi);
const whoTxt=whoTextOf(sc,h);
$("game-who").className="who"+(sc.sys?" sys":sc.player?" player":"");
curSpeakSc=sc;curSpeakH=h;
renderWho($("game-who"),whoTxt,!!(h&&!sc.player&&!sc.sys),sc,h);
autoSpeak("game",igIdx,sc,h);typeText($("game-text"),fillPh(sc.text,sc,h));
const ch=$("game-choices");ch.innerHTML="";
if(sc.choices){ch.classList.remove("hidden");$("game-next").classList.add("hidden");
sc.choices.forEach(c=>{const b=document.createElement("button");b.textContent=fillPh(c.label,sc,h);b.onclick=()=>{beep(740,.1);ch.classList.add("hidden");$("game-next").classList.remove("hidden");if(c.effect)c.effect();igIdx++;renderNovelInGame()};ch.appendChild(b)});
}else{ch.classList.add("hidden");$("game-next").classList.remove("hidden")}
$("game-next").onclick=()=>{if(typeComplete())return;if(tryStartEventVideo())return;beep(520,.07);igIdx++;renderNovelInGame()};
$("game-hint").textContent=(igVideoFile&&!igVideoAutoDone)?"🎬 タップ／クリックで動画が始まります":"タップ／クリックで進む";
}
function finishNovelInGame(){igActive=false;tuberHide("game");__adminCurNo=null;const d=igDone;igDone=null;igQueue=[];$("game-hint").textContent="";const __sk2=$("set-skip");if(__sk2)__sk2.classList.add("hidden");const __gv2=$("game-video");if(__gv2)__gv2.classList.add("hidden");igVideoFile=null;const __gm2=$("game-map");if(__gm2)__gm2.classList.add("hidden");igPlaceQuery=null;updateSettingsBadge();stopSpeak();if(d)d()}
const __gsEl=$("game-stage");if(__gsEl)__gsEl.addEventListener("click",e=>{if(typeComplete())return;if(!igActive)return;if(e.target.closest("button")||e.target.closest(".choices"))return;if(!$("game-choices").classList.contains("hidden"))return;if(tryStartEventVideo())return;igIdx++;renderNovelInGame()});
/* 2.92 仕様変更：静止画とナレーションが出てすぐ動画が始まると見辛いため、
   動画は自動再生しない。「つぎへ」ボタンか画面タップをしてから再生を開始する。
   1シーン列につき1回だけ。再生が終わる/失敗したら静かに閉じてノベルへ戻る
   （設定パネルの「動画再生」ボタン手動再生は従来どおり）。 */
var igVideoAutoDone=false; /* var: 設定パネルの手動再生（ブロック外）とも共有するため */
function tryStartEventVideo(){
 const __novelOn=$("screen-novel")&&!$("screen-novel").classList.contains("hidden");
 if((!igActive&&!__novelOn)||!igVideoFile||igVideoAutoDone)return false;
 igVideoAutoDone=true;
 playEventVideoAuto();
 return true;
}
window.tryStartEventVideo=tryStartEventVideo; /* 3.28: ノベル画面側からも呼べるように公開 */
function closeEventVideoAuto(){
 closeSpecial();
 if(igActive)setBGM(bgmForNovel(igTag));
}
function playEventVideoAuto(){
 if(!igVideoFile)return;
 videoMode="event";setVideoNavVisible(false);
 const v=$("special-video");if(v)v.loop=false;
 videoLoadShow();
 playSpecialCore(igVideoFile,"イベント動画");
 if(!v)return;
 let ok=false;
 v.addEventListener("playing",function(){ok=true},{once:true});
 v.addEventListener("ended",function h(){v.removeEventListener("ended",h);if(videoMode==="event")closeEventVideoAuto()});
 v.addEventListener("error",function h(){v.removeEventListener("error",h);if(videoMode==="event")closeEventVideoAuto()},true);
 setTimeout(function(){
  const m=$("modal-video");
  if(!ok&&v.paused&&videoMode==="event"&&m&&!m.classList.contains("hidden"))closeEventVideoAuto();
 },2500);
}
window.__igRouteOk=true;
/* ===== デバッグ：先生ルート状態の表示 ===== */
setInterval(()=>{
 const modal=$("modal-admin");if(modal&&modal.classList.contains("hidden"))return;
 const el=document.getElementById("adm-nurse-state");if(!el)return;
 if(!S||!S.nurse){el.textContent="―（プレイ中のみ表示）";return}
 const n=S.nurse;
 el.textContent="stage "+n.stage+" ／ 保健室 "+n.visits+"回 ／ 目撃 "+n.saw+"回 ／ 単独遭遇 "+n.solo+"回 ／ 先生の好感度 "+n.aff+(window.__nurseReady&&__nurseReady()?"（卒業で先生エンド到達可能）":"");
},900);
}

/* ================= SPECIAL VIDEOS（お宝動画） ================= */
const VIDEO_HERO_FULL={"さくら":"桜井 さくら","あかり":"星野 あかり","ゆき":"月島 ゆき","りん":"藤原 りん","全員":"全員"};
let videoMode="list", igTag="", igVideoFile=null;
const VIDEO_RULES=[
 ["プラネタリウム",{sakura:"sakura-planet.mp4",akari:"akari-planet.mp4",yuki:"yuki-planet.mp4",rin:"rin-planet.mp4"}], /* 3.29 */
 ["天文館",{sakura:"sakura-planet.mp4",akari:"akari-planet.mp4",yuki:"yuki-planet.mp4",rin:"rin-planet.mp4"}], /* 3.29 */
 ["水族館",{rin:"date-rin.mp4"}],
 ["クリスマス",{sakura:"date-sakura-winter.mp4",akari:"date-akari-winter.mp4",yuki:"date-yuki-winter.mp4",rin:"date-rin-winter.mp4"}],
 ["雪",{sakura:"date-sakura-winter.mp4",akari:"date-akari-winter.mp4",yuki:"date-yuki-winter.mp4",rin:"date-rin-winter.mp4",any:"season-winter.mp4"}],
 ["夏祭り",{sakura:"date-sakura-summer.mp4",akari:"date-akari-summer.mp4",yuki:"date-yuki-summer.mp4",rin:"date-rin-summer.mp4",any:"season-summer.mp4"}],
 ["花火",{sakura:"date-sakura-summer.mp4",akari:"date-akari-summer.mp4",yuki:"date-yuki-summer.mp4",rin:"date-rin-summer.mp4",any:"season-summer.mp4"}],
 ["海",{sakura:"date-sakura-summer.mp4",akari:"date-akari-summer.mp4",yuki:"date-yuki-summer.mp4",rin:"date-rin-summer.mp4"}],
 ["紅葉",{sakura:"date-sakura-autumn.mp4",akari:"date-akari-autumn.mp4",yuki:"date-yuki-autumn.mp4",rin:"date-rin-autumn.mp4",any:"season-autumn.mp4"}],
 ["桜の下",{sakura:"date-sakura-spring.mp4",akari:"date-akari-spring.mp4",yuki:"date-yuki-spring.mp4",rin:"date-rin-spring.mp4",any:"season-spring.mp4"}],
 ["桜",{sakura:"date-sakura-spring.mp4",akari:"date-akari-spring.mp4",yuki:"date-yuki-spring.mp4",rin:"date-rin-spring.mp4",any:"season-spring.mp4"}],
 ["カフェ",{sakura:"date-sakura.mp4",yuki:"date-yuki.mp4"}],
 ["図書",{yuki:"date-yuki.mp4"}],
 ["ブックカフェ",{yuki:"date-yuki.mp4"}],
 ["河原",{akari:"date-akari.mp4"}],
 ["那珂川",{akari:"date-akari.mp4"}],
 ["テニス",{akari:"date-akari.mp4"}],
 ["川",{akari:"date-akari-summer.mp4",any:"season-summer.mp4"}],
 ["デート",{sakura:"date-sakura.mp4",akari:"date-akari.mp4",yuki:"date-yuki.mp4",rin:"date-rin.mp4"}],
 ["お部屋",{sakura:"date-sakura.mp4",akari:"date-akari.mp4",yuki:"date-yuki.mp4",rin:"date-rin.mp4"}],
 ["春",{sakura:"date-sakura-spring.mp4",akari:"date-akari-spring.mp4",yuki:"date-yuki-spring.mp4",rin:"date-rin-spring.mp4",any:"season-spring.mp4"}],
 ["夏",{sakura:"date-sakura-summer.mp4",akari:"date-akari-summer.mp4",yuki:"date-yuki-summer.mp4",rin:"date-rin-summer.mp4",any:"season-summer.mp4"}],
 ["秋",{sakura:"date-sakura-autumn.mp4",akari:"date-akari-autumn.mp4",yuki:"date-yuki-autumn.mp4",rin:"date-rin-autumn.mp4",any:"season-autumn.mp4"}],
 ["冬",{sakura:"date-sakura-winter.mp4",akari:"date-akari-winter.mp4",yuki:"date-yuki-winter.mp4",rin:"date-rin-winter.mp4",any:"season-winter.mp4"}]
];
function videoForNovel(tag,heroId){
 const t=tag||"";
 for(let i=0;i<VIDEO_RULES.length;i++){
  if(t.indexOf(VIDEO_RULES[i][0])>=0){
   const map=VIDEO_RULES[i][1];
   const f=(heroId&&map[heroId])?map[heroId]:(map.any||null);
   if(!f)return null;
   /* 2.92: 季節外れの動画（冬に夏祭り・花火など）を出さない */
   if(S&&S.turn){
    const m=dateLabel(S.turn).month;
    if(/-summer\.mp4$/.test(f)&&!(m>=6&&m<=8))return null;
    if(/-winter\.mp4$/.test(f)&&!(m===12||m===1||m===2))return null;
    if(/-spring\.mp4$/.test(f)&&!(m>=3&&m<=5))return null;
    if(/-autumn\.mp4$/.test(f)&&!(m>=9&&m<=11))return null;
   }
   return f;
  }
 }
 return null;
}
function setVideoNavVisible(on){["btn-video-prev","btn-video-next","btn-video-bgm","btn-video-menu"].forEach(function(id){const b=$(id);if(b)b.style.display=on?"":"none"})}
function playEventVideo(){
 if(!igVideoFile)return;
 igVideoAutoDone=true; /* 2.92: 手動で見たら、タップで二度再生しない */
 videoMode="event";setVideoNavVisible(false);
 const v=$("special-video");if(v)v.loop=true;
 videoLoadShow();
 playSpecialCore(igVideoFile,"イベント動画");
}
function renderVideoList(){
 const box=$("album-video-list");if(!box)return;
 const order=["さくら","あかり","ゆき","りん","全員"];let html="";videoDisplay=[];
 order.forEach(function(h){
  const items=(window.SAKURA_SPECIAL_VIDEOS||[]).filter(function(v){return v[0]===h});
  if(!items.length)return;
  html+='<h3 class="mincho" style="margin:14px 0 4px">'+(VIDEO_HERO_FULL[h]||h)+'</h3>';
  items.forEach(function(v,i){
   const label=h+"-"+String(i+1).padStart(2,"0")+"　"+v[2];
   const vidx=videoDisplay.length;videoDisplay.push([v[1],label]);
   if(videoSeenSet.has(v[1]))html+='<button class="btn small" data-video="'+v[1]+'" data-vidx="'+vidx+'" data-vtitle="'+label+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+label+'</button>';
   else html+='<button class="btn small" disabled style="display:block;width:100%;text-align:left;margin:4px 0;opacity:.55">'+h+"-"+String(i+1).padStart(2,"0")+"　🔒 ゲームの中で見ると解放されます</button>";
  });
 });
 /* 2.73: 回想連動ムービー（data.js の video 付き思い出）の一覧をお宝動画の下に追加 */
 const mems=(typeof ALL_MEMORIES!=="undefined"?ALL_MEMORIES:[]).filter(function(m){return m.video}).filter(function(m,i,a){return a.findIndex(function(x){return x.video===m.video})===i}); /* 3.29: 同じ動画ファイルは一覧に1回だけ */
 if(mems.length){
  html+='<h3 class="mincho" style="margin:18px 0 4px">🎬 回想ムービー</h3>';
  html+='<p style="font-weight:500;color:var(--muted);line-height:1.7;margin:0 0 8px;font-size:13px">思い出の静止画が動き出す動画です。解放済みの思い出だけ見られます（お宝動画の解放数には数えません）。</p>';
  mems.forEach(function(m){
   const f=String(m.video).split("/").pop();
   const label="回想動画　"+m.title;
   const img=(window.albumImgOf?window.albumImgOf(m):(m.img||""));
   const thumb='<img src="'+img+'" loading="lazy" onerror="this.style.visibility=\'hidden\'" style="width:64px;height:48px;object-fit:cover;border-radius:8px;flex:none">';
   if(albumUnlocked.has(m.id)){
    const vidx=videoDisplay.length;videoDisplay.push([f,label]);
    html+='<button class="btn small" data-video="'+f+'" data-vidx="'+vidx+'" data-vtitle="'+label+'" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin:4px 0">'+thumb+'<span>▶ '+m.title+'</span></button>';
   }else{
    html+='<button class="btn small" disabled style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin:4px 0;opacity:.55"><img src="'+img+'" loading="lazy" onerror="this.style.visibility=\'hidden\'" style="width:64px;height:48px;object-fit:cover;border-radius:8px;flex:none;filter:grayscale(1)"><span>🔒 '+m.title+'</span></button>';
   }
  });
 }
 box.innerHTML=html||'<p style="color:var(--muted)">動画リストがありません。</p>';
 const vc=$("album-video-count");if(vc)vc.textContent="（解放 "+videoSeenSet.size+" / "+(window.SAKURA_SPECIAL_VIDEOS||[]).length+"）";
 box.querySelectorAll("[data-video]").forEach(function(b){b.onclick=function(){playSpecialAt(parseInt(b.getAttribute("data-vidx"),10))}});
}
let specialIdx=-1, videoDisplay=[], videoBgmOn=false;
function playSpecialCore(file,title,idx){
 stopSpeak();
 if(file.indexOf("ls-")!==0&&file.indexOf("kuhi")!==0&&file.indexOf("my/")!==0&&!/-planet\.mp4$/.test(file))markVideoSeen(file); /* 3.32: 休養の夢動画もお宝動画の解放数に数えない */ /* 3.29: プラネタリウム動画もお宝動画の解放数に数えない */ /* 2.71: 回想連動の ls 動画はお宝動画の解放数に数えない（おまけCMと同じ扱い） */
 const m=$("modal-video"),v=$("special-video");if(!m||!v)return;
 if(typeof idx==="number")specialIdx=idx;
 $("video-title").textContent="🎁 "+title;$("video-msg").textContent="";
 if(!videoBgmOn)bgmStopAll();
 m.classList.remove("hidden");
 v.src=(file.indexOf("/")>=0?file:"videos/"+file); /* 3.32: my/ 等フォルダ付きパスはそのまま */
 try{const p=v.play&&v.play();if(p&&p.catch)p.catch(function(){})}catch(e){}
}
function playSpecial(file,title,idx){
 videoMode="list";setVideoNavVisible(true);
 const v=$("special-video");if(v)v.loop=false;
 playSpecialCore(file,title,idx);
}
function playSpecialAt(i){
 if(!videoDisplay.length)return;
 const n=videoDisplay.length;
 specialIdx=((i%n)+n)%n;
 const d=videoDisplay[specialIdx];
 playSpecial(d[0],d[1],specialIdx);
}
function setVideoBgm(on){
 videoBgmOn=on;
 const b=$("btn-video-bgm");if(b)b.textContent="🎵 BGM: "+(on?"ON":"OFF");
 if(on)setBGM("opening");else bgmStopAll();
}
function closeSpecial(){
 const m=$("modal-video"),v=$("special-video");
 if(v){try{v.pause()}catch(e){}v.removeAttribute("src");try{v.load()}catch(e){}}
 if(m)m.classList.add("hidden");
 videoBgmOn=false;const b=$("btn-video-bgm");if(b)b.textContent="🎵 BGM: OFF";
 const vv=$("special-video");if(vv)vv.loop=false;
 if(videoMode==="event"){setBGM(bgmForNovel(igTag||""))}else{setBGM("title")}
 videoMode="list";
}
if($("btn-video-close"))$("btn-video-close").onclick=closeSpecial;
if($("game-video"))$("game-video").onclick=function(){$("modal-settings").classList.add("hidden");playEventVideo()};
if($("btn-video-prev"))$("btn-video-prev").onclick=function(){playSpecialAt(specialIdx-1)};
if($("btn-video-next"))$("btn-video-next").onclick=function(){playSpecialAt(specialIdx+1)};
if($("btn-video-bgm"))$("btn-video-bgm").onclick=function(){setVideoBgm(!videoBgmOn)};
if($("btn-video-menu"))$("btn-video-menu").onclick=function(){closeSpecial();goTitle()};

/* 2.68 おまけCM：SNS用ショート動画の専用枠（お宝動画コレクションとは独立。ファイルは videos/sns-*.mp4、増やす時はこのリストに1行足すだけ） */
/* 2.74 枠の名前を「おまけ動画」に変更し、ソロさくら動画12本（videos/solo-sakura-*.mp4）を追加。おまけ枠の動画はお宝動画の解放数に数えない */
const CM_VIDEOS=[
 ["sns-groundgolf.mp4","① グラウンドゴルフ","あかりが打って、3人が拍手"],
 ["sns-tanzaku.mp4","② 短冊に俳句","芭蕉の句碑のそばで筆を動かしてる"],
 ["sns-newyear.mp4","③ お正月の挨拶","晴れ着で手を合わせてお辞儀"],
 ["sns-cycling.mp4","④ 那珂川サイクリング","先頭のあかりがチェレステのビアンキ、那珂川沿いを並走"],
 ["solo-sakura-1-hand.mp4","さくらソロ 1 手","手のクローズアップ"],
 ["solo-sakura-2-turn.mp4","さくらソロ 2 振り向き","ふっと振り向くさくら"],
 ["solo-sakura-3-pullback.mp4","さくらソロ 3 引きの画","カメラが引いて全身へ"],
 ["solo-sakura-4-orbit.mp4","さくらソロ 4 回り込み","周りをぐるっと回るカメラ"],
 ["solo-sakura-5-arms.mp4","さくらソロ 5 腕広げ","両腕を広げるさくら"],
 ["solo-sakura-6-walk.mp4","さくらソロ 6 歩く","歩いて近づいてくるさくら"],
 ["solo-sakura-7-wave.mp4","さくらソロ 7 手振り","笑顔で手を振るさくら"],
 ["solo-sakura-8-zoomin.mp4","さくらソロ 8 ズームイン","顔へゆっくりズームイン"],
 ["solo-sakura-9-shystart.mp4","さくらソロ 9 照れ歌い出し","照れながら歌い始めるさくら"],
 ["solo-sakura-10-shysing.mp4","さくらソロ 10 照れ歌い","照れ笑いで歌うさくら"],
 ["solo-sakura-11-gradsing.mp4","さくらソロ 11 卒業ソング","卒業の日に歌うさくら"],
 ["solo-sakura-12-gradlookup.mp4","さくらソロ 12 卒業見上げ","卒業の日、空を見上げるさくら"]
];
function openCm(){
 const box=$("cm-list");if(!box)return;
 box.innerHTML=CM_VIDEOS.map(function(v,i){return '<button type="button" class="btn" data-cm="'+i+'" style="display:block;width:100%;text-align:left;margin:6px 0;min-height:52px">'+v[1]+'<br><span style="font-size:12px;color:var(--muted)">'+v[2]+'</span></button>'}).join("");
 box.querySelectorAll("[data-cm]").forEach(function(b){b.onclick=function(){playCmAt(parseInt(b.getAttribute("data-cm"),10))}});
 $("modal-cm").classList.remove("hidden");
 /* 3.24: 一覧を開いた時に1本目の動画を裏で読み始める。一覧の1本目をタップしたら、すぐ再生できるようにするため。
    1本目だけを先読みする（16本全部は通信量が大きいので先読みしない）。再生はしないので、音は鳴らない。
    先読みは通信を使う。動画を1本も開かずに一覧を閉じた時も、1本目の一部は読み込まれる。 */
 try{
  const pv=$("special-video");
  if(pv&&CM_VIDEOS.length){
   pv.preload="auto";
   pv.src="videos/"+CM_VIDEOS[0][0];
   pv.load();
  }
 }catch(e){}
}
function playCmAt(i){
 videoDisplay=CM_VIDEOS.map(function(v){return [v[0],"おまけ動画　"+v[1]]});
 $("modal-cm").classList.add("hidden");
 playSpecialAt(i);
}
if($("btn-cm"))$("btn-cm").onclick=function(){beep(660,.08);openCm()};
if($("cm-close"))$("cm-close").onclick=function(){$("modal-cm").classList.add("hidden")};
if($("modal-cm"))$("modal-cm").addEventListener("click",function(e){if(e.target.id==="modal-cm")$("modal-cm").classList.add("hidden")});
if($("special-video")){
 $("special-video").addEventListener("ended",closeSpecial);
 $("special-video").addEventListener("error",function(){$("video-msg").textContent="動画ファイルが見つかりませんでした。videos フォルダにファイルを入れてください。";toast("🎁 動画ファイルが見つかりません")});
}

/* お宝動画ローディングバー */
function videoLoadShow(){$("video-loading").style.display="block";$("video-load-bar").style.width="0%";$("video-load-text").textContent="読み込み中… 0%"}
function videoLoadUpdate(){
 const v=$("special-video");if(!v)return;
 let pct=null;
 try{if(v.buffered&&v.buffered.length&&v.duration&&isFinite(v.duration))pct=Math.min(100,Math.round(v.buffered.end(v.buffered.length-1)/v.duration*100))}catch(e){}
 if(pct===null)$("video-load-text").textContent="読み込み中…";
 else{$("video-load-bar").style.width=pct+"%";$("video-load-text").textContent="読み込み中… "+pct+"%"}
 if(pct!==null&&pct>=100)videoLoadDone();
}
function videoLoadDone(){$("video-load-bar").style.width="100%";$("video-loading").style.display="none"}
if($("special-video")){
 const sv=$("special-video");
 sv.addEventListener("progress",videoLoadUpdate);
 sv.addEventListener("loadedmetadata",videoLoadUpdate);
 sv.addEventListener("canplay",videoLoadDone);
 sv.addEventListener("playing",videoLoadDone);
 /* 3.24: 再生が途中で止まった時（waiting）は、バーを 0% に戻さない。
    止まった時点で届いている分までの読み込み率をそのまま出す（videoLoadUpdate が buffered から計算する）。
    0% に戻すと、読み込みが進んでいるのに何も届いていないように見えてしまうため。
    バーは、実際に読み込み待ちの時だけ出す（videoLoadUpdate が表示を出す）。 */
 sv.addEventListener("waiting",function(){if(sv.readyState<3){$("video-loading").style.display="block";videoLoadUpdate()}});
 const _ps=playSpecial;
 playSpecial=function(file,title,idx){videoLoadShow();_ps(file,title,idx)};
}

/* ================= 読み上げ（端末の音声合成） ================= */
/* 2.41 読み上げ用よみ変換：画面表示は漢字のまま、音声だけ読みに変える。
   主人公の苗字は単独では変換しない（町の「黒羽＝くろばね」と区別するため、
   フルネーム・「苗字くん／さん」の形だけを本人のよみに変える） */
const YOMI_DICT=[["藤原千鶴","ふじわら ちづる"],["桜井さくら","さくらい さくら"],["星野あかり","ほしの あかり"],["月島ゆき","つきしま ゆき"],["藤原りん","ふじわら りん"],["蒼井翼","あおい つばさ"],["大関和","おおぜき ちか"],["羽田沼","はねたぬま"],["那珂川","なかがわ"],["雲巌寺","うんがんじ"],["芭蕉","ばしょう"]];
function yomiForSpeak(t){
 try{
  if(typeof S!=="undefined"&&S&&S.last){
   const ly=S.lastYomi||S.last,fy=S.firstYomi||S.first,ny=S.nickYomi||S.nick;
   t=t.split(S.last+" "+S.first).join(ly+" "+fy);
   t=t.split(S.last+S.first).join(ly+fy);
   t=t.split(S.last+"くん").join(ly+"くん");
   t=t.split(S.last+"さん").join(ly+"さん");
   if(S.nick&&ny&&S.nick!==ny)t=t.split(S.nick).join(ny);
   t=t.split(S.first+"くん").join(fy+"くん");
   if(S.first&&fy&&fy!==S.first)t=t.split(S.first).join(fy);
  }
 }catch(e){}
 YOMI_DICT.forEach(p=>{t=t.split(p[0]).join(p[1])});
 return t;
}
/* 声の高さ（pitch）はキャラ別に少しずつ変える（モックアップと同じ考え）。
   桜井さくら 1.15／星野あかり 1.20／月島ゆき 1.10／藤原りん 1.05。
   地の文や主人公のセリフは 1.0 のまま。 */
const SPEAK_PITCH={sakura:1.15,akari:1.20,yuki:1.10,rin:1.05};
function speakPitchFor(sc,h){
 /* ヒロインのセリフだけキャラ別の高さにする。
    主人公（sc.player）やシステム（sc.sys）は 1.0 のまま */
 if(!sc||sc.player||sc.sys)return 1.0;
 if(!h||!h.id)return 1.0;
 return SPEAK_PITCH[h.id]||1.0;
}
let lastSpeakPitch=1.0;
function speakJa(text,hooks,pitch){
 /* hooks: {onstart,onend} 読み上げの開始・終了に合わせ、動く立ち絵の口パクを動かす
    pitch: 声の高さ。省略時は 1.0（地の文・主人公と同じ） */
 try{
  if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined")return false;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(yomiForSpeak(text));u.lang="ja-JP";u.rate=speakRate;u.pitch=(typeof pitch==="number"&&pitch>0)?pitch:1.0;u.volume=Math.min(1,bgmVolume/0.5);
  try{const vs=speechSynthesis.getVoices?speechSynthesis.getVoices():[];const jv=vs.find(function(v){return /^ja/i.test(v.lang||"")});if(jv)u.voice=jv}catch(e){}
  const hs=hooks||{};
  u.onstart=function(){if(hs.onstart)hs.onstart()};
  u.onend=function(){if(hs.onend)hs.onend()};
  u.onerror=function(){if(hs.onend)hs.onend()};
  speechSynthesis.speak(u);
  /* onstart が来ないブラウザ向けの保険：少し遅れて話し中なら口を動かす */
  setTimeout(function(){try{if(speechSynthesis.speaking&&hs.onstart)hs.onstart()}catch(e){}},200);
  return true;
 }catch(e){return false}
}
let speakGen=0;
function stopSpeak(){speakGen++;speakingKind=null;try{if("speechSynthesis" in window)speechSynthesis.cancel()}catch(e){}tuberTalkStop()}
const SPEAK_RATES=[0.75,1,1.25,1.5,1.75,2];
let speakRate=1,lastSpeakEl=null;
try{const sr=parseFloat(localStorage.getItem("sakura-memorial-speakrate-v1"));if(SPEAK_RATES.includes(sr))speakRate=sr}catch(e){}
function speakRateLabel(){return "速度 ×"+speakRate.toFixed(2).replace(/0$/,"")}
function refreshSpeakRateBtns(){["set-speak-rate"].forEach(function(id){const b=$(id);if(b)b.textContent=speakRateLabel()})}
function cycleSpeakRate(){const i=SPEAK_RATES.indexOf(speakRate);speakRate=SPEAK_RATES[(i+1)%SPEAK_RATES.length];try{localStorage.setItem("sakura-memorial-speakrate-v1",String(speakRate))}catch(e){}refreshSpeakRateBtns();refreshSpeakBtns();toast("読み上げ速度 "+speakRateLabel());if(lastSpeakEl&&"speechSynthesis" in window&&speechSynthesis.speaking)speakFrom(lastSpeakEl)}
/* 2.88：読み上げは最初から自動でON。保存済みの設定があればそれを優先する
   （保存が「0」ならOFFのまま、「1」ならON、保存なしならON） */
/* 2.90：読み上げを2つに分ける。ナレーション用とヒロイン用で、ON/OFFも声の高さも別々。
   ・ナレーション（地の文・主人公のセリフ・システム文）：高さ 1.0。
     設定画面の「読上」ボタン（set-speak）がこれ。
   ・ヒロイン（ヒロインの会話だけ）：キャラ別の高さ（さくら1.15／あかり1.20／
     ゆき1.10／りん1.05）。名前の横の🔊／🔇アイコンと、設定画面の
     「ヒロイン」ボタン（set-speak-hero）がこれ。
   2.92：既定はナレーションOFF・ヒロインON。それぞれ独立に切り替えられ、設定は保存される（保存済みの設定があればそちらを優先）。
   旧キー sakura-memorial-speakhero-v2 はヒロイン用の意味のまま引き継ぐ */
let speakHero=true,speakNarra=false,lastSpokenKey=""; /* 2.92: 起動デフォルトはナレーションOFF・ヒロインON */
try{const __sh=localStorage.getItem("sakura-memorial-speakhero-v2");if(__sh!==null)speakHero=(__sh==="1")}catch(e){}
try{const __sn=localStorage.getItem("sakura-memorial-speaknarra-v2");if(__sn!==null)speakNarra=(__sn==="1")}catch(e){}
function speakTextOf(sc,h){return fillPh(sc.text,sc,h)} /* 3.05: {hero} も読み上げで置換 */
function heroineByWho(who){
 const w=(who||"").trim();if(!w)return null;
 return HEROINES.find(function(x){return x.name===w||x.short===w})||null;
}
/* 2.99: セリフ枠の言葉を「ナレーション（地の文・主人公・システム・他の人物）」と
「ヒロインのセリフ」に文節単位で区分けする。
・名前欄がヒロインでも、題名カード（――○○イベント「…」）はナレーション。
・ヒロインのセリフの中の引用（「幼なじみ」だよね等）はセリフの一部として読む。
・地の文の中の「」は、場面のヒロイン（sc.hero／sc.speechHero）の発話として
ヒロイン側で読む。ただし名詞の引用（道の駅「那須与一の郷」に等）や
他の人物の発話（sc.speechHero=null を指定した場面）はナレーション。
読み上げ・名前表示・スピーカーマーク・表情・口パクは全てこの区分けに従う。 */
function speechSegments(sc,h){
 const tx=(sc&&sc.text)||"";
 const narra=function(t){return{kind:"narra",hero:null,text:t}};
 const heroSeg=function(hh,t){return{kind:"hero",hero:hh,text:t}};
 if(!sc||sc.player||sc.sys)return[narra(tx)];
 const byWho=heroineByWho(sc.who);
 if(byWho){
  if(/^――[^。\n]{0,30}「[^」]*」\s*$/.test(tx.trim()))return[narra(tx)]; /* 題名カードはナレーション */
  const m=tx.match(/^([\s\S]*?)「([^」]*)」([\s\S]*)$/);
  if(!m)return[heroSeg(byWho,tx)];
  const pre=m[1],quote=m[2],post=m[3];
  const preName=(pre.trim()===byWho.short||pre.trim()===byWho.name);
  /* セリフの中の引用（…って約束した／「幼なじみ」だよね等）は全体がセリフ */
  if(/^(って|だよね|だよ|という|なんて|みたい)/.test(post))return[heroSeg(byWho,tx)];
  if(preName||pre.trim()===""){
   /* 名前「セリフ」＋地の文（少し寂しそうに笑った。等） */
   const segs=[heroSeg(byWho,quote)];
   if(post.trim()){
    if(/(た|だった|である|いた|あった|見えた|聞こえた|なった|できた|過ぎた|ていた)。?\s*$/.test(post.trim())&&!/[よねわなか！？]\s*$/.test(post.trim()))segs.push(narra(post));
    else segs[0]=heroSeg(byWho,tx); /* 「伝説…」――神話よ のようなセリフの続き */
   }
   return segs;
  }
  const preStrip=pre.replace(new RegExp("(^|[。\n])\\s*(?:"+byWho.short+"|"+byWho.name+")\\s*$"),"$1");
  if(/[。\n]\s*$/.test(preStrip)||/(言った|微笑んだ|笑った|切り出した|答えた|つぶやいた|ささやいた)。?\s*$/.test(preStrip.trim())){
   /* 地の文＋「セリフ」（＋地の文） */
   const segs=[];
   const preNar=preStrip;
   if(preNar.trim())segs.push(narra(preNar));
   segs.push(heroSeg(byWho,quote));
   if(post.trim())segs.push(narra(post));
   return segs;
  }
  return[heroSeg(byWho,tx)]; /* セリフの途中の引用 */
 }
 if(sc.who&&sc.who.trim())return[narra(tx)]; /* 他の人物（保健室の先生等）はナレーション側 */
 /* 名前欄が空白：地の文と、その中のヒロインの発話を分ける */
 if(/^――[^。\n]*「[^」]*」\s*$/.test(tx.trim()))return[narra(tx)]; /* 題名カード */
 const speechHero=("speechHero" in sc)?(sc.speechHero?hero(sc.speechHero):null):h;
 if(!speechHero||tx.indexOf("「")<0&&tx.indexOf("『")<0)return[narra(tx)];
 const segs=[];const re=/「([^」]*)」|『([^』]*)』/g;let last=0,m;
 while((m=re.exec(tx))!==null){
  const quote=(m[1]!==undefined?m[1]:m[2])||"";
  const pre=tx.slice(last,m.index);
  const post=tx.slice(m.index+m[0].length);
  /* 名詞・題名の引用は発話ではない（道の駅「…」に／せき止めた「やな」に等） */
  const embedded=(quote.length<=14&&!/[。！？…]/.test(quote)&&/^[にへをはがでとのも、]/.test(post)&&!/^と(さくら|あかり|ゆき|りん|彼女)/.test(post)&&!/(言った|微笑んだ|笑った|答えた|つぶやいた)。?\s*$/.test(pre.trim()))
   ||(m[0].charAt(0)==="『"&&quote.length<=12&&!/[、。！？…]/.test(quote)&&/は\s*$/.test(pre.trim()));
  if(embedded){continue}
  if(pre.trim())segs.push(narra(pre));
  if(quote.trim())segs.push(heroSeg(speechHero,quote));
  last=m.index+m[0].length;
 }
 const tail=tx.slice(last);
 if(tail.trim())segs.push(narra(tail));
 return segs.length?segs:[narra(tx)];
}
function speakKindOf(sc,h){
 const segs=speechSegments(sc,h);
 const hasHero=segs.some(function(s){return s.kind==="hero"});
 const hasNarra=segs.some(function(s){return s.kind==="narra"&&s.text.trim()});
 const heroSeg=segs.find(function(s){return s.kind==="hero"});
 return{kind:hasHero&&hasNarra?"mixed":hasHero?"hero":"narra",hero:heroSeg?heroSeg.hero:null,segments:segs};
}
function isHeroineSc(sc,h){return speechSegments(sc,h).some(function(s){return s.kind==="hero"})}
/* 名前欄の表示：システム／主人公／他の人物はそのまま。ヒロイン名は
   セリフを含む場面だけに出し、純粋な地の文・題名カードでは出さない */
function whoTextOf(sc,h){
 if(!sc)return"　";
 if(sc.sys)return"\u3010\u30b7\u30b9\u30c6\u30e0\u3011";
 if(sc.player)return pName();
 const info=speakKindOf(sc,h);
 if(sc.who&&sc.who.trim()){
  if(heroineByWho(sc.who)&&info.kind==="narra")return"　";
  return sc.who;
 }
 if(info.kind==="hero"&&info.hero)return info.hero.name;
 return"　";
}
/* 2.90：自動読み上げは区分けで分ける。ヒロインのセリフはキャラ別の高さで
   口パクつき、地の文・主人公・システムはナレーションとして高さ1.0で読む。
   混在する場面は、表示順に文節ごとに声を切り替えて読む（2.99） */
let speakingKind=null;
function doSpeakScene(sc,h){
 const segs=speechSegments(sc,h).filter(function(s){
  if(!s.text||!s.text.trim())return false;
  return s.kind==="hero"?speakHero:speakNarra;
 });
 if(!segs.length)return false;
 const gen=++speakGen;
 let i=0;
 const next=function(){
  if(gen!==speakGen)return;
  if(i>=segs.length){speakingKind=null;tuberTalkStop();tuberSwitchToExpAfterSpeech();duoSwitchToExpAfterSpeech();return}
  const s=segs[i++];
  const t=speakTextOf(Object.assign({},sc,{text:s.text}),s.hero||h).trim();
  if(!t){next();return}
  speakingKind=s.kind;
  if(s.kind==="hero"){
   lastSpeakPitch=speakPitchFor(sc,s.hero);
   speakJa(t,{onstart:function(){if(gen===speakGen)tuberTalkStart()},onend:function(){tuberTalkStop();next()}},lastSpeakPitch);
  }else{
   lastSpeakPitch=1.0;tuberTalkStop();
   speakJa(t,{onend:function(){next()}},1.0);
  }
 };
 next();
 return true;
}
function autoSpeak(screen,idx,sc,h){
 const t=speakTextOf(sc,h).trim();if(!t)return;
 const key=screen+":"+idx+":"+t;if(key===lastSpokenKey)return;
 if(doSpeakScene(sc,h))lastSpokenKey=key;
}
/* 今の場面を、今のON/OFFと声の高さで読み直す（切替でONにしたとき用） */
function speakCurrentScene(){
 if(!curSpeakSc)return;
 lastSpokenKey="";
 doSpeakScene(curSpeakSc,curSpeakH);
}
function refreshSpeakBtns(){
 const nb=$("set-speak");if(nb)nb.textContent=speakNarra?"🔊 ナレーションON":"🔇 ナレーションOFF";
 const hb=$("set-speak-hero");if(hb)hb.textContent=speakHero?"🔊 ヒロインON":"🔇 ヒロインOFF";
}
function toggleSpeakNarra(){
 speakNarra=!speakNarra;
 try{localStorage.setItem("sakura-memorial-speaknarra-v2",speakNarra?"1":"0")}catch(e){}
 refreshSpeakBtns();
 refreshSpeakIcons();
 if(speakNarra){toast("ナレーション読み上げON：地の文・主人公のセリフが自動で読み上げられます");speakCurrentScene()}else{if(speakingKind==="narra")stopSpeak();toast("ナレーション読み上げOFF")}
}
function toggleSpeakHero(){
 speakHero=!speakHero;
 try{localStorage.setItem("sakura-memorial-speakhero-v2",speakHero?"1":"0")}catch(e){}
 refreshSpeakBtns();refreshSpeakIcons();
 if(speakHero){toast("ヒロイン読み上げON：ヒロインの会話が自動で読み上げられます");speakCurrentScene()}else{if(speakingKind==="hero")stopSpeak();tuberSwitchToExpAfterSpeech();duoSwitchToExpAfterSpeech();toast("ヒロイン読み上げOFF")}
}
/* 旧名のまま残す（2.88までの呼び出し口）。今はヒロイン用の切替と同じ */
function toggleSpeakAuto(){toggleSpeakHero()}
/* 2.88：ヒロインの名前の横に出す読み上げアイコン（🔊／🔇）。
   ヒロインの会話のときだけ出す。押すとON／OFFが切り替わり、設定は保存される */
let curSpeakSc=null,curSpeakH=null;
/* 2.99: スピーカーマークは区分けと一致させる。地の文とセリフが混ざる場面では
   ナレーション用とヒロイン用のマークを両方出し、それぞれのON/OFFを示す */
function speakIconLabel(kind,mixed){
 const on=(kind==="hero"?speakHero:speakNarra);
 return (on?"🔊":"🔇")+(mixed?(kind==="hero"?"ヒロイン":"ナレーション"):"");
}
function renderWho(el,whoTxt,isHeroine,sc,h){
 if(!el)return;
 const kinds=[];
 if(sc){speechSegments(sc,h).forEach(function(sg){if(sg.text&&sg.text.trim()&&kinds.indexOf(sg.kind)<0)kinds.push(sg.kind)})}
 if(!kinds.length)kinds.push(isHeroine?"hero":"narra");
 el.textContent=whoTxt;
 const mixed=kinds.length>1;
 kinds.forEach(function(kind){
  const b=document.createElement("button");
  b.type="button";b.className="speak-ico";b.dataset.kind=kind;b.dataset.mixed=mixed?"1":"";
  b.setAttribute("aria-label",(kind==="hero"?"ヒロイン":"ナレーション")+"読み上げのON／OFF");
  b.title=(kind==="hero"?"ヒロイン":"ナレーション")+"読み上げ";
  b.textContent=speakIconLabel(kind,mixed);
  b.onclick=function(e){if(e)e.stopPropagation();if(kind==="hero")toggleSpeakHero();else toggleSpeakNarra()};
  el.appendChild(b);
 });
}
function refreshSpeakIcons(){document.querySelectorAll(".speak-ico").forEach(function(b){b.textContent=speakIconLabel(b.dataset.kind,!!b.dataset.mixed)})}
function toggleSpeakIcon(){toggleSpeakHero()}
function speakFrom(elId){lastSpeakEl=elId;
 const el=$(elId);if(!el)return;
 if(typeof typeComplete==="function")typeComplete();
 const text=(el.textContent||"").trim();if(!text)return;
 if(!speakJa(text,null,lastSpeakPitch))toast("この環境では読み上げに対応していません");
}
if($("set-speak"))$("set-speak").onclick=function(){toggleSpeakNarra()};
if($("set-speak-hero"))$("set-speak-hero").onclick=function(){toggleSpeakHero()};
if($("set-speak-rate"))$("set-speak-rate").onclick=function(){cycleSpeakRate()};
refreshSpeakBtns();refreshSpeakRateBtns();
/* 2.32 1枚絵モーション（ケン・バーンズ）ON/OFF：既定ON、設定は保存 */
let kbOn=true;
try{kbOn=localStorage.getItem("sakura-memorial-kb-v1")!=="0"}catch(e){}
function refreshKbBtns(){["set-kb"].forEach(function(id){const b=$(id);if(b)b.textContent=kbOn?"🎞 動きON":"🎞 動きOFF"})}
function applyKb(){document.body.classList.toggle("kb-on",kbOn);refreshKbBtns()}
function toggleKb(){kbOn=!kbOn;try{localStorage.setItem("sakura-memorial-kb-v1",kbOn?"1":"0")}catch(e){}applyKb();toast(kbOn?"画面の動きON：場面の絵がゆっくり動きます":"画面の動きOFF")}
if($("set-kb"))$("set-kb").onclick=function(){toggleKb()};
applyKb();
function refreshTuberExprBtn(){const b=$("set-tuber-expr");if(b)b.textContent=tuberExprOn?"🌸 表情・しぐさON":"🌸 表情・しぐさOFF"}
if($("set-tuber-expr"))$("set-tuber-expr").onclick=function(){
 tuberExprOn=!tuberExprOn;
 try{localStorage.setItem("sakura-memorial-tuber-expr-v1",tuberExprOn?"1":"0")}catch(e){}
 refreshTuberExprBtn();
 /* 2.95: 切替を表示中のさくらにも即時反映する */
 if(tuberCur.hero==="sakura"&&tuberCur.prefix&&tuberCur.sc){
  const __els=tuberEls(tuberCur.prefix);
  const __img=$(tuberCur.prefix==="novel"?"novel-img":"game-img");
  const __chip=$(tuberCur.prefix==="novel"?"novel-img-chip":"game-img-chip");
  if(__els.wrap&&!__els.wrap.classList.contains("hidden"))tuberShow(tuberCur.prefix,"sakura",tuberCur.sc,__img,__chip);
 }
 toast(tuberExprOn?"さくらの表情・しぐさON：場面に合わせて切り替わります":"さくらの表情・しぐさOFF");
};
refreshTuberExprBtn();
try{if("speechSynthesis" in window&&speechSynthesis.addEventListener)speechSynthesis.addEventListener("voiceschanged",function(){try{speechSynthesis.getVoices()}catch(e){}})}catch(e){}

/* ================= 実在スポット地図 ================= */
let igPlaceQuery=null;
function placeOf(img){if(!img)return null;const base=String(img).split("/").pop();const map=window.SAKURA_PLACE_MAP||{};return map[base]||null}
function openPlaceMap(q){if(!q)return;window.open("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q),"_blank")}
if($("game-map"))$("game-map").onclick=function(){$("modal-settings").classList.add("hidden");openPlaceMap(igPlaceQuery)};
if($("detail-map"))$("detail-map").onclick=function(){openPlaceMap(this.getAttribute("data-q"))};
/* 2.76: 絵全体表示（contain）のぼかし背景を、画像の差し替えに追随させる */
function syncBackdrop(img){if(!img)return;const src=img.getAttribute("src");if(!src)return;const wrap=img.closest(".stage-imgwrap");if(wrap)wrap.style.setProperty("--stage-bg","url('"+src+"')");if(img.id==="detail-img"||img.id==="ending-img")img.style.setProperty("--bgimg","url('"+src+"')")}
["game-img","novel-img","detail-img","ending-img"].forEach(function(id){const img=$(id);if(!img)return;syncBackdrop(img);new MutationObserver(function(){syncBackdrop(img)}).observe(img,{attributes:true,attributeFilter:["src"]})});

/* ================= 聖地巡礼（観光案内） ================= */
function openPilgrim(){show("screen-pilgrim");renderPilgrim()}
function renderPilgrim(){
 const box=$("pilgrim-list");if(!box)return;
 box.innerHTML=(window.SAKURA_PILGRIM||[]).map(function(p){
  const q=placeOf(p.img);
  return '<div class="card" style="margin-bottom:12px;display:flex;gap:12px;align-items:flex-start">'
   +'<img src="'+p.img+'" alt="" loading="lazy" style="width:110px;aspect-ratio:3/4;object-fit:contain;background-image:linear-gradient(rgba(255,250,246,.62),rgba(255,250,246,.62)),var(--bgimg);background-size:cover;background-position:center;background-color:#f3e2dc;--bgimg:url('+p.img+');border-radius:10px;flex:none">'
   +'<div style="flex:1;min-width:0"><h3 class="mincho" style="margin:0 0 4px;font-size:17px">'+p.name+'</h3>'
   +(p.haiku?'<p style="margin:0 0 4px;font-weight:700;line-height:1.8">「'+p.haiku+'」</p>':"")
   +'<p style="margin:0 0 8px;font-weight:500;line-height:1.8;color:var(--muted)">'+p.note+'</p>'
   +(q?'<button class="btn small" data-pmap="'+q+'">🗺 地図で見る</button>':"")
   +((p.img.match(/kuhi(\d\d)\.webp$/))?'<button class="btn small" data-pvideo="kuhi'+p.img.match(/kuhi(\d\d)\.webp$/)[1]+'-yuki.mp4" data-pvtitle="'+p.name+'">▶ ゆきの読み上げ動画</button>':"") /* 3.28: 句碑の静止画に読み上げ動画 */
   +'</div></div>';
 }).join("");
 box.querySelectorAll("[data-pmap]").forEach(function(b){b.onclick=function(){openPlaceMap(b.getAttribute("data-pmap"))}});
 box.querySelectorAll("[data-pvideo]").forEach(function(b){b.onclick=function(){videoDisplay=[[b.getAttribute("data-pvideo"),"句碑読み上げ　"+b.getAttribute("data-pvtitle")]];playSpecialAt(0)}});
}
let albumTab="none";
function setAlbumTab(t){albumTab=(t===albumTab)?"none":t;const tg=function(id,on){const el=$(id);if(el)el.classList.toggle("hidden",!on)};
 tg("album-videos",albumTab==="video");tg("album-bgm",albumTab==="synth");tg("album-song",albumTab==="song");tg("album-grid",albumTab==="pic");
 if(albumTab==="pic")renderAlbumGrid();
 if(albumTab!=="pic")tg("album-detail",false);
 tg("album-ach",albumTab==="none");const sm=$("album-summary");if(sm)sm.classList.toggle("hidden",!(albumTab==="none"&&S&&S.ended));
 const bp=$("tab-pic"),bb=$("tab-bgm"),bv=$("tab-video"),bs=$("tab-song");
 if(bp)bp.classList.toggle("primary",albumTab==="pic");if(bb)bb.classList.toggle("primary",albumTab==="synth");if(bv)bv.classList.toggle("primary",albumTab==="video");if(bs)bs.classList.toggle("primary",albumTab==="song");
 window.scrollTo({top:0});}
if($("tab-pic"))$("tab-pic").onclick=function(){setAlbumTab("pic")};
if($("tab-bgm"))$("tab-bgm").onclick=function(){setAlbumTab("synth")};
if($("tab-video"))$("tab-video").onclick=function(){setAlbumTab("video")};
if($("tab-song"))$("tab-song").onclick=function(){setAlbumTab("song")};
if($("btn-pilgrim"))$("btn-pilgrim").onclick=openPilgrim;
if($("btn-pilgrim-title"))$("btn-pilgrim-title").onclick=openPilgrim;
if($("btn-pilgrim-back"))$("btn-pilgrim-back").onclick=function(){goTitle()};
if($("btn-pilgrim-back-top"))$("btn-pilgrim-back-top").onclick=function(){goTitle()};
if($("btn-album-to-title"))$("btn-album-to-title").onclick=function(){goTitle()};
