// Attach before capturePage navigates. Shader links can succeed even when a
// later draw binds two different sampler types to the same texture unit.
// A module that could not be built ("Left out: traffic") fails the check as well.
export function checkedBrowser(browser){
  let first
  return {
    async newPage(options){
      const p=await browser.newPage(options)
      p.on('console',message=>{
        if(first||!['warning','error'].includes(message.type()))return
        const text=message.text()
        // Three notes what this machine's driver lacks; the game does without.
        if(/KHR_parallel_shader_compile extension not supported/.test(text))return
        if(/left out:|webgl|\bgl[_ -](?:invalid|error)|invalid_operation|program (?:is )?not valid|feedback loop|texture[ _-]*units?|too many .*sampler|shader error|compile_status|validate_status|link_status|linkProgram|program (?:not )?link|failed to link|shader link/i.test(text)){
          first=text
          console.error('First warning:',first)
          process.exitCode=1
        }
      })
      return p
    },
    assertClean(){
      if(first)throw new Error('WebGL check failed: '+first)
    },
    close:()=>browser.close()
  }
}
