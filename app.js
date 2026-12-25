const $=q=>document.querySelector(q)
const escapeText=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const date=v=>v.split('-').reverse().join('/')
const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M4 21v-2a6 6 0 0112 0v2 M10 3a4 4 0 100 8 4 4 0 100-8 M20 6v6m-3-3h6','M3 12a9 9 0 109-9 9 9 0 00-9 9 M12 7v5l4 2','M5 2h10l4 4v16H5z M9 10h6m-6 5h6','M3 5h18v16H3z M3 10h18 M8 3v4m8-4v4 M9 15h6m-3-3v6','M2 5h20v14H2z M12 9a3 3 0 100 6 3 3 0 100-6','M4 4h16v16H4z M8 12l3 3 6-7']
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'
const pages=['Painel',...names]
const titles=['Visão geral','Cadastros','Comercial e follow-up','Orçamentos','Procedimentos','Recebimentos','Rotinas']
const tips=['','Use nomes inventados. O ID vincula as demais etapas.','Retornos ficam em aberto até a etapa Ganho ou Perdido. Nenhuma mensagem é enviada.','A aprovação libera o registro de procedimentos e recebimentos.','Controle administrativo de agendamentos, sem prontuário.','Para conciliar, edite a linha e informe o valor do extrato e uma referência fictícia única.','Edite a tarefa para atualizar o prazo ou marcar a conclusão.']
let db=seed(), page=0
const customer=id=>db.Cadastros.find(c=>c[0]===id)[1]
const owner=id=>customer(db.Orçamentos.find(o=>o[0]===id)[1])
const tag=(s,t='')=>'<span class="tag '+t+'">'+escapeText(s)+'</span>'
function render(){
 const n=pages[page]
 $('nav').innerHTML=pages.map((p,i)=>`<button data-page="${i}" class="${i===page?'active':''}">${icon(i)}${p}</button>`).join('')
 $('#screen').innerHTML=`<div class="bar"><h1>${titles[page]}</h1>${page?'<button class="primary" data-new>＋ Adicionar</button>':'<small>'+new Date().toLocaleDateString('pt-BR',{dateStyle:'long'})+'</small>'}</div>`+
 (page?`<p>${tips[page]}</p><article><input type="search" placeholder="Buscar nesta lista" aria-label="Buscar nesta lista"><div class="scroll"><table><thead><tr>${['ID',...tables[n].slice(1),...(page===5?['Conciliação']:page===3?['Saldo']:[]),''].map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody></tbody></table></div></article>`:dashboard())
 if(page){
  $('input').oninput=()=>list(n,$('input').value)
  list(n,'')
 }
}
function dashboard(){
 const a=report(db)
 const values=[a.matched,a.paid-a.matched,a.due]
 const pct=v=>100*v/(a.approved||1)
 return `<div class="cards">${[['Valor aprovado',a.approved,3],['Recebido',a.paid,5],['A receber',a.due,2]].map(([label,v,i])=>`<button data-page="${i===3?3:5}">${icon(i)}${label}<strong>${money(v)}</strong></button>`).join('')}</div>
 <div class="grid"><article><div class="bar"><h2>Próximos retornos</h2><button data-page="2">Comercial →</button></div>
 ${a.queue.map(r=>`<button class="line" data-edit="${r[0]}"><em>${escapeText(customer(r[1])[0])}</em><div>${escapeText(customer(r[1]))}<small>${r[2]} · ${r[4]}</small></div>${tag(r[3]===day()?'Hoje':date(r[3]).slice(0,5),r[3]<day()?'red':r[3]===day()?'gold':'')}</button>`).join('')||'<p>Sem retornos abertos.</p>'}</article>
 <div><article><h2>Composição do aprovado</h2><div class="ring" style="--a:${pct(a.matched)}%;--b:${pct(a.paid)}%"><div>${Math.round(pct(a.paid))}%<small>recebido</small></div></div>
 ${values.map((v,i)=>`<div class="legend"><i style="background:${['#087e72','#edac50','#dbe5eb'][i]}"></i>${['Conciliado','A conferir','A receber'][i]}<b>${money(v)}</b></div>`).join('')}</article>
 <article><h2>Prioridades</h2>${[[2,a.follow,'Retornos até hoje'],[5,a.pending,'Recebimentos a conferir'],[6,a.tasks,'Rotinas até hoje']].map(([i,v,l])=>`<button class="line" data-page="${i}">${tag(v,'gold')}${l} <b>→</b></button>`).join('')}</article></div></div>`
}
function list(n,q){
 const rows=db[n].map(r=>{
 const cells=r.map((v,i)=>{
  const k=tables[n][i]
  if(k==='Cadastro'||k==='Orçamento')return escapeText(v+' · '+(k==='Cadastro'?customer(v):owner(v)))
  if(['Valor','Extrato'].includes(k)&&v!=='')return money(v)
  if(['Data','Retorno','Prazo'].includes(k))return date(v)
  if(choices[k])return tag(v,['Pendente','Aberta','Agendado'].includes(v)?'gold':'')
  return escapeText(v||'—')
 })
 if(page===5)cells.push(tag(checkReceipt(r),checkReceipt(r)==='Conciliado'?'':'gold'))
 if(page===3)cells.push(r[4]==='Aprovado'?money(balance(db,r)):'—')
 return cells.join(' ').replace(/<[^>]*>/g,'').toLowerCase().includes(q.toLowerCase())?`<tr>${cells.map(c=>'<td>'+c+'</td>').join('')}<td><button data-edit="${r[0]}">Editar</button></td></tr>`:''
 })
 $('tbody').innerHTML=rows.join('')||'<tr><td colspan="9">Nenhum registro encontrado.</td></tr>'
}
function edit(id){
 const n=id?names.find(k=>tables[k][0]===id[0]):pages[page]
 const rows=db[n], row=rows.find(r=>r[0]===id)||[idFor(n,rows.length+1)]
 const dialog=$('dialog')
 $('dialog h2').textContent=n+' · '+row[0]
 $('[role=alert]').textContent=''
 $('#fields').innerHTML=tables[n].slice(1).map((k,i)=>{
  const type=['Data','Retorno','Prazo'].includes(k)?'date':['Valor','Extrato'].includes(k)?'number':'text'
  const value=row[i+1]??(type==='date'?day():'')
  let options=choices[k]
  if(k==='Cadastro')options=db.Cadastros.map(r=>r[0])
  if(k==='Orçamento')options=db.Orçamentos.filter(r=>r[4]==='Aprovado').map(r=>r[0])
  const optional=['Extrato','Referência'].includes(k)
  return '<label>'+k+(optional?' (opcional)':'')+(options?'<select required>'+options.map(v=>'<option value="'+v+'" '+(value===v?'selected':'')+'>'+escapeText(v+(k==='Cadastro'?' · '+customer(v):k==='Orçamento'?' · '+owner(v):''))+'</option>').join('')+'</select>':
  `<input type="${type}" value="${escapeText(value)}" maxlength="60" ${optional?'':'required'} ${type==='number'?'step="0.01" min="0"':''}>`)+'</label>'
 }).join('')
 $('form').onsubmit=e=>{
  e.preventDefault()
  const next=structuredClone(db)
  next[n][id?rows.indexOf(row):rows.length]=[row[0],...Array.from($('#fields').querySelectorAll('input,select'),el=>el.type==='number'&&el.value!==''?Number(el.value):el.value.trim())]
  try{inspectData(next)}catch(err){$('[role=alert]').textContent=err.message;return}
  db=next;dialog.close();render()
 }
 dialog.showModal()
}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.page!==undefined){page=Number(b.dataset.page);render();window.scrollTo(0,0)}
 if(b.dataset.edit||b.hasAttribute('data-new'))edit(b.dataset.edit)
 if(b.id==='close')$('dialog').close()
 if(b.id==='reset'&&confirm('Descartar alterações e restaurar a simulação?')){db=seed();page=0;render()}
}
render()
