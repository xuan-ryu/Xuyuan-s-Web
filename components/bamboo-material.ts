// Light the curved surfaces before either the glass or the pixel screen.
export const surfaceVertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 uv;
layout(location=2) in vec3 normal;
layout(location=3) in vec3 pivot;
uniform float time;
uniform vec4 bones[160];
uniform vec4 crop;
uniform float pitch;
out vec4 mapping;
out vec3 surface;
out float density;
void main(){
  vec2 pos = point.xy;
  surface = normal;
  if(point.w>0.) {
    float phase = pivot.z*2.39996;
    float t = time-dot(pivot.xy,vec2(.0018,-.0007));
    float gust = .65*sin(.84*t)+.35*sin(1.31*t);
    float turn = .023*gust+.009*sin(t*(2.4+.96*cos(phase))+phase);
    float c = cos(turn), s = sin(turn);
    mat2 rot = mat2(c,s,-s,c);
    pos = pivot.xy+rot*(pos-pivot.xy);
    surface.xy = rot*normal.xy;
  }
  float distance = 1.+(point.z-115.2)/1200.;
  vec2 center = vec2(844.5,417.);
  vec4 bone = bones[int(pivot.z)];
  mat2 rotation=mat2(bone.x,bone.y,-bone.y,bone.x);
  vec2 projected=rotation*(center+(pos-center)/distance)+bone.zw;
  surface.xy=rotation*surface.xy;
  vec2 view=(.5*projected/center-crop.xy)/crop.zw;
  gl_Position=vec4((2.*view-1.)*distance,point.z/450.-.52,distance);
  gl_PointSize=pitch+1.;
  density=point.w;
  mapping=uv;
}`;

export const surfaceFragment = `#version 300 es
precision highp float;
in float density;
in vec4 mapping;
in vec3 surface;
uniform sampler2D blades;
uniform float pitch;
uniform float time;
out vec4 color;
void main(){
  vec3 normal = normalize(surface);
  vec3 light = normalize(vec3(-.77+.26*sin(.48*time),-.85,.49+.14*cos(.35*time)));
  float diffuse = max(0.,dot(normal,light));
  float t = mapping.x, side = mapping.y;
  float ink;
  float coverage = 1.;
  if(density>0.) {
    float tissue = 1.-textureLod(blades,mapping.zw,2.7).r;
    float stalk = (1.-smoothstep(.06,.18,t))*(1.-smoothstep(.05,.15,abs(side)));
    coverage = max(stalk,smoothstep(.035,.21,tissue));
    if(coverage<.03) discard;
    float vein = 1.-smoothstep(.012,.047,abs(side));
    float shade = 1.06-.46*diffuse-.12*vein;
    ink = density*mix(.49+.59*tissue,.84,stalk)*shade;
  } else {
    float along = t+.015*side*side;
    float joint = smoothstep(.917,.944,along)-smoothstep(.95,.968,along);
    float shadow = smoothstep(.955,.971,along);
    float fibre = sin(39.*side+2.*along)*.018+sin(17.*side)*.022;
    ink = -density*(1.01-.48*diffuse+fibre-.34*joint+.14*shadow);
  }
  float r=length(gl_PointCoord-.5)*(pitch+1.);
  float radius=pitch*mix(.30,.433,clamp(ink,0.,1.));
  coverage*=1.-smoothstep(radius-.5,radius+.5,r);
  if(coverage<.02)discard;
  color=vec4(1.-clamp(ink*1.15,0.,1.),0.,0.,coverage);
}`;
