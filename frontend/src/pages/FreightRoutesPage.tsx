import { useEffect, useState, type FormEvent } from 'react';
import { Calculator, Edit2, Plus, Trash2 } from 'lucide-react';
import { isAxiosError } from 'axios';
import { apiClient } from '../api/client';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';
import { useAppStore } from '../store/useAppStore';

interface RouteDraft {
  pickup: string;
  dropoff: string;
  vehicle: string;
  distance_km: number;
  duration_hours: number;
  rate_per_km: number;
  tolls: number;
}

interface FreightRoute extends RouteDraft {
  route_id: string;
}

interface FreightPage {
  items: FreightRoute[];
  total: number;
}

const templates: RouteDraft[] = [
  { pickup: 'Tenali Mandi', dropoff: 'Guntur AMC', distance_km: 28, duration_hours: 1.2, vehicle: 'Tata Ace', rate_per_km: 18, tolls: 0 },
  { pickup: 'Guntur Mirchi Yard', dropoff: 'Vijayawada Wholesale Mart', distance_km: 36, duration_hours: 1.5, vehicle: 'Mahindra Bolero Maxi', rate_per_km: 24, tolls: 80 },
  { pickup: 'Kurnool Vegetable Cluster', dropoff: 'Guntur Yard', distance_km: 280, duration_hours: 7, vehicle: 'Eicher 11.10', rate_per_km: 32, tolls: 350 },
  { pickup: 'East Godavari Horti Belt', dropoff: 'Vijayawada Terminal', distance_km: 145, duration_hours: 3.5, vehicle: 'Tata 407', rate_per_km: 28, tolls: 180 }
];

const blank: RouteDraft = { pickup: '', dropoff: '', vehicle: '', distance_km: 0, duration_hours: 0, rate_per_km: 0, tolls: 0 };
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export function FreightRoutesPage() {
  const { lang, showNotification } = useAppStore();
  const te = lang === 'te';
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [records, setRecords] = useState<FreightPage>({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [draft, setDraft] = useState<RouteDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [estimate, setEstimate] = useState<FreightRoute | null>(null);
  const [cargoKg, setCargoKg] = useState(500);
  const [loadingFee, setLoadingFee] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setListError(false);

    apiClient.get<FreightPage>('/freight/routes', {
      params: { page, page_size: pageSize, search: search.trim() },
      signal: controller.signal
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      const lastPage = Math.max(1, Math.ceil(data.total / pageSize));
      if (page > lastPage) setPage(lastPage);
      else setRecords(data);
    }).catch(() => {
      if (!controller.signal.aborted) setListError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [page, pageSize, search, revision]);

  function openDraft(route?: FreightRoute) {
    setEditingId(route?.route_id ?? null);
    setFormError('');
    if (!route) {
      setDraft({ ...blank });
      return;
    }
    const { route_id, ...fields } = route;
    setDraft(fields);
    document.getElementById('freight-heading')?.scrollIntoView({ block: 'start' });
  }

  async function saveRoute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving) return;

    const payload = { ...draft, pickup: draft.pickup.trim(), dropoff: draft.dropoff.trim(), vehicle: draft.vehicle.trim() };
    if (!payload.pickup || !payload.dropoff || !payload.vehicle || payload.pickup.toLowerCase() === payload.dropoff.toLowerCase()) {
      setFormError(te ? 'వేర్వేరు ప్రారంభ, గమ్య స్థానాలు మరియు వాహనం నమోదు చేయండి.' : 'Enter a vehicle and different pickup and drop-off locations.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const response = editingId
        ? await apiClient.put<FreightRoute>(`/freight/routes/${editingId}`, payload)
        : await apiClient.post<FreightRoute>('/freight/routes', payload);
      if (estimate?.route_id === editingId) setEstimate(response.data);
      setDraft(null);
      setEditingId(null);
      setPage(1);
      setSearch('');
      setRevision((value) => value + 1);
      showNotification(te ? 'రవాణా మార్గం సేవ్ అయింది.' : 'Freight route saved.');
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
      setFormError(typeof detail === 'string' ? detail : te ? 'మార్గం సేవ్ కాలేదు.' : 'Could not save the route. Check the fields and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function removeRoute(routeId: string) {
    if (removingId) return;
    setRemovingId(routeId);
    try {
      await apiClient.delete(`/freight/routes/${routeId}`);
      if (estimate?.route_id === routeId) setEstimate(null);
      if (editingId === routeId) setDraft(null);
      setRevision((value) => value + 1);
    } catch {
      showNotification(te ? 'మార్గాన్ని తొలగించలేకపోయాం.' : 'Could not remove the route.');
    } finally {
      setRemovingId(null);
    }
  }

  const columns: TableColumn<FreightRoute>[] = [
    { key: 'pickup', heading: te ? 'ప్రారంభ స్థానం' : 'Pickup', render: (row) => <strong className="block min-w-32 max-w-56 break-words">{row.pickup}</strong> },
    { key: 'dropoff', heading: te ? 'గమ్య స్థానం' : 'Drop-off', render: (row) => <span className="block min-w-32 max-w-56 break-words">{row.dropoff}</span> },
    { key: 'vehicle', heading: te ? 'వాహనం' : 'Vehicle', render: (row) => <span className="block min-w-24 break-words">{row.vehicle}</span> },
    { key: 'distance', heading: te ? 'దూరం / సమయం' : 'Distance / time', render: (row) => <span className="whitespace-nowrap">{row.distance_km} km · {row.duration_hours} h</span> },
    { key: 'rate', heading: te ? 'కి.మీ. రేటు' : 'Rate / km', render: (row) => money.format(row.rate_per_km) },
    { key: 'tolls', heading: te ? 'టోల్' : 'Tolls', render: (row) => money.format(row.tolls) },
    { key: 'estimate', heading: te ? 'ప్రయాణ అంచనా' : 'Trip estimate', render: (row) => <strong className="text-rythu-800">{money.format(row.distance_km * row.rate_per_km + row.tolls)}</strong> },
    { key: 'actions', heading: te ? 'చర్యలు' : 'Actions', render: (row) => (
      <div className="flex gap-1">
        <button type="button" aria-label={te ? 'అంచనా' : 'Estimate trip'} title={te ? 'అంచనా' : 'Estimate trip'} onClick={() => setEstimate(row)} className="grid size-10 place-items-center rounded-xl text-rythu-800 hover:bg-rythu-100"><Calculator size={17} aria-hidden="true" /></button>
        <button type="button" aria-label={te ? 'మార్గాన్ని మార్చండి' : 'Edit route'} title={te ? 'మార్గాన్ని మార్చండి' : 'Edit route'} onClick={() => openDraft(row)} className="grid size-10 place-items-center rounded-xl text-rythu-800 hover:bg-rythu-100"><Edit2 size={17} aria-hidden="true" /></button>
        <button type="button" aria-label={te ? 'మార్గాన్ని తొలగించండి' : 'Remove route'} title={te ? 'మార్గాన్ని తొలగించండి' : 'Remove route'} disabled={removingId !== null} onClick={() => removeRoute(row.route_id)} className="grid size-10 place-items-center rounded-xl text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 size={17} aria-hidden="true" /></button>
      </div>
    ) }
  ];
  const routeCost = estimate ? estimate.distance_km * estimate.rate_per_km + estimate.tolls + loadingFee : 0;

  return (
    <section aria-labelledby="freight-heading" className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rythu-950 p-5 text-white">
        <div>
          <h1 id="freight-heading" className="text-xl text-white sm:text-2xl">{te ? 'రవాణా మార్గాలు & రేట్లు' : 'Freight routes and rates'}</h1>
          <p className="mt-1 text-sm text-rythu-200">{te ? 'మార్గాలను సేవ్ చేసి, ప్రయాణ ఖర్చును అంచనా వేయండి.' : 'Save pickup and drop-off locations and estimate trip costs using your own distances and rates.'}</p>
        </div>
        <button type="button" onClick={() => openDraft()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rythu-100 px-4 text-sm font-bold text-rythu-950 hover:bg-white">
          <Plus size={18} aria-hidden="true" />{te ? 'కొత్త మార్గం' : 'Add route'}
        </button>
      </header>

      {draft && (
        <form onSubmit={saveRoute} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-lg">{editingId ? (te ? 'మార్గాన్ని మార్చండి' : 'Edit route') : (te ? 'కొత్త రవాణా మార్గం' : 'New freight route')}</h2>
          {!editingId && (
            <label className="grid gap-1 text-sm font-semibold">
              {te ? 'మార్గం నమూనా' : 'Start from a route template'}
              <select defaultValue="" onChange={(event) => { if (event.target.value) setDraft({ ...templates[Number(event.target.value) - 1] }); }} className={tableInputClass}>
                <option value="">{te ? 'సొంత మార్గం' : 'Enter a custom route'}</option>
                {templates.map((route, index) => <option key={route.pickup} value={index + 1}>{route.pickup} → {route.dropoff}</option>)}
              </select>
            </label>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ['pickup', te ? 'పంట తీసుకునే స్థలం' : 'Pickup location', 120],
              ['dropoff', te ? 'డెలివరీ స్థలం' : 'Drop-off location', 120],
              ['vehicle', te ? 'వాహనం' : 'Vehicle', 80]
            ] as const).map(([key, label, maxLength]) => (
              <label key={key} className="grid gap-1 text-sm font-semibold">
                {label}
                <input required minLength={2} maxLength={maxLength} className={tableInputClass} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
              </label>
            ))}
            {([
              ['distance_km', te ? 'దూరం (కి.మీ.)' : 'Distance (km)', 0.01, 10000],
              ['duration_hours', te ? 'సమయం (గంటలు)' : 'Estimated hours', 0.01, 720],
              ['rate_per_km', te ? 'కి.మీ. రేటు (₹)' : 'Rate per km (₹)', 0, 10000],
              ['tolls', te ? 'టోల్ (₹)' : 'Tolls (₹)', 0, 1000000]
            ] as const).map(([key, label, min, max]) => (
              <label key={key} className="grid gap-1 text-sm font-semibold">
                {label}
                <input required type="number" inputMode="decimal" min={min} max={max} step="any" className={tableInputClass} value={min === 0 ? draft[key] : draft[key] || ''} onChange={(event) => setDraft({ ...draft, [key]: Number(event.target.value) })} />
              </label>
            ))}
          </div>
          <p className="text-sm font-semibold text-rythu-800">{te ? 'ప్రయాణ అంచనా' : 'Trip estimate'} {money.format(draft.distance_km * draft.rate_per_km + draft.tolls)}</p>
          {formError && <p className="text-sm text-red-700" role="alert">{formError}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-rythu-700 px-4 text-sm font-bold text-white hover:bg-rythu-800 disabled:opacity-60">{saving ? (te ? 'సేవ్ అవుతోంది' : 'Saving…') : (te ? 'మార్గం సేవ్ చేయండి' : 'Save route')}</button>
            <button type="button" disabled={saving} onClick={() => setDraft(null)} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold">{te ? 'రద్దు' : 'Cancel'}</button>
          </div>
        </form>
      )}

      <label className="grid max-w-md gap-1 text-sm font-semibold">
        {te ? 'మార్గాలను వెతకండి' : 'Search routes'}
        <input type="search" value={search} maxLength={100} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={tableInputClass} placeholder={te ? 'స్థలం లేదా వాహనం' : 'Pickup, drop-off, or vehicle'} />
      </label>
      {listError && <div className="flex flex-wrap items-center gap-2 text-sm text-red-700" role="alert">{te ? 'మార్గాలు లోడ్ కాలేదు.' : 'Routes could not be loaded.'}<button type="button" onClick={() => setRevision((value) => value + 1)} className="underline">{te ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}</button></div>}
      <DataTable label={te ? 'రవాణా మార్గాలు' : 'Freight routes'} rows={records.items} columns={columns} rowKey={(row) => row.route_id} loading={loading} empty={te ? 'సేవ్ చేసిన మార్గాలు లేవు.' : 'No matching routes. Add a new route or change your search.'} pagination={{ page, pageSize, total: records.total, onPage: setPage, onPageSize: (size) => { setPageSize(size); setPage(1); } }} />

      {estimate && (
        <section className="grid gap-3 rounded-2xl border border-rythu-200 bg-rythu-50 p-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <h2 className="text-lg">{te ? 'ప్రయాణ ఖర్చు' : 'Trip estimate'}</h2>
            <p className="break-words text-sm text-slate-700">{estimate.pickup} → {estimate.dropoff}</p>
          </div>
          <label className="grid gap-1 text-sm font-semibold">{te ? 'సరుకు (కి.గ్రా.)' : 'Cargo (kg)'}<input type="number" min="1" value={cargoKg || ''} onChange={(event) => setCargoKg(Math.max(0, Number(event.target.value)))} className={tableInputClass} /></label>
          <label className="grid gap-1 text-sm font-semibold">{te ? 'లోడింగ్ ఛార్జీ (₹)' : 'Loading charge (₹)'}<input type="number" min="0" value={loadingFee} onChange={(event) => setLoadingFee(Math.max(0, Number(event.target.value)))} className={tableInputClass} /></label>
          <p className="self-center text-sm"><strong className="block text-lg text-rythu-900">{money.format(routeCost)}</strong>{cargoKg > 0 && <span>{money.format(routeCost / cargoKg)} / kg</span>}</p>
        </section>
      )}
    </section>
  );
}
