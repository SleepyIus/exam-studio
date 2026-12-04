// Source labels identify steps; an answer is a sequence, never a set.
export function validOrder(options, value) {
  return Array.isArray(options) && options.length >= 2 && options.length <= 26 &&
    new Set(options.map(o => o.label)).size === options.length &&
    Array.isArray(value) && value.length <= options.length &&
    new Set(value).size === value.length &&
    value.every(label => typeof label === 'string' && options.some(o => o.label === label));
}
export function completeOrder(options, value) {
  return validOrder(options, value) && value.length === options.length;
}
export function changeOrder(options, value, action, label) {
  const order = validOrder(options, value) ? [...value] : [];
  const index = order.indexOf(label);
  if (action === 'add' && index < 0 && options.some(o => o.label === label)) order.push(label);
  if (action === 'remove' && index >= 0) order.splice(index, 1);
  const target = index + (action === 'up' ? -1 : 1);
  if (['up', 'down'].includes(action) && index >= 0 && target >= 0 && target < order.length)
    [order[index], order[target]] = [order[target], order[index]];
  return order;
}
export function orderAnswer(q, value) {
  if (!validOrder(q.options, value) || !value.length) return 'No answer';
  return value.map((label, i) => `${i + 1}. ${label}. ${q.options.find(o => o.label === label).text}`).join('\n');
}
