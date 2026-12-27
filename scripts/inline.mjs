import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const html=readFileSync('dist/Galli-Run.html','utf8')
const extra=`
html,body{margin:0;padding:0;height:auto;background:none;overflow:visible}
#stage{height:518px;max-width:100%;border-radius:var(--radius,14px);color:#152f38}
:root{--edge:12px;--top:12px;--foot:18px}
#mission{bottom:24px;min-width:318px;max-width:333px;padding:9px 11px}
#mission h2{font-size:25px}
#package{display:none}
#hint{display:none}
#minigroup,#modes{bottom:26px}
#mini{width:94px;height:94px}
#mapLegend{font-size:11px;top:97px}
#stamps{top:97px}
#where{top:65px}
#mapLegend span{font-size:10px}
#where span{font-size:12px}
#credit{font-size:9px;bottom:2px}
#info{display:flex}
@media(max-width:575px){#minigroup,#modes{bottom:103px}#mini{width:74px;height:74px}#modes .tool{height:37px;min-height:36px;width:38px}#modes .tool span{display:none}#mapLegend{display:none}#mission{max-width:calc(100% - 20px);min-width:0}#perf{font-size:9px}#where{font-size:10px}#toast{top:34%}#package{display:none}}
`
const output=html.replace(/html,body\{margin:0;background:#173443;width:100%;height:100%;/,'html,body{width:100%;').replace('#stage{position:relative;width:100%;height:100%;','#stage{position:relative;width:100%;height:518px;').replace('</style>',extra+'</style>')
mkdirSync('checks',{recursive:true})
writeFileSync('checks/inline.html',output)
