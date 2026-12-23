// Nexvera - app.js - FIXED IP Grabber (3 fallbacks + timeout) + Searchable Country
const COUNTRIES = [
  {name:'Nigeria',code:'NG',currency:'NGN',symbol:'₦',flag:'🇳🇬',rate:1550},
  {name:'United States',code:'US',currency:'USD',symbol:'$',flag:'🇺🇸',rate:1},
  {name:'United Kingdom',code:'GB',currency:'GBP',symbol:'£',flag:'🇬🇧',rate:0.79},
  {name:'Ghana',code:'GH',currency:'GHS',symbol:'GH₵',flag:'🇬🇭',rate:15},
  {name:'Kenya',code:'KE',currency:'KES',symbol:'KSh',flag:'🇰🇪',rate:130},
  {name:'South Africa',code:'ZA',currency:'ZAR',symbol:'R',flag:'🇿🇦',rate:18.5},
  {name:'India',code:'IN',currency:'INR',symbol:'₹',flag:'🇮🇳',rate:83},
  {name:'Canada',code:'CA',currency:'CAD',symbol:'$',flag:'🇨🇦',rate:1.36},
  {name:'Australia',code:'AU',currency:'AUD',symbol:'$',flag:'🇦🇺',rate:1.52},
  {name:'Germany',code:'DE',currency:'EUR',symbol:'€',flag:'🇩🇪',rate:0.92},
  {name:'France',code:'FR',currency:'EUR',symbol:'€',flag:'🇫🇷',rate:0.92},
  {name:'United Arab Emirates',code:'AE',currency:'AED',symbol:'د.إ',flag:'🇦🇪',rate:3.67},
  {name:'Brazil',code:'BR',currency:'BRL',symbol:'R$',flag:'🇧🇷',rate:5.0},
  {name:'China',code:'CN',currency:'CNY',symbol:'¥',flag:'🇨🇳',rate:7.2},
  {name:'Egypt',code:'EG',currency:'EGP',symbol:'£',flag:'🇪🇬',rate:48},
  {name:'Philippines',code:'PH',currency:'PHP',symbol:'₱',flag:'🇵🇭',rate:56},
  {name:'Pakistan',code:'PK',currency:'PKR',symbol:'₨',flag:'🇵🇰',rate:278},
  {name:'Bangladesh',code:'BD',currency:'BDT',symbol:'৳',flag:'🇧🇩',rate:110},
  {name:'Tanzania',code:'TZ',currency:'TZS',symbol:'TSh',flag:'🇹🇿',rate:2600},
  {name:'Uganda',code:'UG',currency:'UGX',symbol:'USh',flag:'🇺🇬',rate:3800},
  {name:'Zambia',code:'ZM',currency:'ZMW',symbol:'K',flag:'🇿🇲',rate:27},
  {name:'Zimbabwe',code:'ZW',currency:'ZWL',symbol:'$',flag:'🇿🇼',rate:6500},
  {name:'Cameroon',code:'CM',currency:'XAF',symbol:'FCFA',flag:'🇨🇲',rate:600},
  {name:"Côte d'Ivoire",code:'CI',currency:'XOF',symbol:'CFA',flag:'🇨🇮',rate:600},
  {name:'Senegal',code:'SN',currency:'XOF',symbol:'CFA',flag:'🇸🇳',rate:600},
  {name:'Ethiopia',code:'ET',currency:'ETB',symbol:'Br',flag:'🇪🇹',rate:125},
  {name:'Rwanda',code:'RW',currency:'RWF',symbol:'RF',flag:'🇷🇼',rate:1350},
  {name:'Botswana',code:'BW',currency:'BWP',symbol:'P',flag:'🇧🇼',rate:13.5},
  {name:'Namibia',code:'NA',currency:'NAD',symbol:'$',flag:'🇳🇦',rate:18.5},
  {name:'Mozambique',code:'MZ',currency:'MZN',symbol:'MT',flag:'🇲🇿',rate:63},
  {name:'Angola',code:'AO',currency:'AOA',symbol:'Kz',flag:'🇦🇴',rate:830},
  {name:'Morocco',code:'MA',currency:'MAD',symbol:'DH',flag:'🇲🇦',rate:10},
  {name:'Algeria',code:'DZ',currency:'DZD',symbol:'DA',flag:'🇩🇿',rate:132},
  {name:'Tunisia',code:'TN',currency:'TND',symbol:'DT',flag:'🇹🇳',rate:3.1},
  {name:'Spain',code:'ES',currency:'EUR',symbol:'€',flag:'🇪🇸',rate:0.92},
  {name:'Italy',code:'IT',currency:'EUR',symbol:'€',flag:'🇮🇹',rate:0.92},
  {name:'Netherlands',code:'NL',currency:'EUR',symbol:'€',flag:'🇳🇱',rate:0.92},
  {name:'Belgium',code:'BE',currency:'EUR',symbol:'€',flag:'🇧🇪',rate:0.92},
  {name:'Switzerland',code:'CH',currency:'CHF',symbol:'CHF',flag:'🇨🇭',rate:0.88},
  {name:'Sweden',code:'SE',currency:'SEK',symbol:'kr',flag:'🇸🇪',rate:10.5},
  {name:'Norway',code:'NO',currency:'NOK',symbol:'kr',flag:'🇳🇴',rate:10.6},
  {name:'Denmark',code:'DK',currency:'DKK',symbol:'kr',flag:'🇩🇰',rate:6.9},
  {name:'Poland',code:'PL',currency:'PLN',symbol:'zł',flag:'🇵🇱',rate:3.9},
  {name:'Turkey',code:'TR',currency:'TRY',symbol:'₺',flag:'🇹🇷',rate:34},
  {name:'Russia',code:'RU',currency:'RUB',symbol:'₽',flag:'🇷🇺',rate:90},
  {name:'Ukraine',code:'UA',currency:'UAH',symbol:'₴',flag:'🇺🇦',rate:41},
  {name:'Japan',code:'JP',currency:'JPY',symbol:'¥',flag:'🇯🇵',rate:150},
  {name:'South Korea',code:'KR',currency:'KRW',symbol:'₩',flag:'🇰🇷',rate:1350},
  {name:'Indonesia',code:'ID',currency:'IDR',symbol:'Rp',flag:'🇮🇩',rate:15800},
  {name:'Malaysia',code:'MY',currency:'MYR',symbol:'RM',flag:'🇲🇾',rate:4.4},
  {name:'Singapore',code:'SG',currency:'SGD',symbol:'$',flag:'🇸🇬',rate:1.35},
  {name:'Thailand',code:'TH',currency:'THB',symbol:'฿',flag:'🇹🇭',rate:35},
  {name:'Vietnam',code:'VN',currency:'VND',symbol:'₫',flag:'🇻🇳',rate:24500},
  {name:'Mexico',code:'MX',currency:'MXN',symbol:'$',flag:'🇲🇽',rate:17},
  {name:'Argentina',code:'AR',currency:'ARS',symbol:'$',flag:'🇦🇷',rate:1000},
  {name:'Chile',code:'CL',currency:'CLP',symbol:'$',flag:'🇨🇱',rate:950},
  {name:'Colombia',code:'CO',currency:'COP',symbol:'$',flag:'🇨🇴',rate:4100},
  {name:'Peru',code:'PE',currency:'PEN',symbol:'S/',flag:'🇵🇪',rate:3.7},
  {name:'New Zealand',code:'NZ',currency:'NZD',symbol:'$',flag:'🇳🇿',rate:1.65},
  {name:'Ireland',code:'IE',currency:'EUR',symbol:'€',flag:'🇮🇪',rate:0.92},
  {name:'Portugal',code:'PT',currency:'EUR',symbol:'€',flag:'🇵🇹',rate:0.92},
  {name:'Austria',code:'AT',currency:'EUR',symbol:'€',flag:'🇦🇹',rate:0.92},
  {name:'Greece',code:'GR',currency:'EUR',symbol:'€',flag:'🇬🇷',rate:0.92},
  {name:'Israel',code:'IL',currency:'ILS',symbol:'₪',flag:'🇮🇱',rate:3.7},
  {name:'Saudi Arabia',code:'SA',currency:'SAR',symbol:'﷼',flag:'🇸🇦',rate:3.75},
  {name:'Qatar',code:'QA',currency:'QAR',symbol:'QR',flag:'🇶🇦',rate:3.64},
  {name:'Kuwait',code:'KW',currency:'KWD',symbol:'KD',flag:'🇰🇼',rate:0.31},
  {name:'Bahrain',code:'BH',currency:'BHD',symbol:'BD',flag:'🇧🇭',rate:0.38},
  {name:'Oman',code:'OM',currency:'OMR',symbol:'﷼',flag:'🇴🇲',rate:0.38},
  {name:'Jordan',code:'JO',currency:'JOD',symbol:'JD',flag:'🇯🇴',rate:0.71},
  {name:'Lebanon',code:'LB',currency:'LBP',symbol:'£',flag:'🇱🇧',rate:89500},
  {name:'Iraq',code:'IQ',currency:'IQD',symbol:'IQD',flag:'🇮🇶',rate:1310},
  {name:'Nepal',code:'NP',currency:'NPR',symbol:'₨',flag:'🇳🇵',rate:133},
  {name:'Sri Lanka',code:'LK',currency:'LKR',symbol:'Rs',flag:'🇱🇰',rate:295},
  {name:'Myanmar',code:'MM',currency:'MMK',symbol:'K',flag:'🇲🇲',rate:2100},
  {name:'Cambodia',code:'KH',currency:'KHR',symbol:'៛',flag:'🇰🇭',rate:4050},
  {name:'Jamaica',code:'JM',currency:'JMD',symbol:'$',flag:'🇯🇲',rate:157},
  {name:'Trinidad and Tobago',code:'TT',currency:'TTD',symbol:'$',flag:'🇹🇹',rate:6.8},
  {name:'Barbados',code:'BB',currency:'BBD',symbol:'$',flag:'🇧🇧',rate:2},
  {name:'Haiti',code:'HT',currency:'HTG',symbol:'G',flag:'🇭🇹',rate:132},
  {name:'Dominican Republic',code:'DO',currency:'DOP',symbol:'RD$',flag:'🇩🇴',rate:59},
];

function findCountry(codeOrName){
  if(!codeOrName) return null;
  const q = String(codeOrName).trim().toLowerCase();
  return COUNTRIES.find(c=>c.code.toLowerCase()===q) || COUNTRIES.find(c=>c.name.toLowerCase()===q) || null;
}
function applyCountry(c, save){
  if(!c) return;
  const sel = document.getElementById('countrySelect');
  if(sel) sel.value = (c.flag||'') + ' ' + c.name + ' • ' + c.currency;
  const label = document.getElementById('countryLabel');
  if(label) label.textContent = '📍 ' + c.name + ' • Currency: ' + c.currency + ' (' + c.symbol + ')';
  if(save !== false){
    localStorage.setItem('nexvera_country', c.name);
    localStorage.setItem('nexvera_country_code', c.code);
    localStorage.setItem('nexvera_currency', c.currency);
    localStorage.setItem('nexvera_symbol', c.symbol);
    localStorage.setItem('nexvera_rate', String(c.rate));
    localStorage.setItem('nexvera_country_auto', '1');
  }
  updateCalculatorCurrency(c);
  renderCountryOptions('');
}
function updateCalculatorCurrency(c){
  const sym = c ? c.symbol : '$';
  const amt = Number(document.getElementById('loanAmount')?.value || 5000);
  const months = Number(document.getElementById('loanMonths')?.value || 3);
  const rate = 0.05;
  const total = amt * (1 + rate);
  const monthly = total / months;
  const fmt = n => sym + Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const set = (id, txt) => { const el=document.getElementById(id); if(el) el.textContent=txt; };
  set('heroMax', fmt(500000)); set('heroMax2', fmt(500000)); set('heroMin', fmt(100));
  set('minLabel', fmt(100)); set('maxLabel', fmt(500000)); set('amountLabel', fmt(amt));
  set('monthlyPay', fmt(monthly)); set('totalPay', `Total: ${fmt(total)} • Interest: 5%`);
}
// SEARCHABLE LIST
function renderCountryOptions(filter){
  const box = document.getElementById('countryOptions'); if(!box) return;
  const q = (filter||'').toLowerCase().trim();
  const list = q ? COUNTRIES.filter(c=>c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.currency.toLowerCase().includes(q)) : COUNTRIES;
  if(!list.length){ box.innerHTML = '<div style="padding:12px;font-size:13px;color:#64748b">No country found for "'+filter+'"</div>'; return; }
  const current = localStorage.getItem('nexvera_country_code') || '';
  box.innerHTML = list.map(c=>`<div class="country-opt ${c.code===current?'active':''}" onclick="changeCountryManually('${c.code}')"><span>${c.flag} ${c.name}</span><small>${c.currency} • ${c.symbol}</small></div>`).join('');
}
function filterCountries(q){ renderCountryOptions(q); }
function toggleCountryList(open){
  const l = document.getElementById('countryList'); if(!l) return;
  l.classList.add('show');
  const s = document.getElementById('countrySearch'); if(s){ s.value=''; renderCountryOptions(''); setTimeout(()=>s.focus(),50); }
}
function changeCountryManually(code){
  const c = findCountry(code); if(!c) return;
  applyCountry(c, true);
  const l = document.getElementById('countryList'); if(l) l.classList.remove('show');
  // Do NOT re-detect - user choice wins
  localStorage.setItem('nexvera_country_manual', '1');
}
window.toggleCountryList = toggleCountryList;
window.filterCountries = filterCountries;
window.changeCountryManually = changeCountryManually;

// IP GRABBER - 3 fallbacks + timeout, never hangs
async function fetchWithTimeout(url, ms){
  const ctrl = new AbortController();
  const t = setTimeout(()=>ctrl.abort(), ms);
  try{ const r = await fetch(url, {signal: ctrl.signal}); clearTimeout(t); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  catch(e){ clearTimeout(t); throw e; }
}
function guessFromTimezone(){
  try{
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = (navigator.language||'en').toLowerCase();
    // Map common timezones / languages to country
    if(tz.includes('Lagos')||tz.includes('Africa/Lagos')||lang==='en-ng') return findCountry('NG');
    if(tz.includes('Johannesburg')||tz.includes('Africa/Johannesburg')) return findCountry('ZA');
    if(tz.includes('Accra')) return findCountry('GH');
    if(tz.includes('Nairobi')) return findCountry('KE');
    if(tz.includes('London')||tz.includes('Europe/London')) return findCountry('GB');
    if(tz.includes('New_York')||tz.includes('America/New_York')||tz.includes('America/Chicago')||tz.includes('America/Los_Angeles')) return findCountry('US');
    if(tz.includes('Toronto')) return findCountry('CA');
    if(tz.includes('Sydney')) return findCountry('AU');
    if(tz.includes('Berlin')) return findCountry('DE');
    if(tz.includes('Paris')) return findCountry('FR');
    if(tz.includes('Mumbai')||tz.includes('Kolkata')||tz.includes('Asia/Kolkata')) return findCountry('IN');
    if(tz.includes('Dubai')) return findCountry('AE');
    if(tz.includes('Amman')||tz.includes('Asia/Amman')) return findCountry('JO');
  }catch(e){}
  return null;
}
async function detectCountry(){
  // 1. If user already picked manually, respect it - do NOT overwrite
  if(localStorage.getItem('nexvera_country_manual')==='1'){
    const saved = findCountry(localStorage.getItem('nexvera_country_code'));
    if(saved){ applyCountry(saved, false); return; }
  }
  // 2. If we already auto-detected before, use it fast, then re-check in background
  const savedCode = localStorage.getItem('nexvera_country_code');
  if(savedCode && localStorage.getItem('nexvera_country_auto')==='1'){
    const saved = findCountry(savedCode);
    if(saved) applyCountry(saved, false);
  }
  // 3. Try IP APIs in order - each with 4s timeout
  let detected = null;
  try{ const d = await fetchWithTimeout('https://ipwho.is/', 4000); if(d && d.country_code) detected = findCountry(d.country_code); }catch(e){ console.log('ipwho.is failed', e.message); }
  if(!detected){
    try{ const d = await fetchWithTimeout('https://ipapi.co/json/', 4000); if(d && d.country_code) detected = findCountry(d.country_code); }catch(e){ console.log('ipapi.co failed', e.message); }
  }
  if(!detected){
    try{ const d = await fetchWithTimeout('https://ip-api.com/json/?fields=countryCode', 4000); if(d && d.countryCode) detected = findCountry(d.countryCode); }catch(e){ console.log('ip-api.com failed', e.message); }
  }
  // 4. Fallback: timezone / language
  if(!detected) detected = guessFromTimezone();
  // 5. Last fallback: Nigeria (your biggest market) so it never stays on "Detecting..."
  if(!detected) detected = findCountry('NG');
  if(detected) applyCountry(detected, true);
}
// Calculator listeners
document.addEventListener('DOMContentLoaded', ()=>{
  renderCountryOptions('');
  detectCountry();
  const amtEl = document.getElementById('loanAmount');
  const monEl = document.getElementById('loanMonths');
  const refresh = ()=>{ const c = findCountry(localStorage.getItem('nexvera_country_code')) || findCountry('US'); updateCalculatorCurrency(c); };
  if(amtEl) amtEl.addEventListener('input', refresh);
  if(monEl) monEl.addEventListener('change', refresh);
});