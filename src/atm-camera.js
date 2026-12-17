const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);
const blend = (a, b, t) => a + (b - a) * t;

// The machine and shelves never move relative to one another. Only this shared
// camera changes, with two constant intervals for the full ATM and screen.
export function computeATMCamera(progress, { width, height, headerHeight }) {
  const p = clamp(progress);
  const machineHeight = height * .46;
  const machineWidth = machineHeight / 1.934;
  const centerX = width / 2;
  const machineTop = height * .39;
  const targetY = (height + headerHeight) / 2;
  const availableHeight = Math.max(100, height - headerHeight - 48);
  const fullScale = Math.min(availableHeight / machineHeight, width * .94 / machineWidth);
  const closeScale = Math.max(fullScale, Math.min(availableHeight / (machineHeight * .64), width * 1.30 / machineWidth));
  const full = { scale: fullScale, x: centerX * (1 - fullScale), y: targetY - (machineTop + machineHeight * .5) * fullScale };
  const close = { scale: closeScale, x: centerX * (1 - closeScale), y: targetY - (machineTop + machineHeight * .33) * closeScale };
  let from, to, t, phase;
  if (p < .32) {
    from = { scale:1, x:0, y:0 }; to = full; t = ease(p / .32); phase = 'approach';
  } else if (p <= .50) {
    from = to = full; t = 0; phase = 'full';
  } else if (p < .80) {
    from = full; to = close; t = ease((p - .50) / .30); phase = 'screen-approach';
  } else {
    from = to = close; t = 0; phase = 'screen';
  }
  return { scale:blend(from.scale,to.scale,t), x:blend(from.x,to.x,t), y:blend(from.y,to.y,t), phase };
}
