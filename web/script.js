// DATA comes from web/data.js, which notebook 3 creates.
const get = id => document.getElementById(id);

const TYPES = {
  PAS: "Passenger", MEX: "Mail / Express", SUF: "Superfast", RAJ: "Rajdhani",
  SHT: "Shatabdi", VNDB: "Vande Bharat", GBR: "Garib Rath", UNKNOWN: "Not known"
};
const ZONES = {
  CR: "Central", ECOR: "East Coast", ECR: "East Central", ER: "Eastern", KRCL: "Konkan",
  NCR: "North Central", NE: "North Eastern", NFR: "Northeast Frontier", NR: "Northern",
  NWR: "North Western", SCR: "South Central", SECR: "South East Central", SER: "South Eastern",
  SR: "Southern", SWR: "South Western", WCR: "West Central", WR: "Western", UNKNOWN: "Not known"
};
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];

// Train colours: [body, window band]
const COLOURS = {
  PAS: ["#1a4fa3", "#8fb8e8"], MEX: ["#1a4fa3", "#8fb8e8"], SUF: ["#7c2433", "#f0d9a8"], RAJ: ["#c4202b", "#e9e4da"],
  SHT: ["#3f7fc4", "#e9eef5"], VNDB: ["#f7f8fa", "#1a4fa3"], GBR: ["#1d7f4e", "#f2e14c"], UNKNOWN: ["#5d636e", "#c9ced8"]
};

const hourName = h => (h % 12 || 12) + (h < 12 ? " AM" : " PM");
const minutes = n => n + (n === 1 ? " minute" : " minutes");


// ---------- 1. The neural network ----------
// The same steps as the PyTorch model: scale the inputs, then go through every layer.
function predictChange(inputs) {
  let x = DATA.columns.map((name, i) => ((inputs[name] || 0) - DATA.mean[i]) / DATA.scale[i]);

  for (const layer of DATA.layers) {
    if (layer.type === "linear") {
      const old = x;
      x = layer.weight.map((row, i) => row.reduce((sum, w, j) => sum + w * old[j], layer.bias[i]));
    } else if (layer.type === "batchnorm") {
      x = x.map((v, i) => (v - layer.mean[i]) / Math.sqrt(layer.var[i] + 0.00001) * layer.weight[i] + layer.bias[i]);
    } else {
      x = x.map(v => Math.max(0, v));   // ReLU
    }
  }
  return x[0];
}


// ---------- 2. The station sign ----------
function update() {
  // Read the controls
  const inputs = {};
  for (const id of ["prev_delay", "gap_min", "seq", "stops_left", "sched_hour", "sched_dow", "sched_month"]) {
    inputs[id] = Number(get(id).value);
  }
  const type = get("category").value;
  inputs["category_" + type] = 1;
  inputs["zone_" + get("zone").value] = 1;

  get("prev_delay_text").textContent = inputs.prev_delay + " min";
  get("gap_min_text").textContent = inputs.gap_min + " min";
  get("stops_left_text").textContent = inputs.stops_left === 0 ? "last stop" : inputs.stops_left;
  get("sched_hour_text").textContent = hourName(inputs.sched_hour);
  get("seq_text").textContent = inputs.seq;

  // Predict, and show the answer
  const delay = Math.round(inputs.prev_delay + predictChange(inputs));
  const change = delay - inputs.prev_delay;
  const result = get("delay").parentElement;

  result.classList.toggle("words", delay === 0);
  get("delay").textContent = delay === 0 ? "On time" : Math.abs(delay);
  get("unit").textContent = delay === 0 ? "" : delay > 0 ? "min late" : "min early";

  if (change < 0) get("reason").textContent = "The train should make up " + minutes(-change) + " on the way.";
  else if (change > 0) get("reason").textContent = "The train should lose " + minutes(change) + " on the way.";
  else get("reason").textContent = "The delay should stay the same.";

  // Signal: green up to 5 minutes, amber up to 30, then red
  get("signal").setAttribute("class", delay <= 5 ? "good" : delay <= 30 ? "middle" : "late");
  get("scene").style.setProperty("--body", COLOURS[type][0]);
  get("scene").style.setProperty("--band", COLOURS[type][1]);
}

function fillSelect(id, options, selected) {
  for (const [value, name] of options) get(id).add(new Option(name, value, false, String(value) === selected));
}

// Only offer the types and zones that the model knows
const known = (names, prefix) => Object.entries(names)
  .filter(([code]) => DATA.columns.includes(prefix + code));

fillSelect("category", known(TYPES, "category_"), "MEX");
fillSelect("zone", known(ZONES, "zone_"), "NR");
fillSelect("sched_dow", DAYS.map((name, i) => [i, name]), "4");
fillSelect("sched_month", MONTHS.map((name, i) => [i + 1, name]), "12");
get("controls").addEventListener("input", update);
update();


// ---------- 3. The delay clock ----------
function drawClock() {
  const point = (radius, angle) => [260 + radius * Math.sin(angle), 260 - radius * Math.cos(angle)];
  const wedge = (inner, outer, from, to) => {
    const [a, b, c, d] = [point(inner, from), point(outer, from), point(outer, to), point(inner, to)];
    return `M${a}L${b}A${outer} ${outer} 0 0 1 ${c}L${d}A${inner} ${inner} 0 0 0 ${a}Z`;
  };
  const step = Math.PI * 2 / 24;
  const most = Math.max(...Object.values(DATA.byHour));

  let svg = `<circle cx="260" cy="260" r="250" fill="#fff" stroke="#161616" stroke-width="14"/>`;
  for (let hour = 0; hour < 24; hour++) {
    const angle = hour * step;
    const length = 122 * DATA.byHour[hour] / most;
    svg += `<path class="hour" d="${wedge(70, 70 + length, angle - step * .42, angle + step * .42)}"/>`;
    if (hour % 3 === 0) {
      const [x, y] = point(213, angle);
      svg += `<text x="${x}" y="${y + 8}" font-size="22" font-weight="600">${hourName(hour)}</text>`;
    }
  }
  svg += `<text id="clockValue" x="260" y="266" font-size="58" font-weight="700"></text>
          <text id="clockLabel" x="260" y="292" font-size="20" font-weight="500"></text>`;
  for (let hour = 0; hour < 24; hour++) {
    svg += `<path class="area" data-hour="${hour}" d="${wedge(60, 240, (hour - .5) * step, (hour + .5) * step)}"/>`;
  }
  get("clock").innerHTML = svg;

  const show = hour => {
    document.querySelectorAll("#clock .hour").forEach((bar, i) => bar.classList.toggle("on", i === hour));
    get("clockValue").textContent = Math.round(DATA.byHour[hour]);
    get("clockLabel").textContent = "min at " + hourName(hour);
  };
  get("clock").addEventListener("pointerover", event => {
    if (event.target.dataset.hour) show(Number(event.target.dataset.hour));
  });
  show(2);

  get("hourTable").innerHTML = "<table><tr><th>Due at</th><th>Average delay</th></tr>" +
    Object.entries(DATA.byHour).map(([h, v]) => `<tr><td>${hourName(Number(h))}</td><td>${v} min</td></tr>`).join("") + "</table>";
}
drawClock();


// ---------- 4. The bar charts ----------
// rows = [name, value], best = the names to highlight
function drawBars(id, rows, best, digits = 0) {
  const most = Math.max(...rows.map(row => row[1]));
  get(id).innerHTML = rows.map(([name, value]) =>
    `<div class="${best.includes(name) ? "best" : ""}">${name}
       <span><i style="width:${value / most * 82}%"></i><b>${value.toFixed(digits)}</b></span></div>`).join("");
}
const named = (values, names) => Object.entries(values)
  .filter(([code]) => code !== "UNKNOWN")
  .map(([code, value]) => [names[code], value])
  .sort((a, b) => a[1] - b[1]);

drawBars("typeChart", named(DATA.byType, TYPES), ["Vande Bharat", "Shatabdi"]);
drawBars("zoneChart", named(DATA.byZone, ZONES), ["Western"]);
drawBars("modelChart", DATA.validation.map(row => [row.Model, row.MAE]), [DATA.best], 2);

// Columns: ten or more stops left on the left side, the last stop on the right
get("stopsChart").innerHTML = Object.entries(DATA.byStopsLeft).reverse().map(([stops, change]) => {
  const size = Math.abs(change) * 13;   // 13 pixels for every minute
  const bar = `<i style="height:${size}px"></i>`;
  const label = `<b>${change > 0 ? "+" : "−"}${Math.abs(change).toFixed(1)}</b>`;
  const name = `<span class="name">${stops === "0" ? "last stop" : stops === "10" ? "10+" : stops}</span>`;
  return change > 0
    ? `<div><span class="up">${label}${bar}</span><span class="down">${name}</span></div>`
    : `<div><span class="up">${name}</span><span class="down">${bar}${label}</span></div>`;
}).join("");


// ---------- 5. The model score ----------
const [network, guess] = DATA.test;
get("testError").textContent = network.MAE.toFixed(1);
get("guessError").textContent = guess.MAE.toFixed(1);
get("testTrains").textContent = DATA.testTrains;
get("within5").textContent = DATA.within5 + "%";
get("within10").textContent = DATA.within10 + "%";
