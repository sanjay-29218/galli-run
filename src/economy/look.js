// What somebody wears as one number for friends in a room (src/net/wire.js: under 512).
// top (3 bits), its colour (2), hat (2), shoes (2). Tops: 1 daura suruwal, 2 kurta suruwal,
// 3 hoodie, 4 down jacket, 5 and 6 the peacock and marigold jackets of Mina's board.
export const pack=({top=0,dye=0,hat=0,shoes=0})=>top|dye<<3|hat<<5|shoes<<7
export const unpack=n=>({top:n&7,dye:n>>3&3,hat:n>>5&3,shoes:n>>7&3})
