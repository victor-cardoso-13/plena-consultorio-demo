const tables = {
 Cadastros: ['C','Nome', 'Origem'],
 Comercial: ['F','Cadastro','Etapa','Retorno','Responsável'],
 Orçamentos: ['O','Cadastro','Serviço','Valor','Decisão'],
 Procedimentos: ['P','Orçamento','Data','Situação'],
 Recebimentos: ['R','Orçamento','Data','Valor','Meio','Extrato','Referência'],
 Rotinas: ['T','Tarefa','Responsável','Prazo','Estado']
}
const choices = {
 Origem:['Indicação','Site','Redes sociais'],
 Etapa:['Novo','Em contato','Proposta','Ganho','Perdido'],
 Decisão:['Pendente','Aprovado','Recusado'],
 Situação:['Agendado','Realizado','Cancelado'],
 Meio:['Pix','Cartão','Dinheiro'],
 Estado:['Aberta','Concluída'],
 Responsável:['Lia','Caio']
}
const names = Object.keys(tables)
function day(offset=0){
 const d=new Date()
 d.setDate(d.getDate()+offset)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function idFor(name,n){return tables[name][0]+String(n).padStart(3,'0')}
function seed(){
 const data={}
 function fill(name,rows){data[name]=rows.map((r,i)=>[idFor(name,i+1),...r])}
 fill('Cadastros',['Ana Lima','Bento Reis','Clara Luz','Davi Melo','Eva Ramos','Fábio Vale','Gabi Dias','Hugo Costa','Iara Leal','João Paz','Luna Serra','Nina Prado'].map((n,i)=>[n,choices.Origem[i%3]]))
 fill('Comercial',[3,3,3,3,3,2,1,2,0,1,4,0].map((v,i)=>[idFor('Cadastros',i+1),choices.Etapa[v],day([-9,-8,-7,-4,-1,-2,0,0,1,2,-5,3][i]),choices.Responsável[i%2]]))
 fill('Orçamentos',[1800,950,2400,1200,850,1500,1100,700].map((v,i)=>[idFor('Cadastros',[1,2,3,4,5,6,8,11][i]),['Pacote A','Serviço B','Pacote C'][i%3],v,i<5?'Aprovado':i===7?'Recusado':'Pendente']))
 fill('Procedimentos',[-9,-6,-3,1,4].map((v,i)=>[idFor('Orçamentos',i+1),day(v),v>0?'Agendado':'Realizado']))
 fill('Recebimentos',[
 ['O001',day(-9),1000,'Pix',1000,'DEMO-01'],['O001',day(-7),800,'Cartão',800,'DEMO-02'],
 ['O002',day(-6),950,'Pix',950,'DEMO-03'],['O003',day(-3),1600,'Cartão',1550,'DEMO-04'],['O004',day(0),600,'Pix','','']])
 fill('Rotinas',[['Conferir extrato','Lia',day(-1),'Aberta'],['Revisar propostas','Caio',day(),'Aberta'],['Confirmar agenda','Lia',day(1),'Aberta'],['Fechar caixa anterior','Caio',day(-1),'Concluída']])
 return data
}
function checkReceipt(r){return r[5]===''||!r[6]?'Pendente':r[5]===r[3]?'Conciliado':'Divergente'}
function cents(n){return Math.round(n*100)}
function inspectData(db){
 for(const name of names){
  const seen=new Set()
  for(const row of db[name]){
   const fail=m=>{throw Error(name+' · '+row[0]+' — '+m)}
   if(!new RegExp('^'+tables[name][0]+'[0-9]{3}$').test(row[0])||seen.has(row[0]))fail('ID inválido ou repetido')
   seen.add(row[0])
   tables[name].forEach((key,i)=>{
    const v=row[i]
    if(!i||(['Extrato','Referência'].includes(key)&&v===''))return
    if(!String(v??'').trim()||String(v).trim().startsWith('='))fail('Revise '+key)
    if(choices[key]&&!choices[key].includes(v))fail('Revise '+key)
    if(['Data','Retorno','Prazo'].includes(key)&&(!/^\d{4}-\d\d-\d\d$/.test(v)||isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))fail('Data inválida')
    if(['Valor','Extrato'].includes(key)&&(!Number.isFinite(v)||v<(key==='Valor'?0.01:0)||cents(v)/100!==v))fail('Valor inválido')
    if(key==='Cadastro'&&!db.Cadastros.some(c=>c[0]===v))fail('Cadastro inexistente')
    if(key==='Orçamento'&&!db.Orçamentos.some(o=>o[0]===v&&o[4]==='Aprovado'))fail('Escolha um orçamento aprovado')
   })
  }
 }
 const refs=db.Recebimentos.map(r=>String(r[6]).trim().toUpperCase()).filter(Boolean)
 if(new Set(refs).size!==refs.length)throw Error('Referência de extrato repetida')
 for(const o of db.Orçamentos)if(balance(db,o)<0)throw Error(o[0]+' — recebimentos superam o orçamento')
}
function balance(db,o){return (cents(o[3])-db.Recebimentos.filter(r=>r[1]===o[0]).reduce((s,r)=>s+cents(r[3]),0))/100}
function report(db,today=day()){
 inspectData(db)
 const approved=db.Orçamentos.filter(o=>o[4]==='Aprovado')
 const queue=db.Comercial.filter(r=>!['Ganho','Perdido'].includes(r[2])).sort((a,b)=>a[3].localeCompare(b[3]))
 const sum=rows=>rows.reduce((s,r)=>s+cents(r[3]),0)/100
 const paid=sum(db.Recebimentos)
 return {approved:sum(approved),paid,due:(cents(sum(approved))-cents(paid))/100,
 matched:sum(db.Recebimentos.filter(r=>checkReceipt(r)==='Conciliado')),
 pending:db.Recebimentos.filter(r=>checkReceipt(r)!=='Conciliado').length,
 tasks:db.Rotinas.filter(r=>r[4]==='Aberta'&&r[3]<=today).length,
 follow:queue.filter(r=>r[3]<=today).length,queue}
}
