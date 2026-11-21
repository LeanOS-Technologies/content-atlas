(() => {
 const data=JSON.parse(document.getElementById('result-data').textContent),$=id=>document.getElementById(id);let page=0;const size=12;
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 const text=v=>v==null?'Not recorded':typeof v==='object'?JSON.stringify(v):String(v);
 function choose(){const tables=data.tables.filter(t=>t.model===$('model').value);$('table').replaceChildren(...tables.map((t,i)=>{const o=node('option',t.name);o.value=String(i);return o;}));page=0;render();}
 function render(){const table=data.tables.filter(t=>t.model===$('model').value)[Number($('table').value)];const root=$('catalog-records');root.replaceChildren();if(!table){$('catalog-status').textContent='No tables are supplied for this model.';return;}
  const query=$('tool-search').value.toLowerCase().trim(),rows=table.rows.filter(row=>JSON.stringify(row).toLowerCase().includes(query));page=Math.min(page,Math.max(0,Math.ceil(rows.length/size)-1));
  for(const row of rows.slice(page*size,(page+1)*size)){const card=node('article','');card.className='catalog-row';const list=node('dl','');for(const [i,col]of table.columns.entries()){if(col==null)continue;list.append(node('dt',col),node('dd',text(Array.isArray(row)?row[i]:row[col])));}card.append(list);root.append(card);}
  if(!rows.length)root.append(node('p','No definitions match in this table. Clear the search or choose another table.'));
  $('catalog-status').textContent=`${rows.length} of ${table.rows.length} records in ${table.name}. Source order, unranked.`;$('catalog-page').textContent=`Page ${page+1} of ${Math.max(1,Math.ceil(rows.length/size))}`;$('previous').disabled=page===0;$('next').disabled=(page+1)*size>=rows.length;
 }
 $('model').onchange=choose;$('table').onchange=()=>{page=0;render();};$('tool-search').addEventListener('input',()=>{page=0;render();});$('tool-search').form.addEventListener('reset',()=>setTimeout(()=>{page=0;render();},0));$('previous').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
 function followModel(){const key=new URLSearchParams(location.hash.slice(1)).get('model');if(![...$('model').options].some(o=>o.value===key))return;$('model').value=key;choose();$('model').focus({preventScroll:true});$('definitions').scrollIntoView();}
 document.querySelectorAll('[data-model]').forEach(a=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);followModel();});window.addEventListener('hashchange',followModel);window.addEventListener('popstate',followModel);
 $('export').onclick=()=>{const key=$('model').value,value=key==='composition'?{Template:data.models.Template,Examples:data.models.Examples}:data.models[key],a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.download='content-atlas-'+key+'.json';a.click();};choose();followModel();
})();
