import assert from 'node:assert/strict';

// Compare the rows actually under each heading with the document in source order.
export function checkColumns({ heads, rows }, stacked) {
  const [todo, done] = heads;
  if (stacked) assert(todo.bottom < done.top && Math.abs(todo.left - done.left) < 1);
  else assert(todo.right < done.left && Math.abs(todo.top - done.top) < 1);
  for (const [i, head] of heads.entries()) {
    const expected = rows.filter(row => row.checked === String(i === 1));
    const visible = rows.filter(row =>
      row.left >= head.left - 1 && row.right <= head.right + 1 &&
      row.top >= head.bottom && (!stacked || i === 1 || row.bottom <= done.top)
    ).sort((a, b) => a.top - b.top);
    assert.deepEqual(visible, expected, head.name);
    assert.equal(visible.length, head.count, head.name);
    for (const [index, row] of visible.entries()) {
      assert(row.right > row.left && row.bottom > row.top && !row.overflow, row.text);
      if (index) assert(row.top >= visible[index - 1].bottom, row.text);
    }
  }
}
