import { useEffect, useRef } from 'react'

const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

const FS = `
precision highp float;
uniform float uTime; uniform vec2 uResolution;
uniform float uAmplitude; uniform float uBlend;
uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2;
vec3 permute(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0,0.0) : vec2(0.0,1.0);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0*fract(p*C.www)-1.0; vec3 h = abs(x)-0.5; vec3 ox = floor(x+0.5); vec3 a0 = x-ox;
  m *= 1.79284291400159 - 0.85373472095314*(a0*a0 + h*h);
  vec3 g; g.x = a0.x*x0.x + h.x*x0.y; g.yz = a0.yz*x12.xz + h.yz*x12.yw;
  return 130.0*dot(m, g);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 ramp = uv.x < 0.5 ? mix(uC0, uC1, uv.x/0.5) : mix(uC1, uC2, (uv.x-0.5)/0.5);
  float height = snoise(vec2(uv.x*2.0 + uTime*0.1, uTime*0.25)) * 0.5 * uAmplitude;
  height = exp(height);
  height = (uv.y*2.0 - height + 0.2);
  float intensity = 0.6 * height;
  float alpha = smoothstep(0.20 - uBlend*0.5, 0.20 + uBlend*0.5, intensity);
  float a = alpha * clamp(intensity, 0.0, 1.0);
  gl_FragColor = vec4(ramp * a, a);
}`

const DEFAULT_STOPS = [
  [0.55, 0.45, 1.0],
  [0.45, 0.9, 0.7],
  [0.55, 0.45, 1.0],
]

export default function SoftAurora({
  colorStops = DEFAULT_STOPS,
  amplitude = 1.0,
  blend = 0.6,
  speed = 1.0,
  opacity = 0.8,
  className = '',
}) {
  const ref = useRef(null)

  useEffect(() => {
    const cv = ref.current
    const gl =
      cv.getContext('webgl', { alpha: true, premultipliedAlpha: true }) ||
      cv.getContext('experimental-webgl')
    if (!gl) return

    const compile = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(a)
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)

    const u = {}
    ;['uTime', 'uResolution', 'uAmplitude', 'uBlend', 'uC0', 'uC1', 'uC2'].forEach((n) => {
      u[n] = gl.getUniformLocation(prog, n)
    })

    const fit = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = cv.clientWidth * d
      cv.height = cv.clientHeight * d
      gl.viewport(0, 0, cv.width, cv.height)
    }
    fit()
    window.addEventListener('resize', fit)

    const draw = (t) => {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(u.uTime, t * speed)
      gl.uniform2f(u.uResolution, cv.width, cv.height)
      gl.uniform1f(u.uAmplitude, amplitude)
      gl.uniform1f(u.uBlend, blend)
      gl.uniform3f(u.uC0, ...colorStops[0])
      gl.uniform3f(u.uC1, ...colorStops[1])
      gl.uniform3f(u.uC2, ...colorStops[2])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let raf
    const loop = () => {
      draw((performance.now() - t0) / 1000)
      raf = requestAnimationFrame(loop)
    }
    if (reduce) draw(0)
    else loop()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
    }
  }, [colorStops, amplitude, blend, speed])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ opacity }}
      className={`pointer-events-none absolute inset-0 block h-full w-full ${className}`}
    />
  )
}