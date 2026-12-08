const groups = [
  { title: 'Horse profile', color: '#347fb1', factors: ['Pedigree', 'Age', 'Horse Body Weight', 'Horse Weight (Previous to Present)', 'Medical History', 'Incident'] },
  { title: 'Race conditions', color: '#168d80', factors: ['Class (Previous to Present)', 'Distance (Ideal)', 'Track', 'Terms to Open Class', 'Allowance', 'Draw Number', 'Local Horse or Not', 'Race Winning Time'] },
  { title: 'Form & performance', color: '#e48424', factors: ['Form', 'Run Benefit', 'Running Pattern', 'Odds', 'Previous Company (Run) Ratings', 'Winning Manner', 'Video', 'Equipment'] },
  { title: 'Connections', color: '#815ca2', factors: ['Trainer', 'Jockey', 'Owner'] },
  // { title: 'Remarks', color: '#48a653', factors: ['Remarks'] }
];

const builtInFactors = groups.flatMap(group => group.factors);
const customFactors = JSON.parse(localStorage.getItem('trackside-custom-factors') || '[]');
let allFactors = [...builtInFactors, ...customFactors];
const categories = document.querySelector('#categories');
let savedAnswers = JSON.parse(localStorage.getItem('trackside-answers') || '{}');
let savedHorses = JSON.parse(localStorage.getItem('trackside-horses') || '[]');
const horseNameInput = document.querySelector('#horse-name');
const remarksInput = document.querySelector('#horse-remarks');

horseNameInput.value = localStorage.getItem('trackside-current-horse') || '';
remarksInput.value = localStorage.getItem('trackside-current-remarks') || '';

function renderRankings() {
  const rankings = document.querySelector('#horse-rankings');
  const emptyMessage = document.querySelector('#empty-rankings');
  const sortedHorses = [...savedHorses].sort((a, b) => {
    const aRate = a.total ? a.score / a.total : 0;
    const bRate = b.total ? b.score / b.total : 0;
    return bRate - aRate || b.score - a.score || a.name.localeCompare(b.name);
  });
  rankings.replaceChildren();
  document.querySelector('#saved-horse-count').textContent = `${savedHorses.length} ${savedHorses.length === 1 ? 'horse' : 'horses'} saved`;
  emptyMessage.hidden = sortedHorses.length > 0;

  let previousRate;
  let currentRank = 0;
  sortedHorses.forEach((horse, index) => {
    const rate = horse.total ? horse.score / horse.total : 0;
    if (rate !== previousRate) currentRank = index + 1;
    previousRate = rate;
    const item = document.createElement('li');
    item.className = 'horse-ranking';
    const rank = document.createElement('span');
    rank.className = 'rank-number';
    rank.textContent = `#${currentRank}`;
    const details = document.createElement('div');
    details.className = 'horse-details';
    const name = document.createElement('strong');
    name.textContent = horse.name;
    const remarks = document.createElement('p');
    remarks.textContent = horse.remarks || 'No remarks added.';
    details.append(name, remarks);
    const score = document.createElement('span');
    score.className = 'rank-score';
    score.textContent = `${horse.score} / ${horse.total}`;
    const remove = document.createElement('button');
    remove.className = 'delete-horse';
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${horse.name} from rankings`);
    remove.addEventListener('click', () => {
      const savedIndex = savedHorses.indexOf(horse);
      if (savedIndex < 0) return;
      savedHorses.splice(savedIndex, 1);
      localStorage.setItem('trackside-horses', JSON.stringify(savedHorses));
      renderRankings();
    });
    item.append(rank, details, score, remove);
    rankings.append(item);
  });
}

function makeFactorRow(factor, index, isCustom = false) {
  const row = document.createElement('div');
  row.className = 'factor';
  const label = document.createElement('div');
  label.className = 'factor-label';
  label.textContent = factor;
  const choices = document.createElement('div');
  choices.className = 'choices';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', factor);

  ['yes', 'no', 'na'].forEach(value => {
    const option = document.createElement('label');
    option.className = `choice ${value}`;
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = `factor-${index}`;
    input.id = `factor-${index}-${value}`;
    input.value = value;
    input.checked = savedAnswers[index] === value;
    input.addEventListener('change', updateScore);
    const text = document.createElement('span');
    text.textContent = value === 'na' ? 'N/A' : value.toUpperCase();
    option.append(input, text);
    choices.append(option);
  });

  row.append(label);
  if (isCustom) {
    const remove = document.createElement('button');
    remove.className = 'remove-factor';
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove ${factor}`);
    remove.title = 'Remove factor';
    remove.addEventListener('click', () => removeCustomFactor(factor));
    row.append(remove);
  }
  row.append(choices);
  return row;
}

function renderChecklist() {
  categories.replaceChildren();
  groups.forEach(group => {
    const section = document.createElement('section');
    section.className = 'category';
    section.style.setProperty('--accent', group.color);
    const title = document.createElement('h3');
    title.className = 'category-title';
    title.textContent = group.title;
    const list = document.createElement('div');
    list.className = 'factor-list';
    group.factors.forEach(factor => list.append(makeFactorRow(factor, allFactors.indexOf(factor))));
    section.append(title, list);
    categories.append(section);
  });
  if (!customFactors.length) return;
  const section = document.createElement('section');
  section.className = 'category';
  section.style.setProperty('--accent', '#55766a');
  const title = document.createElement('h3');
  title.className = 'category-title';
  title.textContent = 'Your factors';
  const list = document.createElement('div');
  list.className = 'factor-list';
  customFactors.forEach(factor => list.append(makeFactorRow(factor, allFactors.indexOf(factor), true)));
  section.append(title, list);
  categories.append(section);
}

function removeCustomFactor(factor) {
  const answersByFactor = new Map(allFactors.map((name, index) => [name, savedAnswers[index]]));
  const factorIndex = customFactors.indexOf(factor);
  if (factorIndex < 0) return;
  customFactors.splice(factorIndex, 1);
  allFactors = [...builtInFactors, ...customFactors];
  savedAnswers = {};
  allFactors.forEach((name, index) => {
    if (answersByFactor.has(name)) savedAnswers[index] = answersByFactor.get(name);
  });
  localStorage.setItem('trackside-custom-factors', JSON.stringify(customFactors));
  localStorage.setItem('trackside-answers', JSON.stringify(savedAnswers));
  renderChecklist();
  updateScore();
}

function updateScore() {
  const answers = {};
  allFactors.forEach((_, index) => {
    const selected = document.querySelector(`input[name="factor-${index}"]:checked`);
    if (selected) answers[index] = selected.value;
  });
  savedAnswers = answers;
  localStorage.setItem('trackside-answers', JSON.stringify(answers));
  const notApplicable = Object.values(answers).filter(value => value === 'na').length;
  const eligible = allFactors.length - notApplicable;
  const answered = Object.values(answers).filter(value => value !== 'na').length;
  const yesCount = Object.values(answers).filter(value => value === 'yes').length;
  const percent = eligible ? Math.round((yesCount / eligible) * 100) : 0;
  document.querySelector('#score').textContent = yesCount;
  document.querySelector('#total-score-count').textContent = eligible;
  document.querySelector('#factor-heading').textContent = `${eligible} criteria`;
  document.querySelector('#progress-text').textContent = `${answered} of ${eligible} criteria answered`;
  document.querySelector('#percentage').textContent = eligible ? `${percent}% favorable` : '—';
  document.querySelector('#meter-fill').style.width = `${percent}%`;
  const meter = document.querySelector('.meter');
  meter.setAttribute('aria-valuemax', eligible);
  meter.setAttribute('aria-valuenow', yesCount);
  document.querySelector('#score-label').textContent = eligible === 0 ? 'All criteria marked N/A' : answered === 0 ? 'Ready when you are' : answered < eligible ? 'Your score so far' : 'Checklist complete';
  document.querySelector('#score-note').textContent = notApplicable
    ? `${notApplicable} ${notApplicable === 1 ? 'criterion' : 'criteria'} marked N/A and excluded from the total.`
    : 'A guide to your checklist';
}

document.querySelector('#add-factor-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = document.querySelector('#new-factor');
  const factor = input.value.trim();
  if (!factor || allFactors.some(existing => existing.toLowerCase() === factor.toLowerCase())) {
    input.setCustomValidity(factor ? 'That factor is already on the checklist.' : 'Enter a factor name.');
    input.reportValidity();
    return;
  }
  input.setCustomValidity('');
  customFactors.push(factor);
  allFactors = [...builtInFactors, ...customFactors];
  localStorage.setItem('trackside-custom-factors', JSON.stringify(customFactors));
  renderChecklist();
  input.value = '';
  updateScore();
});
document.querySelector('#new-factor').addEventListener('input', event => event.target.setCustomValidity(''));

document.querySelector('#reset').addEventListener('click', () => {
  document.querySelectorAll('.factor input:checked').forEach(input => { input.checked = false; });
  localStorage.removeItem('trackside-answers');
  savedAnswers = {};
  updateScore();
});

horseNameInput.addEventListener('input', () => {
  localStorage.setItem('trackside-current-horse', horseNameInput.value);
});

remarksInput.addEventListener('input', () => {
  localStorage.setItem('trackside-current-remarks', remarksInput.value);
});

document.querySelector('#save-horse').addEventListener('click', () => {
  const name = horseNameInput.value.trim();
  const status = document.querySelector('#save-status');
  if (!name) {
    horseNameInput.setCustomValidity('Enter a horse name before saving.');
    horseNameInput.reportValidity();
    return;
  }

  horseNameInput.setCustomValidity('');
  const score = Object.values(savedAnswers).filter(value => value === 'yes').length;
  const total = allFactors.length - Object.values(savedAnswers).filter(value => value === 'na').length;
  const existingIndex = savedHorses.findIndex(horse => horse.name.toLowerCase() === name.toLowerCase());
  const record = { name, score, total, remarks: remarksInput.value.trim() };
  const wasUpdated = existingIndex >= 0;
  if (wasUpdated) savedHorses[existingIndex] = record;
  else savedHorses.push(record);

  localStorage.setItem('trackside-horses', JSON.stringify(savedHorses));
  document.querySelectorAll('.factor input:checked').forEach(input => { input.checked = false; });
  savedAnswers = {};
  localStorage.removeItem('trackside-answers');
  horseNameInput.value = '';
  remarksInput.value = '';
  localStorage.removeItem('trackside-current-horse');
  localStorage.removeItem('trackside-current-remarks');
  status.textContent = wasUpdated
    ? `${name}’s score and remarks were updated. The entry form has been cleared.`
    : `${name} was saved to the rankings. The entry form has been cleared.`;
  updateScore();
  renderRankings();
});

horseNameInput.addEventListener('input', () => horseNameInput.setCustomValidity(''));

renderChecklist();
updateScore();
renderRankings();
