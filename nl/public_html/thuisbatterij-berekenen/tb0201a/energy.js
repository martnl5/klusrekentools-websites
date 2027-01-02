// Een prijs is alleen bruikbaar bij de bijbehorende capaciteit.
export const sample={verbruik:2900,opwek:3500,capaciteit:5,eigenVerbruik:30,cycli:270,rendement:90,stroomprijs:0,terugleverVergoeding:0,terugleverkostenPerKwh:0,vasteKosten:0,prijzen:{},bevestigd:false,eigen:[]}
export const fields={
 verbruik:['Jaarverbruik','kWh',0,1e7],opwek:['Opwek per jaar','kWh',0,1e7],capaciteit:['Capaciteit','kWh',.5,20],
 eigenVerbruik:['Hoeveel van je zonnestroom gebruik je direct?','%',0,100,'Zonder batterij. Kijk in de app van je zonnepanelen of gebruik de voorbeeldaanname.'],
 rendement:['Hoeveel van de opgeslagen stroom komt terug?','%',1,100,'Dit is het rendement na laden en ontladen.'],
 cycli:['Hoe vaak kan de batterij per jaar helemaal laden?','cycli',0,10000,'Twee halve ladingen tellen samen als één volle.'],
 stroomprijs:['Prijs voor stroom die je koopt','€/kWh',0,100,'Inclusief belastingen en btw.'],
 terugleverVergoeding:['Vergoeding voor stroom die je teruglevert','€/kWh',-100,100],
 terugleverkostenPerKwh:['Kosten per teruggeleverde kWh','€/kWh',0,100],
 vasteKosten:['Vaste terugleverkosten per jaar','€/jaar',0,1e6,'Alleen bij teruglevering. Bij staffels is dit een benadering.'],
 batterijPrijs:['Prijs inclusief installatie','€',0,1e7,'Laat 0 staan als je de prijs nog niet weet.']
}
export function parse(key,value){
 let s=String(value).trim().replace(',','.')
 if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(s))return null
 const [,,a,b]=fields[key],n=Number(s)
 return n>=a&&n<=b&&(key!=='capaciteit'||Number.isInteger(n*10))?n:null
}
export const num=(n,d=0)=>n.toLocaleString('nl-NL',{maximumFractionDigits:d})
export const euro=n=>n.toLocaleString('nl-NL',{style:'currency',currency:'EUR'})
export function evaluate(s,cap=s.capaciteit){
 const k=globalThis.KlusEnergyRules
 const {opwek,verbruik,eigenVerbruik,cycli,rendement,stroomprijs,terugleverVergoeding,vasteKosten,terugleverkostenPerKwh}=s
 const e=k.splitsOpAandeelOpwek({opbrengst:opwek,verbruik,aandeelVanOpwek:eigenVerbruik/100})
 const b=k.berekenBatterijverschuiving({...e,verbruik,capaciteitKwh:cap,cycliPerJaar:cycli,rendement:rendement/100})
 const tar={stroomprijs,terugleververgoeding:terugleverVergoeding,terugleverkostenVast:vasteKosten,terugleverkostenPerKwh}
 const money=s.bevestigd&&stroomprijs>0
 const value=(eigenGebruik,teruggeleverd)=>k.waardeerZonderSaldering({eigenGebruik,teruggeleverd,...tar}).nettoJaarbesparing
 const before=money?value(e.directZelfGebruikt,e.teruggeleverd):null,after=money?value(b.eigenGebruik,b.teruggeleverd):null
 const past=money?k.waardeerMetSaldering({...e,verbruik,...tar}).nettoJaarbesparing:null
 const gain=money?Math.round((after-before)*1e9)/1e9:null
 const prijs=s.prijzen[cap]||0
 const pay=money&&prijs?k.berekenTerugverdientijd(prijs,gain):null
 const term=!money?'Tarieven ontbreken':gain<=0?'Geen terugverdientijd':!prijs?'Aanschafprijs ontbreekt':pay<.1?'Minder dan 0,1 jaar':num(pay,1)+' jaar'
 return {...s,capaciteit:cap,prijs,e,b,money,before,after,past,gain,pay,term}
}
export function label(s){return !s.eigen.length?'Voorbeeld':s.eigen.length===3?'Eigen invoer':'Deels voorbeeld'}
