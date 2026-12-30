import {kathmandu,pokhara} from '../src/city.js'
export const lake=process.env.GALLI_CITY==='pokhara'
export const city=lake?pokhara:kathmandu
