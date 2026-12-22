// The printable key and the portable exercise share the ideal flight calculation.
// Here the reference speed and gravity are fixed. Match Physica's ideal projectile.
export const question = 'Raise only the 30° launch to 10 m. Which shot travels farther? Now raise both to 10 m. Does the tie return? Explain using horizontal speed and flight time.';

export function flight(angle, height) {
  const theta = angle * Math.PI / 180;
  const vx = 20 * Math.cos(theta), vy = 20 * Math.sin(theta);
  const t = (vy + Math.sqrt(vy * vy + 2 * 9.81 * height)) / 9.81;
  return { angle, height, vx, vy, time:t, peak:height + vy * vy / 19.62, range:vx * t };
}

export function fixedPair(id, mode, left, right, compare) {
  return id === 'physica/projectile' && mode === 'learn' && compare &&
    left === '20,30,0,9.81,ball' && right === '20,60,0,9.81,ball';
}

function safe(s) {
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}

export function handout(task, isKey) {
  const rows = [[30,0],[60,0],[45,0],[30,10],[60,10]].map(([angle,h]) => {
    const f = flight(angle,h);
    return `<tr><th scope="row">${angle}°</th><td>${h}</td><td>${isKey?f.time.toFixed(2):''}</td><td>${isKey?f.peak.toFixed(1):''}</td><td>${isKey?f.range.toFixed(1):''}</td></tr>`;
  }).join('');
  const choice = (choices,correct) => choices.map((s,i)=>`<span>${isKey ? (i===correct?'<strong>✓ '+s+'</strong>':s) : '○ '+s}</span>`).join('');
  return `<div class="pc-page">
    <div class="pc-brand"><strong>Knovay</strong> <span>AP Physics 1 &nbsp; / &nbsp; Kinematics</span><b>${isKey?'Teacher key':'Student lab'}</b></div>
    <h2>Which angle wins?</h2>
    <div class="pc-meta">20 m/s &nbsp; · &nbsp; Gravity 9.81 m/s² &nbsp; · &nbsp; No air resistance &nbsp; · &nbsp; Landing height 0 m</div>
    ${isKey?'':'<div class="pc-name">Name <i></i> Date <i></i></div>'}
    <h3>01 &nbsp; Predict</h3>
    <p>Which launch will travel farther if both start at ground level?</p>
    <div class="pc-choice">${choice(['30°','60°','Same range'],2)}</div>
    ${isKey?'<p>The angles add to 90°. On level ground, range is v² sin(2θ) / g. Since sin 60° = sin 120°, both ranges are about 35.3 m.</p>':'<div class="pc-rule">My reason</div>'}
    <h3>02 &nbsp; Test five launches</h3>
    <p>${isKey?'Allow for rounding. Peak height is measured from the ground.':'Start at ground level. Test 45° as a third angle, then repeat 30° and 60° from 10 m. Measure peak height from the ground.'}</p>
    <table aria-label="Flight measurements"><thead><tr><th>Angle</th><th>Start (m)</th><th>Time (s)</th><th>Peak (m)</th><th>Range (m)</th></tr></thead><tbody>${rows}</tbody></table>
    <h3>03 &nbsp; Explain the result</h3>
    <p class="pc-question">${safe(task||question)}</p>
    ${isKey?`${task && task!==question?'<p><b>Reference results for the five trials</b> &nbsp; Review the additional question separately.</p>':''}
      <p>Raising just the 30° launch adds 12.7 m of range. Raising both leaves 30° ahead by about 7.6 m. At 30°, the horizontal speed is 17.32 m/s for 2.77 s. At 60°, it is 10.00 m/s for 4.04 s.</p>
      <p>Range equals horizontal speed times flight time. The lower angle gains more time from the extra drop and travels faster horizontally. Use unrounded times for the calculation.</p>`:
      '<div class="pc-rule"></div><div class="pc-rule"></div><div class="pc-rule"></div>'}
    <h3>04 &nbsp; Exit question</h3>
    <p>At a fixed speed on level ground, which angle maximizes range?</p>
    <div class="pc-choice">${choice(['45°','60°','75°'],0)}</div>
    ${isKey?'<p>At 45°, sin(2θ) reaches 1. The maximum level-ground range is 400 / 9.81 ≈ 40.8 m. The level-ground formula assumes equal starting and landing heights.</p>':''}
    <div class="pc-foot">${isKey?'Look for two measured ranges and an explanation using both speed and time.':'Use the Knovay projectile lab. Keep speed and gravity fixed in every trial.'}</div>
  </div>`;
}
