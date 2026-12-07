import {el, escape, fieldError} from './ui.js';
import {readCsv, parseCsv} from './csv.js';
import {violations} from './logic.js';

el('#app').innerHTML=`<section class="panel upload">
  <div class="row between"><h2>CSVを読み込む</h2><button id="sample">サンプルを試す</button></div>
  <label>ヘッダー付きUTF-8 CSV<input type="file" id="file" accept=".csv,text/csv"><span class="error" aria-live="polite"></span></label>
  <p class="status muted" id="file-status" aria-live="polite"></p>
</section>
<div class="grid work">
  <section class="panel" id="config" hidden><h2>検証ルール</h2><form id="rules"></form></section>
  <section class="panel" id="results" aria-live="polite"><h2>点検結果</h2><p class="muted">CSVを読み込むと列ごとにルールを設定できます。</p></section>
</div>`;
let data, request=0;
const file=el('#file'), rules=el('#rules'), result=el('#results');
function show(csv,label) {
  data=csv;
  fieldError(file,'');
  el('#file-status').textContent=label+' · '+csv.rows.length+'件 · '+csv.headers.length+'列';
  el('#config').hidden=false;
  rules.innerHTML=csv.headers.map((name,index)=>`<fieldset><legend>${escape(name)}</legend>
    ${[['required','必須'],['unique','重複禁止'],['date','日付形式']].map(([id,label])=>
      `<label class="check"><input type="checkbox" name="${index}-${id}"> ${label}</label>`).join('')}</fieldset>`).join('')+
    '<button class="primary">点検する</button>';
  result.innerHTML='<h2>点検結果</h2><p>点検に使うルールを選んでください。</p>';
}
file.addEventListener('change',async()=>{
  const current=++request;
  const selected=file.files[0];
  data=null;el('#config').hidden=true;fieldError(file,'');
  el('#file-status').textContent=selected?'読み込み中…':'';
  result.innerHTML='<h2>点検結果</h2><p>CSVを選んでください。</p>';
  if(!selected)return;
  try { const csv=await readCsv(selected);if(current===request)show(csv,selected.name); }
  catch(error){if(current===request){fieldError(file,error.message);el('#file-status').textContent='';}}
});
el('#sample').addEventListener('click',()=>{
  ++request;file.value='';
  show(parseCsv('氏名,メール,登録日\n佐藤,one@example.test,2024-02-29\n田中,one@example.test,2025-02-29\n鈴木,one@example.test,2025-12-01'),'サンプル');
  rules.elements['1-unique'].checked=true; rules.elements['2-date'].checked=true;rules.requestSubmit();
});
rules.addEventListener('submit',event=>{
  event.preventDefault();if(!data)return;
  const selected=data.headers.map((_,i)=>Object.fromEntries(['required','unique','date'].map(id=>[id,rules.elements[i+'-'+id].checked])));
  if(!selected.some(rule=>Object.values(rule).includes(true))) {
    result.innerHTML='<h2>点検結果</h2><p class="error">検証ルールを1つ以上選んでください。</p>';return;
  }
  const errors=violations(data,selected);
  result.innerHTML=`<h2>点検結果</h2><p class="result">${errors.length?errors.length+'件の違反が見つかりました。':'選択したルールの違反はありません。'}</p>`+
    (errors.length?`<div class="scroll" tabindex="0" aria-label="CSVの違反一覧"><table>
      <thead><tr><th>開始行</th><th>列</th><th>理由</th></tr></thead>
      <tbody>${errors.map(item=>`<tr><td>${item.line}</td><td>${escape(item.column)}</td><td>${escape(item.reason)}</td></tr>`).join('')}</tbody></table></div>`:'');
});
