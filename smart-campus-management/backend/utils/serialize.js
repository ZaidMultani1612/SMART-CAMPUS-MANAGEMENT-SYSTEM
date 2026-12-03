const toPlain = (doc) => {
  if (!doc) return null;
  const o = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete o._id;
  delete o.__v;
  return o;
};

const toPlains = (docs = []) => docs.map(toPlain);

const todayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const monthLabel = (dateValue) => {
  const d = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  return d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
};

const byId = (rows) => {
  const map = {};
  for (const row of rows) {
    map[row.id] = row;
  }
  return map;
};

module.exports = { toPlain, toPlains, todayStr, monthLabel, byId };
