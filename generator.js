function shuffled(items) {
  const a = [...items]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}

function generate(level){
  const n=[5,7,9][level], rows=[5,8,11][level], ids=Array.from({length:n*rows},(_,i)=>i)
  const dx=(i,j)=>Math.abs(i%n-j%n)
  const dy=(i,j)=>Math.abs(Math.floor(i/n)-Math.floor(j/n))
  const edges=ids.map(i=>ids.filter(j=>dx(i,j)+dy(i,j)===1))
  while(true){
    const region=ids.map(()=>-1)
    for(const i of shuffled(ids)){
      if(region[i]>=0) continue
      const group=[i]
      region[i]=i
      const size=Math.random()<.25?4:5
      while(group.length<size){
        const [j]=shuffled(group.flatMap(k=>edges[k]).filter(k=>region[k]<0))
        if(j===undefined) break
        group.push(j)
        region[j]=i
      }
    }
    // Absorb small pockets into adjacent regions wherever possible.
    for(const i of shuffled(ids)){
      const r=region[i]
      const own=ids.filter(k=>region[k]===r)
      if(own.length>2) continue
      for(const j of edges[i]){
        const other=region[j]
        if(other!==r && region.filter(k=>k===other).length+own.length<=5){
          own.forEach(k=>region[k]=other)
          break
        }
      }
    }
    const sizes=ids.map(i=>region.filter(r=>r===region[i]).length)
    if(sizes.filter(s=>s===1).length>3) continue
    const peers=ids.map(i=>ids.filter(j=>i!==j && (region[i]===region[j] || (dx(i,j)<=1 && dy(i,j)<=1))))
    const grid=ids.map(()=>0)
    let solution, budget
    // Stop at two solutions. A search timeout also disqualifies a removal.
    function count(first=false){
      if(--budget<0) return 2
      let best=6, cell, mask
      for(const i of ids){
        if(grid[i]) continue
        let bits=(1<<sizes[i])-1
        for(const j of peers[i]) if(grid[j]) bits &= ~(1<<(grid[j]-1))
        if(!bits) return 0
        let total=0
        for(let b=bits;b;b&=b-1) total++
        if(total<best){best=total;cell=i;mask=bits}
      }
      if(cell===undefined){
        if(first) solution=grid.slice()
        return 1
      }
      let found=0
      for(const d of (first?shuffled([1,2,3,4,5]):[1,2,3,4,5])){
        if(!(mask & (1<<(d-1)))) continue
        grid[cell]=d
        found+=count(first)
        grid[cell]=0
        if(found>=2 || (first && found)) break
      }
      return found
    }
    budget=2000
    if(count(true)!==1) continue
    grid.splice(0,grid.length,...solution)
    let clues=grid.length
    for(const i of shuffled(ids)){
      grid[i]=0
      budget=3000
      if(count()!==1) grid[i]=solution[i]
      else if(--clues<=[11,16,16][level]) break
    }
    return {n,rows,region,solution,given:grid,level}
  }
}
