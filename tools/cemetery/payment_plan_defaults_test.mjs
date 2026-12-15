// What switching a payment plan ON fills in.
//
// A plan that appears offering $0 down at 0% is not a plan. But an existing
// quote reopens with the advisor's own deposit and rate, so switching the plan
// off and on again must give those back rather than overwrite them.
// Run: node tools/cemetery/payment_plan_defaults_test.mjs

import {
  defaultDeposit, planDefaultsOnEnable, DEFAULT_INTEREST_RATE,
} from '../../src/lib/cemeteryTotals.js'

let failures = 0
function check(label, got, want) {
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++
    console.log(`  FAIL  ${label}\n        want ${JSON.stringify(want)}\n        got  ${JSON.stringify(got)}`)
  }
}

// ── The deposit: 10% of the total, rounded UP to the nearest $100 ───────────

check('a round total',            defaultDeposit(50000),    5000)
check('rounds up, never down',    defaultDeposit(50154.30), 5100)   // 10% = 5015.43
check('a cent over still rounds up', defaultDeposit(50000.10), 5100) // 10% = 5000.01
check('exactly on a hundred stays', defaultDeposit(31000),   3100)
check('a small total',            defaultDeposit(950),       100)   // 10% = 95
check('a tiny total still asks for $100', defaultDeposit(1), 100)
check('nothing owed, nothing down', defaultDeposit(0),         0)
check('a missing total is not NaN', defaultDeposit(undefined), 0)
check('a six-figure total',       defaultDeposit(220657.50), 22100) // 10% = 22065.75

// Never less than 10%, and never more than 10% + $100 — the promise the
// label on the field makes.
for (let total = 0; total <= 300000; total += 137) {
  const d = defaultDeposit(total)
  if (d < total * 0.1 - 1e-9 || d >= total * 0.1 + 100) {
    failures++
    console.log(`  FAIL  ${total} -> ${d} is not 10% rounded up to the next $100`)
    break
  }
  if (d % 100 !== 0) {
    failures++
    console.log(`  FAIL  ${total} -> ${d} is not a whole hundred`)
    break
  }
}

// ── Switching the plan on ───────────────────────────────────────────────────

check('the default rate is 1.9%', DEFAULT_INTEREST_RATE, 1.9)

check('a new quote gets the default rate and a deposit that follows the total',
  planDefaultsOnEnable({ depositAmount: 0, interestRate: 0 }),
  { interestRate: 1.9, depositFollowsTotal: true })

check('a quote that has never had a plan is the same',
  planDefaultsOnEnable({}),
  { interestRate: 1.9, depositFollowsTotal: true })

check('a rate the advisor set is kept',
  planDefaultsOnEnable({ depositAmount: 0, interestRate: 4.9 }),
  { interestRate: 4.9, depositFollowsTotal: true })

check('a deposit the advisor set is kept, and stops following the total',
  planDefaultsOnEnable({ depositAmount: 12000, interestRate: 0 }),
  { interestRate: 1.9, depositFollowsTotal: false })

check('both of the advisor\'s figures are kept',
  planDefaultsOnEnable({ depositAmount: 12000, interestRate: 3.25 }),
  { interestRate: 3.25, depositFollowsTotal: false })

check('a negative rate is not a rate',
  planDefaultsOnEnable({ interestRate: -1 }),
  { interestRate: 1.9, depositFollowsTotal: true })

check('a rate typed as text still counts',
  planDefaultsOnEnable({ depositAmount: '0', interestRate: '2.5' }),
  { interestRate: 2.5, depositFollowsTotal: true })

console.log(`payment plan defaults: 17 cases + a sweep — ${failures ? `${failures} FAILED` : 'PASS'}`)
process.exit(failures ? 1 : 0)
