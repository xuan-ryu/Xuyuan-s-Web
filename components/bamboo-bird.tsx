// Flight, landing and gaze drive joint angles continuously. The ink atlas
// supplies the pigment on the body and both articulated wing surfaces.
export function createBirdPaint() {
  let phase = 0;
  return {
    x: 0,
    y: 0,
    scale: 1,
    aspect: 1,
    face: 1,
    visible: false,
    pitch: 0,
    neck: 0,
    tail: 0,
    fold: 0,
    stroke: 0,
    flying: 0,
    crouch: 0,
    paint(
      dt: number,
      time: number,
      look: number,
      tilt: number,
      flight: number,
      landing: number,
      pressure: number,
    ) {
      const settle = 1 - Math.exp(-dt * 9);
      const twitch = Math.sin(time * 1.83) + 0.35 * Math.sin(time * 3.16);
      const peek = Math.pow(Math.max(0, Math.sin(time * 1.54)), 7);
      this.flying = flight;
      this.neck +=
        ((look + 0.081 * twitch - 0.39 * peek) * (1 - flight) + 0.29 * flight - this.neck) * settle;
      this.pitch = tilt * 0.29 * (1 - flight) - 0.6 * flight - 0.1 * pressure + 0.012 * twitch;
      this.crouch = pressure * 22 + 2.2 * Math.sin(time * 3);
      this.tail = 0.082 * Math.sin(3 * time + 0.7) + 0.12 * pressure + 0.14 * landing;
      const flick = Math.pow(Math.max(0, Math.sin(0.78 * time)), 56);
      phase += dt * 2 * Math.PI * (3.75 + 0.46 * Math.sin(time * 4) + 1.52 * landing);
      this.stroke = phase;
      this.fold = Math.max(flight, 0.44 * flick);
    },
  };
}
export type BirdPaint = ReturnType<typeof createBirdPaint>;
