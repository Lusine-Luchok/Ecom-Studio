(()=>{"use strict";
const $=id=>document.getElementById(id), token=location.hash.slice(1), en=new URLSearchParams(location.search).get("lang")==="en";
const tr=(hy,enText)=>en?enText:hy;
document.documentElement.lang=en?"en":"hy";
document.querySelectorAll("[data-hy][data-en]").forEach(el=>el.textContent=el.dataset[en?"en":"hy"]);
const courseLabels={group:["Խմբային դասընթաց","Group course"],individual:["Անհատական դասընթաց","Individual course"],workshop:["Workshop","Workshop"]};
let card;
function fail(msg){$("gift-loading").textContent=msg;$("gift-open").hidden=true;}
const set=(id,v)=>$(id).textContent=v;
async function init(){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)){fail(tr("Նվեր քարտի հղումը սխալ է։","Invalid gift link."));return;}
 try{
 const url="https://oalibmyeuxxzvzajuhcu.supabase.co/rest/v1/academy_gift_cards?select=recipient,sender,greeting,course,gift_code,valid_until,status,is_test";
 const response=await fetch(url,{headers:{apikey:"sb_publishable_Rdm-VIo-NEcWMJCa4sh4YA_nJcANiBL","x-client-info":"ecom-gift/"+token.toLowerCase()},cache:"no-store",referrerPolicy:"no-referrer"});
 if(!response.ok)throw Error("Unavailable");
 const result=await response.json();if(result.length!==1){fail(tr("Նվեր քարտը չի գտնվել։ Կապվեք ECOM STUDIO-ի հետ։","Gift card not found. Contact ECOM STUDIO."));return;}
 card=result[0];$("gift-loading").hidden=true;$("gift-open").hidden=false;
 }catch(e){fail(tr("Չհաջողվեց բեռնել նվերը։ Խնդրում ենք թարմացնել էջը։","Could not load the gift. Please reload."));}
}
$("gift-open").onclick=()=>{
 if(!card)return;$("gift-open").disabled=true;$("gift-envelope").classList.add("open");
 const delay=matchMedia("(prefers-reduced-motion: reduce)").matches?0:700;
 setTimeout(()=>{
 $("gift-intro").hidden=true;$("gift-received").hidden=false;
 set("gift-congrats",tr("Շնորհավորում ենք, ","Congratulations, ")+card.recipient+"!");
 set("gift-to",card.recipient);set("gift-from",card.sender);set("gift-course",tr(...courseLabels[card.course]));
 set("gift-code",card.gift_code);set("gift-expiry",card.valid_until||tr("Չի սահմանվել","Not specified"));set("gift-message",card.greeting);
 $("gift-message").hidden=!card.greeting;$("gift-test").hidden=!card.is_test;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Yerevan",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const ymd=["year","month","day"].map(k=>today.find(p=>p.type===k).value).join("-");
 const expired=card.valid_until&&card.valid_until<ymd;
 const active=card.status==="active"&&!expired&&!card.is_test;
 set("gift-state",card.is_test?tr("Փորձնական քարտ է, չի օգտագործվում գրանցման համար։","Test card, not valid for registration."):card.status==="redeemed"?tr("Քարտն արդեն օգտագործվել է։","Already redeemed."):card.status==="cancelled"?tr("Քարտը չեղարկվել է։","Cancelled."):expired?tr("Քարտի ժամկետն ավարտվել է։","Expired."):tr("Քարտն ակտիվ է։ Գրանցման համար ուղարկեք մեզ ձեր նվեր կոդը։","Active. Send us your gift code to register."));
 $("gift-activate").hidden=!active;$("gift-demo").hidden=!card.is_test;$("gift-received").focus();
 },delay);
};
$("gift-copy").onclick=async()=>{try{await navigator.clipboard.writeText(card.gift_code);set("gift-copy",tr("Պատճենված է","Copied"));}catch{set("gift-copy",tr("Ընտրեք և պատճենեք կոդը","Select and copy the code"));}};
$("gift-demo").onclick=()=>set("gift-demo-result",tr("Փորձարկումը հաջողվեց։ Իրական քարտի դեպքում այստեղից կանցնեք մեր Instagram Direct՝ գրանցումը հաստատելու համար։","Test successful. A real card opens Instagram Direct to confirm registration."));
init();
})();
