/* ===== Performance scoring engine =====
 * All scores are 0-100, computed from spec heuristics.
 * Peak power (W) = voltage * controllerAmps (electrical peak into the motor).
 * Range estimate (mi) = pack Wh / consumption Wh-per-mile for the riding style.
 */

const STYLE_CONSUMPTION = { street: 45, offroad: 60, racing: 75, commuting: 35 }; // Wh/mi
const STYLE_WEIGHTS = {
  street:    { power: 0.22, speed: 0.28, range: 0.22, handling: 0.28 },
  offroad:   { power: 0.30, speed: 0.12, range: 0.23, handling: 0.35 },
  racing:    { power: 0.34, speed: 0.34, range: 0.10, handling: 0.22 },
  commuting: { power: 0.12, speed: 0.18, range: 0.45, handling: 0.25 }
};

// Saturation curve: 50 at the midpoint, approaches 100 asymptotically.
function curve(value, midpoint) {
  const x2 = value * value;
  return Math.min(100, Math.round((100 * x2) / (x2 + midpoint * midpoint)));
}

function parseTire(tireSize) {
  // Accept "19/16", "19x3.0", "19", "29er" etc — use the first number as front diameter.
  const m = String(tireSize).match(/(\d{2}(\.\d+)?)/);
  return m ? parseFloat(m[1]) : 19;
}

function computeSpecs(input) {
  const peakPowerW = input.voltage * input.controllerAmps;
  const packWh = input.voltage * input.capacity;
  const rangeMi = packWh / STYLE_CONSUMPTION[input.ridingStyle];
  return { peakPowerW, packWh, rangeMi };
}

function scoreBike(input) {
  const { peakPowerW, packWh, rangeMi } = computeSpecs(input);
  const tireDia = parseTire(input.tireSize);

  // Power: blend of rated motor power and electrical peak, penalized by rider weight.
  const effectivePower = 0.45 * input.motorPower + 0.55 * peakPowerW;
  const weightFactor = 175 / Math.max(input.riderWeight, 90); // >1 helps light riders
  let power = curve(effectivePower * Math.min(weightFactor, 1.25), 5000);

  // Speed: top speed on a curve; 50 mph ≈ 67, 70 mph ≈ 80.
  let speed = curve(input.topSpeed, 35);

  // Range: style-adjusted estimated miles; 30 mi ≈ 50, 45 mi ≈ 69.
  let range = curve(rangeMi, 30);

  // Handling: tire fitment vs style, weight-to-power balance, speed sanity.
  let handling = 60;
  const idealDia = input.ridingStyle === 'commuting' ? 20 : 19;
  handling -= Math.min(20, Math.abs(tireDia - idealDia) * 4);
  // Heavier rider on low power hurts chassis feel; strong power-to-weight helps.
  const pwr2wt = peakPowerW / input.riderWeight;
  handling += Math.min(25, pwr2wt / 2.2);
  // Very high top speed on small tires is sketchy.
  if (input.topSpeed > 55 && tireDia < 17) handling -= 10;
  handling = Math.max(5, Math.min(100, Math.round(handling)));

  const w = STYLE_WEIGHTS[input.ridingStyle];
  const overall = Math.round(
    power * w.power + speed * w.speed + range * w.range + handling * w.handling
  );

  return {
    power, speed, range, handling, overall,
    derived: { peakPowerW, packWh, rangeMi: Math.round(rangeMi), tireDia }
  };
}

function gradeFor(overall) {
  if (overall >= 90) return { label: 'S-TIER · RACE-READY WEAPON', tone: 'ok' };
  if (overall >= 80) return { label: 'A-TIER · SERIOUS PERFORMER', tone: 'ok' };
  if (overall >= 68) return { label: 'B-TIER · STRONG ALL-ROUNDER', tone: 'ok' };
  if (overall >= 55) return { label: 'C-TIER · SOLID BASE, ROOM TO GROW', tone: 'mid' };
  if (overall >= 40) return { label: 'D-TIER · BIG UPGRADE POTENTIAL', tone: 'mid' };
  return { label: 'PROJECT BIKE · BLANK CANVAS', tone: 'low' };
}

function analyzeWeaknesses(input, scores) {
  const { derived } = scores;
  const styleLabel = STYLE_LABELS[input.ridingStyle];
  const items = [];

  if (scores.power < 60) {
    items.push({
      icon: '🔋', title: 'Power delivery is holding you back',
      text: `Peak electrical power is ~${(derived.peakPowerW / 1000).toFixed(1)}kW (${input.voltage}V × ${input.controllerAmps}A). For ${styleLabel.toLowerCase()} riding, the controller is the first bottleneck to attack.`
    });
  }
  if (scores.speed < 60) {
    items.push({
      icon: '💨', title: 'Top speed is below class pace',
      text: `${input.topSpeed} mph leaves speed on the table for this platform. Gearing and controller limits are usually the cheapest fixes.`
    });
  }
  if (scores.range < 55) {
    items.push({
      icon: '🗺️', title: 'Range is the weak link',
      text: `Estimated ~${derived.rangeMi} mi of ${styleLabel.toLowerCase()} riding from ${derived.packWh.toFixed(0)}Wh. A higher-capacity pack pays off every single ride.`
    });
  }
  if (scores.handling < 60) {
    items.push({
      icon: '🎯', title: 'Chassis & handling need attention',
      text: `Tire fitment and suspension setup aren't matched to your ${styleLabel.toLowerCase()} use and ${input.riderWeight} lb rider weight. Rubber and springs transform how the bike feels.`
    });
  }
  if (input.riderWeight > 220 && derived.peakPowerW / input.riderWeight < 40) {
    items.push({
      icon: '⚖️', title: 'Power-to-weight is strained',
      text: `At ${input.riderWeight} lbs, this setup delivers under 40W per pound. Acceleration and hill climbing will feel flat until power comes up.`
    });
  }
  if (input.controllerAmps > 120 && input.capacity < 35) {
    items.push({
      icon: '🌡️', title: 'Battery may sag under your controller',
      text: `A ${input.controllerAmps}A controller pulling from a ${input.capacity}Ah pack means heavy voltage sag on full throttle — you're not seeing the power you paid for.`
    });
  }
  if (input.topSpeed > 50) {
    items.push({
      icon: '🛑', title: 'Braking should match the speed',
      text: `At ${input.topSpeed}+ mph, stock brakes are the safety bottleneck. Oversized rotors and 4-piston calipers are strongly recommended.`
    });
  }

  if (items.length === 0) {
    items.push({
      icon: '✅', title: 'No major weaknesses detected', positive: true,
      text: 'This is a well-balanced build for your riding style. The upgrade plan below focuses on refinement rather than fixing problems.'
    });
  }
  return items;
}
