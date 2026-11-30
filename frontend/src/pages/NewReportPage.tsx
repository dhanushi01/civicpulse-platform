import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Crosshair, MapPin, Send } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import type { Report, ReportCategory } from "../types";
import { Button, Card, ErrorMessage, PageHeader } from "../components/ui";

const categories: Array<{ value: ReportCategory; label: string; detail: string }> = [
  { value: "road_damage", label: "Road damage", detail: "Potholes, broken pavement, or damaged road markings" },
  { value: "streetlight_malfunction", label: "Streetlight", detail: "Lights that are damaged, flickering, or not working" },
  { value: "water_leakage", label: "Water leak", detail: "Leaking pipes, pooling water, or water supply damage" },
  { value: "garbage_collection", label: "Waste collection", detail: "Missed collection, illegal dumping, or overflowing bins" },
  { value: "drainage_blockage", label: "Drainage", detail: "Blocked drains, flooding, or damaged drainage systems" },
  { value: "other", label: "Something else", detail: "Another public infrastructure issue" }
];

export default function NewReportPage() {
  const { api } = useAuth();
  const navigate = useNavigate();
  const [category, setCategory] = useState<ReportCategory>("road_damage");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Location access is not available in this browser. You can enter coordinates manually.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLongitude(position.coords.longitude.toFixed(6));
        setLatitude(position.coords.latitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setError("We couldn’t access your location. Check your browser permission or enter coordinates manually.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        category,
        description: description.trim(),
        imageUrls: imageUrl.trim() ? [imageUrl.trim()] : [],
        coordinates: [Number(longitude), Number(latitude)] as [number, number],
        severity
      };
      const result = await api<{ report: Report }>("/reports", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      navigate(`/app/reports/${result.report._id}`, { state: { created: true } });
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Your report couldn’t be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Make a report"
        title="Tell us what needs attention."
        description="A clear description and accurate location help the right city team respond."
        action={<Link to="/app/reports" className="btn-secondary"><ArrowLeft size={16} /> Back to reports</Link>}
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <Card className="p-5 sm:p-7">
          {error && <div className="mb-5"><ErrorMessage message={error} /></div>}
          <form onSubmit={submit} className="space-y-6">
            <fieldset>
              <legend className="label">What type of issue is it?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {categories.map((item) => (
                  <label key={item.value} className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 transition ${
                    category === item.value ? "border-forest bg-[#f1f8f3] ring-2 ring-forest/10" : "border-[#e5ebe6] hover:border-[#c5d7cb]"
                  }`}>
                    <input type="radio" name="category" value={item.value} checked={category === item.value}
                      onChange={() => setCategory(item.value)} className="sr-only" />
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${category === item.value ? "border-forest bg-forest text-white" : "border-[#c9d4cd]"}`}>
                      {category === item.value && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">{item.label}</span>
                      <span className="mt-1 block text-[11px] leading-4 text-[#84928c]">{item.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label className="label" htmlFor="description">Describe the issue</label>
              <textarea id="description" className="field min-h-[130px] resize-y" required minLength={10} maxLength={5000}
                value={description} onChange={(event) => setDescription(event.target.value)}
                placeholder="What happened? Include helpful details such as nearby landmarks, when you noticed it, or how it affects the area." />
              <div className="mt-1.5 flex justify-between text-[10px] text-[#9aa69f]">
                <span>Please avoid including private or sensitive information.</span>
                <span>{description.length}/5000</span>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="label !mb-0" htmlFor="location">Issue location</label>
                <button type="button" className="btn-quiet !px-2.5 !py-1.5 text-xs" onClick={useCurrentLocation} disabled={locating}>
                  <Crosshair size={14} /> {locating ? "Finding you…" : "Use my location"}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#94a19a]" htmlFor="longitude">Longitude</label>
                  <input id="longitude" className="field" type="number" step="any" min="-180" max="180" required value={longitude} onChange={(event) => setLongitude(event.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#94a19a]" htmlFor="latitude">Latitude</label>
                  <input id="latitude" className="field" type="number" step="any" min="-90" max="90" required value={latitude} onChange={(event) => setLatitude(event.target.value)} />
                </div>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#84928c]"><MapPin size={13} /> Coordinates use longitude, latitude. You can update them manually.</p>
            </div>

            <div>
              <label className="label" htmlFor="imageUrl">Photo URL <span className="font-normal text-[#9aa69f]">(optional)</span></label>
              <input id="imageUrl" className="field" type="url" pattern="https://.*" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)}
                placeholder="https://…" />
              <p className="mt-1.5 text-[11px] leading-5 text-[#91a098]">Use an HTTPS link to an image. Direct photo upload will be available when storage is connected.</p>
            </div>

            <div className="max-w-xs">
              <label className="label" htmlFor="severity">Estimated severity</label>
              <select id="severity" className="field" value={severity} onChange={(event) => setSeverity(event.target.value)}>
                <option value="low">Low impact</option>
                <option value="medium">Moderate impact</option>
                <option value="high">High impact</option>
                <option value="critical">Critical impact</option>
              </select>
            </div>

            <div className="flex flex-col-reverse justify-between gap-3 border-t border-[#edf0ed] pt-5 sm:flex-row sm:items-center">
              <p className="text-[11px] text-[#8a9991]">Your report will be reviewed by the city team.</p>
              <Button type="submit" disabled={submitting}><Send size={15} /> {submitting ? "Submitting…" : "Submit report"}</Button>
            </div>
          </form>
        </Card>

        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <div className="bg-[#edf5ef] px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[.15em] text-forest">A helpful report</p>
              <h2 className="mt-1 text-base font-bold text-ink">Makes the next step easier</h2>
            </div>
            <div className="space-y-4 p-5 text-xs leading-5 text-[#708079]">
              <p><strong className="text-ink">Be specific.</strong> Mention the nearest street, crossing, or landmark.</p>
              <p><strong className="text-ink">Add context.</strong> Share what you observed, not assumptions about the cause.</p>
              <p><strong className="text-ink">Check the pin.</strong> A precise location helps teams find the issue faster.</p>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2 text-forest"><MapPin size={17} /><span className="text-sm font-bold text-ink">Your location</span></div>
            <p className="mt-2 text-xs leading-5 text-[#84928c]">Location is only used to help city teams find and assess this public infrastructure issue.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
