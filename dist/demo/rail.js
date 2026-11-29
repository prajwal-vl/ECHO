'use strict';

const timetable = [
  ['Delhi', 'Jaipur', 'Aravalli Express', '06:15', '10:55', 280],
  ['Delhi', 'Jaipur', 'Pink City Intercity', '09:40', '14:35', 315],
  ['Delhi', 'Agra', 'Yamuna Express', '08:10', '10:20', 190],
  ['Delhi', 'Mumbai', 'Western Night Mail', '19:20', '11:05 (+1 day)', 720],
  ['Jaipur', 'Agra', 'Amber Link', '08:45', '13:15', 245],
  ['Jaipur', 'Mumbai', 'Marwar Express', '16:20', '08:30 (+1 day)', 670],
  ['Agra', 'Mumbai', 'Deccan Mail', '17:10', '09:50 (+1 day)', 610],
  ['Jaipur', 'Delhi', 'Capital Intercity', '15:20', '20:05', 315],
  ['Agra', 'Delhi', 'Yamuna Express', '17:30', '19:40', 190],
  ['Mumbai', 'Delhi', 'Western Night Mail', '16:15', '08:00 (+1 day)', 720]
];
const stationNames = new Map(Object.entries({
  'new delhi': 'delhi', ndls: 'delhi', 'नई दिल्ली': 'delhi', 'दिल्ली': 'delhi',
  jp: 'jaipur', 'जयपुर': 'jaipur', 'आगरा': 'agra', 'मुंबई': 'mumbai'
}));
const normalize = value => {
  const name = value.trim().toLowerCase();
  return stationNames.get(name) || name;
};
const get = id => document.getElementById(id);
const form = get('search-form');
const results = get('results');
const status = get('result-status');
const list = get('result-list');
const booking = get('booking');
let revision = 0;
let currentTrip;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderStations() {
  const host = get('stations');
  const fields = ['From', 'To'].map(labelText => {
    const name = labelText.toLowerCase();
    const value = form.elements.namedItem(name)?.value || '';
    const label = element('label', labelText);
    const input = element('input');
    input.id = name + '-station-' + revision;
    input.name = name;
    input.type = 'text';
    input.required = true;
    input.maxLength = 70;
    input.autocomplete = 'off';
    input.placeholder = name === 'from' ? 'Departure city' : 'Arrival city';
    input.value = value;
    label.htmlFor = input.id;
    label.append(input);
    return label;
  });
  host.replaceChildren(...(revision % 2 ? fields.reverse() : fields));
}

const now = new Date();
const dateInput = get('trip-date');
const dateValue = [now.getFullYear(), String(now.getMonth()+1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
dateInput.min = dateValue;
dateInput.value = dateValue;
renderStations();

get('change-layout').addEventListener('click', () => {
  revision += 1;
  renderStations();
  get('layout-note').textContent = 'Layout ' + (revision + 1) + ' active. The city fields have moved.';
});
get('example').addEventListener('click', () => {
  window.dispatchEvent(new CustomEvent('echo:suggest', {
    detail:'Search trains from Delhi to Jaipur'
  }));
});

function showReview(train) {
  const [from, to, trainName, departure, arrival, baseFare] = train;
  booking.replaceChildren();
  booking.hidden = false;
  const heading = element('h3', 'Review simulated reservation');
  heading.id = 'review-title';
  heading.tabIndex = -1;
  const summary = element('p', trainName + ' · ' + from + ' to ' + to + ' · ' + departure + ' – ' + arrival);
  const detail = element('p', currentTrip.date + ' · ' + currentTrip.passengers + ' passenger(s)');
  const label = element('label', 'Travel class');
  const travelClass = element('select');
  for (const name of ['Standard', 'Premium']) {
    travelClass.append(element('option', name));
  }
  label.append(travelClass);
  const total = element('p');
  total.setAttribute('aria-live', 'polite');
  function updateTotal() {
    const fare = baseFare + (travelClass.value === 'Premium' ? 150 : 0);
    total.textContent = 'Simulated fare: ₹' + (fare * currentTrip.passengers).toLocaleString('en-IN');
  }
  travelClass.addEventListener('change', updateTotal);
  updateTotal();
  const confirm = element('button', 'Confirm simulated reservation', 'primary');
  confirm.type = 'button';
  confirm.addEventListener('click', () => {
    heading.textContent = 'Simulated reservation confirmed';
    summary.textContent = trainName + ' · ' + from + ' to ' + to + ' · ' + travelClass.value;
    label.remove();
    confirm.remove();
    heading.focus();
  }, {once:true});
  booking.append(heading, summary, detail, label, total, confirm);
  heading.focus();
}

function trainRow(train) {
  const [, , trainName, departure, arrival, baseFare] = train;
  const row = element('article', undefined, 'train-row');
  const info = element('div');
  info.append(element('h3', trainName), element('p', departure + ' – ' + arrival));
  const fare = element('strong', '₹' + baseFare);
  const select = element('button', 'View journey', 'option');
  select.type = 'button';
  select.setAttribute('aria-label', 'View journey on ' + trainName);
  select.addEventListener('click', () => showReview(train));
  row.append(info, fare, select);
  return row;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const from = form.elements.namedItem('from').value.trim();
  const to = form.elements.namedItem('to').value.trim();
  const matches = timetable.filter(([origin,destination]) =>
    normalize(origin) === normalize(from) && normalize(destination) === normalize(to)
  );
  currentTrip = {date:dateInput.value, passengers:Number(get('passengers').value)};
  results.hidden = false;
  booking.hidden = true;
  booking.replaceChildren();
  list.replaceChildren(...matches.map(trainRow));
  if (matches.length) {
    const [origin,destination] = matches[0];
    status.textContent = matches.length + ' ' + (matches.length === 1 ? 'train' : 'trains') +
      ' found from ' + origin + ' to ' + destination + ' on ' + currentTrip.date + '.';
  } else {
    status.textContent = 'No trains found from ' + from + ' to ' + to + '. Try Delhi to Jaipur.';
  }
  results.scrollIntoView({block:'nearest'});
});
