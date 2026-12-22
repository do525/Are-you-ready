/* =========================
   js/room-sync.js
   QR-koppeling, Firebase Realtime Sync & Verplichte Naam + 1 Icoon bij joinen
   ========================= */
window.LIVE_SYNC_CONFIG = {
  enabled: true,
  apiKey: "AIzaSyBGvOXwzpdGw_2qkn6CCGUDjKglxoJBAfo",
  databaseURL: "https://are-you-ready-74b77-default-rtdb.europe-west1.firebasedatabase.app"
};

const QR_ONLY_GAME_IDS = ['kahoot', 'stemRonde', 'wieVanDeTwee', 'snelleVinger'];
const SIMULTANEOUS_QR_GAME_IDS = ['kartRace', 'kahoot', 'stemRonde', 'wieVanDeTwee', 'snelleVinger'];
const PRIVATE_ROOM_GAME_IDS = ['deDealer', 'presidential', 'picolo', 'impostor'];

// Bestaande uitnodigingen van vier tekens blijven bruikbaar.
const ROOM_CODE = /^(?:[A-Z0-9]{4}|[A-Z0-9]{6})$/;
function newRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % 32]).join('');
}
function roomJoinLink(code) {
  const base = /^https?:$/.test(location.protocol) ? location.href : window.releaseConfig?.siteUrl;
  if (!base || !/^https?:\/\//i.test(base)) return '';
  const url = new URL('./', base);
  url.searchParams.set('r', code);
  return url.href;
}

function roomProfile(p, uid) {
  const name = typeof p?.name === 'string' ? p.name.trim() : '';
  if (!validPlayerName(name)) return null;
  const avatar = AVATARS.includes(p.avatar) || p.avatar === '🤓' ? p.avatar : '🦊';
  return {name, avatar, score:Number(p.score)||0, uid};
}

// Een gast stuurt de positie van een keuze door. Alleen de host voert de actie uit.
function showRoomSnapshot(stage, html) {
  if (!window.DOMPurify?.isSupported || typeof html !== 'string') {
    stage.textContent = 'Deze browser kan het gedeelde spelbord niet tonen.';
    return;
  }
  const fragment = DOMPurify.sanitize(html, {
    RETURN_DOM_FRAGMENT:true,
    ALLOWED_TAGS:['div','section','article','header','footer','main','aside','span','strong','em','b','i','p','small','h1','h2','h3','h4','br','hr','ul','ol','li','label','button','input','img','table','thead','tbody','th','tr','td','svg','g','circle','line','rect','text','path','polygon','ellipse','defs','linearGradient','stop'],
    ALLOWED_ATTR:['id','class','title','type','role','disabled','readonly','style','alt','width','height','src','value','min','max','step','placeholder','viewBox','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','d','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','points','opacity','transform','text-anchor','dominant-baseline','font-size','font-weight']
  });
  for (const node of fragment.querySelectorAll('[src],[style],input')) {
    if (node.hasAttribute('src') && !/^data:image\/(?:png|jpeg);base64,/i.test(node.getAttribute('src'))) node.removeAttribute('src');
    if (node.hasAttribute('style') && /url\s*\(|image-set\s*\(|\\|@import/i.test(node.getAttribute('style'))) node.removeAttribute('style');
    if (node.tagName === 'INPUT') node.disabled = true;
  }
  stage.replaceChildren(fragment);
}


const STEM_PROMPTS = ["Wie zou als eerste overleven in een horrorfilm?","Wie heeft de meeste kans om een geheime crush te hebben vanavond?","Wie zou het snelst een hele pizza in z’n eentje opeten?","Wie is het meest dramatisch als er iets misgaat?","Wie zou het eerst een spontane vakantie boeken zonder plan?","Wie heeft de beste pokerface tijdens een spelletje?"];

const WIE_TWEE_PROMPTS = ["Wie is vaker te laat op een afspraak?","Wie overleeft langer op een onbewoond eiland?","Wie heeft de slechtste smaak in slechte grappen?","Wie deelt sneller slokken uit aan de groep?","Wie wint sneller een potje Mario Kart / partygame?"];

window.liveRoom = { code: null, connected: false };

window.roomSession = {
  isHost: true,
  hostName: null,
  hostParticipates: true,
  myPlayerName: null,
  myParticipates: true,
  myAvatar: '🦁',
  pendingRoomCode: null,
  localPlayersSnapshot: null,
  joinedGuests: [],
  joinedSpectators: [],
  kahootIndex: 0,
  kahootRevealed: false,
  kahootAnswers: {},
  myKahootChoice: null,
  stemIdx: 0,
  votes: {},
  myVote: null,
  buzzWinner: null,
  buzzGo: false
};

function firebaseErrorMessage(err) {
  const message = err && err.message ? err.message : String(err || 'Onbekende fout');
  if (/permission_denied/i.test(message)) return 'Firebase weigert toegang. Controleer database.rules.json.';
  if (/operation-not-allowed|ADMIN_ONLY_OPERATION/i.test(message)) return 'Zet Firebase Authentication > Anonymous aan.';
  return message;
}

async function roomFetch(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('Verbinding duurde te lang. Controleer internet en probeer opnieuw.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* QRCode.js
The MIT License (MIT)
---------------------
Copyright (c) 2012 davidshimjs

Permission is hereby granted, free of charge,
to any person obtaining a copy of this software and associated documentation files (the "Software"),
to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
let roomQrConstructor = null;
function getRoomQrConstructor() {
  if (roomQrConstructor) return roomQrConstructor;
var QRCode;!function(){function a(a){this.mode=c.MODE_8BIT_BYTE,this.data=a,this.parsedData=[];for(var b=[],d=0,e=this.data.length;e>d;d++){var f=this.data.charCodeAt(d);f>65536?(b[0]=240|(1835008&f)>>>18,b[1]=128|(258048&f)>>>12,b[2]=128|(4032&f)>>>6,b[3]=128|63&f):f>2048?(b[0]=224|(61440&f)>>>12,b[1]=128|(4032&f)>>>6,b[2]=128|63&f):f>128?(b[0]=192|(1984&f)>>>6,b[1]=128|63&f):b[0]=f,this.parsedData=this.parsedData.concat(b)}this.parsedData.length!=this.data.length&&(this.parsedData.unshift(191),this.parsedData.unshift(187),this.parsedData.unshift(239))}function b(a,b){this.typeNumber=a,this.errorCorrectLevel=b,this.modules=null,this.moduleCount=0,this.dataCache=null,this.dataList=[]}function i(a,b){if(void 0==a.length)throw new Error(a.length+"/"+b);for(var c=0;c<a.length&&0==a[c];)c++;this.num=new Array(a.length-c+b);for(var d=0;d<a.length-c;d++)this.num[d]=a[d+c]}function j(a,b){this.totalCount=a,this.dataCount=b}function k(){this.buffer=[],this.length=0}function m(){return"undefined"!=typeof CanvasRenderingContext2D}function n(){var a=!1,b=navigator.userAgent;return/android/i.test(b)&&(a=!0,aMat=b.toString().match(/android ([0-9]\.[0-9])/i),aMat&&aMat[1]&&(a=parseFloat(aMat[1]))),a}function r(a,b){for(var c=1,e=s(a),f=0,g=l.length;g>=f;f++){var h=0;switch(b){case d.L:h=l[f][0];break;case d.M:h=l[f][1];break;case d.Q:h=l[f][2];break;case d.H:h=l[f][3]}if(h>=e)break;c++}if(c>l.length)throw new Error("Too long data");return c}function s(a){var b=encodeURI(a).toString().replace(/\%[0-9a-fA-F]{2}/g,"a");return b.length+(b.length!=a?3:0)}a.prototype={getLength:function(){return this.parsedData.length},write:function(a){for(var b=0,c=this.parsedData.length;c>b;b++)a.put(this.parsedData[b],8)}},b.prototype={addData:function(b){var c=new a(b);this.dataList.push(c),this.dataCache=null},isDark:function(a,b){if(0>a||this.moduleCount<=a||0>b||this.moduleCount<=b)throw new Error(a+","+b);return this.modules[a][b]},getModuleCount:function(){return this.moduleCount},make:function(){this.makeImpl(!1,this.getBestMaskPattern())},makeImpl:function(a,c){this.moduleCount=4*this.typeNumber+17,this.modules=new Array(this.moduleCount);for(var d=0;d<this.moduleCount;d++){this.modules[d]=new Array(this.moduleCount);for(var e=0;e<this.moduleCount;e++)this.modules[d][e]=null}this.setupPositionProbePattern(0,0),this.setupPositionProbePattern(this.moduleCount-7,0),this.setupPositionProbePattern(0,this.moduleCount-7),this.setupPositionAdjustPattern(),this.setupTimingPattern(),this.setupTypeInfo(a,c),this.typeNumber>=7&&this.setupTypeNumber(a),null==this.dataCache&&(this.dataCache=b.createData(this.typeNumber,this.errorCorrectLevel,this.dataList)),this.mapData(this.dataCache,c)},setupPositionProbePattern:function(a,b){for(var c=-1;7>=c;c++)if(!(-1>=a+c||this.moduleCount<=a+c))for(var d=-1;7>=d;d++)-1>=b+d||this.moduleCount<=b+d||(this.modules[a+c][b+d]=c>=0&&6>=c&&(0==d||6==d)||d>=0&&6>=d&&(0==c||6==c)||c>=2&&4>=c&&d>=2&&4>=d?!0:!1)},getBestMaskPattern:function(){for(var a=0,b=0,c=0;8>c;c++){this.makeImpl(!0,c);var d=f.getLostPoint(this);(0==c||a>d)&&(a=d,b=c)}return b},createMovieClip:function(a,b,c){var d=a.createEmptyMovieClip(b,c),e=1;this.make();for(var f=0;f<this.modules.length;f++)for(var g=f*e,h=0;h<this.modules[f].length;h++){var i=h*e,j=this.modules[f][h];j&&(d.beginFill(0,100),d.moveTo(i,g),d.lineTo(i+e,g),d.lineTo(i+e,g+e),d.lineTo(i,g+e),d.endFill())}return d},setupTimingPattern:function(){for(var a=8;a<this.moduleCount-8;a++)null==this.modules[a][6]&&(this.modules[a][6]=0==a%2);for(var b=8;b<this.moduleCount-8;b++)null==this.modules[6][b]&&(this.modules[6][b]=0==b%2)},setupPositionAdjustPattern:function(){for(var a=f.getPatternPosition(this.typeNumber),b=0;b<a.length;b++)for(var c=0;c<a.length;c++){var d=a[b],e=a[c];if(null==this.modules[d][e])for(var g=-2;2>=g;g++)for(var h=-2;2>=h;h++)this.modules[d+g][e+h]=-2==g||2==g||-2==h||2==h||0==g&&0==h?!0:!1}},setupTypeNumber:function(a){for(var b=f.getBCHTypeNumber(this.typeNumber),c=0;18>c;c++){var d=!a&&1==(1&b>>c);this.modules[Math.floor(c/3)][c%3+this.moduleCount-8-3]=d}for(var c=0;18>c;c++){var d=!a&&1==(1&b>>c);this.modules[c%3+this.moduleCount-8-3][Math.floor(c/3)]=d}},setupTypeInfo:function(a,b){for(var c=this.errorCorrectLevel<<3|b,d=f.getBCHTypeInfo(c),e=0;15>e;e++){var g=!a&&1==(1&d>>e);6>e?this.modules[e][8]=g:8>e?this.modules[e+1][8]=g:this.modules[this.moduleCount-15+e][8]=g}for(var e=0;15>e;e++){var g=!a&&1==(1&d>>e);8>e?this.modules[8][this.moduleCount-e-1]=g:9>e?this.modules[8][15-e-1+1]=g:this.modules[8][15-e-1]=g}this.modules[this.moduleCount-8][8]=!a},mapData:function(a,b){for(var c=-1,d=this.moduleCount-1,e=7,g=0,h=this.moduleCount-1;h>0;h-=2)for(6==h&&h--;;){for(var i=0;2>i;i++)if(null==this.modules[d][h-i]){var j=!1;g<a.length&&(j=1==(1&a[g]>>>e));var k=f.getMask(b,d,h-i);k&&(j=!j),this.modules[d][h-i]=j,e--,-1==e&&(g++,e=7)}if(d+=c,0>d||this.moduleCount<=d){d-=c,c=-c;break}}}},b.PAD0=236,b.PAD1=17,b.createData=function(a,c,d){for(var e=j.getRSBlocks(a,c),g=new k,h=0;h<d.length;h++){var i=d[h];g.put(i.mode,4),g.put(i.getLength(),f.getLengthInBits(i.mode,a)),i.write(g)}for(var l=0,h=0;h<e.length;h++)l+=e[h].dataCount;if(g.getLengthInBits()>8*l)throw new Error("code length overflow. ("+g.getLengthInBits()+">"+8*l+")");for(g.getLengthInBits()+4<=8*l&&g.put(0,4);0!=g.getLengthInBits()%8;)g.putBit(!1);for(;;){if(g.getLengthInBits()>=8*l)break;if(g.put(b.PAD0,8),g.getLengthInBits()>=8*l)break;g.put(b.PAD1,8)}return b.createBytes(g,e)},b.createBytes=function(a,b){for(var c=0,d=0,e=0,g=new Array(b.length),h=new Array(b.length),j=0;j<b.length;j++){var k=b[j].dataCount,l=b[j].totalCount-k;d=Math.max(d,k),e=Math.max(e,l),g[j]=new Array(k);for(var m=0;m<g[j].length;m++)g[j][m]=255&a.buffer[m+c];c+=k;var n=f.getErrorCorrectPolynomial(l),o=new i(g[j],n.getLength()-1),p=o.mod(n);h[j]=new Array(n.getLength()-1);for(var m=0;m<h[j].length;m++){var q=m+p.getLength()-h[j].length;h[j][m]=q>=0?p.get(q):0}}for(var r=0,m=0;m<b.length;m++)r+=b[m].totalCount;for(var s=new Array(r),t=0,m=0;d>m;m++)for(var j=0;j<b.length;j++)m<g[j].length&&(s[t++]=g[j][m]);for(var m=0;e>m;m++)for(var j=0;j<b.length;j++)m<h[j].length&&(s[t++]=h[j][m]);return s};for(var c={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},d={L:1,M:0,Q:3,H:2},e={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},f={PATTERN_POSITION_TABLE:[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],G15:1335,G18:7973,G15_MASK:21522,getBCHTypeInfo:function(a){for(var b=a<<10;f.getBCHDigit(b)-f.getBCHDigit(f.G15)>=0;)b^=f.G15<<f.getBCHDigit(b)-f.getBCHDigit(f.G15);return(a<<10|b)^f.G15_MASK},getBCHTypeNumber:function(a){for(var b=a<<12;f.getBCHDigit(b)-f.getBCHDigit(f.G18)>=0;)b^=f.G18<<f.getBCHDigit(b)-f.getBCHDigit(f.G18);return a<<12|b},getBCHDigit:function(a){for(var b=0;0!=a;)b++,a>>>=1;return b},getPatternPosition:function(a){return f.PATTERN_POSITION_TABLE[a-1]},getMask:function(a,b,c){switch(a){case e.PATTERN000:return 0==(b+c)%2;case e.PATTERN001:return 0==b%2;case e.PATTERN010:return 0==c%3;case e.PATTERN011:return 0==(b+c)%3;case e.PATTERN100:return 0==(Math.floor(b/2)+Math.floor(c/3))%2;case e.PATTERN101:return 0==b*c%2+b*c%3;case e.PATTERN110:return 0==(b*c%2+b*c%3)%2;case e.PATTERN111:return 0==(b*c%3+(b+c)%2)%2;default:throw new Error("bad maskPattern:"+a)}},getErrorCorrectPolynomial:function(a){for(var b=new i([1],0),c=0;a>c;c++)b=b.multiply(new i([1,g.gexp(c)],0));return b},getLengthInBits:function(a,b){if(b>=1&&10>b)switch(a){case c.MODE_NUMBER:return 10;case c.MODE_ALPHA_NUM:return 9;case c.MODE_8BIT_BYTE:return 8;case c.MODE_KANJI:return 8;default:throw new Error("mode:"+a)}else if(27>b)switch(a){case c.MODE_NUMBER:return 12;case c.MODE_ALPHA_NUM:return 11;case c.MODE_8BIT_BYTE:return 16;case c.MODE_KANJI:return 10;default:throw new Error("mode:"+a)}else{if(!(41>b))throw new Error("type:"+b);switch(a){case c.MODE_NUMBER:return 14;case c.MODE_ALPHA_NUM:return 13;case c.MODE_8BIT_BYTE:return 16;case c.MODE_KANJI:return 12;default:throw new Error("mode:"+a)}}},getLostPoint:function(a){for(var b=a.getModuleCount(),c=0,d=0;b>d;d++)for(var e=0;b>e;e++){for(var f=0,g=a.isDark(d,e),h=-1;1>=h;h++)if(!(0>d+h||d+h>=b))for(var i=-1;1>=i;i++)0>e+i||e+i>=b||(0!=h||0!=i)&&g==a.isDark(d+h,e+i)&&f++;f>5&&(c+=3+f-5)}for(var d=0;b-1>d;d++)for(var e=0;b-1>e;e++){var j=0;a.isDark(d,e)&&j++,a.isDark(d+1,e)&&j++,a.isDark(d,e+1)&&j++,a.isDark(d+1,e+1)&&j++,(0==j||4==j)&&(c+=3)}for(var d=0;b>d;d++)for(var e=0;b-6>e;e++)a.isDark(d,e)&&!a.isDark(d,e+1)&&a.isDark(d,e+2)&&a.isDark(d,e+3)&&a.isDark(d,e+4)&&!a.isDark(d,e+5)&&a.isDark(d,e+6)&&(c+=40);for(var e=0;b>e;e++)for(var d=0;b-6>d;d++)a.isDark(d,e)&&!a.isDark(d+1,e)&&a.isDark(d+2,e)&&a.isDark(d+3,e)&&a.isDark(d+4,e)&&!a.isDark(d+5,e)&&a.isDark(d+6,e)&&(c+=40);for(var k=0,e=0;b>e;e++)for(var d=0;b>d;d++)a.isDark(d,e)&&k++;var l=Math.abs(100*k/b/b-50)/5;return c+=10*l}},g={glog:function(a){if(1>a)throw new Error("glog("+a+")");return g.LOG_TABLE[a]},gexp:function(a){for(;0>a;)a+=255;for(;a>=256;)a-=255;return g.EXP_TABLE[a]},EXP_TABLE:new Array(256),LOG_TABLE:new Array(256)},h=0;8>h;h++)g.EXP_TABLE[h]=1<<h;for(var h=8;256>h;h++)g.EXP_TABLE[h]=g.EXP_TABLE[h-4]^g.EXP_TABLE[h-5]^g.EXP_TABLE[h-6]^g.EXP_TABLE[h-8];for(var h=0;255>h;h++)g.LOG_TABLE[g.EXP_TABLE[h]]=h;i.prototype={get:function(a){return this.num[a]},getLength:function(){return this.num.length},multiply:function(a){for(var b=new Array(this.getLength()+a.getLength()-1),c=0;c<this.getLength();c++)for(var d=0;d<a.getLength();d++)b[c+d]^=g.gexp(g.glog(this.get(c))+g.glog(a.get(d)));return new i(b,0)},mod:function(a){if(this.getLength()-a.getLength()<0)return this;for(var b=g.glog(this.get(0))-g.glog(a.get(0)),c=new Array(this.getLength()),d=0;d<this.getLength();d++)c[d]=this.get(d);for(var d=0;d<a.getLength();d++)c[d]^=g.gexp(g.glog(a.get(d))+b);return new i(c,0).mod(a)}},j.RS_BLOCK_TABLE=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],j.getRSBlocks=function(a,b){var c=j.getRsBlockTable(a,b);if(void 0==c)throw new Error("bad rs block @ typeNumber:"+a+"/errorCorrectLevel:"+b);for(var d=c.length/3,e=[],f=0;d>f;f++)for(var g=c[3*f+0],h=c[3*f+1],i=c[3*f+2],k=0;g>k;k++)e.push(new j(h,i));return e},j.getRsBlockTable=function(a,b){switch(b){case d.L:return j.RS_BLOCK_TABLE[4*(a-1)+0];case d.M:return j.RS_BLOCK_TABLE[4*(a-1)+1];case d.Q:return j.RS_BLOCK_TABLE[4*(a-1)+2];case d.H:return j.RS_BLOCK_TABLE[4*(a-1)+3];default:return void 0}},k.prototype={get:function(a){var b=Math.floor(a/8);return 1==(1&this.buffer[b]>>>7-a%8)},put:function(a,b){for(var c=0;b>c;c++)this.putBit(1==(1&a>>>b-c-1))},getLengthInBits:function(){return this.length},putBit:function(a){var b=Math.floor(this.length/8);this.buffer.length<=b&&this.buffer.push(0),a&&(this.buffer[b]|=128>>>this.length%8),this.length++}};var l=[[17,14,11,7],[32,26,20,14],[53,42,32,24],[78,62,46,34],[106,84,60,44],[134,106,74,58],[154,122,86,64],[192,152,108,84],[230,180,130,98],[271,213,151,119],[321,251,177,137],[367,287,203,155],[425,331,241,177],[458,362,258,194],[520,412,292,220],[586,450,322,250],[644,504,364,280],[718,560,394,310],[792,624,442,338],[858,666,482,382],[929,711,509,403],[1003,779,565,439],[1091,857,611,461],[1171,911,661,511],[1273,997,715,535],[1367,1059,751,593],[1465,1125,805,625],[1528,1190,868,658],[1628,1264,908,698],[1732,1370,982,742],[1840,1452,1030,790],[1952,1538,1112,842],[2068,1628,1168,898],[2188,1722,1228,958],[2303,1809,1283,983],[2431,1911,1351,1051],[2563,1989,1423,1093],[2699,2099,1499,1139],[2809,2213,1579,1219],[2953,2331,1663,1273]],o=function(){var a=function(a,b){this._el=a,this._htOption=b};return a.prototype.draw=function(a){function g(a,b){var c=document.createElementNS("http://www.w3.org/2000/svg",a);for(var d in b)b.hasOwnProperty(d)&&c.setAttribute(d,b[d]);return c}var b=this._htOption,c=this._el,d=a.getModuleCount();Math.floor(b.width/d),Math.floor(b.height/d),this.clear();var h=g("svg",{viewBox:"0 0 "+String(d)+" "+String(d),width:"100%",height:"100%",fill:b.colorLight});h.setAttributeNS("http://www.w3.org/2000/xmlns/","xmlns:xlink","http://www.w3.org/1999/xlink"),c.appendChild(h),h.appendChild(g("rect",{fill:b.colorDark,width:"1",height:"1",id:"template"}));for(var i=0;d>i;i++)for(var j=0;d>j;j++)if(a.isDark(i,j)){var k=g("use",{x:String(i),y:String(j)});k.setAttributeNS("http://www.w3.org/1999/xlink","href","#template"),h.appendChild(k)}},a.prototype.clear=function(){for(;this._el.hasChildNodes();)this._el.removeChild(this._el.lastChild)},a}(),p="svg"===document.documentElement.tagName.toLowerCase(),q=p?o:m()?function(){function a(){this._elImage.src=this._elCanvas.toDataURL("image/png"),this._elImage.style.display="block",this._elCanvas.style.display="none"}function d(a,b){var c=this;if(c._fFail=b,c._fSuccess=a,null===c._bSupportDataURI){var d=document.createElement("img"),e=function(){c._bSupportDataURI=!1,c._fFail&&_fFail.call(c)},f=function(){c._bSupportDataURI=!0,c._fSuccess&&c._fSuccess.call(c)};return d.onabort=e,d.onerror=e,d.onload=f,d.src="data:image/gif;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==",void 0}c._bSupportDataURI===!0&&c._fSuccess?c._fSuccess.call(c):c._bSupportDataURI===!1&&c._fFail&&c._fFail.call(c)}if(this._android&&this._android<=2.1){var b=1/window.devicePixelRatio,c=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(a,d,e,f,g,h,i,j){if("nodeName"in a&&/img/i.test(a.nodeName))for(var l=arguments.length-1;l>=1;l--)arguments[l]=arguments[l]*b;else"undefined"==typeof j&&(arguments[1]*=b,arguments[2]*=b,arguments[3]*=b,arguments[4]*=b);c.apply(this,arguments)}}var e=function(a,b){this._bIsPainted=!1,this._android=n(),this._htOption=b,this._elCanvas=document.createElement("canvas"),this._elCanvas.width=b.width,this._elCanvas.height=b.height,a.appendChild(this._elCanvas),this._el=a,this._oContext=this._elCanvas.getContext("2d"),this._bIsPainted=!1,this._elImage=document.createElement("img"),this._elImage.style.display="none",this._el.appendChild(this._elImage),this._bSupportDataURI=null};return e.prototype.draw=function(a){var b=this._elImage,c=this._oContext,d=this._htOption,e=a.getModuleCount(),f=d.width/e,g=d.height/e,h=Math.round(f),i=Math.round(g);b.style.display="none",this.clear();for(var j=0;e>j;j++)for(var k=0;e>k;k++){var l=a.isDark(j,k),m=k*f,n=j*g;c.strokeStyle=l?d.colorDark:d.colorLight,c.lineWidth=1,c.fillStyle=l?d.colorDark:d.colorLight,c.fillRect(m,n,f,g),c.strokeRect(Math.floor(m)+.5,Math.floor(n)+.5,h,i),c.strokeRect(Math.ceil(m)-.5,Math.ceil(n)-.5,h,i)}this._bIsPainted=!0},e.prototype.makeImage=function(){this._bIsPainted&&d.call(this,a)},e.prototype.isPainted=function(){return this._bIsPainted},e.prototype.clear=function(){this._oContext.clearRect(0,0,this._elCanvas.width,this._elCanvas.height),this._bIsPainted=!1},e.prototype.round=function(a){return a?Math.floor(1e3*a)/1e3:a},e}():function(){var a=function(a,b){this._el=a,this._htOption=b};return a.prototype.draw=function(a){for(var b=this._htOption,c=this._el,d=a.getModuleCount(),e=Math.floor(b.width/d),f=Math.floor(b.height/d),g=['<table style="border:0;border-collapse:collapse;">'],h=0;d>h;h++){g.push("<tr>");for(var i=0;d>i;i++)g.push('<td style="border:0;border-collapse:collapse;padding:0;margin:0;width:'+e+"px;height:"+f+"px;background-color:"+(a.isDark(h,i)?b.colorDark:b.colorLight)+';"></td>');g.push("</tr>")}g.push("</table>"),c.innerHTML=g.join("");var j=c.childNodes[0],k=(b.width-j.offsetWidth)/2,l=(b.height-j.offsetHeight)/2;k>0&&l>0&&(j.style.margin=l+"px "+k+"px")},a.prototype.clear=function(){this._el.innerHTML=""},a}();QRCode=function(a,b){if(this._htOption={width:256,height:256,typeNumber:4,colorDark:"#000000",colorLight:"#ffffff",correctLevel:d.H},"string"==typeof b&&(b={text:b}),b)for(var c in b)this._htOption[c]=b[c];"string"==typeof a&&(a=document.getElementById(a)),this._android=n(),this._el=a,this._oQRCode=null,this._oDrawing=new q(this._el,this._htOption),this._htOption.text&&this.makeCode(this._htOption.text)},QRCode.prototype.makeCode=function(a){this._oQRCode=new b(r(a,this._htOption.correctLevel),this._htOption.correctLevel),this._oQRCode.addData(a),this._oQRCode.make(),this._el.title=a,this._oDrawing.draw(this._oQRCode),this.makeImage()},QRCode.prototype.makeImage=function(){"function"==typeof this._oDrawing.makeImage&&(!this._android||this._android>=3)&&this._oDrawing.makeImage()},QRCode.prototype.clear=function(){this._oDrawing.clear()},QRCode.CorrectLevel=d}();
  roomQrConstructor = QRCode;
  return roomQrConstructor;
}

function drawRealQrToCanvas(canvas, text) {
  const box = document.getElementById('real-qr-box');
  if (!box) return;
  box.replaceChildren();
  try {
    const RoomQRCode = getRoomQrConstructor();
    new RoomQRCode(box, {
      text: String(text), width: 168, height: 168,
      colorDark: '#09090f', colorLight: '#ffffff', correctLevel: RoomQRCode.CorrectLevel.M
    });
    const drawing = box.querySelector('canvas') || box.querySelector('img') || box.querySelector('table');
    if (!drawing) throw new Error('QR-tekening ontbreekt');
    drawing.setAttribute('aria-label', 'QR-code voor de kameruitnodiging');
  } catch (error) {
    console.warn('QR-code tekenen mislukt', error);
    box.replaceChildren();
    const link = document.createElement('a');
    link.href = String(text);
    link.textContent = 'Open de uitnodigingslink';
    link.style.cssText = 'display:block;padding:18px;color:#007e70;text-decoration:underline;';
    box.appendChild(link);
  }
}

window.roomEngine = {
  code: null,
  sessionRef: null,
  pollTimer: null,
  connected: false,
  authToken: null,
  authUid: null,
  refreshToken: null,
  tokenExpiresAt: 0,
  dbUrl: null,
  apiKey: null,
  lastApply: '',
  lastApplyParts: [],
  lastHostStageHtml: '',
  lastRemoteStageHtml: '',
  lastRoomActionTs: {},
  lastRoomCanvasSyncAt: 0,
  stageSyncTimer: null,
  roomBaseRef: null,
  turnNumber: 0,
  gameEpoch: 0,
  raceOpen: false,
  processingAction: false,
  buzzStartTimer: null,
  pendingActionVersion: null,
  pendingActionTimer: null,
  lastPrivateApplyKey: '',
  connecting: false,
  polling: false,
  consecutivePollErrors: 0,
  lastConnectionNoticeAt: 0,
  clientId: 'phone_' + Math.random().toString(36).substring(2, 12),

  startRoomStageSync() {
    clearInterval(this.stageSyncTimer);
    this.stageObserver?.disconnect();
    clearTimeout(this.stageUpdateTimer);
    this.lastHostStageHtml = '';
    const schedule = () => {
      if (!this.connected || !window.roomSession.isHost || this.stageUpdateTimer) return;
      this.stageUpdateTimer = setTimeout(async () => {
        this.stageUpdateTimer = null;
        if (!this.connected || this.stageSyncPaused) return;
        if (this.turnWriteQueue) { this.turnWriteQueue.finally(schedule).catch(() => {}); return; }
        if (this.stageSyncPromise) { this.stageSyncPromise.finally(schedule).catch(() => {}); return; }
        const screen = document.getElementById('game-screen'), stage = document.getElementById('game-stage');
        if (!screen?.classList.contains('active') || !stage || ['kartRace', 'krokodil'].includes(state.currentGameId) || window.UPGRADED_GAME_IDS?.includes(state.currentGameId)) return;
        const html = roomStageSnapshot(), epoch = this.gameEpoch;
        if (html === this.lastHostStageHtml) return;
        this.stageSyncPromise = this.write({ stageHtml: html }).then(() => {
          if (epoch === this.gameEpoch) this.lastHostStageHtml = html;
        }).catch(() => {}).finally(() => { this.stageSyncPromise = null; });
      }, 30);
    };
    this.stageObserver = new MutationObserver(schedule);
    const stage = document.getElementById('game-stage');
    if (stage) this.stageObserver.observe(stage, { subtree: true, childList: true, characterData: true, attributes: true });
    this.stageSyncTimer = setInterval(schedule, 1800);
    schedule();
  },

  applyGuestActions(session) {
    const stage = document.getElementById('game-stage');
    if (!stage || !window.roomSession.isHost || !session.actions) return;
    Object.entries(session.actions).forEach(([clientId, action]) => {
      const ts = Number(action?.ts) || 0;
      if (!ts || ts <= (this.lastRoomActionTs[clientId] || 0)) return;
      this.lastRoomActionTs[clientId] = ts;
      if (String(action.playerId || '') !== clientId || Number(action.turnNumber) !== Number(session.turnNumber) || Number(action.turnNumber) !== this.turnNumber || String(session.turnUid || '') !== clientId || this.processingAction) {
        // Bewaar de laatste actie. Een late DELETE kan een nieuwere zet wissen.
        if (String(action.playerId || '') === clientId) {
          this.writeSessionChild('actionReceipt', { uid: clientId, ts, epoch: this.gameEpoch, rejected: true }).catch(() => {});
        }
        return;
      }
      this.processingAction = true;
      try {
      const removal = Promise.resolve();
      const joinedPlayer = session.players?.[clientId];
      if (!joinedPlayer || String(joinedPlayer.name || '').toLowerCase() !== String(action.name || '').toLowerCase()) { this.processingAction = false; return; }
      if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) { this.processingAction = false; return; }
      const active = typeof currentPlayer === 'function' ? currentPlayer() : null;
      if (!active || String(active.name).toLowerCase() !== String(action.name || '').toLowerCase()) { this.processingAction = false; return; }
      // Acknowledge each accepted action, including actions within the same turn.
      const receipt = { uid: clientId, ts, epoch: this.gameEpoch };
      const receiptCode = this.code;
      Promise.resolve(removal).then(async () => {
        if (this.turnWriteQueue) await this.turnWriteQueue;
        if (!this.connected || this.code !== receiptCode || this.gameEpoch !== receipt.epoch) return;
        return this.write({ actionReceipt: receipt, stageHtml: state.currentGameId === 'krokodil' ? null : roomStageSnapshot() });
      }).catch(() => {});
      if (action.type === 'whoAward' && state.currentGameId === 'wieBenIk') {
        awardAndAdvanceQuestion(); this.processingAction = false; return;
      }
      if (action.type === 'whoNext' && state.currentGameId === 'wieBenIk') {
        nextTurn(); renderWieBenIk(); this.processingAction = false; return;
      }
      if (action.type === 'fish' && state.currentGameId === 'krokodil') {
        window.pressFishTooth?.(Number(action.index));
        this.processingAction = false;
        return;
      }
      if (action.type === 'boardNotice') {
        window.applyRoomBoardNoticeAction?.(action.noticeId, action.revision, Number(action.buttonIndex));
        this.processingAction = false;
        return;
      }
      if (action.type === 'upgrade') {
        window.handleUpgradeRoomAction?.(action.payload); this.processingAction = false; return;
      }
      if (action.type === 'privateGame') {
        if (!PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId) || typeof window.handlePrivateRoomGameAction !== 'function') { this.processingAction = false; return; }
        window.handlePrivateRoomGameAction(action.payload);
        this.processingAction = false;
        return;
      }
      if (action.type === 'pestenSuit' && state.currentGameId === 'pesten') {
        window.pestenChooseSuit?.(action.suit); this.processingAction = false; return;
      }
      if (action.type === 'pesten') {
        if (state.currentGameId === 'pesten' && action.action === 'play') window.pestenPlay?.(Number(action.index));
        else if (state.currentGameId === 'pesten' && action.action === 'draw') window.pestenDraw?.();
        this.processingAction = false;
        return;
      }
      if (action.type === 'wolf' && state.currentGameId === 'weerwolven') {
        window.wolfRoomAction?.(action.action, Number(action.target)); this.processingAction = false; return;
      }
      if (action.type === 'tafelruzie') {
        if (state.currentGameId === 'rumikub' && action.action === 'play') window.tafelruzieRoomPlay?.(action.tileIds || []);
        else if (state.currentGameId === 'rumikub' && action.action === 'draw') window.tafelruzieDraw?.();
        this.processingAction = false;
        return;
      }
      let target = stage;
      for (const index of action.path || []) {
        target = roomStageChildAt(target, index);
        if (!target) { this.processingAction = false; return; }
      }
      if (target === stage || !stage.contains(target) || target.closest('[data-room-host-only="true"]')) { this.processingAction = false; return; }
      if (action.type === 'gesture') {
        const rect = target.getBoundingClientRect();
        const points = Array.isArray(action.points) ? action.points : [];
        const emitPointer = (type, point) => {
          const clientX = rect.left + Math.max(0, Math.min(1, Number(point.x) || 0)) * rect.width;
          const clientY = rect.top + Math.max(0, Math.min(1, Number(point.y) || 0)) * rect.height;
          const init = { bubbles: true, cancelable: true, clientX, clientY, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'touch' };
          if (typeof PointerEvent === 'function') target.dispatchEvent(new PointerEvent(type, init));
          if (type === 'pointermove') target.dispatchEvent(new MouseEvent('mousemove', init));
        };
        if (points.length) {
          emitPointer('pointerdown', points[0]);
          points.slice(1, -1).forEach(point => { emitPointer('pointermove', point); });
          emitPointer('pointerup', points[points.length - 1]);
          const first = points[0], last = points[points.length - 1];
          if (Math.hypot(last.x - first.x, last.y - first.y) < 0.02) { if (typeof target.click === 'function') target.click(); else target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); }
        }
      } else if (typeof target.click === 'function') target.click();
      else target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      this.processingAction = false;
      } catch (error) { console.error('Kameractie mislukt', error); }
      finally { this.processingAction = false; }
    });
  },

  async authenticate(force = false) {
    if (force) this.tokenExpiresAt = 0;
    if (this.authPromise) return this.authPromise;
    this.authPromise = this.authenticateInternal();
    try {
      const token = await this.authPromise;
      if (this.roomBaseRef && this.sessionRef) this.sessionRef = `${this.roomBaseRef}/session.json?auth=${encodeURIComponent(token)}`;
      return token;
    } finally { this.authPromise = null; }
  },

  async authenticateInternal() {
    this.dbUrl = window.LIVE_SYNC_CONFIG.databaseURL.replace(/\/$/, '');
    this.apiKey = window.LIVE_SYNC_CONFIG.apiKey;
    if (!this.authUid || !this.refreshToken) {
      try {
        const stored = JSON.parse(localStorage.getItem('areYouReadyRoomAuth') || 'null');
        if (stored?.localId && stored?.refreshToken) {
          this.authUid = stored.localId;
          this.refreshToken = stored.refreshToken;
          this.authToken = stored.idToken || null;
          this.tokenExpiresAt = Number(stored.tokenExpiresAt) || 0;
        }
      } catch (error) {}
    }
    if (this.authToken && this.tokenExpiresAt > Date.now() + 60000) return this.authToken;
    let authData = null;
    if (this.refreshToken) {
      const refreshResponse = await roomFetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(this.apiKey)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(this.refreshToken)}`
      }, 12000);
      authData = await refreshResponse.json();
      if (!refreshResponse.ok) {
        const reason = String(authData?.error?.message || '');
        if (!/INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_GRANT/i.test(reason)) throw new Error('Aanmelding tijdelijk niet beschikbaar. Probeer opnieuw.');
        this.authUid = null; this.authToken = null; this.refreshToken = null; this.tokenExpiresAt = 0;
      } else {
        authData.localId = authData.user_id;
        authData.idToken = authData.id_token;
        authData.refreshToken = authData.refresh_token;
      }
    }
    if (!authData || !authData.idToken) {
      const authResponse = await roomFetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(this.apiKey)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) }, 12000
      );
      authData = await authResponse.json();
      if (!authResponse.ok) {
        throw new Error(authData.error && authData.error.message
          ? firebaseErrorMessage({ message: authData.error.message })
          : 'Anonieme Firebase-aanmelding mislukt.');
      }
    }
    this.authUid = authData.localId;
    this.authToken = authData.idToken;
    this.refreshToken = authData.refreshToken;
    this.tokenExpiresAt = Date.now() + (Number(authData.expiresIn) || 3600) * 1000;
    this.clientId = this.authUid;
    try { localStorage.setItem('areYouReadyRoomAuth', JSON.stringify({ localId: this.authUid, idToken: this.authToken, refreshToken: this.refreshToken, tokenExpiresAt: this.tokenExpiresAt })); } catch (error) {}
    return this.authToken;
  },

  stopLiveStream() {
    this.liveStream?.close();
    this.liveStream = null; this.streamOpen = false;
    clearTimeout(this.streamRefreshTimer); clearTimeout(this.streamRetryTimer); clearTimeout(this.streamPollTimer);
    this.streamPollTimer = null; this.streamDirty = false; this.streamSession = null;
  },
  receiveStreamEvent(event, patch) {
    try {
      const message = JSON.parse(event.data);
      const parts = String(message.path || '/').split('/').filter(Boolean);
      const safe = key => !['__proto__', 'prototype', 'constructor'].includes(key);
      if (!parts.every(safe)) return;
      const assign = (path, value) => {
        if (!path.length) { this.streamSession = value; return; }
        if (!this.streamSession || typeof this.streamSession !== 'object') this.streamSession = {};
        let node = this.streamSession;
        for (const key of path.slice(0, -1)) {
          if (!node[key] || typeof node[key] !== 'object') node[key] = {};
          node = node[key];
        }
        const key = path[path.length - 1];
        if (value === null) delete node[key]; else node[key] = value;
      };
      if (patch && message.data && typeof message.data === 'object') {
        for (const [key, value] of Object.entries(message.data)) {
          const suffix = key.split('/').filter(Boolean);
          if (suffix.every(safe)) assign([...parts, ...suffix], value);
        }
      } else assign(parts, message.data);
      this.lastSuccessfulPollAt = Date.now();
      this.streamDirty = true;
      this.scheduleStreamApply();
    } catch (error) { console.warn('Ongeldige kamerupdate', error); }
  },
  scheduleStreamApply() {
    if (this.streamPollTimer || !this.connected) return;
    this.streamPollTimer = setTimeout(async () => {
      this.streamPollTimer = null;
      if (!this.connected || (document.hidden && !window.roomSession.isHost) || this.polling || this.streamApplyBusy || !this.streamDirty) return;
      this.streamDirty = false;
      this.streamApplyBusy = true;
      try {
        const snapshot = this.streamSession == null ? null : JSON.parse(JSON.stringify(this.streamSession));
        await this.consumeSession(snapshot);
      } catch (error) { this.notePollFailure(); }
      finally {
        this.streamApplyBusy = false;
        if (this.streamDirty) this.scheduleStreamApply();
      }
    }, 20);
  },
  async startLiveStream() {
    this.stopLiveStream();
    if (!this.connected || !this.sessionRef || typeof EventSource !== 'function') return;
    try {
      await this.authenticate();
      if (!this.connected || !this.sessionRef) return;
      const stream = new EventSource(this.sessionRef);
      this.liveStream = stream;
      stream.onopen = () => { if (this.liveStream === stream) this.streamOpen = true; };
      stream.addEventListener('put', event => { if (this.liveStream === stream) this.receiveStreamEvent(event, false); });
      stream.addEventListener('patch', event => { if (this.liveStream === stream) this.receiveStreamEvent(event, true); });
      stream.addEventListener('keep-alive', () => { this.lastSuccessfulPollAt = Date.now(); });
      stream.onerror = () => { if (this.liveStream === stream) this.streamOpen = false; };
      const restart = () => {
        if (this.liveStream !== stream) return;
        stream.close(); this.liveStream = null; this.streamOpen = false;
        this.authenticate(true).then(async () => {
          if (!window.roomSession.isHost && await this.handleRemovedMember()) return;
          return this.startLiveStream();
        }).catch(() => {
          if (this.connected) this.streamRetryTimer = setTimeout(() => this.startLiveStream(), 5000);
        });
      };
      stream.addEventListener('cancel', restart); stream.addEventListener('auth_revoked', restart);
      this.streamRefreshTimer = setTimeout(restart, Math.max(1000, this.tokenExpiresAt - Date.now() - 65000));
    } catch (error) {
      if (this.connected) this.streamRetryTimer = setTimeout(() => this.startLiveStream(), 5000);
    }
  },
  async connect(code, isHost) {
    await this.authenticate();
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    this.connected = false;
    this.lastApply = '';
    this.lastApplyParts = [];
    this.missingSessionReads = 0;
    this.firstMissingSessionAt = 0;
    this.lastRemoteStageHtml = '';
    this.code = code.toUpperCase();
    this.roomBaseRef = `${this.dbUrl}/rooms/${encodeURIComponent(this.code)}`;
    this.sessionRef = `${this.dbUrl}/rooms/${encodeURIComponent(this.code)}/session.json?auth=${encodeURIComponent(this.authToken)}`;
    this.turnNumber = 0;
    this.gameEpoch = 0;
    this.publishedGameId=null;
    this.raceOpen = false;
    this.pendingActionVersion = null;
    this.privateCache = null; this.privateCacheKey = null;
    window.roomSession.authUid = this.authUid;
    window.roomSession.isHost = isHost;
    window.liveRoom.code = this.code;

    if (isHost) {
      state.players.forEach(player => { if (String(player.name).toLowerCase() === String(window.roomSession.hostName || '').toLowerCase()) player.uid = this.authUid; });
      await this.write({
        createdAt: Date.now(),
        hostUid: this.authUid,
        hostId: this.authUid,
        turnNumber: 0,
        gameEpoch: 0,
        turnIndex: 0,
        turnUid: state.players[0]?.uid || null,
        players: window.roomSession.hostParticipates ? { [this.authUid]: { uid: this.authUid, name: window.roomSession.hostName, avatar: '🦁', score: 0, joinedAt: Date.now() } } : {},
        spectators: {},
        roomMode: { hostName: window.roomSession.hostName, hostParticipates: Boolean(window.roomSession.hostParticipates) },
        kahootAnswers: {},
        votes: {}
      }, 'PUT');
      await this.publishPlayers();
    } else {
      await this.waitForHostSession();
      return;
    }
    await this.startListening(true);
  },

  async startListening(isHost) {
    this.connected = true;
    window.liveRoom.connected = true;
    await this.poll();
    this.startLiveStream();
    this.pollTimer = setInterval(() => {
      if ((!document.hidden || window.roomSession.isHost) && (!this.streamOpen || Date.now() - (this.lastSuccessfulPollAt || 0) > 10000)) this.poll();
    }, 1500);
    if (isHost) this.startRoomStageSync();
  },

  async isRemovedMember() {
    if (!this.roomBaseRef || !this.authUid) return false;
    try {
      const url=`${this.roomBaseRef}/session/removedMembers/${encodeURIComponent(this.authUid)}.json?auth=${encodeURIComponent(this.authToken)}`;
      const response=await roomFetch(url,{cache:'no-store'},5000);
      return response.ok && Boolean(await response.json());
    } catch (error) { return false; }
  },

  async handleRemovedMember() {
    if (window.roomSession.isHost || !(await this.isRemovedMember())) return false;
    await window.leaveRoomFromDevice(true);
    showToast('Je bent uit de kamer verwijderd.');
    return true;
  },

  async waitForHostSession() {
    const deadline = Date.now() + 15000;
    const url = this.roomBaseRef + '/session/createdAt.json?auth=' + encodeURIComponent(this.authToken);
    while (Date.now() < deadline) {
      const response = await roomFetch(url, { cache: 'no-store' }, 7000);
      if (!response.ok) {
        if (await this.isRemovedMember()) throw new Error('Je bent uit deze kamer verwijderd.');
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || `Kamer controleren mislukt (${response.status}).`);
      }
      if (typeof await response.json() === 'number') return;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    throw new Error('Kamer niet gevonden. Controleer de code bij de spelleider.');
  },

  async write(data, method = 'PATCH') {
    if (!this.sessionRef) return;
    let response = await roomFetch(this.sessionRef, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 10000);
    if (response.status === 401) {
      await this.authenticate(true);
      this.sessionRef = `${this.roomBaseRef}/session.json?auth=${encodeURIComponent(this.authToken)}`;
      response = await roomFetch(this.sessionRef, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }, 10000);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Firebase fout (${response.status}).`);
    }
  },

  async submitAction(action) {
    if (!this.connected || window.roomSession.isHost || this.pendingActionVersion !== null) return false;
    if (window.roomSession.myParticipates === false) return false;
    await this.authenticate();
    if (this.pendingActionVersion !== null || !this.connected) return false;
    const turnNumber = Number(window.roomSession.turnNumber ?? this.turnNumber);
    const payload = { ...action, playerId: this.authUid, turnNumber, ts: Date.now(), name: window.roomSession.myPlayerName };
    this.pendingActionVersion = turnNumber;
    this.pendingActionStamp = payload.ts;
    const stage = document.getElementById('game-stage');
    if (stage) { stage.dataset.actionPending = 'true'; stage.style.pointerEvents = 'none'; }
    try {
      const url = `${this.roomBaseRef}/session/actions/${encodeURIComponent(this.authUid)}.json?auth=${encodeURIComponent(this.authToken)}`;
      const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, 10000);
      if (!response.ok) throw new Error('Zet geweigerd');
      if (this.pendingActionVersion !== turnNumber || this.pendingActionStamp !== payload.ts) return true;
      clearTimeout(this.pendingActionTimer);
      this.pendingActionTimer = setTimeout(() => {
        if (this.pendingActionVersion === turnNumber && this.pendingActionStamp === payload.ts) {
          this.pendingActionVersion = null;
          if (this.pendingBoardNoticeRevision) {
            this.pendingBoardNoticeRevision = null;
            remoteBoardNoticeRevision = null;
            if (lastRoomBoardNoticeSession) renderRoomBoardNotice(lastRoomBoardNoticeSession);
          }
          if (stage) { stage.dataset.actionPending = 'false'; stage.style.pointerEvents = ''; }
          showToast('Geen bevestiging van de spelleider. Probeer opnieuw.');
          this.poll();
        }
      }, 12000);
      return true;
    } catch (error) {
      this.pendingActionVersion = null;
      if (stage) { stage.dataset.actionPending = 'false'; stage.style.pointerEvents = ''; }
      throw error;
    }
  },

  async writePrivate(uid, data) {
    if (!window.roomSession.isHost || !uid || !this.roomBaseRef) return;
    await this.authenticate();
    const url = `${this.roomBaseRef}/privateHands/${encodeURIComponent(uid)}/gameData.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }, 10000);
    if (!response.ok) throw new Error('Privéspelstatus opslaan mislukt.');
  },

  async writeSessionChild(path, data) {
    if (!this.roomBaseRef) throw new Error('Geen verbonden kamer.');
    await this.authenticate();
    const url = `${this.roomBaseRef}/session/${path}.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }, 10000);
    if (!response.ok) throw new Error('Kameractie is geweigerd.');
  },

  async removeGuestAction(uid) {
    if (!window.roomSession.isHost || !this.roomBaseRef) return;
    const url = `${this.roomBaseRef}/session/actions/${encodeURIComponent(uid)}.json?auth=${encodeURIComponent(this.authToken)}`;
    await roomFetch(url, { method: 'DELETE' }, 5000).catch(() => {});
  },

  async readPrivate() {
    if (!this.roomBaseRef || !this.authUid || window.roomSession.isHost) return null;
    await this.authenticate();
    const url = `${this.roomBaseRef}/privateHands/${encodeURIComponent(this.authUid)}/gameData.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { cache: 'no-store' }, 5000);
    return response.ok ? response.json() : null;
  },

  async poll() {
    if (!this.sessionRef || this.polling || this.streamApplyBusy) return;
    this.polling = true;
    try {
      let response = await roomFetch(this.sessionRef, { cache: 'no-store' }, 5000);
      if (response.status === 401) {
        await this.authenticate(true);
        this.sessionRef = `${this.roomBaseRef}/session.json?auth=${encodeURIComponent(this.authToken)}`;
        response = await roomFetch(this.sessionRef, { cache: 'no-store' }, 5000);
      }
      if (!response.ok) {
        if (!window.roomSession.isHost && await this.handleRemovedMember()) return;
        this.notePollFailure(); return;
      }
      this.consecutivePollErrors = 0;
      this.lastSuccessfulPollAt = Date.now();
      const session = await response.json();
      await this.consumeSession(session);
    } catch (err) {
      this.notePollFailure();
    } finally {
      this.polling = false;
      if (this.streamDirty && this.connected && (!document.hidden || window.roomSession.isHost)) this.scheduleStreamApply();
    }
  },

  async consumeSession(session) {
      if (!session) {
        this.missingSessionReads = (this.missingSessionReads || 0) + 1;
        if (!window.roomSession.isHost && window.liveRoom.code && this.missingSessionReads >= 3 && Date.now() - (this.firstMissingSessionAt || Date.now()) > 2500) {
          await window.leaveRoomFromDevice(true);
        } else if (!this.firstMissingSessionAt) this.firstMissingSessionAt = Date.now();
        return;
      }
      this.missingSessionReads = 0;
      this.firstMissingSessionAt = 0;
      const fingerprintParts = [
        session.gameId, session.startingGameId, session.mode, session.turnIndex, session.turnNumber, session.turnUid, session.gameEpoch, JSON.stringify(session.fishState || null), JSON.stringify(session.actionReceipt || null), JSON.stringify(session.boardNotice || null), session.privateHandsVersion, session.privatePromptVersion,
        session.stageHtml || '', JSON.stringify(session.gameData || null), JSON.stringify(session.players || null),
        JSON.stringify(session.spectators || null), JSON.stringify(session.roomMode || null),
        JSON.stringify(session.playersSnapshot || null), JSON.stringify(session.actions || null),
        JSON.stringify(session.kahootAnswers || null), JSON.stringify(session.votes || null), JSON.stringify(session.quiz || null), JSON.stringify(session.quizVotes || null),
        session.kahootIndex, session.stemIdx, session.buzzGo, session.buzzWinner, session.startedAt
      ];
      if (fingerprintParts.length === this.lastApplyParts.length && fingerprintParts.every((value, index) => value === this.lastApplyParts[index])) return;
      this.lastApplyParts = fingerprintParts;
      if (!window.roomSession.isHost && ['thirtySeconds', 'charades', 'verbodenWoord'].includes(session.gameId)) {
        const version = session.privatePromptVersion || '';
        const isActive = session.turnUid === this.authUid && window.roomSession.myParticipates !== false;
        if (isActive && version && this.lastPromptReadVersion !== version && Date.now() - (this.lastPromptReadAt || 0) > 1200) {
          this.lastPromptReadAt = Date.now();
          const privateData = await this.readPrivate().catch(() => null);
          if (privateData?.version === version) {
            this.lastPromptReadVersion = version;
            this.lastPromptData = privateData;
          }
        }
        session.privateGameData = isActive ? (this.lastPromptData || null) : null;
      } else if (!window.roomSession.isHost && (!window.Festival?.has(session.gameId) || session.turnUid===this.authUid) && ((session.gameData && PRIVATE_ROOM_GAME_IDS.includes(session.gameId)) || ['pesten', 'rumikub', 'wieBenIk', 'weerwolven'].includes(session.gameId))) {
        const privateKey = [session.gameId, session.gameEpoch, session.privateHandsVersion].join(':');
        if (this.privateCacheKey !== privateKey || !this.privateCache) {
          this.privateCache = await this.readPrivate().catch(() => null);
          this.privateCacheKey = this.privateCache ? privateKey : null;
        }
        session.privateGameData = this.privateCache;
      }
      this.apply(session);
      if (!window.roomSession.isHost && (['impostor','presidential'].includes(session.gameId) || window.Festival?.has(session.gameId) && session.turnUid===this.authUid) && session.players?.[this.authUid] && (!session.privateGameData || window.Festival?.has(session.gameId) && session.privateGameData.version!==session.privateHandsVersion)) {
        this.privateCacheKey=null;
        this.lastApplyParts=[];clearTimeout(this.privateRetryTimer);
        this.privateRetryTimer=setTimeout(()=>{if(this.connected)this.poll();},1500);
      }
      if (!window.roomSession.isHost && session.turnUid === this.authUid && session.privatePromptVersion && ['thirtySeconds', 'charades', 'verbodenWoord'].includes(session.gameId) && this.lastPromptReadVersion !== session.privatePromptVersion) this.lastApplyParts = [];
  },

  notePollFailure() {
    this.consecutivePollErrors += 1;
    const status = document.getElementById('qr-connection-status');
    if (this.consecutivePollErrors >= 3 && status) status.textContent = '⚠️ Verbinding wordt hersteld…';
    if (this.consecutivePollErrors >= 3 && Date.now() - this.lastConnectionNoticeAt > 30000) {
      this.lastConnectionNoticeAt = Date.now();
      if (typeof showToast === 'function') showToast('⚠️ Kamerverbinding hapert. Opnieuw verbinden…');
    }
  },

  apply(session) {
    if (!session) return;
    window.roomSession.turnNumber = Number(session.turnNumber) || 0;
    window.roomSession.boardControllerOnly = false;
    window.roomSession.gameEpoch = Number(session.gameEpoch) || 0;
    if (!window.roomSession.isHost) renderRoomBoardNotice(session);
    if (!window.roomSession.isHost) {
      if (this.gameEpoch !== window.roomSession.gameEpoch) resetQuestionSession();
      this.gameEpoch = window.roomSession.gameEpoch;
    }
    if (this.pendingBoardNoticeRevision && session.boardNotice?.revision !== this.pendingBoardNoticeRevision) {
      this.pendingBoardNoticeRevision = null;
      this.pendingActionVersion = null;
      clearTimeout(this.pendingActionTimer);
      const stage = document.getElementById('game-stage');
      if (stage) { stage.dataset.actionPending = 'false'; stage.style.pointerEvents = ''; }
    }
    const receipt = session.actionReceipt;
    const acknowledged = receipt?.uid === this.authUid && Number(receipt.ts) === this.pendingActionStamp &&
      Number(receipt.epoch) === Number(session.gameEpoch);
    if (acknowledged && this.pendingBoardNoticeRevision) {
      this.pendingBoardNoticeRevision = null;
      remoteBoardNoticeRevision = null;
      renderRoomBoardNotice(session);
    }
    if (acknowledged && receipt.rejected) {
      if (typeof showToast === 'function') showToast('De beurt is intussen gewijzigd. Probeer opnieuw als je aan de beurt bent.');
    }
    if (this.pendingActionVersion !== null && (Number(session.turnNumber) > this.pendingActionVersion || acknowledged)) {
      this.pendingActionVersion = null;
      clearTimeout(this.pendingActionTimer);
      const pendingStage = document.getElementById('game-stage');
      if (pendingStage) { pendingStage.dataset.actionPending = 'false'; pendingStage.style.pointerEvents = ''; }
    }
    const playersById = session.players || {};
    const remotePlayers = Object.entries(playersById).map(([uid,p]) => roomProfile(p,uid)).filter(Boolean);

    if (window.roomSession.isHost) {
      this.applyGuestActions(session);
      if (session.gameId==='kahoot') window.receiveQuizVotes?.(session);
      const guests=remotePlayers.filter(p=>p.uid!==this.authUid);
      const previousUids=new Set(window.roomSession.joinedGuests.map(p=>p.uid));
      const currentUids=new Set(guests.map(p=>p.uid));
      let rosterChanged=false;
      guests.forEach(p=>{
        if(!previousUids.has(p.uid))showToast('📱 '+p.avatar+' '+p.name+' is toegevoegd!');
        if(!state.players.some(local=>local.uid===p.uid)){state.players.push(p);rosterChanged=true;}
      });
      const removedUids=[...previousUids].filter(uid=>uid&&!currentUids.has(uid));
      if(removedUids.length){
        state.players=state.players.filter(p=>!removedUids.includes(p.uid));rosterChanged=true;
      }
      window.roomSession.joinedGuests=guests;
      const remoteSpectators = Object.entries(session.spectators || {}).map(([uid,s]) => roomProfile(s,uid)).filter(s=>s && s.uid!==this.authUid);
      window.roomSession.joinedSpectators = remoteSpectators;
      if (rosterChanged) {
        window.Festival?.rosterChanged();
        this.publishPlayers().catch(() => {});
        if (typeof renderPlayerChips === 'function') renderPlayerChips();
      }
      updateQrConnectedPlayersUI();

      if (session.kahootAnswers) {
        window.roomSession.kahootAnswers = session.kahootAnswers;
        if (state.currentGameId === 'kahoot') window.renderKahoot?.();
      }
      if (session.votes) {
        window.roomSession.votes = session.votes;
        if (state.currentGameId === 'stemRonde') renderStemRonde();
        if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
      }
      if (session.buzzWinner && !window.roomSession.buzzWinner) {
        window.roomSession.buzzWinner = session.players?.[session.buzzWinner]?.name || session.buzzWinner;
        if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
        if (state.currentGameId === 'snelleVinger') renderSnelleVinger();
      }
    } else {
      window.roomSession.quiz=session.quiz||null;
      window.roomSession.quizVotes=session.quizVotes||{};
      const sharedPlayers = Array.isArray(session.playersSnapshot) ? session.playersSnapshot.map(p=>roomProfile(p,p?.uid)).filter(Boolean) : remotePlayers;
      if (Array.isArray(session.playersSnapshot) || sharedPlayers.length) state.players = sharedPlayers;

      if (typeof session.kahootIndex === 'number' && session.kahootIndex !== window.roomSession.kahootIndex) {
        window.roomSession.kahootIndex = session.kahootIndex;
        window.roomSession.myKahootChoice = null;
        window.roomSession.kahootRevealed = false;
      }
      if (typeof session.stemIdx === 'number' && session.stemIdx !== window.roomSession.stemIdx) {
        window.roomSession.stemIdx = session.stemIdx;
        window.roomSession.myVote = null;
      }
      window.roomSession.buzzGo = Boolean(session.buzzGo);
      window.roomSession.buzzWinner = session.buzzWinner ? (session.players?.[session.buzzWinner]?.name || session.buzzWinner) : null;

      if (session.gameId) {
        const changed = state.currentGameId !== session.gameId;
        state.currentGameId = session.gameId;
        delete document.getElementById('game-stage')?.dataset.startingGame;
        state.mode = session.mode || state.mode;
        state.turnIndex = Number.isInteger(session.turnIndex) ? session.turnIndex : 0;
        const gameScreen = document.getElementById('game-screen');
        if (changed || (gameScreen && !gameScreen.classList.contains('active'))) {
          const game = GAMES.find(item => item.id === state.currentGameId);
          const title = document.getElementById('active-game-title');
          if (title && game) title.textContent = game.title.toUpperCase();
          showScreen('game-screen');
          const stage = document.getElementById('game-stage');
          if (stage && !SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
            stage.innerHTML = '<div class="prompt-card"><div class="prompt-text">⏳ Spelstatus ophalen…</div></div>';
            this.lastRemoteStageHtml = '';
          }
        }
        if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
          if (state.currentGameId === 'kartRace') window.mountKartRace?.();
          if (state.currentGameId === 'kahoot') renderKahoot();
          if (state.currentGameId === 'stemRonde') renderStemRonde();
          if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
          if (state.currentGameId === 'snelleVinger') renderSnelleVinger();
        }
        if (state.currentGameId === 'krokodil') window.mountRoomFish?.(session.fishState);
        if (state.currentGameId !== 'krokodil' && !window.UPGRADED_GAME_IDS?.includes(state.currentGameId) && !PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId) && !SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
          const stage = document.getElementById('game-stage');
          if (stage && session.stageHtml && this.lastRemoteStageHtml !== session.stageHtml) {
            showRoomSnapshot(stage, session.stageHtml);
            this.lastRemoteStageHtml = session.stageHtml;
          }
          if (['thirtySeconds', 'charades', 'verbodenWoord'].includes(state.currentGameId)) applyRoomPrivatePrompt(session.privateGameData, session.privatePromptVersion);
          if (state.currentGameId === 'wieBenIk') window.applyWhoPrivateCard?.(session.privateGameData);
          if (state.currentGameId === 'pesten') applyPestenPrivateHand(session.privateGameData);
          if (state.currentGameId === 'rumikub') applyTafelruziePrivateRack(session.privateGameData);
          if (state.currentGameId === 'weerwolven') window.applyRoomWolfRole?.(session.privateGameData);
        }
        if(window.UPGRADED_GAME_IDS?.includes(state.currentGameId)) window.applyUpgradedRoomData?.(session.gameData,session.privateGameData);
        enforceMyTurnOnStage();
      } else if (session.startingGameId) {
        const game = GAMES.find(item => item.id === session.startingGameId);
        const screen = document.getElementById('game-screen');
        const stage = document.getElementById('game-stage');
        if (!screen?.classList.contains('active')) showScreen('game-screen');
        state.currentGameId = null;
        const title = document.getElementById('active-game-title');
        if (title && game) title.textContent = game.title.toUpperCase();
        if (stage && stage.dataset.startingGame !== session.startingGameId) {
          stage.dataset.startingGame = session.startingGameId;
          stage.innerHTML = '<div class="prompt-card"><div class="prompt-text">⏳ Spel wordt gestart…</div><p>Je blijft verbonden met de kamer.</p></div>';
        }
      } else {
        const gameScreen = document.getElementById('game-screen');
        if (gameScreen?.classList.contains('active')) {
          state.currentGameId = null;
          if (typeof window.enterHub === 'function') window.enterHub();
          applyGuestHubLock();
        }
      }
      if (session.gameId && !window.UPGRADED_GAME_IDS?.includes(state.currentGameId) && PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId) && session.gameData && typeof window.applyPrivateRoomGameData === 'function') {
        window.applyPrivateRoomGameData(session.gameData, session.privateGameData);
      }
    }
  },

  async join(name, avatar, participates = true) {
    if (!this.sessionRef) throw new Error('Niet verbonden met een kamer.');
    const collection = participates ? 'players' : 'spectators';
    const url = `${this.roomBaseRef}/session/${collection}/${encodeURIComponent(this.authUid)}.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: this.authUid, name: name.trim(), avatar: avatar || '🦁', ...(participates ? { score: 0 } : {}), joinedAt: Date.now() }) }, 10000);
    if (!response.ok) throw new Error('Deelnemen aan de kamer is niet gelukt.');
    await this.startListening(false);
  },

  async publishGame() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    await this.publishPlayers();
    await window.upgradeBeforePublish?.();
    const activePlayer = state.players[state.turnIndex % Math.max(1, state.players.length)];
    const activeUid = activePlayer?.uid || (String(activePlayer?.name || '').toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() && window.roomSession.hostParticipates ? this.authUid : null);
    await this.write({
      gameId: state.currentGameId,
      startingGameId: null,
      mode: state.mode,
      turnIndex: state.turnIndex,
      turnNumber: this.turnNumber,
      gameEpoch: this.gameEpoch,
      turnUid: activeUid,
      kahootIndex: window.roomSession.kahootIndex,
      kahootAnswers: {},
      quiz:state.currentGameId==='kahoot'?window.roomSession.quiz:null,
      ...(window.UPGRADED_GAME_IDS?.includes(state.currentGameId)?{gameData:window.upgradeSnapshot(),privateHandsVersion:window.upgradePrivateVersion?.()||null}:{}),
      stemIdx: window.roomSession.stemIdx,
      votes: {},
      buzzGo: window.roomSession.buzzGo,
      buzzWinner: window.roomSession.buzzWinner,
      startedAt: Date.now(),
      stageHtml: ['kartRace', 'krokodil'].includes(state.currentGameId) || window.UPGRADED_GAME_IDS?.includes(state.currentGameId) ? null : roomStageSnapshot()
    });
    this.publishedGameId=state.currentGameId;
    this.stageSyncPaused = false;
    this.lastHostStageHtml = ['kartRace', 'krokodil'].includes(state.currentGameId) ? '' : roomStageSnapshot();
    if (document.getElementById('game-stage')?.querySelector('canvas')) this.lastRoomCanvasSyncAt = Date.now();
  },

  async prepareGameStart(nextGameId = null) {
    this.stageSyncPaused = true;
    if (this.stageSyncPromise) await this.stageSyncPromise;
    if (this.turnWriteQueue) await this.turnWriteQueue.catch(() => {});
    this.lastPromptReadVersion = null;
    this.lastPromptData = null;
    this.promptSignature = null;
    this.gameEpoch += 1;
    this.turnNumber += 1;
    this.lastRoomActionTs = {};
    this.processingAction = false;
    this.pendingActionVersion = null;
    clearTimeout(this.pendingActionTimer);
    clearTimeout(this.buzzStartTimer);
    this.lastHostStageHtml = '';
    this.lastRemoteStageHtml = '';
    try {
      await this.write({ gameId: null, startingGameId: nextGameId, fishState: null, actionReceipt: null, gameData: null, stageHtml: null, actions: null, turnUid: null, turnIndex: 0, turnNumber: this.turnNumber, gameEpoch: this.gameEpoch, privateHandsVersion: null, privatePromptVersion: null, boardNotice: null, kahootAnswers: null, quiz:null, quizVotes:null, votes: null, buzzGo: false, buzzWinner: null });
    } catch (error) { this.stageSyncPaused = false; throw error; }
    this.publishedGameId=null;
    if (!nextGameId) this.stageSyncPaused = false;
  },

  publishTurn() {
    if (!window.roomSession.isHost || !this.sessionRef) return Promise.resolve();
    const epoch = this.gameEpoch, turnNumber = ++this.turnNumber;
    const turnIndex = state.turnIndex;
    const activePlayer = state.players[turnIndex % Math.max(1, state.players.length)];
    const turnUid = activePlayer?.uid || (String(activePlayer?.name || '').toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() && window.roomSession.hostParticipates ? this.authUid : null);
    const previous = this.turnWriteQueue || Promise.resolve();
    const task = previous.catch(() => {}).then(async () => {
      if (this.stageSyncPromise) await this.stageSyncPromise;
      if (!this.connected || epoch !== this.gameEpoch || turnNumber !== this.turnNumber) return;
      const stageHtml = ['kartRace', 'krokodil'].includes(state.currentGameId) ? null : roomStageSnapshot();
      const playersSnapshot = state.players.map(p => ({
        name: p.name, avatar: p.avatar || '🦁', score: Number(p.score) || 0,
        uid: p.uid || (String(p.name).toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() ? this.authUid : null)
      }));
      await this.write({ turnIndex, turnNumber, turnUid, playersSnapshot, stageHtml });
      if (epoch === this.gameEpoch) this.lastHostStageHtml = stageHtml || '';
      if (typeof enforceMyTurnOnStage === 'function') enforceMyTurnOnStage();
    });
    this.turnWriteQueue = task;
    task.finally(() => { if (this.turnWriteQueue === task) this.turnWriteQueue = null; }).catch(() => {});
    return task;
  },

  async publishPlayers() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    const playersSnapshot = state.players.map((player) => ({
      name: player.name,
      avatar: player.avatar || '🦁',
      score: Number(player.score) || 0,
      uid: player.uid || (String(player.name).toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() ? this.authUid : null)
    }));
    await this.write({ playersSnapshot });
  }
};

const BOARD_NOTICE_GAMES = ['ganzenbord', 'triviant', 'vierkant', 'mensErgerJeNiet', 'vierOpEenRij', 'boterKaasEieren', 'schaken'];
let gooseNotice = null;
let boardNoticeTimer = null;

function publishBoardNotice(notice) {
  const room = window.roomEngine;
  if (!room?.connected || !window.roomSession?.isHost) return;
  room.currentBoardNotice = notice;
  const code = room.code;
  room.boardNoticeQueue = (room.boardNoticeQueue || Promise.resolve()).catch(() => {}).then(() => {
    if (room.connected && room.code === code) return room.writeSessionChild('boardNotice', notice);
  }).catch(() => {});
}

window.showBoardAnnouncement = function(title, text) {
  if (typeof showToast === 'function') showToast(text);
  if (!window.roomEngine?.connected || !window.roomSession?.isHost) return;
  const id = String(Date.now()) + Math.random().toString(36).slice(2);
  publishBoardNotice({ id, revision: id, kind: 'announcement', gameId: state.currentGameId, title, text,
    controllerOnly: false });
  clearTimeout(boardNoticeTimer);
  boardNoticeTimer = setTimeout(() => {
    if (window.roomEngine.currentBoardNotice?.id === id) publishBoardNotice(null);
  }, 3500);
};

function observeGooseNotice() {
  const modal = document.getElementById('goose-action-modal');
  if (!modal) return;
  const update = () => {
    const room = window.roomEngine;
    if (!room?.connected || !window.roomSession?.isHost || state.currentGameId !== 'ganzenbord') {
      gooseNotice = null;
      return;
    }
    if (!modal.classList.contains('open')) {
      if (gooseNotice && room.currentBoardNotice?.id === gooseNotice.id) publishBoardNotice(null);
      gooseNotice = null;
      return;
    }
    const extra = document.getElementById('goose-modal-extra');
    const buttons = [...(extra?.querySelectorAll('button') || []), document.getElementById('goose-modal-ok-btn')].filter(Boolean);
    const payload = {
      kind: 'dialog', gameId: 'ganzenbord',
      icon: document.getElementById('goose-modal-icon')?.textContent || '🎲',
      title: document.getElementById('goose-modal-title')?.textContent || 'Bordmelding',
      text: document.getElementById('goose-modal-text')?.textContent || '',
      extra: extra?.querySelector('.goose-question-card')?.textContent ||
        extra?.querySelector('#goose-wheel-result, #goose-room-wheel-result')?.textContent || '',
      options: extra?.querySelector('#goose-wheel-options')?.textContent || '',
      buttons: buttons.map(button => ({ label: button.textContent.trim(), disabled: button.disabled || button.style.display === 'none' })),
      controllerOnly: false
    };
    const signature = JSON.stringify(payload);
    if (gooseNotice?.signature === signature) return;
    if (!gooseNotice || gooseNotice.title !== payload.title) gooseNotice = {
      id: String(Date.now()) + Math.random().toString(36).slice(2), title: payload.title
    };
    gooseNotice.signature = signature;
    const revision = String(Date.now()) + Math.random().toString(36).slice(2);
    publishBoardNotice({ ...payload, id: gooseNotice.id, revision });
  };
  new MutationObserver(update).observe(modal, { attributes: true, childList: true, subtree: true, characterData: true });
}

window.applyRoomBoardNoticeAction = function(id, revision, index) {
  const notice = window.roomEngine?.currentBoardNotice;
  if (!notice || notice.kind !== 'dialog' || notice.id !== id || notice.revision !== revision || !Number.isInteger(index)) return;
  const modal = document.getElementById('goose-action-modal');
  if (!modal?.classList.contains('open')) return;
  const buttons = [...(document.getElementById('goose-modal-extra')?.querySelectorAll('button') || []), document.getElementById('goose-modal-ok-btn')].filter(Boolean);
  if (buttons[index] && !buttons[index].disabled && buttons[index].style.display !== 'none') buttons[index].click();
};

function roomStageChildIndex(parent, node) {
  const children = parent.id === 'game-stage'
    ? Array.from(parent.children).filter(el => el.id !== 'my-turn-lock-banner')
    : Array.from(parent.children);
  return children.indexOf(node);
}
function roomStageChildAt(parent, index) {
  if (!parent) return null;
  const children = parent.id === 'game-stage'
    ? Array.from(parent.children).filter(el => el.id !== 'my-turn-lock-banner')
    : parent.children;
  return children[index];
}
let lastRoomBoardNoticeSession = null;
let remoteBoardNoticeRevision = null;
let remoteBoardNoticeTimer = null;
function renderRoomBoardNotice(session) {
  lastRoomBoardNoticeSession = session;
  let modal = document.getElementById('room-board-notice');
  const notice = session.boardNotice;
  if (!notice || notice.gameId !== session.gameId || notice.controllerOnly || window.roomSession.isHost) {
    if (modal) modal.classList.remove('open');
    remoteBoardNoticeRevision = null;
    clearTimeout(remoteBoardNoticeTimer);
    return;
  }
  const noticeKey = `${notice.revision}:${session.turnUid || ''}`;
  if (remoteBoardNoticeRevision === noticeKey) return;
  remoteBoardNoticeRevision = noticeKey;
  clearTimeout(remoteBoardNoticeTimer);
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'room-board-notice';
    modal.className = 'modal-backdrop';
    modal.innerHTML = '<div class="modal-card" style="text-align:center"><div data-notice-icon style="font-size:3.2rem"></div><div data-notice-title style="font-family:Fredoka,sans-serif;font-size:1.45rem;color:var(--neon-yellow)"></div><p data-notice-text style="margin:10px 0;color:#e5e7eb"></p><p data-notice-extra style="margin:10px 0;color:var(--neon-cyan)"></p><div data-notice-buttons style="display:flex;flex-direction:column;gap:8px"></div><p data-notice-wait style="color:var(--text-muted)"></p></div>';
    document.body.append(modal);
  }
  modal.querySelector('[data-notice-icon]').textContent = notice.icon || '🎲';
  modal.querySelector('[data-notice-title]').textContent = notice.title || 'Bordmelding';
  modal.querySelector('[data-notice-text]').textContent = notice.text || '';
  modal.querySelector('[data-notice-extra]').textContent = [notice.extra, notice.options].filter(Boolean).join(' • ');
  const buttons = modal.querySelector('[data-notice-buttons]');
  buttons.replaceChildren();
  const canAct = window.roomSession.myParticipates !== false && session.turnUid === window.roomEngine.authUid;
  modal.querySelector('[data-notice-wait]').textContent = notice.kind === 'dialog' && !canAct ? 'Wacht op de speler aan de beurt.' : '';
  if (notice.kind === 'dialog' && canAct) {
    (notice.buttons || []).forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'primary-btn cyan';
      button.textContent = item.label;
      button.disabled = Boolean(item.disabled);
      button.onclick = async () => {
        if (window.roomEngine.pendingActionVersion !== null) return;
        window.roomEngine.pendingBoardNoticeRevision = notice.revision;
        buttons.querySelectorAll('button').forEach(b => { b.disabled = true; });
        try {
          const sent = await window.roomEngine.submitAction({ type: 'boardNotice', noticeId: notice.id, revision: notice.revision, buttonIndex: index });
          if (!sent) throw new Error('Zet niet verzonden');
        } catch (error) {
          window.roomEngine.pendingBoardNoticeRevision = null;
          buttons.querySelectorAll('button').forEach((b, i) => { b.disabled = Boolean(notice.buttons[i]?.disabled); });
          showToast('⚠️ Zet doorsturen is niet gelukt.');
        }
      };
      buttons.append(button);
    });
  }
  modal.classList.add('open');
  if (notice.kind === 'announcement') remoteBoardNoticeTimer = setTimeout(() => modal.classList.remove('open'), 3500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeGooseNotice, { once: true });
else observeGooseNotice();
const ROOM_PRIVATE_PROMPT_GAMES = ['thirtySeconds', 'charades', 'verbodenWoord'];

window.roomPromptText = function(text) {
  const room = window.roomEngine;
  const active = typeof currentPlayer === 'function' ? currentPlayer() : null;
  const connected = Boolean(room?.connected && window.liveRoom?.code);
  const ownTurn = !connected || Boolean(window.roomSession?.isHost && window.roomSession.hostParticipates && active &&
    ((active.uid && active.uid === room.authUid) || (!active.uid && String(active.name).toLowerCase() === String(window.roomSession.hostName).toLowerCase())));
  if (!ownTurn) return '🔒 Privé kaart';
  const span = document.createElement('span');
  span.textContent = String(text ?? '');
  return span.innerHTML;
};

window.publishRoomPrivatePrompt = function(gameId, items) {
  const room = window.roomEngine;
  if (!room?.connected || !window.roomSession?.isHost || !ROOM_PRIVATE_PROMPT_GAMES.includes(gameId)) return;
  const active = currentPlayer();
  if (!active) return;
  const uid = active.uid || (window.roomSession.hostParticipates && String(active.name).toLowerCase() === String(window.roomSession.hostName).toLowerCase() ? room.authUid : null);
  if (!uid) return;
  const values = Array.isArray(items) ? items.map(String) : [];
  const signature = JSON.stringify([room.gameEpoch, gameId, uid, state.turnIndex, values]);
  if (room.promptSignature === signature) return;
  room.promptSignature = signature;
  const version = String(room.gameEpoch) + ':' + Date.now() + ':' + Math.random().toString(36).slice(2);
  const data = { gameId, gameEpoch: room.gameEpoch, playerUid: uid, turnIndex: state.turnIndex, version, items: values };
  room.promptWriteQueue = (room.promptWriteQueue || Promise.resolve()).catch(() => {}).then(async () => {
    if (room.promptSignature !== signature || !room.connected) return;
    await room.writePrivate(uid, data);
    if (room.promptSignature === signature && room.connected) await room.writeSessionChild('privatePromptVersion', version);
  }).catch(() => { if (room.promptSignature === signature) room.promptSignature = null; });
};

function applyRoomPrivatePrompt(data, version) {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const valid = data && data.gameId === state.currentGameId && data.version === version &&
    Number(data.gameEpoch) === Number(window.roomEngine.gameEpoch) &&
    data.playerUid === window.roomEngine.authUid && Number(data.turnIndex) === Number(state.turnIndex);
  stage.querySelectorAll('[data-room-private-text]').forEach(element => {
    const index = Number(element.dataset.roomPrivateText);
    element.textContent = valid && Array.isArray(data.items) && typeof data.items[index] === 'string'
      ? data.items[index] : '🔒 Privé kaart';
  });
}
const fishCanvasSnapshots = new WeakMap();
function roomStageSnapshot() {
  if(window.UPGRADED_GAME_IDS?.includes(state.currentGameId)) return '';
  const stage = document.getElementById('game-stage');
  if (!stage) return '';
  const clone = stage.cloneNode(true);
  clone.dataset.turnLocked = 'false';
  clone.dataset.actionPending = 'false';
  clone.style.removeProperty('pointer-events');
  clone.querySelector('#my-turn-lock-banner')?.remove();
  clone.querySelectorAll('[data-room-host-only="true"] button,[data-room-host-only="true"]').forEach((control) => {
    if ('disabled' in control) control.disabled = true;
  });
  const sourceCanvases = stage.querySelectorAll('canvas');
  const mirrorCanvases = clone.querySelectorAll('canvas');
  mirrorCanvases.forEach((canvas, index) => {
    try {
      const image = document.createElement('img');
      image.id = canvas.id;
      image.className = canvas.className;
      image.dataset.roomCanvas = 'true';
      const source = sourceCanvases[index];
      const fishKey = state.currentGameId === 'krokodil'
        ? stage.querySelectorAll('[data-fish-tooth]:disabled').length : null;
      const cached = fishKey === null ? null : fishCanvasSnapshots.get(source);
      if (cached?.key === fishKey) {
        image.src = cached.src;
        image.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;touch-action:none;';
        canvas.replaceWith(image);
        return;
      }
      const scale = Math.min(1, 420 / Math.max(source.width || source.clientWidth, source.height || source.clientHeight));
      const compact = document.createElement('canvas');
      compact.width = Math.max(1, Math.round((source.width || source.clientWidth) * scale));
      compact.height = Math.max(1, Math.round((source.height || source.clientHeight) * scale));
      compact.getContext('2d').drawImage(source, 0, 0, compact.width, compact.height);
      image.src = compact.toDataURL('image/jpeg', 0.56);
      if (fishKey !== null) fishCanvasSnapshots.set(source, { key: fishKey, src: image.src });
      image.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;touch-action:none;';
      canvas.replaceWith(image);
    } catch (error) {}
  });
  clone.querySelectorAll('[data-room-who-name]').forEach(element => { element.textContent = 'Tik om je kaart te openen'; });
  clone.querySelectorAll('[data-room-private-text]').forEach(element => { element.textContent = '🔒 Privé kaart'; });
  clone.querySelectorAll('[data-room-private]').forEach((element) => {
    element.innerHTML = '<div style="padding:14px;text-align:center;color:#94a3b8;font-weight:800;">🔒 Privé voor de speler aan de beurt</div>';
  });
  if (state.currentGameId === 'rumikub') clone.querySelector('[data-tafelruzie-play]')?.removeAttribute('disabled');
  clone.querySelectorAll('[onclick]').forEach(node => {
    node.dataset.roomClick = 'true';
    node.removeAttribute('onclick');
  });
  return clone.innerHTML;
}

function applyPestenPrivateHand(privateData) {
  const box = document.getElementById('pesten-private-hand');
  if (!box || privateData?.gameId !== 'pesten' || Number(privateData.gameEpoch) !== Number(window.roomEngine.gameEpoch)) return;
  const hand = Array.isArray(privateData.hand) ? privateData.hand : [];
  const isTurn = Number(privateData.turnIndex) === Number(state.turnIndex);
  box.innerHTML = `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:7px;overflow:auto;">${hand.map((card, i) => { const playable = Boolean(privateData.playable?.[i]) && isTurn; return `<button type="button" class="mini-card ${card.color==='red'?'red':'black'}" data-pesten-card="${i}" ${playable ? '' : 'disabled'} style="width:clamp(42px,8vw,60px);height:clamp(62px,11vw,86px);font-size:1.1rem;cursor:${playable ? 'pointer' : 'not-allowed'};opacity:${playable ? 1 : .48};"><span>${partyText(card.txt)}</span><span style="font-size:1.3rem;">${partyText(card.sym)}</span></button>`; }).join('')}</div>`;
}

function applyTafelruziePrivateRack(privateData) {
  const hand=document.querySelector('.tafelruzie-hand');
  if(!hand || privateData?.gameId!=='rumikub' || Number(privateData.gameEpoch)!==Number(window.roomEngine.gameEpoch))return;
  const tiles=Array.isArray(privateData.rack)?privateData.rack:[];
  const active=currentPlayer(), isTurn=window.roomSession.myParticipates!==false && active?.uid===window.roomEngine.authUid;
  const key=privateData.gameEpoch+':'+String(active?.uid||'');
  if(window._tafelSelectionKey!==key){window._tafelSelectionKey=key;window._tafelSelectedIds=new Set();}
  const selected=window._tafelSelectedIds||(window._tafelSelectedIds=new Set());
  const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII'];
  hand.replaceChildren();
  tiles.forEach(t=>{
    const button=document.createElement('button');button.type='button';
    button.className='tafelruzie-tile tafelruzie-hand-tile'+(selected.has(String(t.id))?' selected':'');
    button.dataset.tafelruzieId=String(t.id);button.dataset.tileColor=String(t.color||'joker');
    button.style.setProperty('--tile-color',/^#[0-9a-f]{6}$/i.test(t.hex)?t.hex:'#64748b');
    button.textContent=t.joker?'★':(roman[t.value]||String(t.value));
    button.setAttribute('aria-label',(t.color||'')+' '+button.textContent);button.disabled=!isTurn;hand.append(button);
  });
  const play=document.querySelector('[data-tafelruzie-play]');if(play)play.disabled=!isTurn||selected.size<3;
}

window.createRoomAsHost = function() {
  const name = (document.getElementById('host-room-name')?.value || '').trim();
  if (!validPlayerName(name)) {
    showToast('Kies een bijnaam van maximaal 16 tekens zonder speciale tekens.');
    document.getElementById('host-room-name')?.focus();
    return;
  }
  window.roomSession.localPlayersSnapshot = state.players.map(player => ({ ...player }));
  window.roomSession.hostName = name;
  window.roomSession.hostParticipates = document.querySelector('input[name="host-room-role"]:checked')?.value !== 'spectator';
  window.roomSession.isHost = true;
  state.players = window.roomSession.hostParticipates ? [{ name, avatar: '🦁', score: 0 }] : [];
  state.turnIndex = 0;
  window.liveRoom.code = newRoomCode();
  const setup = document.getElementById('host-room-setup');
  if (setup) setup.style.display = 'none';
  window.openQrModal();
};

window.updateRoomLeaveButtons = function() {
  const manage=document.getElementById('game-manage-room-btn');
  if(manage)manage.style.display=window.liveRoom.code&&window.roomSession.isHost&&window.roomEngine.connected?'inline-flex':'none';
  const isJoinedGuest = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  ['hub-leave-room-btn', 'game-leave-room-btn'].forEach(id => {
    const button = document.getElementById(id);
    if (button) button.style.display = isJoinedGuest ? 'inline-flex' : 'none';
  });
};
window.openQrModal = function() {
  const modal = document.getElementById('qr-modal');
  const isGuest = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  const roleBadge = document.getElementById('qr-role-badge');
  const qrBox = document.getElementById('real-qr-box');
  const joinBox = document.getElementById('qr-join-box');
  const joinPlayersBox = document.getElementById('qr-connected-players-box');
  const leaveBtn = document.getElementById('leave-room-btn');
  const hostSetup = document.getElementById('host-room-setup');
  window.updateRoomLeaveButtons();
  updateQrConnectedPlayersUI();
  if (!isGuest && !window.liveRoom.code && !window.roomEngine.connected) {
    if (hostSetup) hostSetup.style.display = 'block';
    if (qrBox) qrBox.parentElement.style.display = 'none';
    if (joinBox) joinBox.style.display = 'block';
    if (joinPlayersBox) joinPlayersBox.style.display = 'none';
    if (modal) { modal.style.display = 'flex'; modal.classList.add('open'); }
    return;
  }
  if (hostSetup) hostSetup.style.display = 'none';
  if (isGuest) {
    if (roleBadge) roleBadge.textContent = `${window.roomSession.myParticipates === false ? '👀 Kijkt mee als' : '🎮 Speelt mee als'} ${window.roomSession.myAvatar} ${window.roomSession.myPlayerName}`;
    if (qrBox) qrBox.parentElement.style.display = 'inline-block';
    const link = roomJoinLink(window.liveRoom.code);
    if (link) drawRealQrToCanvas(null, link);
    else if (qrBox) qrBox.parentElement.style.display = 'none';
    if (joinBox) joinBox.style.display = 'none';
    if (joinPlayersBox) joinPlayersBox.style.display = 'none';
    document.getElementById('qr-join-url').textContent = `Kamer ${window.liveRoom.code}`;
    document.getElementById('qr-connection-status').textContent = window.roomSession.myParticipates === false
      ? '👀 Je bent gekoppeld als kijker.'
      : (document.getElementById('game-screen')?.classList.contains('active') ? '🎮 Je speelt mee in de kamer.' : '⏳ Je wacht op de spelleider.');
    if (leaveBtn) leaveBtn.style.display = 'block';
    if (modal) { modal.style.display = 'flex'; modal.classList.add('open'); }
    return;
  }
  if (roleBadge) roleBadge.textContent = `👑 ${window.roomSession.hostName || 'Spelleider'} · ${window.roomSession.hostParticipates ? 'speelt mee' : 'kijkt mee'}`;
  if (qrBox) qrBox.parentElement.style.display = 'inline-block';
  if (joinBox) joinBox.style.display = 'block';
  if (joinPlayersBox) joinPlayersBox.style.display = 'block';
  if (leaveBtn) leaveBtn.style.display = window.roomEngine.connected ? 'block' : 'none';
  const code = window.liveRoom.code || newRoomCode();
  window.liveRoom.code = code;
  window.roomSession.isHost = true;

  const joinUrl = roomJoinLink(code);

  const canvas = document.getElementById('dynamic-qr-canvas');
  const urlEl = document.getElementById('qr-join-url');
  const statusEl = document.getElementById('qr-connection-status');

  if (joinUrl) drawRealQrToCanvas(canvas, joinUrl);
  else if (qrBox) qrBox.parentElement.style.display = 'none';
  if (urlEl) urlEl.textContent = `Kamercode: ${code}`;
  if (statusEl) statusEl.textContent = window.roomEngine.connected ? `✅ Kamer ${code} is live!` : '⏳ Verbinding maken met de kamer...';

  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('open');
  }

  if (window.roomEngine.connected || window.roomEngine.connecting) return;
  window.roomEngine.connecting = true;
  window.roomEngine.connect(code, true)
    .then(() => {
      window.roomEngine.connecting = false;
      if (statusEl) statusEl.textContent = `✅ Kamer ${code} is live! Scan de QR-code of vul de code in.`;
      if (leaveBtn) leaveBtn.style.display = 'block';
      updateQrConnectedPlayersUI();
      window.updateRoomLeaveButtons();
    })
    .catch((err) => {
      window.roomEngine.connecting = false;
      if (statusEl) statusEl.textContent = `⚠️ ${firebaseErrorMessage(err)}`;
      window.liveRoom.code = null;
      window.liveRoom.connected = false;
      window.roomEngine.code = null;
      window.roomEngine.sessionRef = null;
      if (window.roomSession.localPlayersSnapshot) state.players = window.roomSession.localPlayersSnapshot.map(player => ({ ...player }));
      window.roomSession.localPlayersSnapshot = null;
      window.roomSession.hostName = null;
      window.roomSession.hostParticipates = true;
      if (hostSetup) hostSetup.style.display = 'block';
      if (qrBox) qrBox.parentElement.style.display = 'none';
      if (joinBox) joinBox.style.display = 'none';
      if (joinPlayersBox) joinPlayersBox.style.display = 'none';
      window.updateRoomLeaveButtons();
      if (leaveBtn) leaveBtn.style.display = 'none';
    });
};

window.leaveRoomFromDevice = async function(roomAlreadyClosed = false) {
  const wasHost = Boolean(window.roomSession.isHost);
  const guestNames = new Set(window.roomSession.joinedGuests.map(g => g.name.toLowerCase()));
  try {
    if (!roomAlreadyClosed && window.roomEngine.sessionRef) {
      if (wasHost) {
        const room = window.roomEngine;
        await room.authenticate();
        const endpoint = room.roomBaseRef + '.json?auth=' + encodeURIComponent(room.authToken);
        let response = await roomFetch(endpoint, {method:'DELETE', cache:'no-store'}, 10000);
        // Compatibiliteit met een nog niet bijgewerkte Firebase-regelset.
        if ([401,403].includes(response.status)) {
          response = await roomFetch(room.sessionRef, {method:'DELETE', cache:'no-store'}, 10000);
          if (response.ok) showToast('Sessie gesloten. Controleer de opruimregels van de database.');
        }
        if (!response.ok) throw new Error(`Firebase fout (${response.status}).`);
      } else {
        const collection = window.roomSession.myParticipates ? 'players' : 'spectators';
        await window.roomEngine.writeSessionChild(collection+'/'+encodeURIComponent(window.roomEngine.authUid), null);
      }
    }
  } catch (err) {
    showToast(`⚠️ Kamer verlaten lukte niet: ${firebaseErrorMessage(err)}`);
    return;
  }
  window.roomEngine.stopLiveStream();
  window.roomEngine.stageObserver?.disconnect();
  clearTimeout(window.roomEngine.stageUpdateTimer);
  if (window.roomEngine.pollTimer) clearInterval(window.roomEngine.pollTimer);
  if (window.roomEngine.stageSyncTimer) clearInterval(window.roomEngine.stageSyncTimer);
  window.roomEngine.stageSyncTimer = null;
  window.roomEngine.pollTimer = null;
  window.roomEngine.connected = false;
  window.roomEngine.publishedGameId=null;
  window.roomEngine.connecting = false;
  window.roomEngine.code = null;
  window.roomEngine.sessionRef = null;
  window.roomEngine.lastApply = '';
  window.roomEngine.lastApplyParts = [];
  window.liveRoom.code = null;
  window.liveRoom.connected = false;
  if (wasHost && window.roomSession.localPlayersSnapshot) {
    state.players = window.roomSession.localPlayersSnapshot.map(player => ({ ...player }));
  } else if (wasHost) {
    state.players = state.players.filter(p => !guestNames.has(p.name.toLowerCase()));
  } else if (window.roomSession.localPlayersSnapshot) {
    state.players = window.roomSession.localPlayersSnapshot;
  }
  window.roomSession.isHost = true;
  window.roomSession.hostName = null;
  window.roomSession.hostParticipates = true;
  window.roomSession.myPlayerName = null;
  window.roomSession.myParticipates = true;
  window.roomSession.pendingRoomCode = null;
  window.roomSession.joinedGuests = [];
  window.roomSession.joinedSpectators = [];
  window.roomSession.localPlayersSnapshot = null;
  window.roomSession.myKahootChoice = null;
  window.roomSession.myVote = null;
  document.getElementById('guest-waiting-banner')?.remove();
  const track = document.getElementById('carousel-track');
  const dots = document.getElementById('carousel-dots');
  if (track) track.style.display = '';
  if (dots) dots.style.display = '';
  const modeButton = document.getElementById('global-mode-toggle-btn');
  if (modeButton) modeButton.style.display = '';
  window.closeQrModal();
  const joinBox = document.getElementById('qr-join-box');
  const qrBox = document.getElementById('real-qr-box');
  const playersBox = document.getElementById('qr-connected-players-box');
  if (joinBox) joinBox.style.display = '';
  if (qrBox) qrBox.parentElement.style.display = 'inline-block';
  if (playersBox) playersBox.style.display = '';
  const leaveBtn = document.getElementById('leave-room-btn');
  if (leaveBtn) leaveBtn.style.display = 'none';
  const qrBtn = document.getElementById('qr-status-btn');
  if (qrBtn) qrBtn.textContent = '📱 QR Koppel';
  window.updateRoomLeaveButtons();
  if (!wasHost && typeof enterHub === 'function') enterHub();
  showToast(wasHost ? '🚪 Kamer gesloten.' : '🚪 Je hebt de kamer verlaten.');
};

window.closeQrModal = function() {
  const modal = document.getElementById('qr-modal');
  if (modal) {
    modal.classList.remove('open');
    modal.style.display = 'none';
  }
};

function updateQrConnectedPlayersUI() {
  const list=document.getElementById('qr-connected-players-list');if(!list)return;
  const entries=[
    ...window.roomSession.joinedGuests.map(p=>({...p,role:'🎮'})),
    ...window.roomSession.joinedSpectators.map(p=>({...p,role:'👀'}))
  ].filter(p=>p.uid && p.uid!==window.roomEngine.authUid);
  const signature=JSON.stringify([window.roomSession.isHost,entries]);
  if(list.dataset.members===signature)return;
  list.dataset.members=signature;list.replaceChildren();
  if(!entries.length){list.textContent='Nog geen extra telefoons gekoppeld.';return;}
  entries.forEach(p=>{
    const row=document.createElement('div');row.className='room-member-row';
    const name=document.createElement('span');name.textContent=p.role+' '+(p.avatar||'🦊')+' '+p.name;row.append(name);
    if(window.roomSession.isHost){
      const button=document.createElement('button');button.type='button';button.className='room-remove-btn';
      button.textContent='Verwijder';button.setAttribute('aria-label',p.name+' verwijderen');
      button.onclick=()=>window.removeRoomMember(p.uid,p.name,Boolean(p.role==='🎮'));row.append(button);
    }
    list.append(row);
  });
}

window.removeRoomMember=async function(uid,name,isPlayer) {
  const room=window.roomEngine;
  if(!room.connected||!window.roomSession.isHost||!uid||uid===room.authUid)return;
  const active=Boolean(room.publishedGameId || document.getElementById('game-screen')?.classList.contains('active'));
  if(!window.confirm(name+' uit de kamer verwijderen?'+(active&&isPlayer?' Het lopende spel wordt gestopt.':'')))return;
  try {
    if(active&&isPlayer){
      await room.prepareGameStart();
      state.currentGameId=null;window.quizHost=null;window.enterHub();
    }
    await room.write({['players/'+uid]:null,['spectators/'+uid]:null,['quizVotes/'+uid]:null,['removedMembers/'+uid]:Date.now()});
    window.roomSession.joinedGuests=window.roomSession.joinedGuests.filter(p=>p.uid!==uid);
    window.roomSession.joinedSpectators=window.roomSession.joinedSpectators.filter(p=>p.uid!==uid);
    state.players=state.players.filter(p=>p.uid!==uid);
    await room.publishPlayers();updateQrConnectedPlayersUI();showToast(name+' is uit de kamer verwijderd.');
  } catch(error){showToast('Verwijderen is mislukt. Probeer opnieuw.');}
};

window.openGuestJoinProfileModal = function(roomCode) {
  window.roomSession.pendingRoomCode = roomCode.toUpperCase();
  window.roomSession.myAvatar = window.roomSession.myAvatar || AVATARS[0];

  const roomLabel = document.getElementById('guest-join-room-label');
  if (roomLabel) roomLabel.textContent = window.roomSession.pendingRoomCode;

  const selLabel = document.getElementById('guest-join-selected-avatar');
  if (selLabel) selLabel.textContent = window.roomSession.myAvatar;

  const grid = document.getElementById('guest-join-avatar-grid');
  if (grid) {
    grid.innerHTML = AVATARS.map(av => {
      const active = window.roomSession.myAvatar === av;
      return `<button type="button" onclick="selectGuestJoinAvatar('${av}')" style="height:42px;border-radius:11px;border:1.5px solid ${active ? 'var(--neon-yellow)' : 'rgba(255,255,255,0.14)'};background:${active ? 'rgba(254,228,64,0.22)' : 'rgba(255,255,255,0.05)'};font-size:1.3rem;cursor:pointer;">${av}</button>`;
    }).join('');
  }

  closeQrModal();
  const modal = document.getElementById('guest-join-profile-modal');
  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('open');
  }
  window.syncGuestRoomRoleButton();
  const inp = document.getElementById('guest-join-name-input');
  if (inp) setTimeout(() => inp.focus(), 60);
};

window.selectGuestJoinAvatar = function(av) {
  window.roomSession.myAvatar = av;
  if (typeof playTone === 'function') playTone(640, 'sine', 0.06);
  openGuestJoinProfileModal(window.roomSession.pendingRoomCode);
};

window.syncGuestRoomRoleButton = function() {
  const participates = document.querySelector('input[name="guest-room-role"]:checked')?.value !== 'spectator';
  const button = document.getElementById('confirm-guest-join-btn');
  if (button && !button.disabled) button.textContent = participates ? 'Meedoen met spel 🚀' : 'Alleen meekijken 👀';
};

window.confirmGuestJoinProfile = async function() {
  const code = window.roomSession.pendingRoomCode;
  const nameInp = document.getElementById('guest-join-name-input');
  const name = (nameInp ? nameInp.value : '').trim();
  const avatar = window.roomSession.myAvatar;
  const participates = document.querySelector('input[name="guest-room-role"]:checked')?.value !== 'spectator';

  if (!code || !ROOM_CODE.test(code)) { showToast('⚠️ Ongeldige kamercode.'); return; }
  if (!validPlayerName(name)) { showToast('Kies een bijnaam van maximaal 16 tekens zonder speciale tekens.'); nameInp?.focus(); return; }
  if (!avatar) { showToast('⚠️ Kies eerst 1 icoon!'); return; }

  const btn = document.getElementById('confirm-guest-join-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Verbinden... ⏳'; }

  try {
    window.roomSession.localPlayersSnapshot = state.players.map(player => ({ ...player }));
    window.roomSession.myParticipates = participates;
    await window.roomEngine.connect(code, false);
    await window.roomEngine.join(name, avatar, participates);
    window.roomSession.myPlayerName = name;
    window.roomSession.myAvatar = avatar;

    const modal = document.getElementById('guest-join-profile-modal');
    if (modal) { modal.classList.remove('open'); modal.style.display = 'none'; }
    const gameAlreadyRunning = Boolean(document.getElementById('game-screen')?.classList.contains('active'));
    if (!gameAlreadyRunning && typeof enterHub === 'function') enterHub();
    applyGuestHubLock();
    window.updateRoomLeaveButtons();
    enforceMyTurnOnStage();
    showToast(participates
      ? `✅ Welkom ${avatar} ${name}! Je zit in kamer ${code}.`
      : `👀 Welkom ${avatar} ${name}! Je kijkt mee in kamer ${code}.`);
  } catch (err) {
    window.liveRoom.code = null;
    window.liveRoom.connected = false;
    window.roomSession.myParticipates = true;
    showToast(`⚠️ ${firebaseErrorMessage(err)}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = participates ? 'Meedoen met spel 🚀' : 'Alleen meekijken 👀'; }
  }
};

window.joinRoomByCode = function() {
  const code = (document.getElementById('join-room-code-input')?.value || '').trim().toUpperCase();
  if (!ROOM_CODE.test(code)) {
    showToast('Vul de code van je spelleider in.');
    return;
  }
  openGuestJoinProfileModal(code);
};

function applyGuestHubLock() {
  if (window.roomSession.isHost) return;
  const modeButton = document.getElementById('global-mode-toggle-btn');
  if (modeButton) modeButton.style.display = 'none';
  const track = document.getElementById('carousel-track');
  const dots = document.getElementById('carousel-dots');
  if (track) track.style.display = 'none';
  if (dots) dots.style.display = 'none';
  const hubWrapper = document.querySelector('#hub-screen .carousel-wrapper');
  if (hubWrapper && !document.getElementById('guest-waiting-banner')) {
    const banner = document.createElement('div');
    banner.id = 'guest-waiting-banner';
    banner.style.cssText = 'margin:auto;width:min(100%,440px);padding:26px 22px;text-align:center;background:linear-gradient(155deg,rgba(23,28,48,.98),rgba(12,14,25,.98));border:1.5px solid rgba(0,245,212,.55);border-radius:26px;box-shadow:0 18px 48px rgba(0,0,0,.55),0 0 28px rgba(0,245,212,.1);';
    const viewerOnly = window.roomSession.myParticipates === false;
    banner.innerHTML = `<div style="font-size:2.5rem;margin-bottom:10px;">${viewerOnly ? '👀' : '⏳'}</div><div style="font-family:'Fredoka',sans-serif;font-size:1.35rem;color:var(--neon-cyan);margin-bottom:8px;">${viewerOnly ? 'Je kijkt alleen mee' : 'Je zit in de wachtkamer'}</div><div style="font-size:.92rem;font-weight:800;margin-bottom:6px;">Welkom ${window.roomSession.myAvatar} ${window.roomSession.myPlayerName}</div><div style="font-size:.82rem;color:var(--text-muted);line-height:1.5;">${viewerOnly ? 'Je bent gekoppeld als kijker. Zodra de spelleider een spel start, zie je het spel op dit apparaat.' : 'Wacht tot de spelleider een spel kiest en start. Jij komt vanzelf in het spel.'}</div><div style="margin-top:16px;padding:9px 12px;border-radius:14px;background:rgba(254,228,64,.1);color:var(--neon-yellow);font-size:.76rem;font-weight:900;">👑 Alleen de spelleider kiest het spel</div>`;
    hubWrapper.append(banner);
  }
}

if (!window.__roomActionRelayInstalled) {
  window.__roomActionRelayInstalled = true;
  let roomPointerGesture = null;
  const canvasTarget = target => target?.closest?.('canvas,[data-room-canvas="true"]');
  const sendCanvasGesture = (event, phase) => {
    if (state.currentGameId === 'krokodil') return;
    if (!window.roomEngine?.connected || window.roomSession.isHost || !window.liveRoom.code || SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId) || PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId)) return;
    const stage = document.getElementById('game-stage');
    if (!stage || !stage.contains(event.target) || stage.dataset.turnLocked === 'true') { roomPointerGesture = null; return; }
    const canvas = canvasTarget(event.target);
    if (phase === 'down' && canvas) {
      roomPointerGesture = { canvas, points: [] };
      try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
    }
    if (!roomPointerGesture || !canvas) return;
    const rect = roomPointerGesture.canvas.getBoundingClientRect();
    roomPointerGesture.points.push({
      x: (event.clientX - rect.left) / Math.max(1, rect.width),
      y: (event.clientY - rect.top) / Math.max(1, rect.height)
    });
    if (phase !== 'up') return;
    const path = [];
    let node = roomPointerGesture.canvas;
    while (node && node !== stage) {
      const parent = node.parentElement;
      if (!parent) { roomPointerGesture = null; return; }
      path.unshift(roomStageChildIndex(parent, node));
      node = parent;
    }
    const points = roomPointerGesture.points;
    roomPointerGesture = null;
    if (node !== stage || !path.length) return;
    event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
    window.roomEngine.submitAction({ path, type: 'gesture', points }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
  };
  document.addEventListener('pointerdown', event => { sendCanvasGesture(event, 'down'); }, true);
  document.addEventListener('pointermove', event => { if (roomPointerGesture) sendCanvasGesture(event, 'move'); }, true);
  document.addEventListener('pointerup', event => { if (roomPointerGesture) sendCanvasGesture(event, 'up'); }, true);
  document.addEventListener('click', event => {
    if (!window.roomEngine?.connected || window.roomSession.isHost || !window.liveRoom.code || PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId)) return;
    if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) return;
    const stage = document.getElementById('game-stage');
    if (!stage || !stage.contains(event.target) || stage.dataset.turnLocked === 'true') return;
    if (state.currentGameId === 'krokodil' && event.target.closest('canvas')) return;
    if (state.currentGameId === 'wieBenIk' && event.target.closest('[data-who-reveal]')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.toggleOwnWhoCard?.(); return;
    }
    if (state.currentGameId === 'weerwolven' && event.target.closest('[data-wolf-reveal]')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.toggleRoomWolfRole?.(); return;
    }
    const wolfAction = event.target.closest('[data-wolf-action]');
    if (state.currentGameId === 'weerwolven' && wolfAction) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      if (currentPlayer()?.uid === window.roomEngine.authUid && window.roomSession.myParticipates !== false)
        window.roomEngine.submitAction({type:'wolf',action:wolfAction.dataset.wolfAction,target:Number(wolfAction.dataset.wolfTarget)}).catch(()=>showToast('Actie doorsturen mislukt.'));
      return;
    }
    const fishTooth = event.target.closest('[data-fish-tooth]');
    if (state.currentGameId === 'krokodil' && fishTooth) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'fish', index: Number(fishTooth.dataset.fishTooth) })
        .catch(() => showToast('Zet doorsturen is niet gelukt. Probeer opnieuw.'));
      return;
    }
    const pestenSuit = event.target.closest('[data-pesten-suit]');
    if (state.currentGameId === 'pesten' && pestenSuit) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'pestenSuit', suit: pestenSuit.dataset.pestenSuit }).catch(() => showToast('Kaartsoort kiezen mislukt.')); return;
    }
    const pestenDraw = event.target.closest('[data-pesten-draw]');
    if (state.currentGameId === 'pesten' && pestenDraw) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'pesten', action: 'draw' }).catch(() => showToast('⚠️ Kaart pakken is niet gelukt.'));
      return;
    }
    const pestenCard = event.target.closest('[data-pesten-card]');
    if (state.currentGameId === 'pesten' && pestenCard) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'pesten', action: 'play', index: Number(pestenCard.dataset.pestenCard) }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
      return;
    }
    const rummikubTile = event.target.closest('[data-tafelruzie-id]');
    if (state.currentGameId === 'rumikub' && rummikubTile) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      const selected=window._tafelSelectedIds||(window._tafelSelectedIds=new Set());
      const id=rummikubTile.dataset.tafelruzieId;
      if(selected.has(id))selected.delete(id);else selected.add(id);
      rummikubTile.classList.toggle('selected',selected.has(id));
      const selectedCount = selected.size;
      const playButton = stage.querySelector('[data-tafelruzie-play]');
      if (playButton) playButton.disabled = selectedCount < 3;
      return;
    }
    if (state.currentGameId === 'rumikub' && event.target.closest('[data-tafelruzie-clear]')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window._tafelSelectedIds=new Set();
      stage.querySelectorAll('[data-tafelruzie-id].selected').forEach(b=>b.classList.remove('selected'));
      const play=stage.querySelector('[data-tafelruzie-play]');if(play)play.disabled=true;return;
    }
    if (state.currentGameId === 'rumikub' && event.target.closest('[data-tafelruzie-draw]')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({type:'tafelruzie',action:'draw'}).catch(()=>showToast('Tegel pakken is niet gelukt.'));return;
    }
    const rummikubPlay = event.target.closest('[data-tafelruzie-play]');
    if (state.currentGameId === 'rumikub' && rummikubPlay) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      const tileIds = [...stage.querySelectorAll('[data-tafelruzie-id].selected')].map(tile => tile.dataset.tafelruzieId);
      window.roomEngine.submitAction({ type: 'tafelruzie', action: 'play', tileIds }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
      return;
    }
    if (state.currentGameId === 'wieBenIk' && event.target.closest('[data-who-award]')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      if (currentPlayer()?.uid === window.roomEngine.authUid && window.roomSession.myParticipates !== false)
        window.roomEngine.submitAction({ type: 'whoAward' }).catch(() => showToast('Actie doorsturen mislukt.'));
      return;
    }
    if (state.currentGameId === 'wieBenIk' && event.target.closest('[data-who-next]')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      if (currentPlayer()?.uid === window.roomEngine.authUid && window.roomSession.myParticipates !== false)
        window.roomEngine.submitAction({ type: 'whoNext' }).catch(() => showToast('Volgende kaart ophalen mislukt.'));
      return;
    }
    if (state.currentGameId === 'wieBenIk' && currentPlayer()?.uid !== window.roomEngine.authUid) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); return;
    }
    const control = event.target.closest('button,[data-room-click],[onclick],a,[role="button"]') || event.target;
    const path = [];
    let node = control;
    while (node && node !== stage) {
      const parent = node.parentElement;
      if (!parent) return;
      path.unshift(roomStageChildIndex(parent, node));
      node = parent;
    }
    if (node !== stage || !path.length) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    window.roomEngine.submitAction({ path }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
  }, true);
}

function enforceMyTurnOnStage() {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const oldBanner = document.getElementById('my-turn-lock-banner');
  if (oldBanner) oldBanner.remove();
  stage.dataset.turnLocked = 'false';
  stage.style.pointerEvents = '';

  if (!window.liveRoom.code) return;
  if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId) || window.UPGRADED_GAME_IDS?.includes(state.currentGameId)) return;

  const activeP = typeof currentPlayer === 'function' ? currentPlayer() : null;
  const isHost = Boolean(window.roomSession.isHost);
  const playerName = isHost ? window.roomSession.hostName : window.roomSession.myPlayerName;
  const mayParticipate = isHost ? Boolean(window.roomSession.hostParticipates) : window.roomSession.myParticipates !== false;
  const activeMatchesDevice = activeP?.uid
    ? activeP.uid === window.roomEngine?.authUid
    : Boolean(activeP && playerName && activeP.name.toLowerCase() === playerName.toLowerCase());
  const gokPhase = GOKSPELLEN[state.currentGameId] && stage.querySelector('[data-gok-phase]')?.dataset.gokPhase;
  if (['reveal', 'done'].includes(gokPhase)) {
    stage.dataset.turnLocked = String(!isHost);
    if (!isHost && gokPhase !== 'reveal') {
      const banner = document.createElement('div');
      banner.id = 'my-turn-lock-banner';
      banner.className = 'turn-lock-banner';
      banner.textContent = 'De spelleider kiest de volgende ronde.';
      stage.prepend(banner);
    }
    return;
  }
  if (state.currentGameId === 'weerwolven') {
    stage.style.pointerEvents='';
    const wolfStage=stage.querySelector('[data-room-wolf-panel]');
    const phase=wolfStage?.dataset.wolfPhase;
    stage.querySelectorAll('[data-wolf-action]').forEach(button=>{button.disabled=!mayParticipate||!activeMatchesDevice;});
    const banner=document.createElement('div');banner.id='my-turn-lock-banner';banner.className='turn-lock-banner';
    banner.textContent=phase==='deal'?'🔒 Open je eigen rol':phase==='done'?'🐺 Spel afgelopen':
      activeMatchesDevice&&mayParticipate?'⚡ Jij bent aan de beurt': '⏳ Wacht op de speler aan de beurt';
    stage.prepend(banner);return;
  }
  if (state.currentGameId === 'wieBenIk') {
    stage.style.pointerEvents = '';
    stage.querySelectorAll('[data-who-next], [data-who-award]').forEach(button => { button.disabled = !mayParticipate || !activeMatchesDevice; });
    const banner = document.createElement('div');
    banner.id = 'my-turn-lock-banner'; banner.className = 'turn-lock-banner';
    banner.textContent = '🙈 Open je eigen kaart op dit apparaat';
    stage.prepend(banner); return;
  }
  const controller = false;
  const isMyTurn = isHost && controller ? true : !(controller && !isHost) && mayParticipate && activeMatchesDevice;
  const isLocked = !isMyTurn;
  stage.dataset.turnLocked = String(isLocked);
  stage.style.pointerEvents = (isLocked || stage.dataset.actionPending === 'true') ? 'none' : '';

  const banner = document.createElement('div');
  banner.id = 'my-turn-lock-banner';
  banner.className = 'turn-lock-banner';
  if (isHost && controller) {
    banner.innerHTML = '🎮 <strong>Jij bedient het bord</strong>';
  } else if (controller && !isHost) {
    banner.innerHTML = '👀 <strong>De spelleider bedient het bord</strong>';
  } else if (!mayParticipate) {
    banner.innerHTML = '👀 <strong>Je kijkt alleen mee</strong>';
  } else if (isMyTurn) {
    banner.innerHTML = '⚡ <strong>Jij bent aan de beurt!</strong>';
    banner.style.borderColor = 'var(--neon-green)';
    banner.style.color = 'var(--neon-green)';
  } else {
    banner.innerHTML = `⏳ <strong>${activeP ? activeP.avatar + ' ' + activeP.name : 'Een speler'}</strong> is aan de beurt`;
  }
  stage.prepend(banner);
}

function uniqueRoomPrompts(list) {
  const seen = new Set();
  return list.filter(item => { const key = questionIdentity(item); if (!key || seen.has(key)) return false; seen.add(key); return true; });
}
function renderStemRonde() {
  const stage = document.getElementById('game-stage');
  const prompts = uniqueRoomPrompts(STEM_PROMPTS);
  const prompt = prompts[window.roomSession.stemIdx];
  if (prompt === undefined) return endQuestionGame();
  const isPhone = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  const candidates = state.players || [];

  if (isPhone) {
    stage.innerHTML = `
      <div class="turn-pill">
        <span>${window.roomSession.myAvatar}</span>
        <span>Jij: <strong style="color:var(--neon-yellow);">${window.roomSession.myPlayerName}</strong></span>
      </div>
      <div class="prompt-card" style="padding:14px;">
        <div class="prompt-category">STEM OP JOUW TELEFOON</div>
        <div class="prompt-text" style="font-size:1.15rem;margin-bottom:12px;">${prompt}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;">
          ${candidates.map(c => {
            const picked = window.roomSession.myVote === c.name;
            return `<button type="button" class="sub-btn" style="border-color:${picked ? '#00f5d4' : 'rgba(255,255,255,0.2)'};" onclick="sendRoomVote('${c.name.replace(/'/g, "\\'")}')">${c.avatar} ${c.name} ${picked ? '✓' : ''}</button>`;
          }).join('')}
        </div>
      </div>
    `;
    return;
  }

  const tally = {};
  Object.values(window.roomSession.votes || {}).forEach(target => { tally[target] = (tally[target] || 0) + 1; });
  stage.innerHTML = `
    <div class="turn-pill"><span>🗳️</span><span>Live Stemronde • <strong>${Object.keys(window.roomSession.votes || {}).length}</strong> stemmen</span></div>
    <div class="prompt-card" style="padding:14px;">
      <div class="prompt-text" style="font-size:1.22rem;margin-bottom:12px;">${prompt}</div>
      <div style="display:flex;flex-direction:column;gap:7px;width:100%;">
        ${candidates.map(c => `<div style="display:flex;justify-content:space-between;background:rgba(255,255,255,0.06);border-radius:12px;padding:8px 12px;font-weight:800;">
          <span>${c.avatar} ${c.name}</span><span style="color:#00f5d4;">${tally[c.name] || 0} stem(men)</span>
        </div>`).join('')}
      </div>
    </div>
    <button type="button" class="primary-btn cyan" onclick="nextStemRound()">Volgende Stelling →</button>
  `;
}

function renderWieVanDeTwee() {
  const stage = document.getElementById('game-stage');
  const prompts = uniqueRoomPrompts(WIE_TWEE_PROMPTS);
  const prompt = prompts[window.roomSession.stemIdx];
  if (prompt === undefined || !state.players.length) return endQuestionGame();
  const a = state.players[window.roomSession.stemIdx % state.players.length];
  const b = state.players[(window.roomSession.stemIdx + 1) % state.players.length];
  const isPhone = Boolean(window.liveRoom.code && !window.roomSession.isHost);

  if (isPhone) {
    stage.innerHTML = `
      <div class="kahoot-pad-grid">
        <button type="button" class="kahoot-pad-btn" style="background:#0284c7;" onclick="sendRoomVote('${a.name.replace(/'/g, "\\'")}')">
          <span style="font-size:2.4rem;">${a.avatar}</span><span>${a.name}</span>
        </button>
        <button type="button" class="kahoot-pad-btn" style="background:#db2777;" onclick="sendRoomVote('${b.name.replace(/'/g, "\\'")}')">
          <span style="font-size:2.4rem;">${b.avatar}</span><span>${b.name}</span>
        </button>
      </div>
    `;
    return;
  }

  let countA = 0, countB = 0;
  Object.values(window.roomSession.votes || {}).forEach(v => { if (v === a.name) countA++; if (v === b.name) countB++; });
  stage.innerHTML = `
    <div class="prompt-card" style="padding:14px;">
      <div class="prompt-text" style="font-size:1.2rem;margin-bottom:14px;">${prompt}</div>
      <div class="btn-row">
        <div style="background:rgba(2,132,199,0.22);border:2px solid #38bdf8;border-radius:16px;padding:12px;">
          <div style="font-size:2rem;">${a.avatar}</div><div>${a.name}</div><div style="font-size:1.3rem;font-weight:900;color:#38bdf8;">${countA}</div>
        </div>
        <div style="background:rgba(219,39,119,0.22);border:2px solid #ff2a85;border-radius:16px;padding:12px;">
          <div style="font-size:2rem;">${b.avatar}</div><div>${b.name}</div><div style="font-size:1.3rem;font-weight:900;color:#ff85b8;">${countB}</div>
        </div>
      </div>
    </div>
    <button type="button" class="primary-btn cyan" onclick="nextStemRound()">Volgend Duo →</button>
  `;
}

window.sendRoomVote = function(choice) {
  window.roomSession.myVote = choice;
  if (typeof playTone === 'function') playTone(680, 'triangle', 0.09);
  if (state.currentGameId === 'stemRonde') renderStemRonde();
  if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
  window.roomEngine.writeSessionChild(`votes/${encodeURIComponent(window.roomEngine.authUid)}`, choice).catch(() => { window.roomSession.myVote = null; });
};

window.nextStemRound = function() {
  window.roomSession.stemIdx += 1;
  window.roomSession.votes = {};
  window.roomSession.myVote = null;
  if (state.currentGameId === 'stemRonde') renderStemRonde();
  if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
  window.roomEngine.publishGame();
};

function initSnelleVinger() {
  window.roomSession.buzzWinner = null;
  window.roomSession.buzzGo = false;
  renderSnelleVinger();
  if (window.roomSession.isHost && window.liveRoom.code) {
    window.roomEngine.write({ buzzGo: false, buzzWinner: null });
    window.roomEngine.buzzStartTimer = setTimeout(() => {
      if (state.currentGameId === 'snelleVinger') {
        window.roomSession.buzzGo = true;
        if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
        renderSnelleVinger();
        window.roomEngine.write({ buzzGo: true });
      }
    }, 1500 + Math.floor(Math.random() * 2000));
  }
}

function renderSnelleVinger() {
  const stage = document.getElementById('game-stage');
  const isPhone = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  if (isPhone) {
    stage.innerHTML = `
      <button type="button" class="kahoot-pad-btn" style="width:100%;flex:1;background:${window.roomSession.buzzWinner ? '#334155' : (window.roomSession.buzzGo ? '#00e676' : '#e11d48')};color:${window.roomSession.buzzGo && !window.roomSession.buzzWinner ? '#09090f' : '#fff'};" onclick="pressPhoneBuzzer()">
        <span style="font-size:3rem;">${window.roomSession.buzzWinner ? '🏁' : (window.roomSession.buzzGo ? '⚡' : '⏳')}</span>
        <span>${window.roomSession.buzzWinner ? `Gewonnen door ${window.roomSession.buzzWinner}!` : (window.roomSession.buzzGo ? 'DRUK NU!' : 'WACHT OP GO...')}</span>
      </button>
    `;
    return;
  }
  stage.innerHTML = `
    <div class="prompt-card">
      <div class="prompt-text">${window.roomSession.buzzWinner ? `🏆 ${window.roomSession.buzzWinner} was als eerste!` : (window.roomSession.buzzGo ? '🟢 DRUK NU OP JE TELEFOON!' : '🔴 Nog even wachten...')}</div>
    </div>
    <button type="button" class="primary-btn cyan" onclick="initSnelleVinger()">Nieuwe Ronde ⚡</button>
  `;
}

window.pressPhoneBuzzer = function() {
  if (!window.roomSession.buzzGo || window.roomSession.buzzWinner) return;
  const me = window.roomSession.myPlayerName || 'Speler';
  window.roomSession.buzzWinner = me;
  if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
  renderSnelleVinger();
  window.roomEngine.writeSessionChild(`buzzWinner`, window.roomEngine.authUid).catch(() => {});
};

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !window.roomEngine?.connected) return;
  window.roomEngine.lastApplyParts = [];
  window.roomEngine.authenticate().then(() => { window.roomEngine.startLiveStream(); return window.roomEngine.poll(); }).catch(() => {});
});

window.addEventListener('pageshow', () => {
  if (!window.roomEngine?.connected) return;
  window.roomEngine.lastApplyParts = [];
  window.roomEngine.authenticate().then(() => window.roomEngine.poll()).catch(() => {});
});
window.addEventListener('online', () => {
  if (window.roomEngine?.connected) window.roomEngine.poll();
});
window.addEventListener('DOMContentLoaded', () => {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const code = (params.get('r') || '').trim().toUpperCase();
    if (ROOM_CODE.test(code)) {
      window.roomSession.isHost = false;
      openGuestJoinProfileModal(code);
    }
  } catch (e) {}
});
