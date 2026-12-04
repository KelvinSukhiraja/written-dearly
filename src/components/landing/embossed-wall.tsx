"use client";

import { useEffect, useRef, type RefObject } from "react";
import s from "./embossed-wall.module.css";

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/** Lights a sculpted relief: red/green slopes and a cavity map, side by side in one image. */
const FRAGMENT = `
precision highp float;
uniform sampler2D relief;
uniform vec2 size, lamp;
uniform float ratio, tile, time, grow, lampOn, camY, zoom, part;
uniform vec2 door; // half width, height

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float map(vec2 uv, float k){
  uv=fract(uv);
  uv=clamp(uv,vec2(.0006),vec2(.9994));
  return texture2D(relief,vec2((uv.x+k)/3.,uv.y)).r*2.-1.;
}
float slope(float v){ v=clamp(v,-.985,.985); return 1.3*log((1.+v)/(1.-v)); }

// Velvet: folds that gather towards a tie, with the soft bright edge of a pile fabric.
vec4 curtain(vec2 at, float side){
  float t=clamp(at.y/door.y,0.,1.3), hw=door.x;
  float s=clamp(t/.62,0.,1.), b=clamp((t-.62)/.38,0.,1.);
  float drawn=t<.62?mix(.98,.17,pow(s,1.75)):mix(.17,.34,sqrt(b)*(1.5-.5*b));
  float pull=smoothstep(0.,1.,clamp(part*1.35-.35*(1.-t),0.,1.));
  float sway=sin(time*.7+side*1.7+t*3.)*.006*(1.-.4*pull);
  float width=hw*(mix(1.012,drawn,pull)+sway*t);
  float x=at.x, u=x/width;
  if(u>1.){
    // Soft shade the fabric throws on the light beyond it.
    float far=(x-width)/hw;
    return vec4(.16,.09,.06,.42*exp(-far*11.)*step(.01,part));
  }
  float wander=noise(vec2(u*3.+side*9.,t*1.6))*1.5;
  float ph=u*(40.)+wander+side*2.1+sin(t*2.3+u*4.)*.5*pull;
  float bunch=clamp(hw/width,1.,4.);
  float fold=sin(ph)+.32*sin(ph*2.3+1.7+wander);
  float turn=clamp(cos(ph)*(.62+.1*bunch)+.2*cos(ph*2.3+1.7+wander),-.97,.97);
  float face=sqrt(1.-turn*turn);
  float lit=.2+.36*max(dot(normalize(vec3(turn*(1.-2.*side),-.12,face)),normalize(vec3(-.5,-.45,.74))),0.);
  float pile=pow(1.-face,1.6);
  lit+=pile*.34*(.55+.45*noise(vec2(u*9.,t*7.)));
  lit*=.62+.38*smoothstep(-1.2,.9,fold);
  // The tie, and the weight of cloth above it.
  float knot=exp(-pow((t-.62)/.05,2.))*pull;
  lit*=1.-.3*knot;
  lit*=1.-.35*smoothstep(.16,0.,t)-.2*smoothstep(.9,1.1,t);
  lit*=1.-.38*smoothstep(.93,1.,u)*pull;
  vec3 c=mix(vec3(.105,.083,.028),vec3(.485,.42,.17),smoothstep(0.,.6,lit));
  c=mix(c,vec3(.83,.76,.46),smoothstep(.46,.95,lit)*.9);
  c*=.95+.1*noise(vec2(x*2.2,at.y*.35))+.05*(hash(floor(at*1.6))-.5);
  // Twisted gold cord.
  float cord=t-.62-.012*sin(u*3.14), w=.0155;
  float there=smoothstep(.45,.8,pull);
  if(abs(cord)<w&&there>0.){
    float r=cord/w, round=sqrt(1.-r*r);
    float twist=.5+.5*sin(x/hw*150.+r*1.9);
    c=mix(c,mix(vec3(.33,.19,.05),vec3(.92,.7,.34),round*(.35+.65*twist)),there);
  }
  return vec4(c,1.);
}
// Gold tassel hanging from the cord: rgb and coverage.
vec4 tassel(vec2 at){
  float there=smoothstep(.7,1.,part), s=door.x;
  vec2 p=(at-vec2(s*.135,door.y*.635))/s;
  p.x-=p.y*.06*sin(time*.9);
  float wide=p.y<.07?.034:mix(.04,.066,smoothstep(.07,.36,p.y));
  float body=smoothstep(wide+.005,wide-.002,abs(p.x))*step(0.,p.y)*step(p.y,.37+.006*sin(p.x*260.));
  float r=clamp(p.x/wide,-1.,1.);
  float thread=p.y<.07?.8+.2*sin(p.y*260.):.62+.38*sin(r*17.+sin(p.y*9.)*.5);
  vec3 c=mix(vec3(.34,.19,.05),vec3(.93,.71,.35),sqrt(1.-r*r*.92)*thread);
  c*=1.-.35*exp(-pow((p.y-.075)/.012,2.));
  return vec4(c,body*there);
}

void main(){
  vec2 px=vec2(gl_FragCoord.x, gl_FragCoord.y)/ratio;
  px.y=size.y-px.y;
  vec2 view=px, mid=size*.5;
  px=vec2(mid.x,camY)+(view-mid)/zoom;

  // The doorway, one screen below the title. Negative inside, positive on the wall.
  vec2 arch=px-vec2(mid.x,size.y*2.-door.y+door.x);
  float rim=arch.y<0.?length(arch)-door.x:abs(arch.x)-door.x;
  vec2 out2=arch.y<0.?normalize(arch+vec2(.0001)):vec2(sign(arch.x),0.);
  float soft=.75/(ratio*zoom);
  if(rim<-soft){
    float side=step(0.,arch.x);
    vec2 at=vec2(door.x-abs(arch.x),px.y-(size.y*2.-door.y));
    vec4 cloth=curtain(at,side), gold=tassel(at);
    cloth=mix(cloth,vec4(gold.rgb,1.),gold.a);
    // Depth of the wall: shade just inside the frame.
    float deep=exp(rim/(door.x*.09));
    cloth.rgb*=1.-.62*deep*step(.5,cloth.a);
    cloth.a=max(cloth.a,.3*deep);
    gl_FragColor=vec4(cloth.rgb*cloth.a,cloth.a);
    return;
  }
  vec2 uv=vec2((px.x-size.x*.5)/tile+.5, (px.y-size.y)/(tile*1.328125));

  // The pattern presses up through the sheet, from the foot of the stems to the flowers.
  float up=1.-px.y/size.y;
  float edge=grow*1.75-up-noise(px/90.)*.22-abs(px.x/size.x-.5)*.3;
  float risen=smoothstep(0.,.42,edge);
  float crest=exp(-pow((edge-.2)/.16,2.))*(1.-smoothstep(.85,1.,grow));

  vec2 g=vec2(slope(map(uv,0.)),slope(map(uv,1.)))*risen*(1.+crest*.7);
  float hollow=map(uv,2.)*risen;
  vec3 n=normalize(vec3(-g*.62,1.));

  // A window light that wanders slowly, and a brighter band that passes across.
  float a=-2.28+.42*sin(time*.21);
  vec3 l=normalize(vec3(cos(a),sin(a),.62+.1*sin(time*.13)));
  float light=dot(n,l)/l.z;
  vec2 q=px/size.y;
  float at=mod(time*.17,3.4)-.7;
  float band=exp(-pow((q.x*.8+q.y*.55-at*(size.x/size.y*.8+.55)*.62)/.2,2.))*step(.999,grow);

  vec3 paper=vec3(.294,.106,.102);
  float tone=1.+(light-1.)*(.42+band*.42+crest*.3)+hollow*.1+band*.12;
  vec3 c=paper*max(tone,.28);
  c+=vec3(.2,.105,.085)*max(light-1.25,0.)*(.55+band*.9);

  // The pointer carries a small warm lamp.
  vec2 d=(lamp-view)/size.y;
  float near=exp(-dot(d,d)*9.)*lampOn;
  vec3 m=normalize(vec3(d,.2));
  c+=vec3(.46,.235,.18)*near*(.1+.62*max(dot(n,m)-m.z*.7,0.));

  c*=1.+(noise(px*1.15)-.5)*.1+(hash(px)-.5)*.055;

  // Moulded frame pressed from the same sheet, with a fine gold bead.
  float fw=door.x*.125, f=rim/fw;
  if(f<1.){
    float bend=f<.2?cos(f/.2*3.14159):f<.78?-.55*cos((f-.2)/.58*3.14159):1.15*sin((f-.78)/.22*3.14159*.5);
    vec3 fn=normalize(vec3(out2*bend,.8));
    float fl=dot(fn,l)/l.z;
    c=vec3(.25,.083,.08)*max(1.+(fl-1.)*.72,.25)+vec3(.26,.13,.1)*max(fl-1.3,0.)*.6;
    c+=vec3(.46,.235,.18)*near*.3;
    float bead=(f-.115)/.05;
    if(abs(bead)<1.){
      vec3 bn=normalize(vec3(out2*bead,sqrt(1.-bead*bead)+.1));
      c=mix(vec3(.3,.17,.05),vec3(.95,.75,.4),clamp(dot(bn,l)*1.15,0.,1.));
    }
  } else c*=1.-.5*exp(-(f-1.)*3.2);

  // Darker towards the corners and behind the navigation.
  vec2 v=(view-vec2(mid.x,size.y*.46))/size;
  c*=1.-.42*smoothstep(.42,1.12,length(v)*1.414);
  c*=1.-.4*smoothstep(180.,0.,px.y);
  float solid=smoothstep(-soft,soft,rim);
  // Opaque to the very edge, so no bright hairline shows between frame and curtain.
  gl_FragColor=vec4(c*mix(.3,1.,solid),1.);
}`;

function program(gl: WebGLRenderingContext) {
  const result = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (process.env.NODE_ENV === "development" && !gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      console.warn("Embossed wall shader:", gl.getShaderInfoLog(shader));
    gl.attachShader(result, shader);
  }
  gl.linkProgram(result);
  return gl.getProgramParameter(result, gl.LINK_STATUS) ? result : null;
}

/** Where the viewer stands: `pan` screens down the wall, curtains `part`ed 0–1, `zoom` 0–1 through the arch. */
export type Camera = { pan: number; part: number; zoom: number };

/** The doorway for a given screen, in pixels, and how far to move in until it is out of sight. */
export function doorway(width: number, height: number) {
  const half = Math.min(width * 0.31, height * 0.3, 300), tall = height * 0.8;
  return { half, tall, close: Math.max(width / (half * 2), height / (tall * 0.5)) * 1.5 };
}

/**
 * The embossed wall, with an arched, curtained doorway one screen further down.
 * The opening is transparent, so whatever sits behind the canvas shows through it.
 */
export function EmbossedWall({ camera, onStill }: { camera: RefObject<Camera>; onStill: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = root.current!, view = canvas.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const still = () => { box.toggleAttribute("data-still", true); onStill(); };
    const gl = view.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
    const shader = gl && program(gl);
    if (!gl || !shader) return still();

    gl.useProgram(shader);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(shader, "p");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const at = (name: string) => gl.getUniformLocation(shader, name);
    const u = { size: at("size"), lamp: at("lamp"), ratio: at("ratio"), tile: at("tile"), time: at("time"), grow: at("grow"), lampOn: at("lampOn"), camY: at("camY"), zoom: at("zoom"), part: at("part"), door: at("door") };

    let frame = 0, last = 0, time = 0, ready = false, seen = true, gone = false;
    let width = 1, height = 1, ratio = 1, tile = 560, blank = false;
    const lamp = { x: 0, y: 0, on: 0 }, aim = { x: 0, y: 0, on: 0 };
    const resize = () => {
      width = box.clientWidth;
      height = box.clientHeight;
      ratio = Math.min(devicePixelRatio || 1, 1.5);
      view.width = Math.round(width * ratio);
      view.height = Math.round(height * ratio);
      gl.viewport(0, 0, view.width, view.height);
      tile = parseFloat(getComputedStyle(box).getPropertyValue("--tile")) || 560;
      if (ready) paint();
    };
    const paint = () => {
      const { pan, part, zoom } = camera.current;
      // Through the arch: nothing of the wall is left on screen.
      if (zoom >= 1) {
        if (!blank) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); blank = true; }
        return;
      }
      blank = false;
      const arch = doorway(width, height);
      const eye = height * (0.5 + pan), middle = height * 2 - arch.tall * 0.5;
      gl.uniform2f(u.door, arch.half, arch.tall);
      gl.uniform1f(u.part, part);
      gl.uniform1f(u.zoom, arch.close ** zoom);
      gl.uniform1f(u.camY, eye + (middle - eye) * (1 - (1 - zoom) ** 3) * Math.min(pan, 1));
      const t = Math.min(time / 3.4, 1);
      gl.uniform2f(u.size, width, height);
      gl.uniform2f(u.lamp, lamp.x, lamp.y);
      gl.uniform1f(u.ratio, ratio);
      gl.uniform1f(u.tile, tile);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.grow, 1 - (1 - t) ** 2.2);
      gl.uniform1f(u.lampOn, lamp.on);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 15) return;
      const step = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += step;
      const ease = 1 - Math.exp(-step * 5);
      lamp.x += (aim.x - lamp.x) * ease;
      lamp.y += (aim.y - lamp.y) * ease;
      lamp.on += (aim.on - lamp.on) * ease;
      paint();
    };
    // Only spend power while the hero can be seen.
    const play = () => {
      cancelAnimationFrame(frame);
      if (ready && seen && !document.hidden && !gone) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const area = box.getBoundingClientRect();
      const x = e.clientX - area.left, y = e.clientY - area.top;
      if (!aim.on && lamp.on < 0.02) Object.assign(lamp, { x, y });
      Object.assign(aim, { x, y, on: y > 0 && y < height ? 1 : 0 });
    };
    const leave = () => { aim.on = 0; };
    const lost = (e: Event) => { e.preventDefault(); gone = true; play(); still(); };

    const image = new Image();
    image.onload = () => {
      if (gone) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
      for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
      for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
      ready = true;
      box.toggleAttribute("data-ready", true);
      play();
    };
    image.onerror = still;
    image.src = "/brand/emboss-relief.webp";

    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    const sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; play(); });
    sight.observe(box);
    document.addEventListener("visibilitychange", play);
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    view.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", play);
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      view.removeEventListener("webglcontextlost", lost);
    };
  }, [camera, onStill]);

  return (
    <div ref={root} className={s.paper} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
