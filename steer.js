// What one push of the joystick means. Pushing one way never moves you another way (Amneet, 25 Dec 2026).
// links = where Google has the next street photo [{pano, heading}]; h = the way you look; x, y = the stick (right, up), -1 to 1;
// dir = the way you are already walking while the stick stays pushed, or undefined when you stand still.
(function (root) {
  const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
  function steer(links, h, x, y, dir) {
    if (Math.hypot(x, y) < .3) return {};
    const side = Math.abs(Math.atan2(x, Math.abs(y)) * 180 / Math.PI), want = h + Math.atan2(x, y) * 180 / Math.PI;
    const near = (to, within) => { let best = null, off = within; for (const l of links) { const d = Math.abs(wrap(l.heading - to)); if (d <= off) { off = d; best = l; } } return best; };
    if (side <= 60) {
      let go = near(want, 35);                                                          // a photo lies the way you push
      if (!go && dir !== undefined && Math.abs(wrap((y > 0 ? h : h + 180) - dir)) < 60) go = near(dir, 50);   // already walking: stay on the same lane round its bends
      if (go) return { go: go.pano, heading: go.heading, back: Math.abs(wrap(go.heading - h)) > 90 };
    }
    if (side > 50) return { turn: x };
    return { blocked: true, want };
  }
  steer.wrap = wrap;
  if (typeof module !== 'undefined') module.exports = steer; else root.steer = steer;
})(typeof window === 'undefined' ? globalThis : window);
