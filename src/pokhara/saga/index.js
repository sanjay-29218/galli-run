// WIND AND WATER: the long story of Pokhara and its trekking days. Part of the big map's script, so
// nothing of it loads before Play. src/map-book.js wraps the jobs and their book with these two.
import {rules} from './rules.js'
import {storyBook} from './book.js'
let live=null
export const saga=jobs=>ctx=>{live=rules(jobs(ctx),ctx);return live.extra}
export const sagaBook=install=>tools=>storyBook(install(tools),live,tools)
export const current=()=>live
