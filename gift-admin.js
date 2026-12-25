(()=>{"use strict";
const tr=(hy,en)=>document.documentElement.lang==="en"?en:hy;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const course={group:["Խմբային դասընթաց","Group course"],individual:["Անհատական դասընթաց","Individual course"],workshop:["Workshop","Workshop"]};
const state={active:["Ակտիվ","Active"],redeemed:["Օգտագործված","Redeemed"],cancelled:["Չեղարկված","Cancelled"]};
window.mountGiftAdmin=async function(db,host){
 document.getElementById("gift-admin-panel")?.remove();
 const panel=el("details",null,"gift-admin");panel.id="gift-admin-panel";
 const summary=el("summary",tr("Նվեր քարտեր · Gift Cards","Gift Cards"));panel.append(summary);host.prepend(panel);
 const form=el("form",null,"gift-form");form.innerHTML=`
 <label><span data-hy="Ստացողի անուն" data-en="Recipient name">${tr("Ստացողի անուն","Recipient name")}</span><input name="recipient" required maxlength="120"></label>
 <label><span data-hy="Նվիրողի անուն" data-en="Sender name">${tr("Նվիրողի անուն","Sender name")}</span><input name="sender" required maxlength="120"></label>
 <label><span data-hy="Դասընթաց" data-en="Course">${tr("Դասընթաց","Course")}</span><select name="course"><option value="group">${tr(...course.group)}</option><option value="individual">${tr(...course.individual)}</option><option value="workshop">Workshop</option></select></label>
 <label><span data-hy="Արժեք (AMD)" data-en="Amount (AMD)">${tr("Արժեք (AMD)","Amount (AMD)")}</span><input type="number" name="amount" required min="0" max="2147483647" step="1"></label>
 <label class="full"><span data-hy="Վավեր է մինչև (ըստ ցանկության)" data-en="Valid until (optional)">${tr("Վավեր է մինչև (ըստ ցանկության)","Valid until (optional)")}</span><input type="date" name="expiry"></label>
 <label class="full"><span data-hy="Շնորհավորանք" data-en="Gift message">${tr("Շնորհավորանք","Gift message")}</span><textarea name="greeting" maxlength="1000" rows="3"></textarea></label>
 <label class="gift-check full"><input type="checkbox" name="test"> <span data-hy="Փորձնական քարտ (վավեր չէ գրանցման համար)" data-en="Test card (not valid for registration)">${tr("Փորձնական քարտ (վավեր չէ գրանցման համար)","Test card (not valid for registration)")}</span></label>
 <button type="submit" class="academy-primary full">${tr("Ստեղծել նվեր քարտ","Create gift card")}</button>`;
 panel.append(form);const msg=el("p");msg.setAttribute("role","status");panel.append(msg);
 const list=el("div",null,"gift-list");panel.append(list);let busy=false;
 const linkFor=r=>{const u=new URL("gift.html",location.href);if(document.documentElement.lang==="en")u.searchParams.set("lang","en");u.hash=r.token;return u.href;};
 async function load(){
 const {data,error}=await db.from("academy_gift_cards").select("id,token,gift_code,recipient,sender,course,amount_amd,valid_until,status,is_test,created_at").order("created_at",{ascending:false});
 if(!panel.isConnected)return;
 if(error){msg.textContent=tr("Չհաջողվեց բեռնել նվեր քարտերը։","Unable to load gift cards.");return;}
 list.replaceChildren();if(!data.length)list.append(el("p",tr("Դեռ նվեր քարտեր չկան։","No gift cards yet.")));
 for(const r of data){
 const row=el("article",null,"gift-row");const today=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Yerevan"});
 const expired=r.valid_until&&r.valid_until<today&&r.status==="active";
 row.append(el("strong",(r.is_test?"TEST · ":"")+r.recipient+" · "+tr(...course[r.course])),el("p",r.sender+" · "+r.amount_amd.toLocaleString()+" AMD · "+(expired?tr("Ժամկետանց","Expired"):tr(...state[r.status]))+(r.valid_until?" · "+r.valid_until:"")),el("small",r.gift_code));
 const actions=el("div",null,"gift-actions");
 const url=linkFor(r),preview=el("a",tr("Բացել","Open"));preview.href=url;preview.target="_blank";preview.rel="noopener noreferrer";actions.append(preview);
 const copy=el("button",tr("Պատճենել հղումը","Copy link"));copy.type="button";copy.onclick=async()=>{try{await navigator.clipboard.writeText(url);msg.textContent=tr("Հղումը պատճենված է։","Link copied.");}catch{prompt(tr("Պատճենեք հղումը","Copy link"),url)}};actions.append(copy);
 if(r.status==="active"){
 for(const [next,hy,en] of [["redeemed","Նշել օգտագործված","Mark redeemed"],["cancelled","Չեղարկել","Cancel"]]){
 if(next==="redeemed"&&(expired||r.is_test))continue;
 const b=el("button",tr(hy,en));b.type="button";b.onclick=async()=>{if(busy||!confirm(tr("Հաստատո՞ւմ եք գործողությունը։","Confirm this action?")))return;busy=true;b.disabled=true;const {data,error}=await db.from("academy_gift_cards").update({status:next,redeemed_at:next==="redeemed"?new Date().toISOString():null}).eq("id",r.id).eq("status","active").select("id");busy=false;b.disabled=false;msg.textContent=error||!data?.length?tr("Փոփոխությունը չպահպանվեց։","Change not saved."):tr("Կարգավիճակը փոխվեց։","Status updated.");await load();};actions.append(b);
 }
 }
 row.append(actions);list.append(row);
 }
 }
 form.onsubmit=async e=>{e.preventDefault();if(busy)return;const f=new FormData(form),recipient=String(f.get("recipient")).trim(),sender=String(f.get("sender")).trim(),amount=Number(f.get("amount"));if(!recipient||!sender||!Number.isInteger(amount)||amount<0||(!f.has("test")&&amount===0)){msg.textContent=tr("Լրացրեք անունները և ճիշտ արժեքը։","Enter names and a valid amount.");return;}if(f.get("expiry")&&f.get("expiry")<new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Yerevan"})){msg.textContent=tr("Ընտրեք ապագա կամ այսօրվա ամսաթիվ։","Choose today or a future date.");return;}busy=true;const btn=form.querySelector("button");btn.disabled=true;
 const {data,error}=await db.from("academy_gift_cards").insert({recipient,sender,course:f.get("course"),amount_amd:amount,valid_until:f.get("expiry")||null,greeting:String(f.get("greeting")).trim(),is_test:f.has("test")}).select("id,token").single();
 busy=false;btn.disabled=false;if(error){msg.textContent=tr("Չհաջողվեց ստեղծել քարտը։","Could not create card.");return;}
 form.reset();msg.textContent=tr("Նվեր քարտը ստեղծված է։ Պատճենեք նրա հղումը։","Gift card created. Copy its link.");await load();};
 await load();
};
})();
