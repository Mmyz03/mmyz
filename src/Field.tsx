import { useEffect, useRef } from "react";

// One point cloud. Depth controls focus, drift and the strength of displacement.
const vertex = `
attribute vec4 seed;
uniform vec2 size;
uniform vec3 cursor;
uniform float t,dpr;
varying vec3 tone;
void main(){
 float x=seed.x,z=seed.z,r=seed.w;
 float wave=sin(6.4*x+1.3*sin(t*.22)+z*2.7+t*.26);
 float ridge=.81+.058*wave+.085*sin(5.6*x-1.1+z*2.+t*.22)-.32*smoothstep(.62,1.1,x);
 if(size.x<size.y) ridge=.49+.065*wave+.11*sin(x*4.+z*2.+t*.26);
 float y=ridge+seed.y*(.028+.08*z)+.04*sin(12.*x+t*.32+z*5.)+.016*cos(26.*x+z*4.-t*.48);
 x+=.017*sin(t*.63+z*5.+r*3.)+.007*sin(t*.37+seed.y*4.);
 vec2 p=vec2(x,y)*size;
 vec2 delta=p-cursor.xy;
 float dist=length(delta);
 float force=cursor.z*exp(-dist*dist/13800.);
 p+=(delta+vec2(-delta.y,delta.x)*.4)*force*(.7+z);
 float blur=smoothstep(.21,.54,abs(z-.46));
 float radius=(.7+2.05*r*r+blur*7.)*(.53+z);
 gl_PointSize=radius*dpr;
 gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 float quiet=size.x<size.y ? 1.-smoothstep(.54,.78,y) : max(smoothstep(.55,.78,y),smoothstep(.4,.64,x));
 tone=vec3(r,(.13+.6*r)*(.08+.92*quiet)*(1.-.93*blur),blur);
}`;
const fragment = `
precision mediump float;
varying vec3 tone;
void main(){
 float d=length(gl_PointCoord-.5);
 float a=1.-smoothstep(.28*(1.-tone.z),.5,d);
 gl_FragColor=vec4(mix(vec3(.55,.31,.15),vec3(1.,.88,.68),tone.x),a*tone.y);
}`;
export default function Field({ ready }: { ready: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    // Paint the greeting and typography before compiling the shaders.
    let dispose: (() => void) | void;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        dispose = setup(canvas, ready);
      }, 0);
    });
    let timer: number | undefined;
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      dispose?.();
    };
  }, [ready]);
  return <canvas ref={ref} aria-hidden="true" />;
}
function setup(c: HTMLCanvasElement, ready: () => void) {
  const g = c.getContext("webgl", { alpha: true, antialias: false });
  if (!g) return ready();
  const program = g.createProgram()!;
  for (const [type, source] of [
    [g.VERTEX_SHADER, vertex],
    [g.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = g.createShader(type)!;
    g.shaderSource(shader, source);
    g.compileShader(shader);
    g.attachShader(program, shader);
    g.deleteShader(shader);
  }
  g.linkProgram(program);
  if (!g.getProgramParameter(program, g.LINK_STATUS)) {
    g.deleteProgram(program);
    return ready();
  }
  g.useProgram(program);
  const buffer = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, buffer);
  const loc = g.getAttribLocation(program, "seed");
  g.enableVertexAttribArray(loc);
  g.vertexAttribPointer(loc, 4, g.FLOAT, false, 0, 0);
  g.enable(g.BLEND);
  g.blendFuncSeparate(
    g.SRC_ALPHA,
    g.ONE_MINUS_SRC_ALPHA,
    g.ONE,
    g.ONE_MINUS_SRC_ALPHA,
  );
  const u = (name: string) => g.getUniformLocation(program, name);
  const time = u("t"),
    pointer = u("cursor"),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const curtain = document.querySelector(".intro[open]");
  let covered = !!curtain;
  let first = true;
  let count = 0,
    frame = 0,
    shown = false,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    power = 0,
    last = -2000,
    elapsed = 0,
    prev = 0;
  function render(now: number) {
    const gl = g!;
    elapsed += Math.min(40, Math.max(0, now - prev)) * 0.001;
    prev = now;
    x += (tx - x) * 0.14;
    y += (ty - y) * 0.14;
    power += ((now - last < 460 ? 1 : 0) - power) * 0.07;
    gl.uniform3f(pointer, x, y, motion.matches ? 0 : power);
    gl.uniform1f(time, elapsed);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
    if (first && count > 0) {
      first = false;
      ready();
    }
    if (shown && !covered && !document.hidden && !motion.matches)
      frame = requestAnimationFrame(render);
  }
  function start() {
    cancelAnimationFrame(frame);
    if ((shown || first) && count && !document.hidden)
      render(performance.now());
  }
  let capacity = 0;
  const resize = new ResizeObserver(([entry]) => {
    const w = entry.contentRect.width,
      h = entry.contentRect.height,
      d = Math.min(devicePixelRatio, w < 700 ? 1.35 : 1.7);
    c.width = w * d;
    c.height = h * d;
    g.viewport(0, 0, c.width, c.height);
    g.uniform2f(u("size"), w, h);
    g.uniform1f(u("dpr"), d);
    count = Math.min(
      navigator.hardwareConcurrency <= 4 ? 28000 : 85000,
      Math.floor(w * h * (w < 700 ? 0.065 : 0.082)),
    );
    if (count <= capacity) {
      start();
      return;
    }
    capacity = Math.min(
      navigator.hardwareConcurrency <= 4 ? 28000 : 85000,
      Math.ceil(count * 1.12),
    );
    const a = new Float32Array(capacity * 4);
    for (let i = 0; i < a.length; i += 4) {
      a[i] = Math.random() * 1.14 - 0.07;
      a[i + 1] =
        Math.log(Math.max(0.00001, Math.random())) *
        (Math.random() > 0.5 ? -0.66 : 0.66);
      a[i + 2] = Math.random();
      a[i + 3] = Math.random();
    }
    g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW);
    start();
  });
  const io = new IntersectionObserver(
    ([e]) => {
      shown = e.intersectionRatio > 0;
      start();
    },
    { threshold: 0.001 },
  );
  // Prepare one frame under the greetings. Animate as the curtain lifts.
  function uncover() {
    if (!covered) return;
    covered = false;
    start();
  }
  curtain?.addEventListener("revealing", uncover);
  curtain?.addEventListener("close", uncover);
  resize.observe(c);
  io.observe(c);
  function move(e: PointerEvent) {
    const rect = c.getBoundingClientRect();
    tx = e.clientX - rect.left;
    ty = e.clientY - rect.top;
    if (power < 0.01) {
      x = tx;
      y = ty;
    }
    last = performance.now();
  }
  const host = c.parentElement!;
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", move);
  document.addEventListener("visibilitychange", start);
  motion.addEventListener("change", start);
  return () => {
    cancelAnimationFrame(frame);
    curtain?.removeEventListener("revealing", uncover);
    curtain?.removeEventListener("close", uncover);
    resize.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", start);
    motion.removeEventListener("change", start);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", move);
    g.deleteBuffer(buffer);
    g.deleteProgram(program);
  };
}
