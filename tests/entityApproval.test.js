import assert from 'node:assert/strict'
import test from 'node:test'

import { canOwnSite } from '../src/utils/entityApproval.js'

test('only manageable approved Entities are eligible for ordinary users', () => {
  for (const status of ['pending', 'rejected', 'suspended', undefined]) {
    assert.equal(canOwnSite({ can_manage: true, approval_status: status }, false), false)
  }
  assert.equal(canOwnSite({ can_manage: true, approval_status: 'approved' }, false), true)
  assert.equal(canOwnSite({ can_manage: false, approval_status: 'approved' }, false), false)
  assert.equal(canOwnSite(null, false), false)
})

test('system administrators can select manageable unapproved Entities', () => {
  assert.equal(canOwnSite({ can_manage: true, approval_status: 'pending' }, true), true)
  assert.equal(canOwnSite({ can_manage: false, approval_status: 'pending' }, true), false)
})
