import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, LatLngExpression } from "leaflet";
import { ArrowRight, Layers3, LocateFixed, MapPin, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { Report, ReportCategory, ReportStatus } from "../types";
import { Card, EmptyState, ErrorMessage, LoadingState, PageHeader, StatusPill, categoryLabel } from "../components/ui";

const defaultCenter: LatLngExpression = [6.9271, 79.8612];

interface ReportsResponse {
  reports: Report[];
}

function FitReports({ reports }: { reports: Report[] }) {
  const map = useMap();
  useEffect(() => {
    if (!reports.length) return;
    const points = reports.map((report) => [report.location.coordinates[1], report.location.coordinates[0]] as [number, number]);
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(points as LatLngBoundsExpression, { padding: [42, 42], maxZoom: 14 });
  }, [map, reports]);
  return null;
}

function markerColor(status: ReportStatus) {
  if (status === "resolved" || status === "closed") return "#419a69";
  if (status === "in_progress") return "#e68c39";
  if (status === "rejected") return "#d65b64";
  if (status === "submitted" || status === "under_review") return "#6178c5";
  return "#d8a43e";
}

export default function MapPage() {
  const { api } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: "1", limit: "100", sortBy: "createdAt", order: "desc" });
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    api<ReportsResponse>(`/reports?${params.toString()}`)
      .then(({ reports: result }) => { if (active) setReports(result); })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiError ? requestError.message : "Could not load map reports.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api, category, status]);

  const mappable = useMemo(() => reports.filter((report) =>
    Array.isArray(report.location?.coordinates) && report.location.coordinates.length === 2
  ), [reports]);

  return (
    <>
      <PageHeader eyebrow="Explore your area" title="Issue map" description="See reported infrastructure issues by location and current status." />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <Card className="mb-4 p-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label className="relative">
            <SlidersHorizontal size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91a098]" />
            <select aria-label="Filter map by category" className="field !pl-9" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {(["road_damage", "streetlight_malfunction", "water_leakage", "garbage_collection", "drainage_blockage", "other"] as ReportCategory[]).map((item) => <option value={item} key={item}>{categoryLabel(item)}</option>)}
            </select>
          </label>
          <label className="relative">
            <select aria-label="Filter map by status" className="field" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {(["submitted", "under_review", "assigned", "in_progress", "resolved", "rejected", "closed"] as ReportStatus[]).map((item) => <option value={item} key={item}>{categoryLabel(item)}</option>)}
            </select>
          </label>
          <div className="flex items-center px-2 text-[11px] text-[#84928c]">Filters follow your account access</div>
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <Card className="relative h-[520px] overflow-hidden p-2 sm:h-[660px]">
          {loading ? <LoadingState label="Loading issue locations…" /> : mappable.length ? (
            <MapContainer center={defaultCenter} zoom={12} scrollWheelZoom className="h-full w-full rounded-xl">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitReports reports={mappable} />
              {mappable.map((report) => (
                <CircleMarker
                  key={report._id}
                  center={[report.location.coordinates[1], report.location.coordinates[0]]}
                  radius={8}
                  pathOptions={{ color: "white", weight: 2, fillColor: markerColor(report.status), fillOpacity: 0.94 }}
                >
                  <Popup>
                    <div className="min-w-[210px] py-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[#789087]">{report.reference}</p>
                      <h3 className="mt-1 font-bold text-[#17332f]">{categoryLabel(report.category)}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#6c7d75]">{report.description}</p>
                      <div className="mt-2"><StatusPill status={report.status} /></div>
                      <Link className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#176b5b]"
                        to={`/app/reports/${report._id}`}>View report <ArrowRight size={13} /></Link>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex h-full items-center justify-center">
              <EmptyState title="No mapped reports" description="Reports with location details will show up here once they’re available." />
            </div>
          )}
          <div className="absolute left-5 top-5 z-[400] flex items-center gap-2 rounded-xl border border-[#e2e9e3] bg-white/95 px-3 py-2 text-xs font-semibold text-[#52655e] shadow-sm">
            <Layers3 size={15} className="text-forest" /> {mappable.length} mapped {mappable.length === 1 ? "issue" : "issues"}
          </div>
        </Card>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4ef] text-forest"><MapPin size={17} /></span>
              <div><h2 className="text-sm font-bold text-ink">Map key</h2><p className="text-[10px] text-[#8b9992]">Issue status at a glance</p></div>
            </div>
            <div className="mt-5 space-y-3">
              {[
                ["#6178c5", "Needs review"],
                ["#d8a43e", "Assigned"],
                ["#e68c39", "In progress"],
                ["#419a69", "Resolved"],
                ["#d65b64", "Rejected"]
              ].map(([color, label]) => (
                <div key={label} className="flex items-center gap-2.5 text-xs text-[#687a72]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /> {label}
                </div>
              ))}
            </div>
          </Card>
          <Card className="bg-[#173f37] p-5 text-white">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-[#e7b666]"><LocateFixed size={18} /></span>
            <h2 className="mt-4 font-bold">Zoom into your neighborhood</h2>
            <p className="mt-2 text-xs leading-5 text-[#c2d4cc]">Select a marker to see report details. Your map view only includes reports you’re allowed to access.</p>
            <Link to="/app/reports" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#e9b565]">Browse all reports <ArrowRight size={14} /></Link>
          </Card>
          <p className="px-2 text-[10px] leading-4 text-[#9aa69f]">Map data © OpenStreetMap contributors.</p>
        </aside>
      </div>
    </>
  );
}
