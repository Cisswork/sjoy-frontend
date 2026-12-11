'use client';

import { useActionState, useEffect, useId, useState } from 'react';
import { Ban, CircleCheck, KeyRound, Pencil, UserPlus } from 'lucide-react';
import { CopyButton, FormError, Modal, SubmitButton } from '@/components/forms';
import type { ActionState, AdminAccount, Role } from '@/lib/types';
import { ROLE_INFO, ROLES } from '@/lib/roles';
import { createAdmin, resetAdminPassword, setAdminStatus, updateAdmin } from './actions';


function RoleSelect({ id, defaultValue }: { id: string; defaultValue?: string }) {
  const [role, setRole] = useState<Role>((defaultValue as Role) || 'support');
  return (
    <div>
      <label htmlFor={id} className="label">
        Role
      </label>
      <select id={id} name="role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="input" aria-describedby={`${id}-help`}>
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_INFO[r].label}
          </option>
        ))}
      </select>
      <p id={`${id}-help`} className="mt-1 text-xs text-gray-500">
        {ROLE_INFO[role].text}
      </p>
    </div>
  );
}

// The password from a create or reset, shown once.
function Secret({ message, password, onDone }: { message: string; password: string; onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-700">{message}</p>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 ring-1 ring-gray-200 ring-inset">
        <code className="font-mono text-base font-semibold break-all text-gray-900" aria-label="Password">
          {password}
        </code>
        <CopyButton value={password} label="password" />
      </div>
      <p className="text-xs text-gray-500">
        This password is shown only now. Send it to them privately (not in a group chat); they should change it under My account after
        logging in.
      </p>
      <div className="flex justify-end">
        <button type="button" className="btn btn-primary" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}

// Each opening gets a fresh form (key), so an old password or error never shows again.
function useDialog() {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  return {
    open,
    key,
    show: () => setOpen(true),
    close: () => {
      setOpen(false);
      setKey((k) => k + 1);
    },
  };
}

export function AddAdmin() {
  const d = useDialog();
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={d.show}>
        <UserPlus className="size-4" aria-hidden />
        Add admin
      </button>
      <Modal open={d.open} onClose={d.close} title="Add admin">
        <AddAdminForm key={d.key} onDone={d.close} />
      </Modal>
    </>
  );
}

function AddAdminForm({ onDone }: { onDone: () => void }) {
  const [state, action] = useActionState<ActionState, FormData>(createAdmin, {});
  const uid = useId();
  if (state.ok && state.secret) return <Secret message={state.ok} password={state.secret} onDone={onDone} />;
  const f = (k: string) => (state.error ? state.fields?.[k] : undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor={`${uid}-email`} className="label">
          Email
        </label>
        <input id={`${uid}-email`} name="email" type="email" required maxLength={190} autoComplete="off" defaultValue={f('email')} className="input" />
      </div>
      <div>
        <label htmlFor={`${uid}-name`} className="label">
          Name
        </label>
        <input id={`${uid}-name`} name="name" required maxLength={80} autoComplete="off" defaultValue={f('name')} className="input" />
      </div>
      <RoleSelect id={`${uid}-role`} defaultValue={f('role')} />
      <p className="text-xs text-gray-500">A password is made for them and shown once on the next screen.</p>
      {state.error && <FormError>{state.error}</FormError>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onDone}>
          Cancel
        </button>
        <SubmitButton pendingText="Adding…">Add admin</SubmitButton>
      </div>
    </form>
  );
}

export function AdminRowActions({ admin }: { admin: AdminAccount }) {
  const edit = useDialog();
  const reset = useDialog();
  const status = useDialog();
  const disabling = admin.status === 'active';
  return (
    <div className="flex justify-end gap-1.5 whitespace-nowrap">
      <button type="button" className="btn btn-secondary px-2.5 py-1.5 text-xs" onClick={edit.show} aria-label={`Edit ${admin.name}`}>
        <Pencil className="size-3.5" aria-hidden />
        Edit
      </button>
      <button type="button" className="btn btn-secondary px-2.5 py-1.5 text-xs" onClick={reset.show} aria-label={`Reset password of ${admin.name}`} title="Reset password">
        <KeyRound className="size-3.5" aria-hidden />
        Password
      </button>
      <button
        type="button"
        className={`btn px-2.5 py-1.5 text-xs ${disabling ? 'btn-danger' : 'btn-good'}`}
        onClick={status.show}
        aria-label={`${disabling ? 'Disable' : 'Enable'} ${admin.name}`}
      >
        {disabling ? <Ban className="size-3.5" aria-hidden /> : <CircleCheck className="size-3.5" aria-hidden />}
        {disabling ? 'Disable' : 'Enable'}
      </button>

      <Modal open={edit.open} onClose={edit.close} title={`Edit ${admin.name}`}>
        <EditForm key={edit.key} admin={admin} onDone={edit.close} />
      </Modal>
      <Modal open={reset.open} onClose={reset.close} title={`Reset password of ${admin.name}?`}>
        <ResetForm key={reset.key} admin={admin} onDone={reset.close} />
      </Modal>
      <Modal open={status.open} onClose={status.close} title={`${disabling ? 'Disable' : 'Enable'} ${admin.name}?`}>
        <StatusForm key={status.key} admin={admin} onDone={status.close} />
      </Modal>
    </div>
  );
}

function EditForm({ admin, onDone }: { admin: AdminAccount; onDone: () => void }) {
  const [state, action] = useActionState<ActionState, FormData>(updateAdmin.bind(null, admin.id), {});
  const uid = useId();
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-gray-600">{admin.email}</p>
      <div>
        <label htmlFor={`${uid}-name`} className="label">
          Name
        </label>
        <input id={`${uid}-name`} name="name" required maxLength={80} defaultValue={state.error ? state.fields?.name : admin.name} className="input" />
      </div>
      <RoleSelect id={`${uid}-role`} defaultValue={state.error ? state.fields?.role : admin.role} />
      <p className="text-xs text-gray-500">A new role applies from their next click; they stay logged in.</p>
      {state.error && <FormError>{state.error}</FormError>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onDone}>
          Cancel
        </button>
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
      </div>
    </form>
  );
}

function ResetForm({ admin, onDone }: { admin: AdminAccount; onDone: () => void }) {
  const [state, action] = useActionState<ActionState>(resetAdminPassword.bind(null, admin.id), {});
  if (state.ok && state.secret) return <Secret message={state.ok} password={state.secret} onDone={onDone} />;
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-gray-600">
        Their current password stops working, they are logged out everywhere, and a lock after wrong passwords is lifted. The new
        password is shown once.
      </p>
      {state.error && <FormError>{state.error}</FormError>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onDone}>
          Cancel
        </button>
        <SubmitButton pendingText="Resetting…">Reset password</SubmitButton>
      </div>
    </form>
  );
}

function StatusForm({ admin, onDone }: { admin: AdminAccount; onDone: () => void }) {
  const disabling = admin.status === 'active';
  const [state, action] = useActionState<ActionState>(setAdminStatus.bind(null, admin.id, disabling ? 'disabled' : 'active'), {});
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-gray-600">
        {disabling
          ? 'They are logged out at once and cannot log in until enabled again. Their past actions stay in the audit log.'
          : 'They can log in again with their current password.'}
      </p>
      {state.error && <FormError>{state.error}</FormError>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onDone}>
          Cancel
        </button>
        <SubmitButton className={`btn ${disabling ? 'btn-danger' : 'btn-good'}`} pendingText="Saving…">
          {disabling ? 'Disable admin' : 'Enable admin'}
        </SubmitButton>
      </div>
    </form>
  );
}
