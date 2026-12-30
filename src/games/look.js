// How the games look on the glass: the sign painter's plates of the city, one card, one result.
export const css=`
#games{position:absolute;inset:0;z-index:3;pointer-events:none;color:var(--chuna);font:600 15px/1.4 DM,sans-serif;user-select:none;-webkit-user-select:none}
#games [hidden]{display:none!important}
#games button{pointer-events:auto}
#gameOffer{min-height:52px;max-width:330px;padding:12px 20px 6px 10px;gap:12px;text-align:left;border-radius:4px;font:400 21px/1.15 var(--sign);color:#fff;background:var(--teeth) repeat-x top/12px 7px,var(--enamel);border:2px solid var(--haldi);box-shadow:0 0 0 3px var(--lac)}
#gameOffer b{font-weight:400}#gameOffer small{display:block;font:700 13px/1.35 DM,sans-serif}
#gameOffer kbd{font:800 14px/1 DM,sans-serif;color:var(--lac);background:var(--chuna);border-radius:4px;border-bottom:3px solid #b9a983;padding:7px 10px 6px}
.touch #gameOffer kbd{display:none}
.gameNear #jobOffer{display:none}
.playing :is(#jobOffer,#gameOffer,#spend,#mend,#shopSign,#bat,#doorBtn,#bedBtn,#talk,#ride,#taskHUD,#mission,#handBtns,#jumpBtn,#gestureBtn,#action,#money,#hint,#radioBtn,#leaveTaskVehicle,#resetBtn,#camera){display:none!important}
.playing:not(.riding) #overlay{opacity:0}
#stage:has(#gameTip:not([hidden])) #toast{visibility:hidden}
.playing.still :is(#stick,#minigroup,#speed){display:none!important}
#gameCard,#gameEnd{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(560px,calc(100vw - 20px));max-height:calc(100% - 20px);overflow:auto;overscroll-behavior:contain;pointer-events:auto;padding:22px 24px 18px;background:var(--teeth) repeat-x top/12px 7px,var(--lac);border:2px solid var(--brass);border-radius:6px;box-shadow:0 14px 44px #000a}
#gameCard h2,#gameEnd h2{margin:0;font:400 31px/1.1 var(--sign);color:var(--haldi)}
#gameCard h2 span,#gameEnd h2 span{color:var(--chuna);font-size:.72em;margin-left:8px}
#gameCard p{margin:8px 0 10px}
#gameKeys{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 0 12px;padding:0;list-style:none;font-size:14px}
#gameKeys b{display:inline-block;padding:2px 7px;margin-right:5px;color:var(--lac);background:var(--chuna);border-radius:3px;font:800 13px/1.3 DM,sans-serif}
.gameRow{display:grid;gap:7px;margin:0 0 12px}.gameRow.three{grid-template-columns:repeat(3,1fr)}.gameRow.routes{grid-template-columns:repeat(2,1fr)}
#games .gameRow button{min-height:48px;padding:6px 9px;text-align:left;color:var(--chuna);background:#2a1d16;border:2px solid #0000;border-radius:4px;font:700 14px/1.2 DM,sans-serif;display:block;white-space:pre-line}
#games .gameRow button small{display:block;font:600 12px/1.3 DM,sans-serif;opacity:.8}
#games .gameRow button[aria-pressed=true]{border-color:var(--haldi);background:var(--sindoor-deep)}
.gameGo{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
#games .gameGo button{min-height:48px;padding:8px 20px;border-radius:4px;font:400 20px/1.1 var(--sign);color:#fff;background:var(--sindoor);border:2px solid var(--haldi)}
#games .gameGo button+button{background:var(--lac);border-color:var(--brass);color:var(--chuna)}
.gameGo span{margin-left:auto;font-size:14px;color:var(--haldi)}
#gameEnd{text-align:center;width:min(430px,calc(100vw - 20px))}
#gameEnd strong{display:block;margin:8px 0 2px;font:400 46px/1.05 var(--sign);color:#fff}
#gameEnd .gameGo{justify-content:center;margin-top:14px}#gameEnd ol{margin:8px auto;padding:0;max-width:270px;list-style:none;text-align:left;font-variant-numeric:tabular-nums}
#gameEnd li{display:flex;gap:9px;padding:2px 7px}#gameEnd li span{margin-left:auto}#gameEnd li.you{color:var(--lac);background:var(--haldi);border-radius:3px}
#gameBar{position:absolute;left:50%;top:var(--top);translate:-50% 0;display:flex;align-items:stretch;gap:2px;font:800 23px/1 var(--cond);white-space:nowrap;filter:drop-shadow(0 2px 5px #0008)}
#gameBar>span{min-width:46px;padding:9px 13px;text-align:center;background:var(--lac);font-variant-numeric:tabular-nums}
#gameBar>span small{display:block;margin-top:3px;font:700 11px/1.1 DM,sans-serif;opacity:.8}
#gameBar>.hot{background:var(--sindoor)}#gameBar>.gold{color:var(--lac);background:var(--haldi)}
#gameCall{position:absolute;left:0;right:0;top:23%;text-align:center;font:400 clamp(40px,8vw,82px)/1 var(--sign);color:#fff;text-shadow:3px 3px var(--sindoor),5px 5px var(--sindoor-deep),0 7px 20px #000;opacity:0}
#gameCall small{display:block;margin-top:9px;font:700 clamp(15px,2vw,20px)/1.2 DM,sans-serif;text-shadow:0 2px 5px #000}
#gameCall.on{animation:gamecall var(--t,1.1s) both}
@keyframes gamecall{0%{opacity:0;scale:1.5}14%{opacity:1;scale:1}78%{opacity:1}to{opacity:0}}
#gameTip{position:absolute;left:50%;bottom:calc(var(--foot) + 12px);translate:-50% 0;max-width:min(560px,60vw);padding:8px 14px;text-align:center;background:#17110ecc;border-radius:4px}
#gamePower{position:absolute;left:50%;bottom:calc(var(--foot) + 74px);translate:-50% 0;width:200px;height:13px;border:2px solid var(--lac);background:#17110ea0;border-radius:8px;overflow:hidden}
#gamePower i{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,var(--leaf),var(--haldi) 60%,var(--sindoor))}
#gameTouch{position:absolute;right:var(--right);bottom:var(--foot);display:none;gap:10px;align-items:flex-end}
.touch #gameTouch{display:flex}
#games #gameTouch button{width:76px;height:76px;border-radius:50%;color:#fff;background:#17110ecc;border:2px solid var(--brass);font:800 14px/1.1 var(--cond);text-transform:uppercase;touch-action:none}
#games #gameTouch button.big{width:96px;height:96px;background:var(--sindoor);border-color:var(--haldi)}
#games #gameTouch button.down{scale:.93;filter:brightness(1.35)}
#gameLeave{position:absolute;right:var(--right);top:calc(var(--top) + 58px);display:flex;gap:7px}
#games #gameLeave button{min-width:44px;min-height:44px;padding:6px 12px;background:#17110ecc;color:var(--chuna);border:1px solid var(--brass);border-radius:4px;font:700 13px DM,sans-serif}
.gameTag{position:absolute;left:0;top:0;padding:1px 7px;background:#17110eb8;border-radius:3px;font:700 12px/1.4 DM,sans-serif;white-space:nowrap}
@media(max-width:640px),(max-height:460px){#gameCard,#gameEnd{padding:16px 14px 12px}#gameCard h2,#gameEnd h2{font-size:25px}#gameEnd strong{font-size:34px}#games .gameRow button{min-height:44px;font-size:13px}.gameRow.three small{display:none}#gameBar{font-size:18px}#gameBar>span{padding:7px 9px;min-width:36px}.touch #gameTip{bottom:auto;top:calc(var(--top) + 62px);font-size:13px}}
@media(max-width:1000px){#gameBar{left:auto;right:calc(var(--right) + var(--head) + 8px);translate:none}}
@media(max-width:740px) and (orientation:portrait){#gameBar{right:var(--right);top:calc(var(--top) + 110px)}#gameCall{top:32%}.touch #gameTip{top:calc(var(--top) + 172px);max-width:calc(100vw - 24px);width:max-content}}
@media(prefers-reduced-motion:reduce){#gameCall.on{animation-name:gamecallq}@keyframes gamecallq{0%,78%{opacity:1}to{opacity:0}}}
`
