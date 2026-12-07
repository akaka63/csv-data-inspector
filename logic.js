export function validDate(value) {
  const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if(!match)return false;
  const [,year,month,day]=match.map(Number);
  const leap=year%4===0&&(year%100!==0||year%400===0);
  const lengths=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  return year>=1 && month>=1 && month<=12 && day>=1 && day<=lengths[month-1];
}

export function violations({headers,rows},rules) {
  const errors=[];
  rules.forEach((rule,index)=>{
    const duplicates=new Map();
    const add=(line,reason)=>errors.push({line,column:headers[index],reason,index});
    for(const row of rows) {
      const raw=row.values[index];
      const value=raw.trim();
      if(!value) {
        if(rule.required)add(row.line,'必須項目が空欄です。');
        continue;
      }
      if(rule.date && !validDate(raw))add(row.line,'実在する日付を YYYY-MM-DD で入力してください。');
      if(rule.unique) {
        if(!duplicates.has(value))duplicates.set(value,[]);
        duplicates.get(value).push(row.line);
      }
    }
    for(const lines of duplicates.values()){
      if(lines.length>1)lines.forEach(line=>add(line,lines.length+'件で同じ値があります。'));
    }
  });
  return errors.sort((a,b)=>a.line-b.line||a.index-b.index);
}
