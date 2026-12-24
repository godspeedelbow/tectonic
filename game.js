const $=q=>document.querySelector(q)
const board=$('#board'), modal=$('dialog'), levels=['Easy','Medium','Hard']
let game, selected, pencil=false
function save(){
  try{localStorage.setItem('tectonic-v1',JSON.stringify(game))}catch{}
}
function clock(){
  $('time').textContent=[Math.floor(game.seconds/60),game.seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
}
function start(level,saved){
  game=saved||generate(level)
  const {n,rows,given,region}=game
  if(!saved) Object.assign(game,{values:given.slice(),marks:given.map(()=>0),seconds:0,undo:[]})
  selected=game.values.indexOf(0)
  if(selected<0) selected=given.indexOf(0)
  pencil=false
  $('#level').textContent=levels[game.level]
  $('#size').textContent=n+' × '+rows
  $('section').style.setProperty('--ratio',n/rows)
  board.style.cssText='--n:'+n+';aspect-ratio:'+n+'/'+rows+';grid-template:repeat('+rows+',1fr)/repeat('+n+',1fr)'
  board.replaceChildren()
  const paths=['','']
  region.forEach((r,i)=>{
    const x=i%n,y=Math.floor(i/n)
    if(x) paths[+(r!==region[i-1])]+='M'+x+' '+y+'v1'
    if(y) paths[+(r!==region[i-n])]+='M'+x+' '+y+'h1'
    const b=document.createElement('button')
    b.onclick=()=>{selected=i;render()}
    board.append(b)
  })
  board.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 '+n+' '+rows+'">'+paths.map((d,i)=>'<path d="'+d+'" stroke="'+(i?'#242237':'#bbb8cb')+'" stroke-width="'+(i?3:1)+'" stroke-linecap="square" vector-effect="non-scaling-stroke"/>').join('')+'</svg>')
  clock()
  render()
}
function render(){
  const {region,values,given,marks,n,done}=game
  values.forEach((v,i)=>{
    const b=board.children[i]
    const size=region.filter(r=>r===region[i]).length
    const conflict=v && (v>size || values.some((u,j)=>j!==i && u===v && (region[i]===region[j] ||
      (Math.abs(i%n-j%n)<=1 && Math.abs(Math.floor(i/n)-Math.floor(j/n))<=1))))
    b.className=[given[i]?'given':'',!done && region[i]===region[selected]?'group':'',!done && selected===i?'selected':'',conflict?'error':''].join(' ')
    b.textContent=v||''
    if(!v && marks[i]) b.innerHTML='<small>'+[1,2,3,4,5].map(d=>'<span>'+((marks[i] & 1<<d)?d:'')+'</span>').join('')+'</small>'
    b.ariaLabel='Row '+(Math.floor(i/n)+1)+', column '+(i%n+1)+', '+(v||'empty')+', region of '+size+(given[i]?', fixed':'')
  })
  $('#notes').setAttribute('aria-pressed',pencil)
  $('#undo').disabled=!!done||!game.undo.length
  $('#erase').disabled=!!done||!(values[selected]||marks[selected])||!!given[selected]
  $('#hint').disabled=$('#notes').disabled=!!done
  save()
}
function edit(d,hint=false){
  const {values,marks,solution,given,undo}=game
  const i=selected
  if(game.done||given[i]) return
  undo.push([i,values[i],marks[i]])
  if(pencil && d && !hint){
    values[i]=0
    marks[i]^=1<<d
  }else{
    values[i]=d
    marks[i]=0
  }
  game.done=values.every((v,j)=>v===solution[j])
  render()
  if(game.done) show('Puzzle solved!', '<p>'+levels[game.level]+' completed in '+$('time').textContent+'.</p><button>New game</button>',[choose])
}
function show(title,body,actions=[]){
  $('h2').textContent=title
  $('article').innerHTML=body
  $('article').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{modal.close();actions[i]()})
  modal.showModal()
}
function choose(){
  show('New game',game.done?'': '<p>Choosing a level replaces this puzzle.</p>',
    [])
  $('article').insertAdjacentHTML('beforeend','<button>Easy · 5 × 5</button><button>Medium · 7 × 8</button><button>Hard · 9 × 11</button>')
  $('article').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    $('article').textContent='Creating puzzle…'
    setTimeout(()=>{start(i);modal.close()},40)
  })
}
$('#new').onclick=choose
$('#help').onclick=()=>show('How to play','<p>Fill each outlined region with every number from 1 to its size, once each. A three-cell region takes 1, 2 and 3.</p><p>Equal numbers can’t touch, even diagonally. Red marks a conflict.</p><p>Tap a blank cell, then a number. Use Notes to mark possibilities. Hint reveals the selected cell or the next unsolved one.</p>')
$('#notes').onclick=()=>{pencil=!pencil;render()}
$('#erase').onclick=()=>edit(0)
$('#undo').onclick=()=>{
  const [i,v,m]=game.undo.pop()
  selected=i
  game.values[i]=v
  game.marks[i]=m
  render()
}
$('#hint').onclick=()=>{
  if(game.values[selected]===game.solution[selected]) selected=game.values.findIndex((v,i)=>v!==game.solution[i])
  edit(game.solution[selected],true)
}
$('#keys').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>edit(i+1))
document.onkeydown=e=>{
  if(modal.open||e.metaKey||e.ctrlKey) return
  if(/^[1-5]$/.test(e.key)) edit(+e.key)
  if(['Backspace','Delete'].includes(e.key)) edit(0)
}
let saved
try{saved=JSON.parse(localStorage.getItem('tectonic-v1'))}catch{}
start(0,saved)
setInterval(()=>{
  if(!document.hidden&&!modal.open&&!game.done){
    game.seconds++
    clock()
    if(game.seconds%5===0) save()
  }
},1000)
