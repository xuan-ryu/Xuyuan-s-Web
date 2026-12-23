// Two wings and one torso share a single instanced draw. The wrist and
// primaries follow the shoulder on different arcs, with a shorter upstroke.
import type { BirdPaint } from "./bamboo-bird";
export const birdVertex = `#version 300 es
uniform vec4 rect;
uniform float pitch;
uniform highp int rows;
uniform vec4 posture;
uniform vec4 wing;
out vec2 atlas;
out float fade;
mat2 rotate(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
vec2 body(vec2 p){
  vec2 neck=vec2(133.,163.);
  vec2 tail=vec2(222.,272.);
  float head=1.-smoothstep(132.,183.,p.y);
  float tuft=smoothstep(212.,277.,p.x);
  p=neck+rotate(posture.y*head)*(p-neck);
  p=tail+rotate(posture.z*tuft)*(p-tail);
  p.y+=posture.w*(1.-smoothstep(243.,300.,p.y));
  return p;
}
vec2 pinion(vec2 uv,float side){
  float s=uv.x,k=uv.y;
  // Sample an individual painted fan, clear of the head and tail.
  vec2 start=mix(vec2(113.,193.),vec2(170.,230.),k);
  vec2 tip=mix(vec2(266.,36.),vec2(363.,184.),k);
  vec2 feather=mix(start,tip,s);
  feather.y-=sin(s*3.14159)*(1.-k)*19.;
  atlas=(vec2(418.,836.)+feather)/1254.;
  fade=smoothstep(.015,.35,wing.x)*(1.-smoothstep(.91,1.,s));
  float beat=wing.y-.83*s-.35*k+side*.06;
  float elevation=.26+1.12*sin(beat);
  float span=s*wing.x*(1.-.21*max(0.,cos(beat)));
  float lengthAlong=223.*span;
  float chord=(k-.48)*(72.+112.*s)*wing.x;
  float z=side*lengthAlong*cos(elevation);
  float lift=lengthAlong*sin(elevation);
  float sweep=span*(68.+32.*cos(beat));
  vec2 axis=vec2(chord+sweep+z*.27,-lift+chord*.15-z*.07);
  float angle=posture.x+wing.z*.54;
  return body(vec2(158.,185.))+rotate(-angle)*axis*(1.+z*.00072);
}
void main(){
  if(gl_InstanceID!=1 && wing.x<.015){
    gl_Position=vec4(2.,2.,0.,1.);
    gl_PointSize=1.;
    return;
  }
  int j=gl_VertexID/rows, i=gl_VertexID%rows;
  vec2 st=(vec2(i,j)+vec2(j%2==0?.28:.72,.5))/float(rows);
  gl_PointSize=pitch+1.;
  vec2 p;
  if(gl_InstanceID==1){
    vec2 raw=st*418.;
    atlas=st/3.;
    fade=1.-wing.z*smoothstep(267.,290.,raw.y)*(1.-smoothstep(182.,218.,raw.x));
    p=body(raw);
  }else{
    p=pinion(st,gl_InstanceID==0?-1.:1.);
    if(gl_InstanceID==0)fade*=.72;
  }
  vec2 center=vec2(151.,201.);
  vec2 feet=vec2(150.,302.);
  vec2 delta=rotate(posture.x)*(p-mix(feet,center,wing.z));
  delta.y-=wing.z*(101.+7.*sin(wing.y-1.));
  gl_Position=vec4((rect.xy+delta*rect.zw/418.)*2.-1.,0.,1.);
}`;
export const birdFragment = `#version 300 es
precision highp float;
uniform sampler2D sprite;
uniform float pitch;
uniform highp int rows;
in vec2 atlas;
in float fade;
out vec4 color;
void main(){
  float paper=textureLod(sprite,atlas,log2(288./float(rows))).r;
  if(paper>.982)discard;
  float pigment=pow(clamp((.982-paper)*1.14,0.,1.),.86);
  float r=length(gl_PointCoord-.5)*(pitch+1.);
  float radius=pitch*mix(.31,.43,pigment);
  float disc=1.-smoothstep(radius-.5,radius+.5,r);
  color=vec4(1.-min(1.,pigment*1.25),0.,0.,fade*disc*smoothstep(0.,.1,pigment));
}`;

export function createStamp(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const texture = gl.createTexture();
  if (!texture) return;
  const image = new Image();
  image.src = "/media/home/bamboo-bird.webp";
  let ready = false;
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, "sprite"), 2);
  const rect = gl.getUniformLocation(program, "rect");
  const grid = gl.getUniformLocation(program, "rows");
  const pitch = gl.getUniformLocation(program, "pitch");
  const posture = gl.getUniformLocation(program, "posture");
  const wing = gl.getUniformLocation(program, "wing");
  return {
    dispose() {
      gl.deleteTexture(texture);
    },
    draw(bird: BirdPaint, width: number, cell: number) {
      if (!bird.visible || !image.naturalWidth) return;
      if (!ready) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
        ready = true;
      }
      const size = bird.scale * 139;
      const rows = Math.max(1, Math.round((width * size) / cell));
      gl.useProgram(program);
      gl.uniform4f(posture, bird.pitch, bird.neck, bird.tail, bird.crouch);
      gl.uniform4f(wing, bird.fold, bird.stroke, bird.flying, 0);
      gl.uniform1i(grid, rows);
      gl.uniform1f(pitch, cell);
      gl.uniform4f(rect, bird.x, bird.y, size * bird.face, size * bird.aspect);
      gl.drawArraysInstanced(gl.POINTS, 0, rows * rows, 3);
    },
  };
}
