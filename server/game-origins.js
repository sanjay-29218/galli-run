// Rooms and feedback are available from the same sites and from the offline file.
const homes=['null','https://gallirun.com','https://www.gallirun.com',
  'https://gallirun.pages.dev','https://sanjay-29218.github.io']
export function gameOrigin(origin){
  if(homes.includes(origin))return true
  const match=/^http:\/\/(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/.exec(origin)
  return !!match&&(!match[1]||Number(match[1])<=65535)
}
