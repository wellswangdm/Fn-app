// Moving an option to another position.
//
// The off-by-one that bites every drag-and-drop implementation is dropping an
// item BELOW its old slot: insert before removing and it lands one place short.
// Run: node tools/cemetery/reorder_test.mjs

import { moveItem, orderChanged } from '../../src/lib/reorder.js'

let failures = 0
function check(label, got, want) {
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++
    console.log(`  FAIL  ${label}\n        want ${JSON.stringify(want)}\n        got  ${JSON.stringify(got)}`)
  }
}

const L = ['a', 'b', 'c', 'd']

check('first to last',            moveItem(L, 0, 3), ['b', 'c', 'd', 'a'])
check('last to first',            moveItem(L, 3, 0), ['d', 'a', 'b', 'c'])
check('down one is a swap',       moveItem(L, 1, 2), ['a', 'c', 'b', 'd'])
check('up one is a swap',         moveItem(L, 2, 1), ['a', 'c', 'b', 'd'])
check('down two lands on target', moveItem(L, 0, 2), ['b', 'c', 'a', 'd'])
check('onto itself changes nothing', moveItem(L, 2, 2), L)

check('a two-option family can swap', moveItem(['x', 'y'], 0, 1), ['y', 'x'])
check('one option cannot move',       moveItem(['x'], 0, 0), ['x'])
check('empty list',                   moveItem([], 0, 0), [])

check('index past the end is refused', moveItem(L, 0, 9), L)
check('negative index is refused',     moveItem(L, -1, 2), L)
check('a non-index is refused',        moveItem(L, 0, undefined), L)

// Whatever the move, the same items come back — a reorder must never drop or
// duplicate an option.
for (let from = 0; from < L.length; from++) {
  for (let to = 0; to < L.length; to++) {
    const out = moveItem(L, from, to)
    if (out.length !== L.length || [...out].sort().join() !== [...L].sort().join()) {
      failures++
      console.log(`  FAIL  ${from}->${to} did not preserve the items: ${JSON.stringify(out)}`)
    }
  }
}

check('same order is not a change', orderChanged(['a', 'b'], ['a', 'b']), false)
check('swapped is a change',        orderChanged(['a', 'b'], ['b', 'a']), true)
check('different length is a change', orderChanged(['a'], ['a', 'b']), true)

console.log(`option reorder: 15 cases + 16 round trips — ${failures ? `${failures} FAILED` : 'PASS'}`)
process.exit(failures ? 1 : 0)
