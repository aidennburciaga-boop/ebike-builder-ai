/* ===== Bike presets & upgrade catalogs ===== */

const BIKE_PRESETS = {
  custom: {
    label: 'Custom Build',
    motorPower: 3000, voltage: 60, capacity: 30, controllerAmps: 60,
    tireSize: '19/16', topSpeed: 40
  },

  /* ----- Surron ----- */
  surron_lightbee: {
    label: 'Surron Light Bee X',
    motorPower: 6000, voltage: 60, capacity: 32, controllerAmps: 90,
    tireSize: '19/16', topSpeed: 47
  },
  surron_lightbee_l1e: {
    label: 'Surron Light Bee L1E (road legal)',
    motorPower: 3000, voltage: 60, capacity: 32, controllerAmps: 60,
    tireSize: '19/16', topSpeed: 28
  },
  surron_ultrabee: {
    label: 'Surron Ultra Bee',
    motorPower: 12500, voltage: 74, capacity: 55, controllerAmps: 200,
    tireSize: '19/18', topSpeed: 56
  },
  surron_stormbee: {
    label: 'Surron Storm Bee',
    motorPower: 22500, voltage: 96, capacity: 55, controllerAmps: 250,
    tireSize: '21/18', topSpeed: 68
  },

  /* ----- Talaria ----- */
  talaria_sting: {
    label: 'Talaria Sting MX3',
    motorPower: 6000, voltage: 60, capacity: 38.4, controllerAmps: 100,
    tireSize: '19/16', topSpeed: 50
  },
  talaria_sting_mx4: {
    label: 'Talaria Sting R MX4',
    motorPower: 8000, voltage: 60, capacity: 43.2, controllerAmps: 120,
    tireSize: '19/16', topSpeed: 53
  },
  talaria_xxx: {
    label: 'Talaria XXX',
    motorPower: 4000, voltage: 60, capacity: 28.8, controllerAmps: 80,
    tireSize: '19/16', topSpeed: 45
  },
  talaria_dragon: {
    label: 'Talaria Dragon',
    motorPower: 11000, voltage: 72, capacity: 45, controllerAmps: 180,
    tireSize: '19/18', topSpeed: 62
  },

  /* ----- E Ride Pro ----- */
  eridepro_ss: {
    label: 'E Ride Pro SS',
    motorPower: 8000, voltage: 72, capacity: 42, controllerAmps: 150,
    tireSize: '19/16', topSpeed: 60
  },
  eridepro_sr2: {
    label: 'E Ride Pro SR 2.0',
    motorPower: 12000, voltage: 72, capacity: 55, controllerAmps: 200,
    tireSize: '19/18', topSpeed: 68
  },

  /* ----- Rawrr ----- */
  rawrr_mantis: {
    label: 'Rawrr Mantis',
    motorPower: 7500, voltage: 72, capacity: 40, controllerAmps: 120,
    tireSize: '19/16', topSpeed: 55
  },
  rawrr_mantis_x2: {
    label: 'Rawrr Mantis X2',
    motorPower: 10000, voltage: 72, capacity: 50, controllerAmps: 160,
    tireSize: '19/18', topSpeed: 60
  },

  /* ----- Big power ----- */
  stark_varg_ex: {
    label: 'Stark Varg EX',
    motorPower: 60000, voltage: 369, capacity: 17.6, controllerAmps: 160,
    tireSize: '21/18', topSpeed: 80
  },
  ktm_freeride_exc: {
    label: 'KTM Freeride E-XC',
    motorPower: 18000, voltage: 260, capacity: 15, controllerAmps: 70,
    tireSize: '21/18', topSpeed: 56
  },
  cake_kalk_or: {
    label: 'Cake Kalk OR',
    motorPower: 11000, voltage: 52, capacity: 50, controllerAmps: 210,
    tireSize: '19/19', topSpeed: 56
  },
  stealth_b52: {
    label: 'Stealth B-52 Bomber',
    motorPower: 5200, voltage: 72, capacity: 34.5, controllerAmps: 80,
    tireSize: '24/24', topSpeed: 50
  },

  /* ----- Common street & trail ----- */
  segway_x260: {
    label: 'Segway Dirt eBike X260',
    motorPower: 5000, voltage: 74, capacity: 31.2, controllerAmps: 70,
    tireSize: '19/19', topSpeed: 46
  },
  segway_x160: {
    label: 'Segway Dirt eBike X160',
    motorPower: 3000, voltage: 48, capacity: 20, controllerAmps: 60,
    tireSize: '17/17', topSpeed: 31
  },
  bike79_falcon: {
    label: '79Bike Falcon M',
    motorPower: 8000, voltage: 72, capacity: 35, controllerAmps: 150,
    tireSize: '19/16', topSpeed: 55
  },
  onyx_rcr: {
    label: 'Onyx RCR 72V',
    motorPower: 7200, voltage: 72, capacity: 41, controllerAmps: 100,
    tireSize: '17/17', topSpeed: 60
  },
  niu_xqi3: {
    label: 'NIU XQi3',
    motorPower: 6000, voltage: 72, capacity: 32, controllerAmps: 90,
    tireSize: '19/16', topSpeed: 46
  },
  super73_rx: {
    label: 'Super73 RX',
    motorPower: 2000, voltage: 48, capacity: 21, controllerAmps: 45,
    tireSize: '20/20', topSpeed: 28
  },
  ariel_grizzly: {
    label: 'Ariel Rider Grizzly',
    motorPower: 3600, voltage: 52, capacity: 35, controllerAmps: 70,
    tireSize: '20/20', topSpeed: 36
  },
  tuttio_trex: {
    label: 'Tuttio T-Rex',
    motorPower: 3500, voltage: 60, capacity: 30, controllerAmps: 65,
    tireSize: '19/16', topSpeed: 45
  },
  yozma_storm: {
    label: 'Yozma Storm',
    motorPower: 5000, voltage: 60, capacity: 35, controllerAmps: 85,
    tireSize: '19/16', topSpeed: 48
  }
};

/*
 * Performance upgrade catalog.
 * gains are multipliers applied to the relevant spec estimate.
 * value = subjective value-for-money 1-10 baseline (adjusted per-bike later).
 * requires: optional predicate on specs — filters out irrelevant upgrades.
 */
const UPGRADE_CATALOG = [
  {
    id: 'controller_shunt', name: 'Controller Tune / Speed Unlock',
    desc: 'Unlock the stock controller limits (display tune or shunt mod) to release power the bike already has.',
    cost: 40, difficulty: 'Easy',
    speedGain: 0.08, powerGain: 0.10, rangeGain: -0.04,
    value: 10, styles: ['street', 'racing', 'offroad', 'commuting'],
    requires: s => s.controllerAmps < 250
  },
  {
    id: 'sprocket', name: 'Rear Sprocket Swap',
    desc: 'Change final-drive gearing: smaller rear sprocket for top speed, larger for hit and hill climb.',
    cost: 55, difficulty: 'Easy',
    speedGain: 0.07, powerGain: 0.0, rangeGain: 0.0,
    value: 9, styles: ['street', 'racing', 'commuting']
  },
  {
    id: 'tires_street', name: 'Street / Supermoto Tire Set',
    desc: 'Sticky street rubber drops rolling resistance and transforms cornering grip on pavement.',
    cost: 180, difficulty: 'Medium',
    speedGain: 0.03, powerGain: 0.0, rangeGain: 0.05, handlingGain: 12,
    value: 9, styles: ['street', 'commuting', 'racing']
  },
  {
    id: 'tires_knobby', name: 'Aggressive Off-Road Tires',
    desc: 'Full-knobby MX rubber for hookup in dirt, sand, and loam. Confidence-boosting traction off-road.',
    cost: 160, difficulty: 'Medium',
    speedGain: 0.0, powerGain: 0.0, rangeGain: -0.02, handlingGain: 12,
    value: 8, styles: ['offroad']
  },
  {
    id: 'controller_upgrade', name: 'Aftermarket Controller',
    desc: 'High-amp aftermarket controller (e.g. 72V 200A class) — the single biggest power unlock available.',
    cost: 450, difficulty: 'Hard',
    speedGain: 0.15, powerGain: 0.45, rangeGain: -0.08,
    value: 9, styles: ['racing', 'offroad', 'street'],
    requires: s => s.controllerAmps < 300
  },
  {
    id: 'battery_upgrade', name: 'High-Capacity Battery Pack',
    desc: 'Bigger pack with higher-discharge cells: more range AND more sustained amp delivery under load.',
    cost: 900, difficulty: 'Medium',
    speedGain: 0.04, powerGain: 0.12, rangeGain: 0.45,
    value: 8, styles: ['street', 'racing', 'offroad', 'commuting']
  },
  {
    id: 'voltage_bump', name: 'Voltage Conversion Kit',
    desc: 'Step the whole system up a voltage class (e.g. 60V→72V) for instantly higher RPM ceiling and punch.',
    cost: 1300, difficulty: 'Hard',
    speedGain: 0.20, powerGain: 0.25, rangeGain: 0.10,
    value: 7, styles: ['racing', 'street'],
    requires: s => s.voltage < 100
  },
  {
    id: 'motor_upgrade', name: 'High-Performance Motor',
    desc: 'Bigger stator, better magnets, higher thermal headroom. Pairs best with a controller upgrade.',
    cost: 800, difficulty: 'Hard',
    speedGain: 0.10, powerGain: 0.30, rangeGain: 0.0,
    value: 6, styles: ['racing', 'offroad']
  },
  {
    id: 'suspension_fork', name: 'Upgraded Front Fork',
    desc: 'Adjustable cartridge fork with proper damping — night-and-day front-end control at speed.',
    cost: 550, difficulty: 'Medium',
    speedGain: 0.0, powerGain: 0.0, rangeGain: 0.0, handlingGain: 15,
    value: 8, styles: ['offroad', 'racing', 'street']
  },
  {
    id: 'rear_shock', name: 'Performance Rear Shock',
    desc: 'Rebuildable rear shock, sprung for your weight. Traction, stability, and big-hit confidence.',
    cost: 400, difficulty: 'Medium',
    speedGain: 0.0, powerGain: 0.0, rangeGain: 0.0, handlingGain: 12,
    value: 8, styles: ['offroad', 'racing'],
    requires: s => s.riderWeight >= 150
  },
  {
    id: 'brakes', name: 'Big-Rotor Brake Kit',
    desc: '4-piston calipers with oversized rotors. Faster bikes need to stop harder — this is how.',
    cost: 250, difficulty: 'Medium',
    speedGain: 0.0, powerGain: 0.0, rangeGain: 0.0, handlingGain: 10,
    value: 9, styles: ['street', 'racing', 'commuting', 'offroad'],
    requires: s => s.topSpeed >= 40
  },
  {
    id: 'phase_wires', name: 'Upgraded Phase Wires & Connectors',
    desc: 'Thicker phase wires and quality connectors cut resistive losses and heat at high amps.',
    cost: 90, difficulty: 'Medium',
    speedGain: 0.01, powerGain: 0.05, rangeGain: 0.02,
    value: 7, styles: ['racing', 'offroad', 'street'],
    requires: s => s.controllerAmps >= 80
  },
  {
    id: 'chain_kit', name: 'Performance Chain & Tensioner',
    desc: 'Quality o-ring chain with proper tensioning reduces drivetrain loss and survives high torque.',
    cost: 75, difficulty: 'Easy',
    speedGain: 0.01, powerGain: 0.02, rangeGain: 0.02,
    value: 7, styles: ['street', 'racing', 'offroad', 'commuting']
  },
  {
    id: 'weight_reduction', name: 'Weight Reduction Kit',
    desc: 'Lithium-light body panels, Ti hardware, minimal fender kit. Every pound is free acceleration.',
    cost: 300, difficulty: 'Easy',
    speedGain: 0.02, powerGain: 0.0, rangeGain: 0.04, handlingGain: 8,
    value: 6, styles: ['racing', 'street']
  },
  {
    id: 'thermal_kit', name: 'Motor & Controller Cooling Kit',
    desc: 'Heatsinks, thermal pads, and airflow ducting keep power from derating on long pulls.',
    cost: 120, difficulty: 'Medium',
    speedGain: 0.0, powerGain: 0.08, rangeGain: 0.0,
    value: 7, styles: ['racing', 'offroad'],
    requires: s => s.motorPower >= 3000
  }
];

/* Cosmetic upgrade catalog. */
const COSMETIC_CATALOG = [
  { id: 'graphics', icon: '🎨', name: 'Custom Graphics Kit', category: 'Graphics',
    desc: 'Full-coverage MX-style graphics kit — instantly the biggest visual transformation per dollar.', cost: 120 },
  { id: 'underglow', icon: '💡', name: 'LED Underglow / Accent Lighting', category: 'Lighting',
    desc: 'App-controlled RGB accent strips on the frame and swingarm for serious night presence.', cost: 60 },
  { id: 'headlight', icon: '🔦', name: 'LED Headlight Upgrade', category: 'Lighting',
    desc: 'Modern high-output LED headlight with DRL halo — better looks and real visibility.', cost: 90 },
  { id: 'bars', icon: '🎛️', name: 'Pro-Taper Style Handlebars', category: 'Handlebars',
    desc: 'Oversized tapered bars with fresh grips — sharper cockpit feel and aggressive stance.', cost: 110 },
  { id: 'seat', icon: '🪑', name: 'Custom Gripper Seat', category: 'Seats',
    desc: 'Ribbed gripper seat cover or full tall-seat kit for style and body-position control.', cost: 85 },
  { id: 'wheels', icon: '🛞', name: 'Anodized Wheel Set', category: 'Wheels',
    desc: 'Color-anodized hubs and rims with fresh spokes — a premium factory-race look.', cost: 450 },
  { id: 'gold_forks', icon: '✨', name: 'Gold-Stanchion Fork Upgrade', category: 'Suspension',
    desc: 'Upgraded fork with gold stanchions — performance and paddock-level style in one.', cost: 550 },
  { id: 'frame_wrap', icon: '🖤', name: 'Frame Protection Wrap', category: 'Graphics',
    desc: 'Clear or color PPF wrap keeps the frame flawless and adds subtle custom color.', cost: 45 },
  { id: 'fender_kit', icon: '🏍️', name: 'MX Fender & Plastics Kit', category: 'Graphics',
    desc: 'Fresh color-matched plastics with a number plate — clean supermoto or MX identity.', cost: 140 },
  { id: 'shock_springs', icon: '🌈', name: 'Color Spring / Shock Dress-Up', category: 'Suspension',
    desc: 'Powder-coated springs and anodized adjusters make the rear end pop.', cost: 130 },
  { id: 'mirrors_levers', icon: '🔧', name: 'CNC Levers & Bar-End Mirrors', category: 'Handlebars',
    desc: 'Machined adjustable levers and low-profile bar-end mirrors for a finished custom look.', cost: 75 },
  { id: 'wheel_lights', icon: '🌀', name: 'Programmable Wheel Lights', category: 'Wheels',
    desc: 'Motion-activated rim lighting — unmistakable at night, subtle by day.', cost: 55 }
];

const STYLE_LABELS = {
  street: 'Street', offroad: 'Off-Road', racing: 'Racing', commuting: 'Commuting'
};
