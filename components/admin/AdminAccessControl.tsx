import React, { useState, useEffect } from 'react';
import { db, OperationType, handleFirestoreError } from '../../src/firebase';
import { collection, getDocs, setDoc, deleteDoc, doc, limit, query } from 'firebase/firestore';
import { AdminRole, StaffAccessRecord } from '../../types';

interface AdminAccessControlProps {
  currentUserEmail: string;
  currentUserRole: AdminRole;
}

const ROLE_OPTIONS: { value: AdminRole; label: string; scope: string }[] = [
  { value: 'admin', label: 'Super Admin', scope: 'Full control over all tabs, financials, HR, documents, and team roles' },
  { value: 'finance_manager', label: 'Finance & Export Manager', scope: 'Orders, buyer profiles, invoices, Bank/EXP desk, & CSV ledgers' },
  { value: 'hr_manager', label: 'HR & Payroll Controller', scope: 'Employee directory, QR ID cards, salary payroll, & HR letters' },
  { value: 'doc_controller', label: 'Documentation & QC Officer', scope: 'Export paperwork, EXP filing, supplier audits, & QR registry' },
  { value: 'viewer', label: 'Executive Read-Only', scope: 'Read-only access to dashboards and verification records' }
];

const PRIMARY_OWNER_EMAIL = 'sumon.hanwha@gmail.com';

const AdminAccessControl: React.FC<AdminAccessControlProps> = ({ currentUserEmail, currentUserRole }) => {
  const [invites, setInvites] = useState<StaffAccessRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [roleInput, setRoleInput] = useState<AdminRole>('finance_manager');
  const [deptInput, setDeptInput] = useState('Export Operations');

  const canManageRoles =
    currentUserEmail.toLowerCase() === PRIMARY_OWNER_EMAIL || currentUserRole === 'admin';

  const loadInvites = async () => {
    if (!db) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const q = query(collection(db, 'admin_invites'), limit(50));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as StaffAccessRecord);
      setInvites(list.sort((a, b) => a.email.localeCompare(b.email)));
    } catch (err: any) {
      console.warn('Could not load admin invites:', err);
      setErrorMsg('Only Super Admins can list and edit staff role assignments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvites();
  }, []);

  const handleSaveInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);

    const normalizedEmail = emailInput.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setErrorMsg('Enter a valid corporate or Google email address.');
      return;
    }

    const record: StaffAccessRecord = {
      email: normalizedEmail,
      fullName: nameInput.trim() || normalizedEmail.split('@')[0],
      role: roleInput,
      department: deptInput.trim() || 'Export Operations',
      active: true,
      addedBy: currentUserEmail || PRIMARY_OWNER_EMAIL,
      updatedAt: new Date().toISOString()
    };

    try {
      if (db) {
        try {
          await setDoc(doc(db, 'admin_invites', normalizedEmail), record);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `admin_invites/${normalizedEmail}`);
        }
      }
      setInvites((prev) => [record, ...prev.filter((i) => i.email !== normalizedEmail)]);
      setEmailInput('');
      setNameInput('');
      setNotice(`Access granted for ${normalizedEmail} as ${roleInput.replace(/_/g, ' ')}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Permission denied while saving role.');
    }
  };

  const toggleActiveStatus = async (item: StaffAccessRecord) => {
    const updated: StaffAccessRecord = {
      ...item,
      active: !item.active,
      updatedAt: new Date().toISOString()
    };
    try {
      if (db) {
        await setDoc(doc(db, 'admin_invites', item.email), updated);
      }
      setInvites((prev) => prev.map((x) => (x.email === item.email ? updated : x)));
      setNotice(`${item.email} is now ${updated.active ? 'ACTIVE' : 'SUSPENDED'}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update staff status.');
    }
  };

  const updateStaffRole = async (item: StaffAccessRecord, nextRole: AdminRole) => {
    const updated: StaffAccessRecord = {
      ...item,
      role: nextRole,
      updatedAt: new Date().toISOString()
    };
    try {
      if (db) {
        await setDoc(doc(db, 'admin_invites', item.email), updated);
      }
      setInvites((prev) => prev.map((x) => (x.email === item.email ? updated : x)));
      setNotice(`Updated role for ${item.email} to ${nextRole.replace(/_/g, ' ')}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to change staff role.');
    }
  };

  const removeStaffAccess = async (email: string) => {
    if (!window.confirm(`Revoke admin portal access for ${email}?`)) return;
    try {
      if (db) {
        await deleteDoc(doc(db, 'admin_invites', email));
      }
      setInvites((prev) => prev.filter((x) => x.email !== email));
      setNotice(`Revoked portal access for ${email}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete access record.');
    }
  };

  return (
    <main className="flex-1 min-w-0 space-y-6">
      <div className="p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#12A9C9] block mb-1">
              Multi-Admin RBAC &amp; Team Permissions
            </span>
            <h3 className="text-2xl font-bold text-white font-display">
              Staff Role &amp; Portal Access Governance
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Authorize directors, finance managers, HR controllers, or documentation officers to sign in with Google without editing database rules manually.
            </p>
          </div>
          <button
            type="button"
            onClick={loadInvites}
            className="px-4 py-2 rounded-xl bg-[#142A50] hover:bg-[#071426] text-white text-xs font-bold border border-white/10 shrink-0"
          >
            {loading ? 'Refreshing...' : 'Refresh Directory'}
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[#071426]/85 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Primary Owner Root Account (Always Active)
            </p>
            <p className="text-sm font-mono font-bold text-white mt-0.5">{PRIMARY_OWNER_EMAIL}</p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-bold uppercase">
            Super Admin · Root Verified
          </span>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex justify-between items-center">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-white/60 hover:text-white">✕</button>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex justify-between items-center">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-white/60 hover:text-white">✕</button>
          </div>
        )}
      </div>

      {/* Add / Authorize Staff Form */}
      {canManageRoles && (
        <form onSubmit={handleSaveInvite} className="p-6 rounded-2xl bg-[#102647]/55 border border-white/[0.08] space-y-4">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">
            Authorize New Manager / Staff Email
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Google Sign-In Email</label>
              <input
                type="email"
                required
                placeholder="manager@redbird-international.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs text-white font-mono focus:outline-none focus:border-[#12A9C9]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Mahmudul Hasan"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#12A9C9]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Department</label>
              <input
                type="text"
                value={deptInput}
                onChange={(e) => setDeptInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#12A9C9]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Assigned Role</label>
              <select
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value as AdminRole)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#12A9C9]"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <p className="text-[11px] text-slate-400">
              {ROLE_OPTIONS.find((r) => r.value === roleInput)?.scope}
            </p>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase tracking-wider shadow-lg shrink-0"
            >
              + Grant Portal Access
            </button>
          </div>
        </form>
      )}

      {/* Role Table */}
      <div className="rounded-2xl bg-[#102647]/45 border border-white/[0.08] overflow-x-auto">
        <table className="w-full min-w-[680px] text-xs">
          <thead>
            <tr className="bg-[#071426] text-slate-400 border-b border-white/10">
              <th className="py-3 px-4 text-left font-bold">STAFF NAME &amp; EMAIL</th>
              <th className="py-3 px-4 text-left font-bold">DEPARTMENT</th>
              <th className="py-3 px-4 text-left font-bold">ASSIGNED ROLE</th>
              <th className="py-3 px-4 text-center font-bold">STATUS</th>
              <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {invites.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  No additional staff managers assigned yet. Add a colleague&apos;s Google email above to grant scoped Admin Portal access.
                </td>
              </tr>
            ) : (
              invites.map((item) => (
                <tr key={item.email} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-4">
                    <p className="text-white font-bold">{item.fullName}</p>
                    <p className="font-mono text-[11px] text-[#12A9C9]">{item.email}</p>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">{item.department}</td>
                  <td className="py-3.5 px-4">
                    {canManageRoles ? (
                      <select
                        value={item.role}
                        onChange={(e) => updateStaffRole(item, e.target.value as AdminRole)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-[11px] text-white font-semibold"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-mono text-white">{item.role}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg font-mono text-[10px] font-bold uppercase ${
                        item.active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {item.active ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    {canManageRoles && (
                      <>
                        <button
                          type="button"
                          onClick={() => toggleActiveStatus(item)}
                          className="px-3 py-1 rounded-lg bg-[#071426] hover:bg-[#142A50] text-slate-200 text-[11px] font-bold border border-white/10"
                        >
                          {item.active ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStaffAccess(item.email)}
                          className="px-3 py-1 rounded-lg bg-red-950/50 hover:bg-red-900/60 text-red-300 text-[11px] font-bold border border-red-500/20"
                        >
                          Revoke
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
};

export default AdminAccessControl;
