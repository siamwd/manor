import { useState } from "react";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api, { errorMessage } from "../lib/api";
import { useApi, useDebounced } from "../lib/hooks";
import { Confirm, Field, Modal, PageHeader, Pill, SearchInput } from "./ui";

const ACTIONS = [
  ["view", "See"],
  ["add", "Add"],
  ["change", "Edit"],
  ["delete", "Delete"],
];

export default function Staff() {
  const roles = useApi("/roles/", { initial: [] });
  return (
    <div>
      <PageHeader title="Staff & roles" subtitle="Create roles, then choose who gets which one. Changes apply immediately." />
      <div className="space-y-6">
        <Roles roles={roles} />
        <People roles={roles.data} onChanged={roles.reload} />
      </div>
    </div>
  );
}

/* ---------------- ROLES ---------------- */

function Roles({ roles: { data: roles, loading, error, reload } }) {
  const { data: catalog } = useApi("/roles/catalog/", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/roles/${deleting.id}/`);
      toast("Role deleted");
      reload();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setDeleting(null);
      setBusy(false);
    }
  }

  const summary = (role) =>
    catalog
      .map(({ area, label }) => {
        const allowed = ACTIONS.filter(([action]) => role.permissions.includes(`${area}.${action}`)).map(([, name]) => name.toLowerCase());
        return allowed.length ? `${label.split(" (")[0]}: ${allowed.join(", ")}` : null;
      })
      .filter(Boolean)
      .join(" · ");

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="shield" size={17} /> Roles
          </h2>
          <p className="text-xs text-slate-500">A role decides what its staff can see, add, edit and delete.</p>
        </div>
        <button onClick={() => setEditing({ name: "", permissions: [] })} disabled={!catalog.length} className="d-btn-primary">
          <Icon name="plus" size={16} /> Create role
        </button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {loading && !roles.length && <li className="px-4 py-6 text-center text-sm text-slate-500">Loading…</li>}
        {error && <li className="px-4 py-6 text-center text-sm text-red-600">{errorMessage(error)}</li>}
        {!loading && !error && !roles.length && <li className="px-4 py-6 text-center text-sm text-slate-500">No roles yet. Create one to give someone access.</li>}
        {roles.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {r.name} <span className="ml-1 text-xs font-normal text-slate-500">{r.staff_count} staff</span>
              </p>
              <p className="line-clamp-2 text-xs text-slate-500">{summary(r)}</p>
            </div>
            <button onClick={() => setEditing(r)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Edit role ${r.name}`}>
              <Icon name="edit" size={16} />
            </button>
            <button onClick={() => setDeleting(r)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete role ${r.name}`}>
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>
      {editing && (
        <RoleForm
          role={editing}
          catalog={catalog}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} title={`Delete role “${deleting?.name}”?`} text="A role that staff still have cannot be deleted." />
    </section>
  );
}

function RoleForm({ role, catalog, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(role.name);
  const [allowed, setAllowed] = useState(() => new Set(role.permissions));
  const [busy, setBusy] = useState(false);

  function toggle(area, action) {
    const next = new Set(allowed);
    const code = `${area}.${action}`;
    if (next.has(code)) {
      next.delete(code);
      // Without "see", nothing else in the area is possible.
      if (action === "view") ACTIONS.forEach(([a]) => next.delete(`${area}.${a}`));
    } else {
      next.add(code);
      next.add(`${area}.view`);
    }
    setAllowed(next);
  }

  async function save(e) {
    e.preventDefault();
    if (!allowed.size) {
      toast("Tick at least one permission", "error");
      return;
    }
    setBusy(true);
    const payload = { name: name.trim(), permissions: [...allowed] };
    try {
      if (role.id) await api.patch(`/roles/${role.id}/`, payload);
      else await api.post("/roles/", payload);
      toast("Role saved");
      onSaved();
    } catch (err) {
      toast(errorMessage(err), "error");
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={role.id ? `Edit role “${role.name}”` : "Create role"}
      footer={
        <>
          <button type="button" onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="role-form" disabled={busy} className="d-btn-primary min-w-24">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="role-form" onSubmit={save} className="space-y-4">
        <Field label="Role name">
          <input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Product manager" className="d-input" aria-label="Role name" />
        </Field>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Can access</th>
                {ACTIONS.map(([action, label]) => (
                  <th key={action} className="w-16 px-2 py-2.5 text-center font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.map(({ area, label, actions }) => (
                <tr key={area}>
                  <td className="px-4 py-2.5">{label}</td>
                  {ACTIONS.map(([action, actionLabel]) => (
                    <td key={action} className="px-2 py-2.5 text-center">
                      {actions.includes(action) ? (
                        <input type="checkbox" className="h-4 w-4" checked={allowed.has(`${area}.${action}`)} onChange={() => toggle(area, action)} aria-label={`${label}: ${actionLabel}`} />
                      ) : (
                        <span className="text-slate-300">–</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- PEOPLE ---------------- */

function People({ roles, onChanged }) {
  const { user } = useAuth();
  const { data: accounts, setData, loading, error } = useApi("/dashboard/customers/", { initial: [] });
  const [search, setSearch] = useState("");
  const [removing, setRemoving] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();
  const term = useDebounced(search.trim().toLowerCase(), 150);

  const staff = accounts.filter((a) => a.is_staff);
  const matches = term ? accounts.filter((a) => !a.is_staff && [a.name, a.username, a.email, a.phone].some((t) => t?.toLowerCase().includes(term))).slice(0, 8) : [];

  async function setRole(account, role, message) {
    setBusyId(account.id);
    try {
      const { data } = await api.patch(`/dashboard/customers/${account.id}/`, { role });
      setData((list) => list.map((a) => (a.id === account.id ? { ...a, ...data } : a)));
      toast(message);
      onChanged();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusyId(null);
      setRemoving(null);
    }
  }

  const roleSelect = (account) => (
    <select
      value={account.is_staff ? account.role || "" : ""}
      disabled={busyId === account.id || !roles.length}
      onChange={(e) => setRole(account, Number(e.target.value), `${account.name} is now ${roles.find((r) => r.id === Number(e.target.value))?.name}`)}
      className="d-input w-auto max-w-44"
      aria-label={`Role of ${account.name}`}
    >
      <option value="" disabled>
        Choose role…
      </option>
      {roles.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </select>
  );

  const person = (a) => (
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium">
        {a.name} {!a.is_active && <Pill status="cancelled">Blocked</Pill>}
      </p>
      <p className="truncate text-xs text-slate-500">{[a.email || a.username, a.phone].filter(Boolean).join(" · ")}</p>
    </div>
  );

  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="users" size={17} /> People with access
      </h2>
      <p className="mb-4 text-xs text-slate-500">Change a role here, or remove access. The account itself stays as a normal customer.</p>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {loading && !accounts.length && <li className="px-4 py-6 text-center text-sm text-slate-500">Loading…</li>}
        {error && <li className="px-4 py-6 text-center text-sm text-red-600">{errorMessage(error)}</li>}
        {staff.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            {person(a)}
            {a.is_superuser ? (
              <span className="text-xs text-slate-500">{a.id === user.id ? "Owner (you)" : "Owner"} · full access</span>
            ) : (
              <>
                {roleSelect(a)}
                <button onClick={() => setRemoving(a)} disabled={busyId === a.id} className="d-btn-ghost text-red-600" aria-label={`Remove access of ${a.name}`}>
                  Remove access
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-semibold">Give someone access</h3>
      <p className="mb-3 text-xs text-slate-500">They need a store account first (Sign up on the website). Find it here and choose a role.</p>
      <SearchInput value={search} onChange={setSearch} placeholder="Name, email or phone…" />
      {term && (
        <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {!matches.length && <li className="px-4 py-5 text-center text-sm text-slate-500">No customer account found.</li>}
          {matches.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              {person(a)}
              {roleSelect(a)}
            </li>
          ))}
        </ul>
      )}
      <Confirm
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => setRole(removing, null, "Access removed")}
        busy={busyId === removing?.id}
        title={`Remove access of ${removing?.name}?`}
        text="They can no longer use the dashboard, starting now. You can give access again at any time."
        confirmLabel="Remove access"
      />
    </section>
  );
}
