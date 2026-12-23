import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export const tableInputClass = 'min-h-11 min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rythu-600';

export interface TableColumn<Row> {
  key: string;
  heading: ReactNode;
  render: (row: Row) => ReactNode;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

export function DataTable<Row>({ label, columns, rows, rowKey, empty, loading = false, pagination }: {
  label: string;
  columns: TableColumn<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  empty?: string;
  loading?: boolean;
  pagination?: Pagination;
}) {
  const { lang, t } = useAppStore();
  const [localPage, setLocalPage] = useState(1);
  const [localPageSize, setLocalPageSize] = useState(10);
  const pageSize = pagination?.pageSize ?? localPageSize;
  const total = pagination?.total ?? rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pagination?.page ?? localPage, pages);
  const visible = pagination ? rows : rows.slice((page - 1) * pageSize, page * pageSize);
  const onPage = pagination?.onPage ?? setLocalPage;
  const onPageSize = pagination?.onPageSize ?? ((size: number) => { setLocalPageSize(size); setLocalPage(1); });
  const buttonClass = 'grid size-11 place-items-center rounded-xl border border-slate-300 bg-white text-rythu-800 hover:bg-rythu-50 disabled:opacity-45';

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-rythu-600" role="region" aria-label={label} tabIndex={0}>
        <table className="w-full border-collapse text-left text-sm" aria-label={label} aria-busy={loading}>
          <thead className="bg-rythu-50 text-xs font-semibold text-rythu-950">
            <tr>{columns.map((col) => <th key={col.key} scope="col" className="whitespace-nowrap px-4 py-3">{col.heading}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading || visible.length === 0 ? (
              <tr><td colSpan={columns.length} className="p-5 text-slate-600">{loading ? t.common.loading : empty ?? (lang === 'te' ? 'ఫలితాలు లేవు.' : 'No results.')}</td></tr>
            ) : visible.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-slate-50">
                {columns.map((col) => <td key={col.key} className="px-4 py-3 align-middle text-slate-800">{col.render(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-3 text-xs text-slate-600">
        <p aria-live="polite">{total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)}` : '0'} / {total}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2">
            {lang === 'te' ? 'వరుసలు' : 'Rows'}
            <select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))} className={tableInputClass}>
              {[10, 25, 50].map((size) => <option key={size}>{size}</option>)}
            </select>
          </label>
          <button type="button" className={buttonClass} disabled={loading || page <= 1} onClick={() => onPage(page - 1)} aria-label={lang === 'te' ? 'ముందరి పేజీ' : 'Previous page'}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" className={buttonClass} disabled={loading || page >= pages} onClick={() => onPage(page + 1)} aria-label={lang === 'te' ? 'తదుపరి పేజీ' : 'Next page'}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}
