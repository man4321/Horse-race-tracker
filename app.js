const groups = [
  { title: 'Horse profile', color: '#347fb1', factors: ['Pedigree', 'Age', 'Horse Body Weight', 'Horse Weight (Previous to Present)', 'Medical History', 'Incident'] },
  { title: 'Race conditions', color: '#168d80', factors: ['Class (Previous to Present)', 'Distance (Ideal)', 'Track', 'Terms to Open Class', 'Allowance', 'Draw Number', 'Local Horse or Not', 'Race Winning Time'] },
  { title: 'Form & performance', color: '#e48424', factors: ['Form', 'Run Benefit', 'Running Pattern', 'Odds', 'Previous Company (Run) Ratings', 'Winning Manner', 'Video', 'Equipment'] },
  { title: 'Connections', color: '#815ca2', factors: ['Trainer', 'Jockey', 'Owner'] },
  { title: 'Remarks', color: '#48a653', factors: ['Remarks'] }
];

const builtInFactors = groups.flatMap(group => group.factors);
const customFactors = JSON.parse(localStorage.getItem('trackside-custom-factors') || '[]');
let allFactors = [...builtInFactors, ...customFactors];
const categories = document.querySelector('#categories');
let savedAnswers = JSON.parse(localStorage.getItem('trackside-answers') || '{}');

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

  ['yes', 'no'].forEach(value => {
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
    text.textContent = value === 'yes' ? 'YES' : 'NO';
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
  const answered = Object.keys(answers).length;
  const yesCount = Object.values(answers).filter(value => value === 'yes').length;
  const percent = Math.round((yesCount / allFactors.length) * 100);
  document.querySelector('#score').textContent = yesCount;
  document.querySelector('#total-score-count').textContent = allFactors.length;
  document.querySelector('#factor-heading').textContent = `${allFactors.length} factors`;
  document.querySelector('#progress-text').textContent = `${answered} of ${allFactors.length} answered`;
  document.querySelector('#percentage').textContent = `${percent}% favorable`;
  document.querySelector('#meter-fill').style.width = `${percent}%`;
  const meter = document.querySelector('.meter');
  meter.setAttribute('aria-valuemax', allFactors.length);
  meter.setAttribute('aria-valuenow', yesCount);
  document.querySelector('#score-label').textContent = answered === 0 ? 'Ready when you are' : answered < allFactors.length ? 'Your score so far' : 'Checklist complete';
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

renderChecklist();
updateScore();
