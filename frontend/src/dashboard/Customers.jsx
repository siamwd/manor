import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import api, { errorMessage } from "../lib/api";
import { useApi, useDebounced } from "../lib/hooks";
import { date, taka } from "../lib/format";
import { useAuth, useCan } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageHeader, Pager, Pill, SearchInput, SwitchCell, Table, usePaged } from "./ui";

export default function Customers() {
  const can = useCan("customers");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("customers");
  const term = useDebounced(search);
  const { data, setData, loading } = useApi("/dashboard/customers/", { params: { search: term || undefined }, initial: [] });
  const { user } = useAuth();
  const toast = useToast();

  const rows = data.filter((u) => (role === "staff" ? u.is_staff : role === "customers" ? !u.is_staff : true));
  const paged = usePaged(rows, 15);

  async function patch(u, values) {
    try {
      const { data: res } = await api.patch(`/dashboard/customers/${u.id}/`, values);
      setData((list) => list.map((x) => (x.id === u.id ? { ...x, ...res } : x)));
      toast("Account updated");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  const columns = [
    {
      key: "name",
      label: "Customer",
      render: (u) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{u.name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="font-medium text-slate-900">
              {u.name} {u.is_staff && <Pill status="confirmed">{u.is_superuser ? "Owner" : u.role_name || "Staff"}</Pill>}
            </p>
            <p className="truncate text-xs text-slate-500">{u.email || u.username}</p>
          </div>
        </div>
      ),
    },
    { key: "phone", label: "Phone", render: (u) => u.phone || <span className="text-slate-400">—</span> },
    { key: "orders", label: "Orders", render: (u) => <span className="tabular-nums">{u.order_count}</span> },
    { key: "spent", label: "Total spent", render: (u) => <span className="font-medium tabular-nums">{taka(u.spent)}</span> },
    { key: "joined", label: "Joined", render: (u) => <span className="text-slate-600">{date(u.date_joined)}</span> },
    {
      key: "active",
      label: "Active",
      render: (u) => (u.id === user.id ? <span className="text-xs text-slate-400">You</span> : <SwitchCell disabled={!can.change || (u.is_staff && !user.is_superuser)} checked={u.is_active} onChange={(v) => patch(u, { is_active: v })} label={`Active: ${u.name}`} />),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle={`${data.filter((u) => !u.is_staff).length} registered customers`}
        actions={
          <Link hidden={!user.is_superuser} to="/dashboard/staff" className="d-btn-ghost">
            <Icon name="shield" size={16} /> Staff & roles
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or phone…" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="d-input w-auto" aria-label="Role">
          <option value="customers">Customers</option>
          <option value="staff">Staff</option>
          <option value="all">Everyone</option>
        </select>
      </div>
      <Table columns={columns} rows={paged.slice} loading={loading} empty="No accounts found." />
      <Pager {...paged} />
    </div>
  );
}
