// Draw only round point sprites into the same depth buffer. Glass scatters
// their light when closed. The open view reads the points at native scale.
import type { BirdPaint } from "./bamboo-bird";
import { createStamp, birdVertex, birdFragment } from "./bamboo-plumage";
import { framing } from "./bamboo-rig";
import { fragment, panelStarts } from "./bamboo-optics";
import { surfaceVertex, surfaceFragment } from "./bamboo-material";
import { createWind, stride } from "./bamboo-wind";

const vertex = `#version 300 es
void main(){
  vec2 p = vec2(gl_VertexID==1 ? 4. : 0., gl_VertexID==2 ? 4. : 0.);
  gl_Position = vec4(p-1.,0.,1.);
}`;

function link(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
}

export function createGlass(canvas: HTMLCanvasElement, leaves: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return;
  const program = link(gl, vertex, fragment);
  const branches = link(gl, surfaceVertex, surfaceFragment);
  const birdProgram = link(gl, birdVertex, birdFragment);
  const stamp = birdProgram && createStamp(gl, birdProgram);
  const atlas = gl.createTexture();
  const texture = gl.createTexture();
  const fbo = gl.createFramebuffer();
  const buffer = gl.createBuffer();
  const depth = gl.createRenderbuffer();
  function dispose() {
    stamp?.dispose();
    gl?.deleteProgram(birdProgram ?? null);
    gl?.deleteFramebuffer(fbo);
    gl?.deleteRenderbuffer(depth);
    gl?.deleteTexture(atlas);
    gl?.deleteTexture(texture);
    gl?.deleteBuffer(buffer);
    gl?.deleteProgram(branches ?? null);
    gl?.deleteProgram(program ?? null);
  }
  if (!stamp || !program || !branches || !atlas || !texture || !fbo || !buffer || !depth)
    return dispose();
  let w = 0,
    h = 0,
    count = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const bytes = Float32Array.BYTES_PER_ELEMENT;
  let offset = 0;
  for (const [location, width] of [4, 4, 3, 3].entries()) {
    gl.vertexAttribPointer(location, width, gl.FLOAT, false, stride * bytes, offset);
    gl.enableVertexAttribArray(location);
    offset += width * bytes;
  }
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, leaves);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.useProgram(branches);
  gl.uniform1i(gl.getUniformLocation(branches, "blades"), 1);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.clearColor(1, 0, 0, 1);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const time = gl.getUniformLocation(branches, "time");
  const view = gl.getUniformLocation(branches, "crop");
  const interval = gl.getUniformLocation(branches, "pitch");
  const bones = gl.getUniformLocation(branches, "bones[0]");
  const wave = gl.getUniformLocation(program, "wave");
  const crop = gl.getUniformLocation(program, "crop");
  const size = gl.getUniformLocation(program, "size");
  const clock = gl.getUniformLocation(program, "clock");
  const screen = gl.getUniformLocation(program, "screen");
  const pitch = gl.getUniformLocation(program, "pitch");
  let previous = -1,
    needsBlur = true;
  return {
    dispose,
    draw(
      t: number,
      progress: number,
      cell: number,
      transforms: Float32Array,
      dark: number,
      bird: BirdPaint,
    ) {
      const frame = framing(canvas.width, canvas.height);
      const resized = w !== canvas.width || h !== canvas.height;
      if (resized) {
        w = canvas.width;
        h = canvas.height;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        const points = createWind(w, h, cell, frame);
        count = points.length / stride;
        gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
        previous = -1;
      }
      if (previous !== t) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.useProgram(branches);
        gl.uniform1f(time, t);
        gl.uniform4fv(bones, transforms);
        gl.uniform4f(view, ...frame);
        gl.uniform1f(interval, cell);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.disable(gl.DEPTH_TEST);
        stamp.draw(bird, w, cell);
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        previous = t;
        needsBlur = true;
      }
      if ((progress < 1 || resized) && needsBlur) {
        gl.generateMipmap(gl.TEXTURE_2D);
        needsBlur = false;
      }
      gl.useProgram(program);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(pitch, cell);
      gl.uniform1f(clock, t);
      gl.uniform1f(wave, dark);
      gl.uniform4f(crop, ...frame);
      gl.uniform4f(screen, ...panelStarts(progress));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
