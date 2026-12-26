// A missing approval status is deliberately ineligible until the backend is upgraded.
export function canOwnSite(entity, isSystemSuperAdmin) {
  return Boolean(entity?.can_manage && (isSystemSuperAdmin || entity.approval_status === 'approved'))
}
