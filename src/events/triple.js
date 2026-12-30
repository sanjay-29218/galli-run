// Two or three numbers from a ring of kept arrays, so that asking for a place costs no memory.
// Read one at once: it is written over again a moment later.
const threes=Array.from({length:512},()=>[0,0,0]),twos=Array.from({length:512},()=>[0,0]);let i=0
export const triple=(x,y,z=0)=>{const a=threes[i=i+1&511];a[0]=x;a[1]=y;a[2]=z;return a}
export const pair=(x,y)=>{const a=twos[i=i+1&511];a[0]=x;a[1]=y;return a}
