(function attachAnalyticsModule(root, factory) {
const api = factory();
if (typeof module === 'object' && module.exports) module.exports = api;
if (root && root.document) root.KlusAnalytics = api.bootstrapBrowser(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function analyticsFactory() {
'use strict';

const GA4_MEASUREMENT_ID = 'G-2M0KK0R0EF';
const CONSENT_GRANTED = 'granted';
const CALCULATORS = Object.freeze({
'/radiator-vermogen-berekenen/': 'radiator',
'/vierkante-meter-berekenen/': 'oppervlak',
'/m3-berekenen/': 'inhoud',
'/egaline-berekenen/': 'egaline',
'/grind-berekenen/': 'grind',
'/hellingshoek-berekenen/': 'helling',
'/dakoppervlak-berekenen/': 'dak',

'/klinkers-per-m2-berekenen/': 'klinkers',
'/tegels-berekenen/': 'tegels',
'/laminaat-berekenen/': 'laminaat',
'/behang-berekenen/': 'behang',
'/verf-berekenen/': 'verf',
'/beton-berekenen/': 'beton',
'/metselwerk-berekenen/': 'metselwerk',
'/zonnepanelen-berekenen/': 'zonnepanelen',
'/thuisbatterij-berekenen/': 'thuisbatterij',
'/isolatie-berekenen/': 'isolatie',
'/warmtepomp-berekenen/': 'warmtepomp',
'/airco-berekenen/': 'airco',
'/laadpaal-berekenen/': 'laadpaal',
'/energiebesparing-berekenen/': 'energiebesparing'
});
const CALCULATOR_IDS = new Set(Object.values(CALCULATORS));
const NEXT_STEP_CTA_NAMES = [...CALCULATOR_IDS].map((id) => `next_step_${id}`);
const HOMEPAGE_MOCKUP_CTA_NAMES = ['homepage_tools', 'homepage_waterpas', 'homepage_duurzaam', 'homepage_mijn_klussen', ...[...CALCULATOR_IDS].map((id) => `homepage_${id}`)];
const HUB_MOCKUP_CTA_NAMES = ['hub_tools', 'hub_waterpas', 'hub_duurzaam', 'hub_mijn_klussen', 'hub_isolatie', 'hub_zonnepanelen', 'hub_beton', 'hub_metselwerk'];
const CTA_NAMES = new Set(['open_webapp', 'install_webapp', 'download_android', 'view_calculators', 'digital_level', 'sustainable_living', 'woningdossier_view', 'woningdossier_download', 'woningdossier_view_home', ...NEXT_STEP_CTA_NAMES, ...HOMEPAGE_MOCKUP_CTA_NAMES, ...HUB_MOCKUP_CTA_NAMES]);
const LEAD_TYPES = new Set(['graszoden', 'tuinhuis', 'schutting', 'behang', 'egaline', 'grondwerk', 'tuinaanleg', 'dakwerk', 'radiator', 'warmtepomp', 'zonnepanelen', 'thuisbatterij', 'isolatie', 'airco', 'laadpaal', 'verf', 'laminaat', 'klinkers', 'tegels', 'metselwerk', 'energiebesparing', 'beton']);
const LEAD_VARIANTS = new Set(['gunstig', 'neutraal', 'studio3d', 'oprit', 'terras', 'tuin3d', 'buitentegels', 'grindoprit', 'pad', 'grindpad']);
const LEAD_EVENTS = Object.freeze(['lead_cta_view', 'lead_cta_click', 'lead_form_start', 'lead_form_step2', 'lead_submit']);
const PLATFORMS = new Set(['ios', 'android', 'desktop']);
const MARKETS = new Set(['nl', 'be', 'de', 'fr']);
const CATEGORY_SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;
const ACTION_SOURCES = new Set(['website', 'webapp', 'calculator', 'project']);
const PAGE_SECTIONS = new Set(['home', 'klus', 'waterpas', 'duurzaam', 'platform', 'info', 'calculator', 'other']);
const WEBAPP_HASHES = new Set(['#klusgereedschappen', '#waterpas', '#duurzaam-wonen']);
const APP_TABS = new Set(['klusgereedschappen', 'waterpas', 'duurzaam-wonen']);
const PROJECT_EVENTS = Object.freeze({
open: 'project_open',
item_add: 'project_item_add',
item_complete: 'project_item_complete',
item_delete: 'project_item_delete',
email_list: 'project_email_list',
list_copy: 'project_list_copy',
list_print: 'project_list_print'
});

const houseKeys = new Set(['house_mode','house_part','house_target','debug_mode']);
const EVENT_PARAMETERS = Object.freeze({
house_open:houseKeys, house_part:houseKeys, house_tool:houseKeys,
house_planner:houseKeys, house_quote:houseKeys, house_return:houseKeys,
studio_home: new Set(['calculator_id','debug_mode']),
studio_place: new Set(['calculator_id','debug_mode']),
studio_subsidy: new Set(['calculator_id','debug_mode']),
studio_product: new Set(['calculator_id','debug_mode']),
studio_enter: new Set(['calculator_id','debug_mode']),
studio_open: new Set(['calculator_id','debug_mode']),
studio_use: new Set(['calculator_id','debug_mode']),
studio_calculate: new Set(['calculator_id','debug_mode']),
studio_download_pdf: new Set(['calculator_id','debug_mode']),
studio_download_csv: new Set(['calculator_id','debug_mode']),
studio_download_png: new Set(['calculator_id','debug_mode']),
studio_download_json: new Set(['calculator_id','debug_mode']),
studio_quote_click: new Set(['calculator_id','debug_mode']),
page_view: new Set(['page_path', 'page_title', 'page_section', 'debug_mode']),
app_cta_click: new Set(['site', 'calculator']),
etsy_click: new Set(['debug_mode']),
cta_click: new Set(['cta_name', 'debug_mode']),
calculator_open: new Set(['calculator_id', 'debug_mode']),
calculator_calculate: new Set(['calculator_id', 'debug_mode']),
calculator_save_to_project: new Set(['calculator_id', 'action_source', 'debug_mode']),
calculator_start: new Set(['calculator_id', 'market', 'debug_mode']),
calculator_result: new Set(['calculator_id', 'market', 'debug_mode']),
advanced_open: new Set(['calculator_id', 'market', 'debug_mode']),
materials_view: new Set(['calculator_id', 'market', 'debug_mode']),
material_category_click: new Set(['calculator_id', 'market', 'material_category', 'debug_mode']),
affiliate_click: new Set(['calculator_id', 'market', 'material_category', 'affiliate_partner', 'debug_mode']),
pwa_install_available: new Set(['platform', 'debug_mode']),
pwa_install_button_click: new Set(['platform', 'debug_mode']),
pwa_install_accepted: new Set(['platform', 'debug_mode']),
pwa_install_dismissed: new Set(['platform', 'debug_mode']),
pwa_installed: new Set(['platform', 'debug_mode']),
ios_install_instructions_open: new Set(['platform', 'debug_mode']),
pwa_standalone_open: new Set(['platform', 'debug_mode']),
project_open: new Set(['action_source', 'debug_mode']),
project_item_add: new Set(['action_source', 'debug_mode']),
project_item_complete: new Set(['action_source', 'debug_mode']),
project_item_delete: new Set(['action_source', 'debug_mode']),
project_email_list: new Set(['action_source', 'debug_mode']),
project_list_copy: new Set(['action_source', 'debug_mode']),
project_list_print: new Set(['action_source', 'debug_mode']),
lead_cta_view: new Set(['lead_type', 'calculator_id', 'lead_variant', 'lead_partner', 'debug_mode']),
lead_cta_click: new Set(['lead_type', 'calculator_id', 'lead_variant', 'lead_partner', 'debug_mode']),
lead_form_start: new Set(['lead_type', 'calculator_id', 'lead_variant', 'lead_partner', 'debug_mode']),
lead_form_step2: new Set(['lead_type', 'calculator_id', 'lead_variant', 'lead_partner', 'debug_mode']),
lead_submit: new Set(['lead_type', 'calculator_id', 'lead_variant', 'lead_partner', 'debug_mode'])
});

function calculatorIdForPath(pathname) {
return CALCULATORS[pathname] || null;
}

function sanitizePagePath(locationLike) {
const pathname = typeof locationLike.pathname === 'string' && locationLike.pathname.startsWith('/')
? locationLike.pathname
: '/';
if (pathname === '/app/' && WEBAPP_HASHES.has(locationLike.hash)) return `${pathname}${locationLike.hash}`;
return pathname;
}

function sectionForPath(pathname) {
if (pathname === '/') return 'home';
if (pathname === '/3d-vloerplanner/' || calculatorIdForPath(pathname)) return 'calculator';
if (pathname.startsWith('/duurzaam-wonen') || pathname.startsWith('/zonnepanelen-') || pathname.startsWith('/thuisbatterij-') || pathname.startsWith('/salderen-') || pathname.startsWith('/isolatie-') || pathname.startsWith('/warmtepomp-')) return 'duurzaam';
if (pathname.startsWith('/digitale-waterpas')) return 'waterpas';
if (pathname.startsWith('/digitale-klusgereedschappen')) return 'klus';
if (pathname.startsWith('/app') || pathname.startsWith('/webapp')) return 'platform';
if (pathname.startsWith('/informatie') || pathname.startsWith('/privacybeleid') || pathname.startsWith('/contact')) return 'info';
return 'other';
}

function isSafePagePath(value) {
return typeof value === 'string'
&& value.startsWith('/')
&& value.length <= 220
&& !/[?\r\n]/.test(value)
&& (!value.includes('#') || (value.startsWith('/app/') && WEBAPP_HASHES.has(value.slice(value.indexOf('#')))));
}

function sanitizeEvent(name, parameters = {}) {
const allowedKeys = EVENT_PARAMETERS[name];
if (!allowedKeys || !parameters || typeof parameters !== 'object' || Array.isArray(parameters)) return null;
const keys = Object.keys(parameters);
if (keys.some((key) => !allowedKeys.has(key))) return null;
const clean = {};

for (const [key, value] of Object.entries(parameters)) {
if (key === 'calculator_id' && (CALCULATOR_IDS.has(value) || (name==='affiliate_click' && ['tuinaanleg','graszoden'].includes(value)) || (name.startsWith('studio_') && value === 'tuinaanleg') || (LEAD_EVENTS.includes(name) && ['materiaallijst', 'tuinaanleg', 'schutting', 'ophoogzand', 'graszoden', 'tuinhuis'].includes(value)))) clean[key] = value;
else if (key === 'site' && value === 'klusrekentools.nl') clean[key] = value;
else if (key === 'calculator' && CALCULATOR_IDS.has(value)) clean[key] = value;
else if (key === 'cta_name' && CTA_NAMES.has(value)) clean[key] = value;
else if (key === 'platform' && PLATFORMS.has(value)) clean[key] = value;
else if (key === 'market' && MARKETS.has(value)) clean[key] = value;
else if ((key === 'material_category' || key === 'affiliate_partner') && typeof value === 'string' && CATEGORY_SLUG.test(value)) clean[key] = value;
else if(key==='house_target' && typeof value==='string' && /^\/[a-z0-9-]+\/$/.test(value) && isSafePagePath(value))clean[key]=value;
else if (key==='house_mode' && ['image','3d'].includes(value)) clean[key]=value;
else if (key==='house_part' && ['dak','glas','muur','zon','deur','garage','erf','tuin','pomp'].includes(value)) clean[key]=value;
else if (key === 'action_source' && ACTION_SOURCES.has(value)) clean[key] = value;
else if (key === 'lead_partner' && ['bobex','slimster','werkspot'].includes(value)) clean[key] = value;
else if (key === 'lead_type' && LEAD_TYPES.has(value)) clean[key] = value;
else if (key === 'lead_variant' && LEAD_VARIANTS.has(value)) clean[key] = value;
else if (key === 'page_section' && PAGE_SECTIONS.has(value)) clean[key] = value;
else if (key === 'page_path' && isSafePagePath(value)) clean[key] = value;
else if (key === 'page_title' && typeof value === 'string' && value.length > 0 && value.length <= 160 && !/[\r\n]/.test(value)) clean[key] = value;
else if (key === 'debug_mode' && value === true) clean[key] = true;
else return null;
}

if(name.startsWith('house_') && (!clean.house_mode || (clean.house_target && !/^\/[a-z0-9-]+\/$/.test(clean.house_target)))) return null;
if (name === 'page_view' && (!clean.page_path || !clean.page_title || !clean.page_section)) return null;
if (name === 'app_cta_click' && (!clean.site || !clean.calculator)) return null;
if (name === 'cta_click' && !clean.cta_name) return null;
if (name.startsWith('calculator_') && !clean.calculator_id) return null;
if (name.startsWith('studio_') && !['laminaat','warmtepomp','tuinaanleg'].includes(clean.calculator_id)) return null;
if (['advanced_open', 'materials_view', 'material_category_click', 'affiliate_click'].includes(name) && !clean.calculator_id) return null;
if (['calculator_start', 'calculator_result', 'advanced_open', 'materials_view', 'material_category_click', 'affiliate_click'].includes(name) && !clean.market) return null;
if (name === 'material_category_click' && !clean.material_category) return null;
if (name === 'affiliate_click' && (!clean.material_category || !clean.affiliate_partner)) return null;
if (name.startsWith('lead_') && !clean.lead_type) return null;
if ((name.startsWith('pwa_') || name === 'ios_install_instructions_open') && !clean.platform) return null;
return { name, parameters: clean };
}

function isValidMeasurementId(value) {
return typeof value === 'string'
&& value !== 'G-XXXXXXXXXX'
&& /^G-[A-Z0-9]{6,}$/i.test(value);
}

function detectPlatform(navigatorLike = {}) {
const agent = navigatorLike.userAgent || '';
if (/iPad|iPhone|iPod/i.test(agent) || (navigatorLike.platform === 'MacIntel' && navigatorLike.maxTouchPoints > 1)) return 'ios';
if (/Android/i.test(agent)) return 'android';
return 'desktop';
}

function projectEventForAction(action) {
return PROJECT_EVENTS[action] || null;
}

function shouldTrackCalculatorClick(element) {
return Boolean(
element
&& element.tagName !== 'FORM'
&& element.dataset
&& element.dataset.analyticsAction === 'calculate'
);
}

function createAnalytics(dependencies) {
const {
getConsent,
measurementId,
loadGoogleTag,
gtag,
pageContext,
debugMode
} = dependencies;
let enabled = false;
let configured = false;
let scriptRequested = false;
let initialPageViewSent = false;

function track(name, parameters = {}) {
if (!enabled || !configured || getConsent() !== CONSENT_GRANTED) return false;
const withDebug = debugMode && name !== 'app_cta_click' ? { ...parameters, debug_mode: true } : parameters;
const event = sanitizeEvent(name, withDebug);
if (!event) return false;
gtag('event', event.name, {...event.parameters,...globalThis.krtPartnerEvent?.(event.name,event.parameters)});
return true;
}

function sendPageView(overridePath) {
const context = pageContext();
const path = overridePath || sanitizePagePath(context);
return track('page_view', {
page_path: path,
page_title: context.title,
page_section: sectionForPath(context.pathname)
});
}

function enable() {
if (getConsent() !== CONSENT_GRANTED || !isValidMeasurementId(measurementId)) return false;
enabled = true;
if (!scriptRequested) {
scriptRequested = true;
loadGoogleTag(measurementId);
}
if (!configured) {
const context = pageContext();
const safeLocation = `${String(context.origin || '').replace(/\/$/, '')}${sanitizePagePath({ pathname: context.pathname, hash: '' })}`;
gtag('js', new Date());
gtag('config', measurementId, {
send_page_view: false,
allow_google_signals: false,
allow_ad_personalization_signals: false,
page_location: safeLocation
});
configured = true;
}
if (!initialPageViewSent) initialPageViewSent = sendPageView();
return true;
}

function disable() {
enabled = false;
return true;
}

function initialize() {
if (getConsent() !== CONSENT_GRANTED) return false;
return enable();
}

return { initialize, enable, disable, track, sendPageView };
}

function createUsageTracker({ analytics, pathname, platform, standalone }) {
const calculatorId = calculatorIdForPath(pathname);
let installIsAvailable = false;
let calculatorOpenSent = false;
let projectOpenSent = false;
let installAvailableSent = false;
let standaloneOpenSent = false;
let iosInstructionsSent = false;

function trackContext() {
if (pathname === '/mijn-klussen/' && !projectOpenSent) {
projectOpenSent = analytics.track('project_open', { action_source: 'project' });
}
if (calculatorId && !calculatorOpenSent) {
calculatorOpenSent = analytics.track('calculator_open', { calculator_id: calculatorId });
}
if (installIsAvailable && !installAvailableSent) {
installAvailableSent = analytics.track('pwa_install_available', { platform });
}
if (standalone && !standaloneOpenSent) {
standaloneOpenSent = analytics.track('pwa_standalone_open', { platform });
}
if (pathname === '/webapp/' && platform === 'ios' && !iosInstructionsSent) {
iosInstructionsSent = analytics.track('ios_install_instructions_open', { platform });
}
}

function initialize() {
const result = analytics.initialize();
if (result) trackContext();
return result;
}

function enable() {
const result = analytics.enable();
if (result) trackContext();
return result;
}

function disable() {
return analytics.disable();
}

function installAvailable() {
installIsAvailable = true;
trackContext();
}

function installButtonClick() {
return analytics.track('pwa_install_button_click', { platform });
}

function installOutcome(outcome) {
if (outcome !== 'accepted' && outcome !== 'dismissed') return false;
return analytics.track(`pwa_install_${outcome}`, { platform });
}

function installed() {
return analytics.track('pwa_installed', { platform });
}

function ctaClick(ctaName) {
if (!CTA_NAMES.has(ctaName)) return false;
return analytics.track('cta_click', { cta_name: ctaName });
}

function appTabOpen(tabName) {
if (pathname !== '/app/' || !APP_TABS.has(tabName)) return false;
return analytics.sendPageView(`/app/#${tabName}`);
}

function calculatorCalculate() {
if (!calculatorId) return false;
return analytics.track('calculator_calculate', { calculator_id: calculatorId });
}

function calculatorSaveToProject() {
if (!calculatorId) return false;
return analytics.track('calculator_save_to_project', { calculator_id: calculatorId, action_source: 'calculator' });
}

function projectAction(detail = {}) {
if (detail.action === 'open' && pathname === '/mijn-klussen/') {
trackContext();
return projectOpenSent;
}
const eventName = projectEventForAction(detail.action);
if (!eventName) return false;
const source = ACTION_SOURCES.has(detail.action_source) ? detail.action_source : 'project';
return analytics.track(eventName, { action_source: source });
}

return {
initialize,
enable,
disable,
installAvailable,
installButtonClick,
installOutcome,
installed,
ctaClick,
appTabOpen,
calculatorCalculate,
calculatorSaveToProject,
projectAction
};
}

function bootstrapBrowser(root, document) {
const local = ['127.0.0.1','localhost','[::1]'].includes(root.location.hostname);
if (local) root.__proefEvents = [];
const consent = root.KlusConsent;
const getConsent = () => consent && typeof consent.getState === 'function' ? consent.getState() : 'denied';
const platform = detectPlatform(root.navigator || {});
const standalone = Boolean(
(typeof root.matchMedia === 'function' && root.matchMedia('(display-mode: standalone)').matches)
|| (root.navigator && root.navigator.standalone === true)
);
let debugMode = false;
try {
debugMode = root.localStorage.getItem('klusrekentools_analytics_debug') === '1';
} catch (_) {
}

const analytics = createAnalytics({
getConsent,
measurementId: GA4_MEASUREMENT_ID,
loadGoogleTag: (measurementId) => {
if (local || document.getElementById('krt-ga4-script')) return;
const script = document.createElement('script');
script.id = 'krt-ga4-script';
script.async = true;
script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
document.head.appendChild(script);
},
gtag: function gtagCommand() {
if (local) {
  if (arguments[0] === 'event' && getConsent() === CONSENT_GRANTED) {
    if (root.__proefEvents.length >= 100) root.__proefEvents.shift();
    root.__proefEvents.push({name:arguments[1], parameters:arguments[2]});
  }
  return;
}
if (typeof root.gtag === 'function') root.gtag.apply(root, arguments);
},
pageContext: () => ({
pathname: root.location.pathname,
hash: root.location.hash,
origin: root.location.origin,
title: document.title
}),
debugMode
});
const tracker = createUsageTracker({
analytics,
pathname: root.location.pathname,
platform,
standalone
});

root.addEventListener('klusrekentools:consent', (event) => {
if (event.detail && event.detail.analytics === CONSENT_GRANTED) tracker.enable();
else tracker.disable();
});

document.addEventListener('click', (event) => {
const target = event.target && typeof event.target.closest === 'function' ? event.target : null;
if (!target) return;
if (target.closest('a[data-etsy-link]')) analytics.track('etsy_click', {});
if (target.closest('a[data-app-material-list]')) {
analytics.track('app_cta_click', {
site: 'klusrekentools.nl',
calculator: calculatorIdForPath(root.location.pathname)
});
}
const installButton = target.closest('[data-install-button]');
if (installButton) {
tracker.ctaClick('install_webapp');
tracker.installButtonClick();
}
const cta = target.closest('[data-analytics-cta]');
if (cta && (!installButton || cta.dataset.analyticsCta !== 'install_webapp')) tracker.ctaClick(cta.dataset.analyticsCta);
const tab = target.closest('[data-app-tab]');
if (tab) tracker.appTabOpen(tab.dataset.appTab);
const calculatorAction = target.closest('[data-analytics-action]');
if (shouldTrackCalculatorClick(calculatorAction)) tracker.calculatorCalculate();
if (calculatorAction && calculatorAction.dataset.analyticsAction === 'save-to-project') tracker.calculatorSaveToProject();
const projectAction = target.closest('[data-analytics-project]');
if (projectAction) tracker.projectAction({
action: projectAction.dataset.analyticsProject,
action_source: projectAction.dataset.analyticsSource
});
});

document.addEventListener('submit', (event) => {
const form = event.target;
if (form && form.dataset && form.dataset.analyticsAction === 'calculate') tracker.calculatorCalculate();
});

root.addEventListener('beforeinstallprompt', (event) => {
tracker.installAvailable();
if (event.userChoice && typeof event.userChoice.then === 'function') {
event.userChoice.then((choice) => tracker.installOutcome(choice && choice.outcome)).catch(() => undefined);
}
});
root.addEventListener('appinstalled', () => tracker.installed());
root.addEventListener('klusrekentools:project-action', (event) => tracker.projectAction(event.detail));
root.addEventListener('klusrekentools:calculator-action', (event) => {
if (event.detail && event.detail.action === 'save_to_project') tracker.calculatorSaveToProject();
if (event.detail && event.detail.action === 'calculate') tracker.calculatorCalculate();
});

tracker.initialize();
return {
track: analytics.track,
sendPageView: analytics.sendPageView,
projectAction: tracker.projectAction,
calculatorSaveToProject: tracker.calculatorSaveToProject
};
}

return {
GA4_MEASUREMENT_ID,
EVENT_PARAMETERS,
CALCULATORS,
CTA_NAMES,
LEAD_TYPES,
LEAD_VARIANTS,
LEAD_EVENTS,
PLATFORMS,
MARKETS,
ACTION_SOURCES,
calculatorIdForPath,
sanitizePagePath,
sanitizeEvent,
sectionForPath,
isValidMeasurementId,
detectPlatform,
projectEventForAction,
shouldTrackCalculatorClick,
createAnalytics,
createUsageTracker,
bootstrapBrowser
};
});

;(function(){
if(typeof window==='undefined'||!window.document||!window.location)return;
if(['127.0.0.1','localhost','[::1]'].includes(location.hostname))return;
const path=location.pathname, business=path==='/voor-makelaars/', buyer=path==='/woningdossier/';
const params=new URLSearchParams(location.search);
const granted=()=>window.KlusConsent?.getState()==='granted';
const bot=/bot|preview|spider|crawler|headless/i.test(navigator.userAgent)||navigator.webdriver;
let office=null,ready=false;
const seen=new Set(), storage='krt-klus-herkomst';
function post(payload){
return fetch('/m/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true,referrerPolicy:'no-referrer'});
}
function context(){
if(!granted()||bot||office?.test||(!office&&!business))return null;
return office?{partner_id:office.code,campaign_id:'woningdossier_sleuteloverdracht',campaign_version:office.k,flyer_version:office.v,distribution_channel:office.c,source:'makelaar'}:{source:'voor_makelaars'};
}
function record(event,existing=false){
const attrs=context();
if(!attrs||seen.has(event)||document.visibilityState==='prerender')return attrs;
seen.add(event);
if(!existing)window.gtag?.('event','partner_'+event,attrs);
if(office)post({action:'event',consent:true,event,code:office.code,v:office.v,k:office.k,c:office.c}).catch(()=>{});
return attrs;
}
window.krtPartnerEvent=function(name,data){
const event=({lead_form_start:'quote_start',lead_submit:'quote_submit',woningdossier_budget_berekend:'budget_calculation',woningdossier_offerte_doorklik:'quote_click'})[name]||
(name==='cta_click'&&data?.cta_name==='woningdossier_download'?'play_click':null);
if(event)return record(event,true)||{};
return {};
};
function view(){
if(!granted()){if(office)try{sessionStorage.removeItem(storage)}catch{}return}
if(document.visibilityState!=='visible'||['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type))return;
if(business||buyer&&ready){
record('landing_view');
if(['qr','pdf'].includes(office?.c))record('qr_visit');
}
}
addEventListener('klusrekentools:consent',view);
document.addEventListener('visibilitychange',view);
async function resolveOffice(source){
const {code,c,v,k}=source;
if(!/^[A-F0-9]{20}$/.test(code)||!['qr','pdf','web','mail'].includes(c)||!/^\d{1,6}$/.test(v)||!/^\d{1,3}$/.test(k))return;
const r=await fetch('/m/?'+new URLSearchParams({p:code,c,v,k}),{referrerPolicy:'no-referrer'});
if(!r.ok)return;
const data=await r.json();
if(data?.code!==code)return;
office=data;ready=true;
if(buyer){
const head=document.querySelector('#main .section-head');
head.querySelector('h1').textContent='Gefeliciteerd met uw nieuwe woning.';
head.querySelector('.eyebrow').textContent='Woningdossier via '+office.name;
head.querySelector('p').textContent='Loop de zes stappen na en bereken wat u per maand kunt reserveren. U hebt hiervoor geen app nodig.';
document.getElementById('main').classList.add('welkom');
document.getElementById('voor-kantoren').hidden=true;
view();
}
}
if(buyer){
const ua=navigator.userAgent;
const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const head=document.querySelector('#main .section-head');
if(ios||params.has('utm_content'))document.querySelector('.platform-header [data-analytics-cta="download_android"]')?.remove();
if(ios&&head){
document.querySelectorAll('[data-analytics-cta="woningdossier_download"]').forEach(a=>a.remove());
head.querySelector('p:last-child')?.remove();
const grid=document.querySelector('#main .tool-grid');
const info=document.querySelector('#main > section.section-light');
if(grid&&info){
const fold=document.createElement('details');
fold.id='ios-app';
fold.innerHTML='<summary>Wat kan de Android-app nog meer?</summary>';
info.before(fold);
fold.append(grid,info);
}
}
document.querySelector('#eerste-weken')?.addEventListener('change',()=>record('checklist_open'));
}
if(buyer&&params.has('utm_content')){
resolveOffice({code:params.get('utm_content'),c:params.get('utm_medium'),k:params.get('k'),v:params.get('v')}).catch(()=>{});
document.querySelector('#eerste-weken a')?.addEventListener('click',()=>record('checklist_open'));
document.addEventListener('click',e=>{
const a=e.target.closest('a');
if(!office||!granted()||a?.origin!==location.origin||!a.pathname.endsWith('-berekenen/'))return;
if(a.id!=='budget-quote')record('calculator_click');
try{sessionStorage.setItem(storage,JSON.stringify({...office,name:undefined,path:a.pathname,until:Date.now()+1800000}))}catch{}
},true);
}else if(granted()&&path.endsWith('-berekenen/')){
try{
const data=JSON.parse(sessionStorage.getItem(storage));
sessionStorage.removeItem(storage);
if(data?.path===path&&data.until>Date.now()&&document.referrer.startsWith(location.origin+'/woningdossier/'))resolveOffice(data).catch(()=>{});
}catch{}
}
if(business){
view();
document.querySelector('a[download][href$=".pdf"]')?.addEventListener('click',()=>record('flyer_download'));
const f=document.querySelector('#office-form');
f?.addEventListener('submit',async e=>{
e.preventDefault();
const status=f.querySelector('[role=status]'),button=f.querySelector('button');
if(button.disabled)return;
button.disabled=true;
try{
const r=await post({action:'apply',...Object.fromEntries(new FormData(f))});
if(!r.ok)throw Error(r.status===429?'Er zijn te veel pogingen gedaan. Probeer het over een uur opnieuw.':r.status===422?'Controleer de ingevulde velden en het webadres.':'De aanvraag kon niet worden opgeslagen. Mail info@klusrekentools.nl.');
const result=await r.json();
if(!result.ok)throw Error('Probeer het later opnieuw.');
if(result.fresh)record('application_submit');
f.reset();
status.textContent=result.fresh?'Uw aanvraag is ontvangen. Wij beoordelen de gegevens en reageren per e-mail.':'Uw bestaande aanvraag is bijgewerkt. Wij reageren per e-mail.';
}catch(error){button.disabled=false;status.textContent=error instanceof TypeError?'Geen verbinding. Probeer het opnieuw.':error.message}
status.focus();
});
}
})();
