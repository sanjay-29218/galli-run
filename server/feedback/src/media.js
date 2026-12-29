// Where pictures and clips lie. Only `put`, `get` and `drop` know that it is a table, so an R2
// bucket can take its place: env.BUCKET.put(id,bytes), .get(id), .delete(id).
// A row may hold 8 MB at most (Cloudflare, 29 December 2026). Pieces of 1 MB stay well below.
const PIECE=1e6
export function mediaStore(sql){
  sql.exec('CREATE TABLE IF NOT EXISTS piece(message INTEGER,n INTEGER,bytes BLOB,PRIMARY KEY(message,n)) WITHOUT ROWID')
  return {
    async put(id,bytes){
      for(let n=0;n*PIECE<bytes.length;n++)
        sql.exec('INSERT INTO piece VALUES(?,?,?)',id,n,bytes.slice(n*PIECE,(n+1)*PIECE))
    },
    async get(id){
      const pieces=[...sql.exec('SELECT bytes FROM piece WHERE message=? ORDER BY n',id)].map(p=>new Uint8Array(p.bytes))
      return pieces.length?new Uint8Array(await new Blob(pieces).arrayBuffer()):null
    },
    async drop(id){sql.exec('DELETE FROM piece WHERE message=?',id)}
  }
}
// What a file is says its beginning, never its sender.
export function mediaType(b){
  const text=(from,to)=>String.fromCharCode(...b.subarray(from,to)),starts=(...bytes)=>bytes.every((v,i)=>b[i]===v)
  if(starts(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a))return 'image/png'
  if(starts(0xff,0xd8,0xff))return 'image/jpeg'
  if(text(0,4)==='RIFF'&&text(8,12)==='WEBP')return 'image/webp'
  if(starts(0x1a,0x45,0xdf,0xa3)&&text(4,64).includes('webm'))return 'video/webm'
  if(text(4,8)==='ftyp')return 'video/mp4'
  return null
}
