(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root?.document)api.bootstrap(root,root.document);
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
  function bootstrap(win,doc){
    const slot=doc.querySelector('[data-slimster-offerte]');
    if(!slot)return;
    const slug=slot.dataset.slimsterOfferte;
    const endpoint=`/api/slimster-offertes.php?dienst=${encodeURIComponent(slug)}`;
    const sent=new Set();let config=null,form=null,loading=false,pending=false,finished=false;
    const controls={},holders={},errors={};
    function node(tag,cls,text){const el=doc.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
    function track(name){if(!sent.has(name)&&win.KlusAnalytics?.track(name,{lead_type:slug,calculator_id:slug,lead_variant:'neutraal'})===true)sent.add(name);}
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
    function buildForm(){
      form=node('form','lead-form');form.noValidate=true;form.autocomplete='on';
      const sandbox=config.mode==='sandbox';
      if(sandbox)form.append(node('p','lead-cta-status','Teststand: dit is geen offerteaanvraag. Gegevens gaan naar de testfunctie van Slimster.'));
      form.append(node('p','lead-cta-text','Liever hulp van een vakbedrijf? Vraag via Slimster een offerte aan voor jouw klus.'));
      for(const field of config.fields)form.append(projectField(field));
      form.append(node('h3','','Je contactgegevens'),
        textField('givenName','Voornaam','text','given-name',true,80),textField('familyName','Achternaam','text','family-name',true,120),
        textField('postcode','Nederlandse postcode','text','postal-code',true,7),textField('houseNumber','Huisnummer','text','address-line2',true,6),
        textField('houseNumberAddition','Huisnummertoevoeging (optioneel)','text','off',false,16),textField('street','Straat','text','address-line1',true,160),
        textField('city','Woonplaats','text','address-level2',true,100),textField('email','E-mailadres','email','email',true,254),
        textField('phone','Telefoonnummer','tel','tel',true,24),textField('extraPhone','Extra telefoonnummer (optioneel)','tel','off',false,24));
      controls.postcode.pattern='[1-9][0-9]{3} ?[A-Za-z]{2}';controls.houseNumber.pattern='[1-9][0-9]{0,5}';controls.houseNumber.inputMode='numeric';
      const gender=node('select');for(const [value,label]of [['','Maak een keuze'],['m','Dhr.'],['f','Mevr.'],['o','Zeg ik liever niet.']])gender.add(new Option(label,value));form.append(wrap('gender','Aanhef (optioneel)',gender));
      const comments=node('textarea');comments.rows=4;comments.maxLength=5000;form.append(wrap('comments','Toelichting (optioneel)',comments));
      const honey=node('input');honey.name='website';honey.type='text';honey.hidden=true;honey.tabIndex=-1;honey.autocomplete='off';controls.website=honey;form.append(honey);
      form.append(checkField('consentGiven',sandbox?'Ik geef toestemming om deze testgegevens naar de testfunctie van Slimster te sturen.':'Ik geef toestemming dat Klusrekentools mijn ingevulde contactgegevens, keuzes en toelichting naar Slimster stuurt voor mijn aanvraag. Slimster mag mijn aanvraag doorgeven aan passende vakbedrijven, zodat zij hierover contact met mij kunnen opnemen.'));
      controls.consentGiven.required=true;
      const privacy=node('p');const link=node('a','','Privacy- en cookiebeleid van Slimster');link.href='https://slimster.nl/over/privacy-en-cookiebeleid/';link.target='_blank';link.rel='noopener';privacy.append(link,doc.createTextNode('. Je wordt niet aangemeld voor een nieuwsbrief.'));
      const submit=node('button','lead-cta-button',sandbox?'Testaanvraag versturen':'Offerteaanvraag versturen');submit.type='submit';form.append(privacy,submit,status);
      form.addEventListener('change',updateConditions);form.addEventListener('focusin',()=>track('lead_form_start'));
      updateConditions();form.addEventListener('submit',async event=>{
        event.preventDefault();if(pending||finished)return;updateConditions();clearErrors();
        let invalid=null;const current=answers();
        for(const field of config.fields){if(!isActive(field,current,config.fields))continue;const value=current[field.name];if(multiple(field)&&(field.required||(field.condition&&field.conditionalRequired))&&!value.length){errorField(field.name,'Maak ten minste één keuze.');invalid=invalid||controls[field.name][0];}}
        for(const control of Object.values(controls).flat())if(!control.disabled&&!control.hidden&&!control.checkValidity()){errorField(control.name,'Vul dit veld geldig in of bevestig deze keuze.');invalid=invalid||control;}
        if(invalid){status.textContent='Controleer de gemarkeerde velden. Er is niets verstuurd.';invalid.focus();return;}
        const payload={csrf:config.csrf,requestId:config.requestId,answers:{}};
        for(const field of config.fields)if(isActive(field,current,config.fields))payload.answers[field.name]=current[field.name];
        for(const name of ['givenName','familyName','postcode','houseNumber','houseNumberAddition','street','city','email','phone','extraPhone','gender','comments','website'])payload[name]=controls[name].value;
        payload.consentGiven=controls.consentGiven.checked;
        pending=true;submit.disabled=true;status.textContent='Bezig met versturen...';
        try{
          const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
          const result=await response.json();
          if(response.status===422&&result.code==='validation'){for(const [name,message]of Object.entries(result.errors||{}))errorField(name,message);status.textContent='Controleer de gemarkeerde velden. Er is niets verstuurd.';submit.disabled=false;return;}
          if(response.status===429&&result.code==='rate_limited'){status.textContent='Er zijn te veel verzendpogingen. Wacht een kwartier en probeer opnieuw.';submit.disabled=false;return;}
          if(!response.ok||result.success!==true||result.mode!==config.mode)throw new Error('status_unknown');
          finished=true;
          if(result.mode==='live'){track('lead_submit');status.textContent='Slimster heeft je aanvraag ontvangen. Dit is nog geen bevestiging van een offerte of een afspraak.';}
          else status.textContent='De test is uitgevoerd. Er is geen echte offerteaanvraag verstuurd.';
          form.replaceChildren(status);
        }catch(_){finished=true;status.textContent='We kunnen de ontvangst niet bevestigen. Verstuur niet opnieuw: je aanvraag kan al bij Slimster zijn aangekomen. Neem bij twijfel contact op via onze contactpagina.';}
        finally{pending=false;}
      });panel.replaceChildren(form);
    }
    open.addEventListener('click',async()=>{
      if(loading||form)return;track('lead_cta_click');loading=true;open.disabled=true;panel.hidden=false;open.setAttribute('aria-expanded','true');panel.replaceChildren(status);status.textContent='Formulier laden...';
      try{
        const response=await fetch(endpoint,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});const result=await response.json();
        if(!response.ok||result.success!==true||!['live','sandbox'].includes(result.mode)||result.dienst!==slug||!Array.isArray(result.fields)||typeof result.csrf!=='string'||typeof result.requestId!=='string')throw new Error('unavailable');
        config=result;
        if(slug==='thuisbatterij')for(const field of result.fields)if(field.name==='type'&&Array.isArray(field.options))field.options=field.options.filter((option)=>option.key!=='homebattery_type_plug-in');
        if(result.completed){status.textContent='In deze browsersessie is voor deze dienst al een aanvraag geprobeerd. We versturen die niet opnieuw. Neem bij twijfel contact op via onze contactpagina.';open.hidden=true;return;}
        status.textContent='';buildForm();open.hidden=true;
      }catch(_){status.textContent='Offerte aanvragen is op dit moment niet beschikbaar. Er is niets verstuurd.';open.disabled=false;}
      finally{loading=false;}
    });
    if('IntersectionObserver'in win){const observer=new win.IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))track('lead_cta_view');},{threshold:0.2});observer.observe(card);}
    win.addEventListener('klusrekentools:consent',()=>{const rect=card.getBoundingClientRect();if(rect.top<win.innerHeight&&rect.bottom>0)track('lead_cta_view');});
  }
  return {isActive,bootstrap};
});
