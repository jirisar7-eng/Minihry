/* Samovy minihry 0.13.0 — PIN: hash, sůl, platnost záznamu (modul, skládá scripts/build.js). */
function sha256Fallback(ascii){
  function rr(v,a){ return (v>>>a)|(v<<(32-a)); }
  var maxWord=Math.pow(2,32), result="";
  var words=[], asciiBitLength=ascii.length*8;
  var hash=sha256Fallback.h=sha256Fallback.h||[];
  var k=sha256Fallback.k=sha256Fallback.k||[];
  var primeCounter=k.length, isComposite={};
  for(var candidate=2; primeCounter<64; candidate++){
    if(!isComposite[candidate]){
      for(var i=0;i<313;i+=candidate){ isComposite[i]=candidate; }
      hash[primeCounter]=(Math.pow(candidate,.5)*maxWord)|0;
      k[primeCounter++]=(Math.pow(candidate,1/3)*maxWord)|0;
    }
  }
  ascii+="\x80";
  while(ascii.length%64-56) ascii+="\x00";
  for(var i=0;i<ascii.length;i++){
    var j=ascii.charCodeAt(i);
    if(j>>8) return "";
    words[i>>2]|=j<<((3-i)%4)*8;
  }
  words[words.length]=(asciiBitLength/maxWord)|0;
  words[words.length]=asciiBitLength;
  for(var j=0;j<words.length;){
    var w=words.slice(j,j+=16), oldHash=hash;
    hash=hash.slice(0,8);
    for(var i=0;i<64;i++){
      var w15=w[i-15], w2=w[i-2];
      var a=hash[0], e=hash[4];
      var temp1=hash[7]
        +(rr(e,6)^rr(e,11)^rr(e,25))
        +((e&hash[5])^((~e)&hash[6]))
        +k[i]
        +(w[i]=(i<16)?w[i]:(
            w[i-16]
            +(rr(w15,7)^rr(w15,18)^(w15>>>3))
            +w[i-7]
            +(rr(w2,17)^rr(w2,19)^(w2>>>10))
          )|0);
      var temp2=(rr(a,2)^rr(a,13)^rr(a,22))
        +((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(temp1+temp2)|0].concat(hash);
      hash[4]=(hash[4]+temp1)|0;
    }
    for(var i=0;i<8;i++){ hash[i]=(hash[i]+oldHash[i])|0; }
  }
  for(var i=0;i<8;i++){
    for(var j=3;j+1;j--){
      var b=(hash[i]>>(j*8))&255;
      result+=((b<16)?"0":"")+b.toString(16);
    }
  }
  return result;
}
/* Starý záznam (do 0.11.2): jeden SHA-256(sůl+":"+PIN).
   Nový záznam (0.13.0, v:2): PBKDF2-HMAC-SHA256, 100 000 iterací,
   sůl 16 B. Starý záznam se po prvním správném zadání PINu sám
   přepíše na nový (migrace v pin-ui.js); špatný PIN nic nemění.
   Bez crypto.subtle (např. otevření ze souboru) počítá PBKDF2
   vlastní implementace níže — výsledek je bajt po bajtu stejný
   jako WebCrypto (ověřeno testovacími vektory), jen pomalejší. */
var PIN_PBKDF2_ITER = 100000;
function bytesToHex(bytes){
  return Array.from(bytes).map(function(b){
    return ("0"+b.toString(16)).slice(-2);
  }).join("");
}
function hexToBytes(hex){
  var out=new Uint8Array(hex.length/2);
  for(var i=0;i<out.length;i++)
    out[i]=parseInt(hex.substr(i*2,2),16);
  return out;
}
function hashPin(pin,salt){
  var text=salt+":"+pin;
  if(window.crypto && crypto.subtle && crypto.subtle.digest){
    return crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))
      .then(function(buf){ return bytesToHex(new Uint8Array(buf)); })
      .catch(function(){ return sha256Fallback(text); });
  }
  return Promise.resolve(sha256Fallback(text));
}
var SHA256_K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,
0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,
0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,
0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,
0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,
0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,
0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,
0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,
0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,
0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,
0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256Bytes(bytes){
  var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
         0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var len=bytes.length,total=((len+9+63)>>6)<<6;
  var msg=new Uint8Array(total);
  msg.set(bytes); msg[len]=0x80;
  var bitLen=len*8;
  msg[total-1]=bitLen&255; msg[total-2]=(bitLen>>>8)&255;
  msg[total-3]=(bitLen>>>16)&255; msg[total-4]=(bitLen>>>24)&255;
  var w=new Int32Array(64),i,off;
  for(off=0;off<total;off+=64){
    for(i=0;i<16;i++)
      w[i]=(msg[off+i*4]<<24)|(msg[off+i*4+1]<<16)|
           (msg[off+i*4+2]<<8)|msg[off+i*4+3];
    for(i=16;i<64;i++){
      var x=w[i-15],y=w[i-2];
      var s0=((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3);
      var s1=((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10);
      w[i]=(w[i-16]+s0+w[i-7]+s1)|0;
    }
    var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(i=0;i<64;i++){
      var S1=((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7));
      var ch=(e&f)^(~e&g);
      var t1=(h+S1+ch+SHA256_K[i]+w[i])|0;
      var S0=((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10));
      var maj=(a&b)^(a&c)^(b&c);
      var t2=(S0+maj)|0;
      h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
    }
    H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c)|0;H[3]=(H[3]+d)|0;
    H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
  }
  var out=new Uint8Array(32);
  for(i=0;i<8;i++){
    out[i*4]=(H[i]>>>24)&255; out[i*4+1]=(H[i]>>>16)&255;
    out[i*4+2]=(H[i]>>>8)&255; out[i*4+3]=H[i]&255;
  }
  return out;
}
function hmacSha256(key,msg){
  var k=key.length>64?sha256Bytes(key):key;
  var inner=new Uint8Array(64+msg.length);
  var outer=new Uint8Array(64+32);
  for(var i=0;i<64;i++){
    var kb=i<k.length?k[i]:0;
    inner[i]=kb^0x36; outer[i]=kb^0x5c;
  }
  inner.set(msg,64);
  outer.set(sha256Bytes(inner),64);
  return sha256Bytes(outer);
}
function pbkdf2Fallback(pin,saltHex,iter){
  var pw=new Uint8Array(pin.length),i;
  for(i=0;i<pin.length;i++) pw[i]=pin.charCodeAt(i)&255;
  var salt=hexToBytes(saltHex);
  var first=new Uint8Array(salt.length+4);
  first.set(salt); first[salt.length+3]=1; /* blok 1, dkLen 32 */
  var u=hmacSha256(pw,first),out=new Uint8Array(u);
  for(var n=1;n<iter;n++){
    u=hmacSha256(pw,u);
    for(i=0;i<32;i++) out[i]^=u[i];
  }
  return bytesToHex(out);
}
function hashPinPbkdf2(pin,salt,iter){
  if(window.crypto && crypto.subtle && crypto.subtle.importKey &&
     crypto.subtle.deriveBits){
    return crypto.subtle.importKey("raw",
        new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"])
      .then(function(key){
        return crypto.subtle.deriveBits(
          {name:"PBKDF2",salt:hexToBytes(salt),
           iterations:iter,hash:"SHA-256"},key,256);
      })
      .then(function(buf){ return bytesToHex(new Uint8Array(buf)); })
      .catch(function(){ return pbkdf2Fallback(pin,salt,iter); });
  }
  return Promise.resolve(pbkdf2Fallback(pin,salt,iter));
}
/* Ověření PINu podle verze záznamu; vrací Promise<boolean>. */
function verifyPin(pin,rec){
  if(rec && rec.v===2)
    return hashPinPbkdf2(pin,rec.salt,rec.iter)
      .then(function(hash){ return hash===rec.hash; });
  return hashPin(pin,rec.salt)
    .then(function(hash){ return hash===rec.hash; });
}
function newSalt(){
  var bytes=new Uint8Array(16);
  if(window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for(var i=0;i<16;i++) bytes[i]=Math.floor(Math.random()*256);
  return Array.from(bytes).map(function(b){ return ("0"+b.toString(16)).slice(-2); }).join("");
}
function pinRecordValid(rec){
  if(!isPlainObject(rec)) return false;
  if(typeof rec.salt!=="string"||!/^[0-9a-f]{32}$/i.test(rec.salt))
    return false;
  if(typeof rec.hash!=="string"||!/^[0-9a-f]{64}$/i.test(rec.hash))
    return false;
  /* Starý záznam bez verze, nebo nový v2 s rozumným počtem iterací.
     Cokoli jiného je poškozený záznam (ne „žádný PIN“). */
  if(rec.v===undefined&&rec.algo===undefined&&rec.iter===undefined)
    return true;
  return rec.v===2&&rec.algo==="pbkdf2-sha256"&&
    typeof rec.iter==="number"&&Math.floor(rec.iter)===rec.iter&&
    rec.iter>=10000&&rec.iter<=1000000;
}
function storedPinRaw(){
  try{ return localStorage.getItem("samovy-minihry-pin"); }
  catch(e){ return null; }
}
function storedPin(){
  var rec=storeGet("samovy-minihry-pin",null);
  return pinRecordValid(rec)?rec:null;
}
/* Rodičovská relace: příznak jen v paměti, nastavený po správném
   PINu / nastavení / změně. Maže se odchodem Domů, po 10 minutách
   bez rodičovské akce a když se PIN záznam v úložišti změní nebo
   zmizí (jiná záložka). Každý citlivý handler ho znovu ověří,
   takže skrytá tlačítka bez PINu nic neudělají (A2-P18/P19). */
