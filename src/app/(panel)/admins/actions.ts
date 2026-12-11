'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, AdminAccount } from '@/lib/types';

const ADMIN_ID = /^adm_[1-9]\d{0,14}$/;
type WithPassword = { admin: AdminAccount; password: string };

export async function createAdmin(_prev: ActionState, form: FormData): Promise<ActionState> {
  const fields = {
    email: String(form.get('email') ?? '').trim(),
    name: String(form.get('name') ?? '').trim(),
    role: String(form.get('role') ?? ''),
  };
  const r = await send<WithPassword>('POST', '/admins', fields);
  if (!r.ok) return { error: r.message, fields };
  revalidatePath('/admins');
  return { ok: `${r.data.admin.name} can now log in with ${r.data.admin.email}.`, secret: r.data.password };
}

export async function updateAdmin(adminId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!ADMIN_ID.test(adminId)) return { error: 'Unknown admin.' };
  const fields = { name: String(form.get('name') ?? '').trim(), role: String(form.get('role') ?? '') };
  const body: Record<string, string> = { name: fields.name };
  if (fields.role) body.role = fields.role;
  const r = await send<{ admin: AdminAccount }>('PATCH', `/admins/${adminId}`, body);
  if (!r.ok) return { error: r.message, fields };
  revalidatePath('/admins');
  return { ok: 'Saved.' };
}

export async function setAdminStatus(adminId: string, status: 'active' | 'disabled', _prev: ActionState): Promise<ActionState> {
  if (!ADMIN_ID.test(adminId)) return { error: 'Unknown admin.' };
  const r = await send<{ admin: AdminAccount }>('POST', `/admins/${adminId}/status`, { status });
  if (!r.ok) return { error: r.message };
  revalidatePath('/admins');
  return { ok: status === 'disabled' ? 'Disabled and logged out.' : 'Enabled.' };
}

export async function resetAdminPassword(adminId: string, _prev: ActionState): Promise<ActionState> {
  if (!ADMIN_ID.test(adminId)) return { error: 'Unknown admin.' };
  const r = await send<WithPassword>('POST', `/admins/${adminId}/reset-password`);
  if (!r.ok) return { error: r.message };
  revalidatePath('/admins');
  return { ok: `New password for ${r.data.admin.email}. They were logged out everywhere.`, secret: r.data.password };
}
