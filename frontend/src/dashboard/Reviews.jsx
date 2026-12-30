import { useState } from "react";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Stars } from "../components/ui/Primitives";
import api, { errorMessage } from "../lib/api";
import { useApi } from "../lib/hooks";
import { date } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { Confirm, PageHeader, Pager, SwitchCell, Table, usePaged } from "./ui";

export default function Reviews() {
  const can = useCan("reviews");
  const { data: reviews, setData, loading } = useApi("/reviews/", { initial: [] });
  const [rating, setRating] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const rows = rating ? reviews.filter((r) => String(r.rating) === rating) : reviews;
  const paged = usePaged(rows, 15);
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "–";

  async function approve(r, v) {
    setData((list) => list.map((x) => (x.id === r.id ? { ...x, is_approved: v } : x)));
    try {
      await api.patch(`/reviews/${r.id}/`, { is_approved: v });
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/reviews/${deleting.id}/`);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      setDeleting(null);
      toast("Review deleted");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    { key: "product", label: "Product", render: (r) => <span className="font-medium">{r.product_name}</span> },
    { key: "user", label: "Customer", render: (r) => r.user_name },
    { key: "rating", label: "Rating", render: (r) => <Stars value={r.rating} size={13} /> },
    { key: "comment", label: "Review", className: "max-w-md", render: (r) => <p className="line-clamp-2 text-slate-600">{r.comment || <span className="text-slate-400">No comment</span>}</p> },
    { key: "date", label: "Date", render: (r) => <span className="whitespace-nowrap text-slate-500">{date(r.created_at)}</span> },
    { key: "approved", label: "Published", render: (r) => <SwitchCell disabled={!can.change} checked={r.is_approved} onChange={(v) => approve(r, v)} label="Published" /> },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <button hidden={!can.delete} onClick={() => setDeleting(r)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete review">
          <Icon name="trash" size={16} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Reviews" subtitle={`${reviews.length} reviews · average ${avg} ★`} />
      <div className="mb-4">
        <select value={rating} onChange={(e) => setRating(e.target.value)} className="d-input w-auto" aria-label="Rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} stars
            </option>
          ))}
        </select>
      </div>
      <Table columns={columns} rows={paged.slice} loading={loading} empty="No reviews yet." />
      <Pager {...paged} />
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} title="Delete review?" />
    </div>
  );
}
