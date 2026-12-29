export const PUBLIC_PAGE='https://gallirun.pages.dev/'
// The Worker in server/. Empty hides everything about playing with friends.
const deployed='wss://galli-run-rooms.kurakani.workers.dev'
// The Worker in server/feedback/, as an https:// origin. Empty hides "Send feedback".
const inbox='https://galli-run-feedback.kurakani.workers.dev'
const qa=globalThis.location?.hash==='#qa'&&new URLSearchParams(location.search).get('net')
const port=qa&&/^ws:\/\/127\.0\.0\.1:(\d{1,5})$/.exec(qa)?.[1]
export const NET_SERVER=port&&+port>0&&+port<=65535?qa:deployed
const tell=globalThis.location?.hash==='#qa'&&new URLSearchParams(location.search).get('feedback')
const at=tell&&/^http:\/\/127\.0\.0\.1:(\d{1,5})$/.exec(tell)?.[1]
export const FEEDBACK=at&&+at>0&&+at<=65535?tell:inbox
