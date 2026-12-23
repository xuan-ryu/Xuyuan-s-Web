// Sliding tracks never rotate or shrink. A soft catch lets the leading edge
// pick up each subsequent panel while leaving a visible lip on the stack.
export function panelStarts(progress: number) {
  const x = progress * (1 + 0.13 * (1 - progress) * (2 * progress - 1));
  function catchUp(home: number, lip: number) {
    const delta = x + lip - home;
    const ramp = 0.028;
    return home + (delta > ramp ? delta : Math.pow(Math.max(0, delta + ramp), 2) / (4 * ramp));
  }
  return [x, catchUp(0.317, 0.017), catchUp(0.697, 0.034), catchUp(0.855, 0.051)] as const;
}
// Glass receives the native point buffer before any scattering.
export const fragment = `#version 300 es
precision highp float;
uniform sampler2D ink;
uniform vec2 size;
uniform vec4 screen;
uniform float clock;
uniform float pitch;
uniform float wave;
uniform vec4 crop;
out vec4 color;

float inkAt(vec2 uv,float lod) {
  return 1.-textureLod(ink,uv,lod).r;
}

float diffuse(vec2 uv,float radius) {
  vec2 texel = 1./vec2(textureSize(ink,0));
  float lod = max(0.,log2(radius)-.28);
  vec2 a = texel*radius*vec2(.64,.26);
  vec2 b = texel*radius*vec2(-.26,.64);
  return .24*inkAt(uv,lod)+.19*(inkAt(uv+a,lod)+inkAt(uv-a,lod)+inkAt(uv+b,lod)+inkAt(uv-b,lod));
}

void main(){
  vec2 p = gl_FragCoord.xy / size;
  p.y = 1.-p.y;
  float into = (p.x-screen.x)*size.x;
  float value, emitted=0.;
  if(into>=0.) {
    // Independent pane intervals. Optical variance adds across stacked glass.
    vec4 span = vec4(.317,.380,.158,.145);
    vec4 offset = p.x-screen;
    vec4 face = offset/span;
    vec4 distance = min(offset,span-offset)*size.x;
    vec4 through = step(0.,offset)*(1.-step(span,offset));
    float layers = max(0.,dot(through,vec4(1.))-1.);
    // The leftmost pane owns the front face and both of its highlights.
    vec4 front = through * (1.-step(vec4(.5),vec4(0.,through.x,through.x+through.y,dot(through.xyz,vec3(1.)))));
    float edge = dot(distance,front);
    float rim = exp(-max(0.,edge)/(pitch*2.6));
    float seam = 1.-smoothstep(0.,.53*pitch,edge);
    // Frost scatters through the sheet, with a short path for nearby
    // silhouettes and a wider, lower-contrast shadow around the foliage.
    float roll = dot(sign(.5-face),front)*rim;
    float across = clamp(dot(face,front),0.,1.);
    float bow = 4.*across*(1.-across);
    float thickness = 1.+.34*layers;
    float clear = 1.-smoothstep(.03,.69,p.y);
    float scale = size.x/(1689.*crop.z);
    vec4 focus = vec4(38.,17.,32.,9.);
    float radius = scale*sqrt(dot(through,focus*focus))*(1.-.17*clear);
    vec3 seed = fract(gl_FragCoord.xyx*vec3(.1031,.1030,.0973));
    seed += dot(seed,seed.yzx+33.33);
    vec2 noise = fract((seed.xx+seed.yz)*seed.zy)-.5;
    vec2 uv = p+noise*min(1.8,.13*radius)/size;
    uv.x += (.0028*roll+.0018*(.5-across)*bow);
    float nearRadius = max(1.24*pitch,radius*.32);
    float nearInk = diffuse(uv,nearRadius);
    float fog = diffuse(uv,radius);
    float penumbra = inkAt(uv,log2(3.25*radius));
    float clarity = (dot(front,vec4(.20,.29,.14,.42))+.085*clear)/thickness;
    float foot = through.x*smoothstep(.58,.85,p.y);
    float shadow = mix(fog,nearInk,clarity*(1.-.48*foot));
    shadow = 1.58*shadow+.28*penumbra;
    // Soft daylight, diffused by the glass itself. No bright line on
    // the contour of the bamboo. Denser ink occludes more of the sky.
    vec2 sun = vec2(.43+.035*sin(clock*.18),.35+.024*cos(clock*.14));
    vec2 delta = (p-sun)*vec2(1.23,.83);
    float daylight = exp(-2.8*dot(delta,delta));
    float base = dot(vec4(.837,.848,.819,.794),front);
    float shoulder = exp(-36.*(across-.19)*(across-.19));
    float sky = base+.083*daylight+.022*bow+.028*shoulder-.018*across;
    value = sky-.021*layers;
    value -= (.84-.055*daylight)*(1.-exp(-1.26*shadow))*(1.-.20*foot)/thickness;
    value += .024*noise.y+.01*noise.x;
    value += (.017*rim+.048*seam)*(1.-.46*shadow)-.011*roll;
    float lip = max(0.,-distance.x);
    value -= .078*exp(-lip/(pitch*3.))*step(.317,offset.x)*smoothstep(.0,.1,screen.x);
  } else {
    float dotInk = inkAt(p,0.);
    value = .974-.947*dotInk;
    emitted = .016+.92*dotInk;
    value -= .108*exp(into/(pitch*5.))*smoothstep(.0,.07,1.-screen.x);
  }
  float header = smoothstep(.58,.76,p.x)*(1.-smoothstep(36.,72.,p.y*size.y*3./pitch));
  value = mix(value,max(value,.83),.76*header);
  if(wave>0.){
    vec2 cell = floor(p*size/pitch)*pitch/size;
    float phase = cell.x-1.16+1.32*wave+.048*sin(cell.y*8.-wave*6.)+.026*cos(cell.y*14.+wave*4.);
    float crest = exp(-abs(phase)*95.);
    float dark = smoothstep(-.06,.055,phase+.014*sin(110.*phase));
    value = mix(value,emitted,dark)+.24*crest;
  }
  color = vec4(vec3(value),1.);
}`;
