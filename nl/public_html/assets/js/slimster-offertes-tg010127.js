(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root?.document){
    if(root.document.querySelector('[data-klusofferte]')) root.KlusOfferteForm=api.bootstrap;
    api.bootstrap(root,root.document);
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const multiple=f=>['multipleChoice','upsell'].includes(f.type);
  function isActive(field,answers,definitions,visited=new Set()){
    if(field.neverActive)return false;
    if(!field.condition)return true;
    const parent=definitions.find(f=>f.name===field.condition.field);
    if(!parent||visited.has(parent.name))return false;
    const next=new Set(visited);next.add(parent.name);
    if(!isActive(parent,answers,definitions,next))return false;
    const value=answers[parent.name];const values=Array.isArray(value)?value:[value];
    return values.some(v=>field.condition.values.includes(v));
  }
  function bootstrap(win,doc,offer){
    const slot=offer?.host || doc.querySelector('[data-slimster-offerte]');
    if(!slot)return;
    const local=['127.0.0.1','localhost','[::1]'].includes(win.location?.hostname);
    const source=slot.dataset.slimsterOfferte;
    const paving=!offer && (source==='klinkers'||source==='tegels');
    const read=()=>paving ? win.KlusBestrating?.lees?.() : null;
    const outside=()=>source==='tegels' && read()?.type==='terras';
    let slug=source, generation=0;
    const endpoint=()=>`/api/slimster-offertes.php?dienst=${encodeURIComponent(slug)}`;
    const sent=new Set();let config=null,form=null,loading=false,pending=false,finished=false;
    const controls={},holders={},errors={};
    function node(tag,cls,text){const el=doc.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
    function track(name){if(offer)return offer.track(name);
      if(paving){
        const variant=outside()?'buitentegels':'neutraal';
        const id=variant+':'+name;
        if(!sent.has(id)&&win.KlusConsent?.getState()==='granted'&&
          win.KlusAnalytics?.track(name,{calculator_id:source,lead_type:slug,lead_partner:'slimster',lead_variant:variant})===true)sent.add(id);
        return;
      }
      if(!sent.has(name)&&win.KlusAnalytics?.track(name,{lead_type:slug,calculator_id:slug,lead_partner:'slimster',lead_variant:slot.dataset.studio==='1'&&slug==='laminaat'?'studio3d':'neutraal'})===true)sent.add(name);}
    const card=slot.querySelector('.lead-cta');
    const open=slot.querySelector('[data-offerte-open]');
    const panel=slot.querySelector('[data-offerte-panel]');
    const status=node('p','lead-form-message');status.setAttribute('role','status');
    function wrap(name,label,field){
      const holder=node('div','lead-form-field');const caption=node('label','',label);
      field.name=name;field.id=`offerte-${name}`;caption.htmlFor=field.id;
      const error=node('span','lead-form-error');error.id=`${field.id}-error`;error.setAttribute('aria-live','polite');
      field.setAttribute('aria-describedby',error.id);holder.append(caption,field,error);
      controls[name]=field;holders[name]=holder;errors[name]=error;return holder;
    }
    function textField(name,label,type,autocomplete,required=true,maxLength=160){
      const field=node('input');field.type=type;field.required=required;field.maxLength=maxLength;field.autocomplete=autocomplete;
      return wrap(name,label,field);
    }
    function checkField(name,label){
      const holder=node('div');const caption=node('label','lead-form-consent');const input=node('input');input.type='checkbox';input.name=name;input.id=`offerte-${name}`;
      const error=node('span','lead-form-error');error.id=`${input.id}-error`;error.setAttribute('aria-live','polite');input.setAttribute('aria-describedby',error.id);
      caption.htmlFor=input.id;caption.append(input,doc.createTextNode(` ${label}`));holder.append(caption,error);
      controls[name]=input;errors[name]=error;holders[name]=holder;return holder;
    }
    function answers(){
      const result={};
      for(const field of config.fields){const control=controls[field.name];result[field.name]=Array.isArray(control)?control.filter(c=>c.checked).map(c=>c.value):control.value;}
      return result;
    }
    function updateConditions(){
      const current=answers();
      for(const field of config.fields){
        const active=isActive(field,current,config.fields);const control=controls[field.name];const list=Array.isArray(control)?control:[control];
        holders[field.name].hidden=!active;
        for(const item of list){item.disabled=!active;if(!active){if(item.type==='checkbox')item.checked=false;else item.value='';}}
        if(!Array.isArray(control))control.required=active&&Boolean(field.required||(field.condition&&field.conditionalRequired));
        if(!active)errors[field.name].textContent='';
      }
    }
    function projectField(field){
      const optional=!field.required&&(!field.condition||!field.conditionalRequired);
      const label=field.label+(optional?' (optioneel)':'');
      if(multiple(field)){
        const holder=node('fieldset','offerte-choices');holder.append(node('legend','',label));const list=[];
        for(const option of field.options){const caption=node('label','lead-form-consent');const input=node('input');input.type='checkbox';input.value=option.id;input.id=`offerte-${field.name}-${option.id}`;input.name=field.name;caption.htmlFor=input.id;caption.append(input,doc.createTextNode(` ${option.label}`));holder.append(caption);list.push(input);}
        const error=node('span','lead-form-error');error.id=`offerte-${field.name}-error`;error.setAttribute('aria-live','polite');holder.setAttribute('aria-describedby',error.id);holder.append(error);
        controls[field.name]=list;holders[field.name]=holder;errors[field.name]=error;
        if(field.name.startsWith('additional_interest')){const details=node('details');details.append(node('summary','',label),holder);holders[field.name]=details;return details;}
        return holder;
      }
      let control;
      if(field.options.length){control=node('select');control.add(new Option('Maak een keuze',''));for(const option of field.options)control.add(new Option(option.label,option.id));}
      else{control=node('input');control.type=['integer','meter'].includes(field.type)?'number':'text';
        if(control.type==='number'){const range=field.rules.range||field.rules['float-range']||[1,99999];control.min=range[0];control.max=range[1];control.step=field.type==='integer'?'1':'0.01';control.inputMode='decimal';}
        else control.maxLength=500;
      }
      return wrap(field.name,label,control);
    }
    function errorField(name,message){if(!errors[name])return;errors[name].textContent=message;const list=Array.isArray(controls[name])?controls[name]:[controls[name]];for(const control of list||[])control?.setAttribute('aria-invalid','true');}
    function clearErrors(){for(const [name,error]of Object.entries(errors)){error.textContent='';const list=Array.isArray(controls[name])?controls[name]:[controls[name]];for(const control of list||[])control?.removeAttribute('aria-invalid');}}
    const AREA_FIELDS={verf:['surface_paint','surface_spray_paint','surface_wallpaper','surface_fleece_wallpaper'],laminaat:['surface_floor'],tegels:['surface_floor'],klinkers:['surface_total']};
    function calcArea(){
      if(paving){
        const area=read()?.m2;
        return Number.isFinite(area)&&area>=1&&area<=99999 ? Math.round(area*100)/100 : 0;
      }
      if(offer||(slot.dataset.studio==='1'&&slug==='laminaat'))return 0;
      const num=id=>{const el=doc.getElementById(id);if(!el)return 0;const v=Number(String(el.value).replace(',','.'));return Number.isFinite(v)&&v>0?v:0;};
      const RESULT={verf:'totalLiters',laminaat:'totalPacks',tegels:'totalTiles',klinkers:'resultTotaal'};
      const shown=doc.getElementById(RESULT[slug]||'');if(!shown||!/[1-9]/.test(shown.textContent||''))return 0;
      let area=0;
      if(slug==='verf')area=num('oppervlakte');
      else if(slug==='laminaat'||slug==='tegels'){
        const deduction=slug==='tegels'?doc.getElementById('deduction'):null;
        const value=deduction?Number(deduction.value.replace(',','.')):0;
        if(!Number.isFinite(value)||value<0)return 0;
        area=num('length')*num('width')-value;
      }
      else if(slug==='klinkers')area=num('oppervlakM2');
      return area>=1&&area<=99999?Math.round(area*100)/100:0;
    }
    // Alleen de door de bezoeker gebruikte berekening overnemen.
    // Een handmatige correctie in het formulier gaat voor op de calculator.
    function syncPaving(){
      if(!paving||!form||finished||pending)return;
      const indoor=slug==='tegels';
      const fields=(indoor?[controls.surface_floor,controls.surface_wall]:[controls.surface_total]).filter(Boolean);
      const enabled=fields.filter(input=>!input.disabled);
      const notes=controls.comments;
      if(!fields.length||!notes)return;
      const field=enabled.length===1?enabled[0]:null;
      const suitable=slug!=='klinkers'||controls.activities?.some(x=>x.checked&&x.value==='382');
      const area=suitable?calcArea():0;
      for(const input of fields){
        if(!input.dataset.touched)input.value=input===field&&area?String(area):'';
      }
      if(indoor&&controls.surface_wall){
        let hint=form.querySelector('.tegel-verdeling');
        if(!hint){
          hint=node('p','tegel-verdeling offerte-hint','Vul vloer en wand apart in. De berekening geldt voor één oppervlak.');
          holders.tile_types.after(hint);
        }
        hint.hidden=!(area&&enabled.length>1);
      }
      if(!notes.dataset.touched){
        const job=outside()?'Terras bestraten':source==='tegels'?'Tegelwerk binnen':'Klinkers leggen';
        notes.value=area&&field&&!field.dataset.touched?job+' · '+String(area).replace('.',',')+' m² netto.':'';
      }
    }
    function prefillArea(){if(paving){syncPaving();return}if(slot.dataset.studio==='1'&&slug==='laminaat')return;
      const area=calcArea();if(!area)return;
      for(const name of AREA_FIELDS[slug]||[]){const control=controls[name];if(control&&!Array.isArray(control)&&!control.disabled&&control.value===''&&!control.dataset.touched)control.value=String(area);}
    }
    let lastLookup='';
    async function lookupAddress(){
      if(local)return;
      const token=generation;
      const pc=controls.postcode.value.replace(/\s/g,'').toUpperCase();const nr=controls.houseNumber.value.trim();
      if(lastLookup===pc+'|'+nr)return;lastLookup=pc+'|'+nr;
      try{
        const q=`postcode:${pc} and huisnummer:${nr}`;
        const response=await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(q)}&fq=type:adres&rows=1&fl=straatnaam,woonplaatsnaam`,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(5000)});
        const found=(await response.json())?.response?.docs?.[0];
        if(token!==generation||!slot.isConnected||pc!==controls.postcode.value.replace(/\s/g,'').toUpperCase()||nr!==controls.houseNumber.value.trim())return;
        if(found&&typeof found.straatnaam==='string'){controls.street.value=found.straatnaam.slice(0,160);controls.city.value=String(found.woonplaatsnaam||'').slice(0,100);}
      }catch(_){/* geen adres gevonden: de bezoeker vult straat en plaats zelf in */}
    }
    // Postcode uit het kostenblok bovenaan de pagina vooraf invullen.
    function applyPrefill(focus){
      const value=slot.dataset.prefillPostcode;
      if(!value||!controls.postcode)return;
      controls.postcode.value=value;
      if(focus&&controls.houseNumber&&!controls.houseNumber.closest('[hidden]'))controls.houseNumber.focus({preventScroll:true});
    }
    slot.addEventListener('krt:prefill-postcode',()=>applyPrefill(true));
    function buildForm(){
      form=node('form','lead-form');form.noValidate=true;form.autocomplete='on';
      const sandbox=config.mode==='sandbox';
      if(sandbox&&local)form.append(node('p','lead-cta-status','Lokale proef · Er wordt niets verzonden.'));
      else if(sandbox)form.append(node('p','lead-cta-status','Teststand: dit is geen offerteaanvraag. Gegevens gaan naar de testfunctie van Slimster.'));
      const postcodeFirst=slot.hasAttribute('data-postcode-first');
      const step1=node('div','offerte-stap');const step2=node('div','offerte-stap');step2.hidden=true;
      const stepMid=postcodeFirst?node('div','offerte-stap'):null;if(stepMid)stepMid.hidden=true;
      const projectTarget=postcodeFirst?stepMid:step1;
      if(postcodeFirst){step1.append(node('h3','offerte-stap-titel','Stap 1 van 3: waar moet het werk gebeurd?'));stepMid.append(node('h3','offerte-stap-titel','Stap 2 van 3: je klus'),node('p','lead-cta-text','Vertel kort wat je wilt laten doen. Gratis en vrijblijvend via Slimster.'));}
      else step1.append(node('h3','offerte-stap-titel','Stap 1 van 2: je klus'),node('p','lead-cta-text','Vertel kort wat je wilt laten doen. Gratis en vrijblijvend via Slimster.'));
      for(const field of config.fields)projectTarget.append(projectField(field));
      step1.append(textField('postcode','Postcode','text','postal-code',true,7),textField('houseNumber','Huisnummer','text','address-line2',true,6),
        textField('houseNumberAddition','Toevoeging (optioneel)','text','off',false,16));
      controls.postcode.pattern='[1-9][0-9]{3} ?[A-Za-z]{2}';controls.houseNumber.pattern='[1-9][0-9]{0,5}';controls.houseNumber.inputMode='numeric';
      const next=node('button','lead-cta-button','Volgende stap');next.type='button';step1.append(next);
      const next2=node('button','lead-cta-button','Volgende stap');next2.type='button';const back2=node('button','offerte-terug','Terug naar stap 1');back2.type='button';
      if(stepMid)stepMid.append(next2,back2);
      step2.append(node('h3','offerte-stap-titel',postcodeFirst?'Stap 3 van 3: waar kunnen vakbedrijven je bereiken?':'Stap 2 van 2: waar kunnen vakbedrijven je bereiken?'),
        textField('givenName','Voornaam','text','given-name',true,80),textField('familyName','Achternaam','text','family-name',true,120),
        textField('email','E-mailadres','email','email',true,254),textField('phone','Telefoonnummer','tel','tel',true,24),
        textField('street','Straat','text','address-line1',true,160),textField('city','Woonplaats','text','address-level2',true,100));
      const addressNote=node('p','offerte-hint','Straat en woonplaats vullen we in met je postcode, via de openbare adresservice van de overheid (PDOK). Klopt het niet? Pas het aan.');
      holders.city.after(addressNote);
      const more=node('details','offerte-meer');more.append(node('summary','','Meer invullen (optioneel)'));
      more.append(textField('extraPhone','Extra telefoonnummer (optioneel)','tel','off',false,24));
      const gender=node('select');for(const [value,label]of [['','Maak een keuze'],['m','Dhr.'],['f','Mevr.'],['o','Zeg ik liever niet.']])gender.add(new Option(label,value));more.append(wrap('gender','Aanhef (optioneel)',gender));
      step2.append(more);
      const comments=node('textarea');comments.rows=3;comments.maxLength=5000;step2.append(wrap('comments','Toelichting (optioneel)',comments));
      const area=calcArea();if(area&&!paving)comments.value=`Berekend met de calculator op Klusrekentools: ongeveer ${String(area).replace('.',',')} m².`;
      const honey=node('input');honey.name='website';honey.type='text';honey.hidden=true;honey.tabIndex=-1;honey.autocomplete='off';controls.website=honey;step2.append(honey);
      step2.append(checkField('consentGiven',sandbox?'Ik geef toestemming om deze testgegevens naar de testfunctie van Slimster te sturen.':'Ik geef toestemming dat Klusrekentools mijn ingevulde contactgegevens, keuzes en toelichting naar Slimster stuurt voor mijn aanvraag. Slimster mag mijn aanvraag doorgeven aan passende vakbedrijven, zodat zij hierover contact met mij kunnen opnemen.'));
      controls.consentGiven.required=true;
      const privacy=node('p');const link=node('a','','Privacy- en cookiebeleid van Slimster');link.href='https://slimster.nl/over/privacy-en-cookiebeleid/';link.target='_blank';link.rel='noopener';privacy.append(link,doc.createTextNode('. Je wordt niet aangemeld voor een nieuwsbrief.'));
      const submit=node('button','lead-cta-button',sandbox?'Testaanvraag versturen':'Offerteaanvraag versturen');submit.type='submit';
      if(sandbox&&local){
        submit.disabled=true;submit.textContent='Verzenden uitgeschakeld';
      }
      const back=node('button','offerte-terug',postcodeFirst?'Terug naar stap 2':'Terug naar stap 1');back.type='button';
      step2.append(privacy,submit,back);
      if(stepMid)form.append(step1,stepMid,step2,status);else form.append(step1,step2,status);
      const steps=stepMid?[step1,stepMid,step2]:[step1,step2];
      for(const name of AREA_FIELDS[slug]||[]){const control=controls[name];if(control&&!Array.isArray(control))control.addEventListener('input',()=>{control.dataset.touched='1';});}
      if(paving){
        comments.addEventListener('input',()=>{comments.dataset.touched='1'});
        for(const input of [controls.surface_total,controls.surface_floor,controls.surface_wall]){
          input?.addEventListener('input',()=>{input.dataset.touched='1';syncPaving()});
        }
      }
      function showStep(which){steps.forEach((st,i)=>{st.hidden=i+1!==which;});}
      function invalidIn(container){
        updateConditions();let invalid=null;const current=answers();
        for(const field of config.fields){if(!container.contains(holders[field.name])||!isActive(field,current,config.fields))continue;const value=current[field.name];if(multiple(field)&&(field.required||(field.condition&&field.conditionalRequired))&&!value.length){errorField(field.name,'Maak ten minste één keuze.');invalid=invalid||controls[field.name][0];}}
        for(const control of Object.values(controls).flat())if(container.contains(control)&&!control.disabled&&!control.hidden&&!control.checkValidity()){errorField(control.name,'Vul dit veld geldig in of bevestig deze keuze.');invalid=invalid||control;}
        return invalid;
      }
      next.addEventListener('click',async()=>{
        clearErrors();const invalid=invalidIn(step1);
        if(invalid){status.textContent='Controleer de gemarkeerde velden.';invalid.focus();return;}
        status.textContent='';next.disabled=true;await lookupAddress();next.disabled=false;
        if(!next.isConnected||!slot.isConnected)return;
        showStep(2);track('lead_form_step2');
        if(stepMid){const first=stepMid.querySelector('input:not([type="hidden"]):not([disabled]),select,textarea');(first||next2).focus();}else controls.givenName.focus();
      });
      next2.addEventListener('click',()=>{
        clearErrors();const invalid=invalidIn(stepMid);
        if(invalid){status.textContent='Controleer de gemarkeerde velden.';invalid.focus();return;}
        status.textContent='';showStep(3);controls.givenName.focus();
      });
      back2.addEventListener('click',()=>{status.textContent='';showStep(1);next.focus();});
      back.addEventListener('click',()=>{status.textContent='';if(stepMid){showStep(2);next2.focus();}else{showStep(1);next.focus();}});
      form.addEventListener('change',()=>{updateConditions();prefillArea();});if(paving||offer?.garden){
        const start=e=>{if(e.isTrusted)track('lead_form_start')};
        for(const event of ['input','change'])form.addEventListener(event,start);
        form.addEventListener('click',e=>{if(e.target.closest('button'))start(e)});
      }else form.addEventListener('focusin',()=>track('lead_form_start'));
      // A fixed service option, shown for review and editable before submission.
      if(offer?.field){
        const field=controls[offer.field];
        if(Array.isArray(field)){
          const match=field.find(input=>input.value===offer.choice);
          if(match)match.checked=true;
        }else if(field?.options && Array.from(field.options).some(o=>o.value===offer.choice)){
          field.value=offer.choice;
        }
      }
      // Partnerdefinitie is leidend. Nooit zelf het type werk kiezen.
      if(!offer && slug==='laminaat' && slot.dataset.studio!=='1'){
        const material=config.fields.find(f=>f.name==='materials');
        if(material && Array.isArray(material.options) && !material.condition && !material.neverActive && isActive(material,{},config.fields)){
          const options=material.options.filter(o=>o&&typeof o.label==='string'&&o.label.trim().toLowerCase()==='laminaat');
          const boxes=controls.materials;
          if(options.length===1 && Array.isArray(boxes) && !boxes.some(x=>x.checked)){
            const box=boxes.find(x=>x.value===String(options[0].id));
            if(box && !box.disabled)box.checked=true;
          }
        }
      }
      if(paving&&slug==='klinkers')controls.activities.find(input=>input.value==='382').checked=true;
      applyPrefill(false);
      updateConditions();prefillArea();form.addEventListener('submit',async event=>{
        event.preventDefault();if(pending||finished||!slot.isConnected||form!==event.currentTarget)return;
        if(local){status.textContent='Lokale proef · Er wordt niets verzonden.';return}updateConditions();clearErrors();
        let invalid=null;const current=answers();
        for(const field of config.fields){if(!isActive(field,current,config.fields))continue;const value=current[field.name];if(multiple(field)&&(field.required||(field.condition&&field.conditionalRequired))&&!value.length){errorField(field.name,'Maak ten minste één keuze.');invalid=invalid||controls[field.name][0];}}
        for(const control of Object.values(controls).flat())if(!control.disabled&&!control.hidden&&!control.checkValidity()){errorField(control.name,'Vul dit veld geldig in of bevestig deze keuze.');invalid=invalid||control;}
        if(invalid){status.textContent='Controleer de gemarkeerde velden. Er is niets verstuurd.';{const at=steps.findIndex(st=>st.contains(invalid));if(at>=0)showStep(at+1);}invalid.focus();return;}
        const payload={csrf:config.csrf,requestId:config.requestId,answers:{}};
        for(const field of config.fields)if(isActive(field,current,config.fields))payload.answers[field.name]=current[field.name];
        for(const name of ['givenName','familyName','postcode','houseNumber','houseNumberAddition','street','city','email','phone','extraPhone','gender','comments','website'])payload[name]=controls[name].value;
        payload.consentGiven=controls.consentGiven.checked;
        pending=true;offer?.lock?.(true);submit.disabled=true;status.textContent='Bezig met versturen...';
        try{
          const response=await fetch(endpoint(),{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
          const result=await response.json();
          if(response.status===422&&result.code==='validation'){for(const [name,message]of Object.entries(result.errors||{}))errorField(name,message);status.textContent='Controleer de gemarkeerde velden. Er is niets verstuurd.';submit.disabled=false;return;}
          if(response.status===429&&result.code==='rate_limited'){status.textContent='Er zijn te veel verzendpogingen. Wacht een kwartier en probeer opnieuw.';submit.disabled=false;return;}
          if(!response.ok||result.success!==true||result.mode!==config.mode)throw new Error('status_unknown');
          finished=true;
          if(result.mode==='live'){track('lead_submit');status.textContent='Slimster heeft je aanvraag ontvangen. Dit is nog geen bevestiging van een offerte of een afspraak.';}
          else status.textContent='De test is uitgevoerd. Er is geen echte offerteaanvraag verstuurd.';
          form.replaceChildren(status);
        }catch(_){finished=true;status.textContent='We kunnen de ontvangst niet bevestigen. Verstuur niet opnieuw: je aanvraag kan al bij Slimster zijn aangekomen. Neem bij twijfel contact op via onze contactpagina.';}
        finally{pending=false;offer?.lock?.(finished);}
      });
      if(offer?.ready)offer.ready({form,step1,controls,holders,track});
      panel.replaceChildren(form);
    }
    open.addEventListener('click',async()=>{
      if(paving)chooseService();
      if(loading||form||pending||finished)return;
      const token=generation;
      track('lead_cta_click');loading=true;open.disabled=true;panel.hidden=false;open.setAttribute('aria-expanded','true');panel.replaceChildren(status);status.textContent='Formulier laden...';
      try{
        const response=await fetch(endpoint(),{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});const result=await response.json();
        if(token!==generation||!slot.isConnected)return;
        if(!response.ok||result.success!==true||!['live','sandbox'].includes(result.mode)||result.dienst!==slug||!Array.isArray(result.fields)||typeof result.csrf!=='string'||typeof result.requestId!=='string')throw new Error('unavailable');
        const choice=paving&&slug==='klinkers'?'382':offer?.garden?offer.choice:null;
        if(choice){
          const activity=result.fields.find(f=>f.name==='activities');
          const expected=choice==='382'?'Bestraten':'Tuin aanleggen';
          if(activity?.type!=='multipleChoice'||activity.condition||activity.neverActive||
            !activity.options.some(o=>o.id===choice&&o.label===expected))throw new Error('activiteit ontbreekt');
        }
        config=result;
        if(slug==='thuisbatterij')for(const field of result.fields)if(field.name==='type'&&Array.isArray(field.options))field.options=field.options.filter((option)=>option.key!=='homebattery_type_plug-in');
        if(result.completed){status.textContent='In deze browsersessie is voor deze dienst al een aanvraag geprobeerd. We versturen die niet opnieuw. Neem bij twijfel contact op via onze contactpagina.';open.hidden=true;return;}
        status.textContent='';buildForm();open.hidden=true;
      }catch(_){if(token!==generation)return;form=null;status.textContent='Offerte aanvragen is op dit moment niet beschikbaar. Er is niets verstuurd.';open.disabled=false;}
      finally{if(token===generation)loading=false;}
    });
    if(offer)return;
    const initial=source==='tegels'?[card.querySelector('.lead-cta-title'),card.querySelector('.lead-cta-text'),open].map(el=>el?.textContent):[];
    function chooseService(){
      if(!paving||pending||finished)return;
      const next=outside()?'klinkers':source;
      if(next===slug){syncPaving();return}
      generation++;
      slug=next;
      loading=false;form=null;config=null;lastLookup='';
      for(const registry of [controls,holders,errors])for(const key of Object.keys(registry))delete registry[key];
      panel.replaceChildren();panel.hidden=true;
      open.disabled=open.hidden=false;open.setAttribute('aria-expanded','false');
      slot.dataset.slimsterOfferte=slug;
      const wording=outside()?['Wil je je terras laten bestraten?','Vraag gratis en vrijblijvend een offerte aan voor de bestrating van je terras via Slimster.','Offerte voor je terras aanvragen']:initial;
      [card.querySelector('.lead-cta-title'),card.querySelector('.lead-cta-text'),open].forEach((el,i)=>{if(el)el.textContent=wording[i]});
    }
    const entrances=[open,...doc.querySelectorAll('[data-kosten-form] button,#kosten-postcode,[data-offerte-shortcut]')].filter(Boolean);
    const visible=el=>{
      if(!el?.isConnected||document.hidden||el.closest('[hidden],[inert]'))return false;
      const style=getComputedStyle(el),r=el.getBoundingClientRect();
      if(style.visibility!=='visible'||style.opacity==='0'||!r.width||!r.height)return false;
      const x1=Math.max(0,r.left),x2=Math.min(innerWidth,r.right),y1=Math.max(0,r.top),y2=Math.min(innerHeight,r.bottom);
      if(x2<=x1||y2<=y1)return false;
      const top=document.elementFromPoint((x1+x2)/2,(y1+y2)/2);
      return top&&el.contains(top);
    };
    const view=()=>{if(!sent.has('lead_cta_view')&&entrances.some(visible))track('lead_cta_view')};
    if('IntersectionObserver' in window){
      const views=new IntersectionObserver(view,{threshold:[0,.1,.5,1]});
      entrances.forEach(el=>views.observe(el));
    }
    let viewFrame;
    const schedule=()=>{if(!viewFrame)viewFrame=requestAnimationFrame(()=>{viewFrame=0;view()})};
    for(const ev of ['load','resize','scroll','klusrekentools:consent'])window.addEventListener(ev,schedule,{passive:true});
    document.addEventListener('visibilitychange',schedule);
    if(paving){
      win.addEventListener('bestrating:wijzig',()=>{chooseService();schedule()});
      chooseService();
    }
    schedule();
  }
  return {isActive,bootstrap};
});
