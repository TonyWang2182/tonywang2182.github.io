// A living photograph: the supplied image is unchanged on disk. A fine mesh
// gives individual photographed fish bounded glides and a gentle tail beat.
// No generated animals, video service, tracking, or external dependency.
export function mountFishScene(canvas, control) {
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, powerPreference:'low-power'});
  if (!gl) return;
  const host = canvas.parentElement;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const cleanups = [];
  const on = (target, type, fn) => { target.addEventListener(type,fn); cleanups.push(()=>target.removeEventListener(type,fn)); };
  // Fish centers and influence extents, measured against the original photo.
  const fish = [
    [.21,.055,.24,.035],[.67,.083,.24,.035],[.33,.113,.24,.035],
    [.07,.119,.18,.024],[.40,.166,.19,.033],[.63,.193,.25,.035],
    [.91,.188,.13,.036],[.32,.254,.26,.038],[.70,.238,.18,.025],
    [.12,.227,.15,.026],[.31,.303,.25,.029],[.62,.295,.17,.027],
    [.14,.356,.22,.030],[.48,.363,.22,.035],[.79,.352,.21,.030],
    [.35,.422,.22,.025],[.43,.461,.22,.035],[.72,.462,.24,.032],
    [.08,.519,.19,.025],[.25,.563,.23,.035],[.75,.522,.24,.033],
    [.51,.601,.23,.037],[.86,.604,.21,.032],[.16,.660,.24,.040],
    [.55,.689,.25,.040],[.87,.708,.24,.034],[.33,.767,.26,.035],
    [.60,.768,.21,.029],[.82,.813,.23,.038],[.39,.880,.26,.036],
    [.80,.893,.22,.042],[.30,.947,.26,.038]
  ];
  function shader(type, source) {
    const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw new Error('Fish shader unavailable');}
    return s;
  }
  let program, vertex, fragment, buffer, indexBuffer, texture, disposed=false, loaded=false;
  let paused=preference.matches, visible=true, lost=false, raf=0, last=0, elapsed=0, lastDraw=0;
  try {
    vertex=shader(gl.VERTEX_SHADER, `
      precision highp float;
      attribute vec2 a_grid;
      uniform vec2 u_scale;
      uniform float u_time;
      uniform vec4 u_fish[32];
      varying vec2 v_uv;
      void main() {
        vec2 uv=(a_grid-.5)*u_scale+.5;
        vec2 movement=vec2(0.0); float weights=0.0;
        for(int i=0;i<32;i++) {
          vec4 f=u_fish[i]; vec2 local=(uv-f.xy)/f.zw;
          float weight=1.0-smoothstep(.25,1.15,length(local));
          if(weight>0.0) {
          float phase=float(i)*2.39996;
          float glide=sin(u_time*(.25+mod(float(i),4.0)*.035)+phase)-sin(phase);
          float tail=smoothstep(-.6,.9,local.x);
          float beat=sin(u_time*2.2-local.x*2.0+phase)-sin(-local.x*2.0+phase);
          movement+=weight*vec2(glide*.009,beat*(.0008+.0022*tail));
          weights+=weight;
          }
        }
        movement/=max(1.0,weights);
        vec2 edge=smoothstep(vec2(0.0),vec2(.045),a_grid)*smoothstep(vec2(0.0),vec2(.045),1.0-a_grid);
        vec2 point=a_grid+movement/u_scale*edge.x*edge.y;
        gl_Position=vec4(point.x*2.0-1.0,1.0-point.y*2.0,0.0,1.0);
        v_uv=uv;
      }`);
    fragment=shader(gl.FRAGMENT_SHADER, `
      precision mediump float; varying vec2 v_uv; uniform sampler2D u_image;
      void main(){gl_FragColor=texture2D(u_image,v_uv);}`);
    program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Fish program unavailable');
    gl.useProgram(program);
    const points=[],indices=[],cols=100,rows=90;
    for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++)points.push(x/cols,y/rows);
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++) {
      const a=y*(cols+1)+x,b=a+1,c=a+cols+1,d=c+1;
      indices.push(a,b,c,c,b,d);
    }
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
    indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'a_grid');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.uniform4fv(gl.getUniformLocation(program,'u_fish[0]'),new Float32Array(fish.flat()));
    const timeLoc=gl.getUniformLocation(program,'u_time'), scaleLoc=gl.getUniformLocation(program,'u_scale');
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,'u_image'),0);
    const photo=new Image();
    function draw() {
      if(!loaded||disposed||lost)return;
      gl.uniform1f(timeLoc,elapsed);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      canvas.dataset.frame=String(Number(canvas.dataset.frame||0)+1);
    }
    function resize() {
      const w=host.clientWidth,h=host.clientHeight;
      const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1400000/(w*h)));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height);
      const cover=Math.max(w/864,h/1152);
      gl.uniform2f(scaleLoc,w/(864*cover),h/(1152*cover));draw();
    }
    function label() {
      const text=paused?'Play fish animation':'Pause fish animation';
      control.setAttribute('aria-label',text);control.title=text;control.setAttribute('aria-pressed',String(!paused));
      control.querySelector('span').textContent=paused?'Play background':'Pause background';
      host.dataset.motion=paused?'paused':'playing';
    }
    function tick(now) {
      raf=0;if(disposed||lost||paused||!visible||document.hidden||!loaded)return;
      if(last)elapsed+=Math.min(now-last,64)/1000;
      last=now;
      if(now-lastDraw>=1000/24){draw();lastDraw=now;}
      raf=requestAnimationFrame(tick);
    }
    function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(loaded&&!paused&&!document.hidden&&visible&&!lost&&!disposed)raf=requestAnimationFrame(tick);label();}
    on(control,'click',()=>{paused=!paused;sync();});
    on(preference,'change',()=>{paused=preference.matches;if(paused){elapsed=0;draw();}sync();});
    on(document,'visibilitychange',sync);
    on(window,'pagehide',()=>{visible=false;sync();});
    on(window,'pageshow',()=>{visible=true;sync();});
    on(canvas,'webglcontextlost',event=>{event.preventDefault();lost=true;sync();canvas.hidden=true;control.hidden=true;host.dataset.motion='fallback';});
    on(canvas,'webglcontextrestored',()=>{destroy();mountFishScene(canvas,control);});
    const observer=new ResizeObserver(resize);observer.observe(host);cleanups.push(()=>observer.disconnect());
    photo.onload=()=>{
      if(disposed)return;
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
      loaded=true;resize();canvas.hidden=false;control.hidden=false;sync();
    };
    photo.onerror=()=>{host.dataset.motion='fallback';};
    photo.src=new URL('./media/fish-background-v11.jpg',import.meta.url).href;
    label();
  } catch {
    destroy();host.dataset.motion='fallback';
  }
  function destroy(){disposed=true;cancelAnimationFrame(raf);cleanups.forEach(fn=>fn());canvas.hidden=true;control.hidden=true;
    if(!lost){if(texture)gl.deleteTexture(texture);if(buffer)gl.deleteBuffer(buffer);if(indexBuffer)gl.deleteBuffer(indexBuffer);if(program)gl.deleteProgram(program);if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);}}
  return {destroy};
}
