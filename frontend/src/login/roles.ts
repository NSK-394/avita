export type Role = 'police' | 'wallet' | 'school';

export type LatticeNodeId = 'issuer' | 'holder' | 'verifier';

export interface RoleDefinition {
  id: Role;
  shortcut: '1' | '2' | '3';
  latticeNode: LatticeNodeId;
  placeholderId: string;
  titleKey: string;
  subtitleKey: string;
  previewStageKey: string;
  previewSummaryKey: string;
  previewActionKey: string;
}

export const ROLES: readonly RoleDefinition[] = [
  {
    id: 'police',
    shortcut: '1',
    latticeNode: 'issuer',
    placeholderId: 'AVT-P001',
    titleKey: 'roles.police.title',
    subtitleKey: 'roles.police.subtitle',
    previewStageKey: 'preview.police.stage',
    previewSummaryKey: 'preview.police.summary',
    previewActionKey: 'preview.police.action',
  },
  {
    id: 'wallet',
    shortcut: '2',
    latticeNode: 'holder',
    placeholderId: 'AVT-W001',
    titleKey: 'roles.wallet.title',
    subtitleKey: 'roles.wallet.subtitle',
    previewStageKey: 'preview.wallet.stage',
    previewSummaryKey: 'preview.wallet.summary',
    previewActionKey: 'preview.wallet.action',
  },
  {
    id: 'school',
    shortcut: '3',
    latticeNode: 'verifier',
    placeholderId: 'AVT-S001',
    titleKey: 'roles.school.title',
    subtitleKey: 'roles.school.subtitle',
    previewStageKey: 'preview.school.stage',
    previewSummaryKey: 'preview.school.summary',
    previewActionKey: 'preview.school.action',
  },
] as const;

export const ROLE_MAP: Record<Role, RoleDefinition> = {
  police: ROLES[0],
  wallet: ROLES[1],
  school: ROLES[2],
};
