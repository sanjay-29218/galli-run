export const PUBLIC_PAGE='https://sanjay-29218.github.io/galli-run/'
// The Worker in server/. Empty hides everything about playing with friends.
const deployed='wss://galli-run-rooms.kurakani.workers.dev'
const qa=globalThis.location?.hash==='#qa'&&new URLSearchParams(location.search).get('net')
const port=qa&&/^ws:\/\/127\.0\.0\.1:(\d{1,5})$/.exec(qa)?.[1]
export const NET_SERVER=port&&+port>0&&+port<=65535?qa:deployed
