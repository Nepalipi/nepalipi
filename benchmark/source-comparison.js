// Use fixed paired populations; rank the observed metric without ownership boosts.
import {setWordComparison, toolMetadata, toolName} from './word-comparison.js?v=flask-20261209';
import {sentenceSuite} from './sentence-comparison.js';

const $=id=>document.getElementById(id);
const compact=document.body.dataset.comparison==='compact';
const [{default:data},{default:sentences},{default:nepType017},{default:nepType018},{default:transliterationLM}]=await Promise.all([
  import(compact?'./large-comparison-2.4.8-v2.js':'./source-comparison-2.4.8-v2.js'),
  compact?import('./long-sentences-2.4.8-v2.js'):Promise.resolve({default:null}),
  compact?import('./neptype-0.1.7-v1.js'):Promise.resolve({default:[]}),
  compact?import('./neptype-0.1.8-v1.js'):Promise.resolve({default:[]}),
  compact?import('./transliterationlm-v1.js'):Promise.resolve({default:[]})
]).catch(error=>{
  const status=$('benchmark-status');
  if(status){
    document.body.dataset.results='error';
    status.textContent='The default scores are shown above. Refresh to try loading the interactive results again.';
    status.hidden=false;
  }
  throw error;
});
const suites=sentences?[...data.suites,sentenceSuite(sentences)]:data.suites;
const cloudVerificationDate='7 Dec 2026';
const published=[
  {id:'neptype',label:'NepType',version:'0.1.7',entries:nepType017,website:'https://neptype.com/',
    source:'https://github.com/Nepalipi/transliteration-benchmark/issues/1',observedLabel:'Observed 6 Dec 2026',
    configuration:'Benchmark v1.1.0. The public sets informed development. The packed dictionary includes benchmark reference spellings.'},
  {id:'neptype-018',label:'NepType',version:'0.1.8',entries:nepType018,website:'https://neptype.com/',
    source:'https://github.com/Nepalipi/transliteration-benchmark/issues/2',observedLabel:'Observed 8 Dec 2026',
    configuration:'Benchmark v1.1.0. The public sets informed development. The engine used its full dictionary, which contains all 3,951 benchmark reference spellings.'},
  {id:'transliterationlm',label:'TransliterationLM',version:'7 Dec 2026',entries:transliterationLM,
    profileLabels:{full:'Full',tiny:'Tiny'},
    website:'https://transliterationlm.pages.dev/#write',source:'https://transliterationlm.pages.dev/#write',
    observedLabel:'Observed 7 Dec 2026',
    configuration:'Benchmark v1.1.0. Deployed worker and model files pinned by SHA-256. Training exposure is unknown.'},
];
for(const set of suites){
  if(!compact)break;
  const sentence=set.kind==='sentence';
  set.providers=[...(set.providers??data.providers)];
  for(const {id:tool,label,version,entries,profileLabels,website,source,observedLabel,configuration} of published)for(const entry of entries){
    const methods=sentence?Object.keys(entry.sentenceScores).map(method=>
      [method,method==='editor'?'Engine document conversion':'Word composition']):[['words','']];
    for(const [method,methodLabel] of methods){
      const id=tool+'-'+entry.key+'-'+method;
      const result=sentence?entry.sentenceScores[method]:entry.wordScores[set.id];
      const profileLabel=profileLabels?.[entry.key]??entry.label;
      set.providers.push({
        id,label:label+' · '+profileLabel,version,candidates:sentence?1:5,methodLabel,website,source,
        experimental:tool==='transliterationlm',
        configuration:configuration+' '+(method==='editor'?'Direct engine document API.':sentence?'Isolated-word composition.':'First five distinct suggestions scored.'),
      });
      set.observations[id]={
        summary:result.summary,categories:result.categories,available:true,
        observedLabel,errors:{},
        outputs:set.cases.map(test=>sentence?[result.outputs[test.id]]:entry.words[test.id]),
      };
    }
  }
}
const withinThree=compact?null:(await import('./within-three-2.4.8-v1.js')).default;
const providers=()=>(suite().providers??data.providers).filter(p=>!compact||!['previous','writer-2.2'].includes(p.id)).map(p=>p.id==='current'?{...p,label:'Nepalipi',experimental:compact}:p);
const make=(tag,text,className)=>{
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(className)el.className=className;
  return el;
};
const percent=value=>(value*100).toFixed(2)+'%';
const timestamp=value=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Stockholm',timeZoneName:'short'}).format(new Date(value));
const observedRange=o=>o.observedAt?timestamp(o.observedAt)+(o.observedUntil&&o.observedUntil!==o.observedAt?' – '+timestamp(o.observedUntil):''):'Not captured';
const suite=()=>suites.find(s=>s.id===$('comparison-set').value);
const title=p=>p.label+' · '+p.version;
function options(id,values){
  const select=$(id),button=select.querySelector(':scope > button');
  select.replaceChildren(...(button?[button]:[]),...values.map(([value,label])=>{
    const o=make('option',label);o.value=value;return o;
  }));
}
function renderWord(){
  if(!$('comparison-word'))return;
  const s=suite(),c=s.cases.find(c=>c.id===$('comparison-word').value),index=s.cases.indexOf(c);
  $('comparison-expected').textContent='Expected spelling: '+c.references.join(' / ')+' · '+c.id;
  $('comparison-expected').lang='ne';
  $('comparison-outcomes').replaceChildren(...providers().map(p=>{
    const o=s.observations[p.id],values=o.outputs[index],row=make('div',undefined,'source-outcome');
    row.dataset.source=p.id;
    const heading=make('div',undefined,'outcome-heading');
    heading.append(make('strong',title(p)));
    if(!o.available){heading.append(make('span','Not captured'));row.append(heading);return row;}
    const rank=values.findIndex(t=>c.references.includes(t))+1;
    heading.append(make('span',rank===1?'First match':rank?'Reference at choice '+rank:'No reference match',rank?'outcome-match':'outcome-miss'));
    row.append(heading);
    const list=make('ol',undefined,'source-candidates');list.lang='ne';
    for(const t of values)list.append(make('li',t,c.references.includes(t)?'reference-match':undefined));
    row.append(list);
    if(o.errors[c.id])row.append(make('p','Recorded error: '+o.errors[c.id]));
    else if(!values.length)row.append(make('p','No candidates returned.'));
    return row;
  }));
}
function renderTable(){
  const s=suite(),category=$('comparison-category')?.value??'all',metric=$('comparison-metric').value;
  const cases=category==='all'?s.cases:s.cases.filter(c=>c.category===category);
  if(compact){document.body.dataset.metric=metric;document.body.dataset.kind=s.kind??'word';}
  const added=withinThree?.suites.find(set=>set.id===s.id);
  const rows=providers().map(p=>{
    const o=s.observations[p.id],three=added?.observations[p.id];
    const score=category==='all'?o.summary:o.categories[category];
    return {p,o,score:score?{...score,...(three?(category==='all'?three.summary:three.categories[category]):{})}:null};
  });
  rows.sort((a,b)=>(!a.score||!b.score)?Number(!a.score)-Number(!b.score):['cer','wer'].includes(metric)?a.score[metric]-b.score[metric]:b.score[metric]-a.score[metric]);
  let last=null,rank=0;
  $('comparison-rows').replaceChildren(...rows.map(({p,o,score},i)=>{
    const tr=make('tr');tr.dataset.source=p.id;
    if(score&&score[metric]!==last){rank=i+1;last=score[metric];}
    tr.append(make('td',score?String(rank):'—','source-rank'));
    const name=make('th');name.scope='row';
    const metadata=compact?(s.kind==='sentence'?(p.methodLabel?p.version+' · '+p.methodLabel:p.mode==='editor'?'Editor typing':'Word composition'):(p.kind==='External cloud snapshot'?cloudVerificationDate:p.version)):p.version+' · '+(p.id==='current'?'Latest recorded engine':p.kind);
    name.append(toolName(p),toolMetadata(p,'span',metadata));
    if(o.observedLabel!=='Observed '+p.version){
      const observed=make('small',o.observedLabel??(o.observedAt?'Observed '+observedRange(o):'No capture for this set'));
      if(o.observedAt){const time=make('time',observed.textContent);time.dateTime=o.observedAt;observed.replaceChildren(time);}
      name.append(observed);
    }
    tr.append(name);
    if(!score){const td=make('td','Not captured','source-unavailable');td.colSpan=s.kind==='sentence'?3:compact&&metric!=='cer'?3:4;tr.append(td);return tr;}
    for(const [key,count] of s.kind==='sentence'?[['exact','exactCount'],['wer',null],['cer',null]]:[['first','firstCount'],['withinThree','withinThreeCount'],['withinFive','withinFiveCount'],['cer',null]]){
      const td=make('td');td.dataset.metric=key;
      td.append(make('strong',percent(score[key])));
      td.append(make('small',count?score[count]+'/'+score.n+(s.kind==='sentence'?' sentences':' words'):key==='wer'?'Word edits / reference words':s.kind==='sentence'?'Character edits / reference characters':'First-output edits / characters'));
      if(key===metric)td.className='ranked-metric';
      tr.append(td);
    }
    if(score.errors)name.append(make('small',score.errors+' recorded errors'));
    return tr;
  }));
  const available=rows.filter(r=>r.score).length;
  const missing=rows.filter(r=>!r.score).map(r=>r.p.label);
  const missingNote=missing.length?missing.join(' / ')+' not captured for this test set.':'';
  $('comparison-caption').textContent=compact?cases.length+(s.kind==='sentence'?' sentences':' words')+' · same inputs and references':s.label+' · '+(category==='all'?'All categories':category)+' · '+cases.length+' shared inputs';
  $('comparison-scope').textContent=s.description+' · '+(category==='all'?'all categories':category)+'.';
  $('comparison-summary').textContent=compact?missingNote:cases.length+' identical inputs · '+available+' available sources · equal scores share ranks. '+missingNote;
  if($('source-dates'))$('source-dates').replaceChildren(...providers().map(p=>{
    const item=make('li'),link=make(p.source?'a':'span',title(p));
    if(p.source){link.href=p.source;link.target='_blank';link.rel='noopener noreferrer';}
    item.append(link,document.createTextNode(' · '+(s.observations[p.id].observedLabel??observedRange(s.observations[p.id]))+' · '+(s.kind==='sentence'?'first-choice sentence output':p.candidates+' maximum '+(p.candidates===1?'output':'choices'))));
    if(p.configuration)item.append(make('p',p.configuration));
    const captures=s.observations[p.id].captureCounts;
    if(captures)item.append(make('p',captures.new+' new requests · '+captures.reused+' reused exact-input captures with original dates.'));
    return item;
  }));
  $('comparison-independence').textContent=s.independence;
  if($('comparison-word')){
    const selectedWord=$('comparison-word').value;
    options('comparison-word',cases.map(c=>[c.id,c.roman+' → '+c.references.join(' / ')]));
    if(cases.some(c=>c.id===selectedWord))$('comparison-word').value=selectedWord;
    renderWord();
  }
  if(compact)renderContext(s);
  setWordComparison(s,rows.map(({p})=>p),cases);
}
function renderContext(s){
  const sentence=s.kind==='sentence',headers=document.querySelectorAll('.source-table thead th');
  $('public-word-sources').hidden=s.id!=='public-full';
  const metric=$('comparison-metric').value;
  $('score-direction').textContent=['cer','wer'].includes(metric)
    ? 'Lower error rates are better'
    : sentence ? 'More exact sentence matches are better' : 'Higher match rates are better';
  const keys=sentence?['exact','wer','cer']:['first','withinThree','withinFive','cer'];
  headers.forEach((header,i)=>{
    header.removeAttribute('aria-sort');
    if(i>=2&&keys[i-2]===metric)header.setAttribute('aria-sort',['cer','wer'].includes(metric)?'ascending':'descending');
  });
  for(const [i,text] of (sentence?['Exact sentence','Word error ↓','Character error ↓']:['First match','Within three','Within five']).entries())headers[i+2].textContent=text;
  headers[5].hidden=sentence;
  $('words').textContent=sentence?'Sentence by sentence':'Word by word';
  $('word-search-label').textContent=sentence?'Find a sentence':'Find a word';
  $('word-empty').textContent=sentence?'No sentences match this search.':'No words match this search.';
  $('word-note').textContent=sentence?'A ✓ means the output matched an expected sentence. Scroll inside the table to see more results. Searching leaves the scores above as they are.':'A ✓ means the suggestion matched an expected spelling. Expand a cell to see other suggestions. Scroll inside the table to see more results. Searching leaves the scores above as they are.';
  $('source-note').hidden=!sentence;
  $('metric-explanation').textContent=sentence?'Exact sentence counts a match when the full output equals a fixed reference. Higher is better. Word and character error divide the edits by the number of words or characters in the reference. Lower is better, and extra words or characters in the output can push the rate above 100%.':'First match checks the top suggestion. Within three and Within five check whether an expected spelling appears in the first three or five suggestions. Higher match rates are better. The count under each score shows how many of the tested words matched.';
  $('comparison-method').textContent=sentence?'We give each tool the same Romanized sentences. For Nepalipi, we type into the editor with personal preferences off. For word composition, we join each word’s first suggestion. NepType’s document rows use its engine API. We score one output per sentence and count failures in the total.':'We give every engine the same Roman input and match its suggestions against fixed corpus spellings, with personal preferences off. nepscript, Lekhika and Nepali Unicoder each return one spelling. We count failures in the total and score distinct suggestions in the order the tool returns them. Character error uses the first suggestion.';
  $('population-note').textContent=sentence?'The benchmark authors wrote and reviewed these '+s.cases.length+' long examples, with '+s.wordCount.toLocaleString('en-GB')+' Roman word tokens in all. Google’s results come from per-word requests to Google Input Tools.':'Each word set has at least 2,000 unique inputs. The four sets share some inputs, so report their scores separately. The protocol lists the source splits and any added validation names. The detailed benchmark has smaller sets we wrote to check specific behavior.';
  const stem=sentence?'long-sentences-2.4.8-v2':'large-comparison-2.4.8-v2';
  $('results-json').href='/nepalipi/benchmark/'+stem+'.json';$('scores-csv').href='/nepalipi/benchmark/'+stem+'.csv';
  document.querySelector('.source-table').setAttribute('aria-label',sentence?'Long sentence comparison':'Word suggestion comparison');
}
function selectSet(){
  if(compact){
    const previous=$('comparison-metric').value;
    const metrics=suite().kind==='sentence'?[['exact','Exact sentence'],['wer','Word error'],['cer','Character error']]:[['first','First match'],['withinThree','Within three'],['withinFive','Within five'],['cer','Character error']];
    options('comparison-metric',metrics);
    if(metrics.some(([key])=>key===previous))$('comparison-metric').value=previous;
  }else options('comparison-category',[['all','All categories'],...suite().categories.map(c=>[c,c])]);
  renderTable();
}
options('comparison-set',suites.map(s=>[s.id,s.label+' · '+s.cases.length+(s.kind==='sentence'?' sentences':' words')]));
if(compact){
  const requested=new URLSearchParams(location.search).get('suite');
  if(suites.some(s=>s.id===requested))$('comparison-set').value=requested;
}
$('comparison-set').addEventListener('change',selectSet);
$('comparison-category')?.addEventListener('change',renderTable);
$('comparison-metric').addEventListener('change',renderTable);
$('comparison-word')?.addEventListener('change',renderWord);
selectSet();
if(compact){
  document.body.dataset.results='ready';
  document.querySelector('.comparison-toolbar').inert=false;
  $('benchmark-status').hidden=true;
}
