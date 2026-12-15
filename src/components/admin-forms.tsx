import { deleteCourtPhoto, setPhotoOrder } from "@/actions/admin-courts";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass, mutedClass } from "@/components/ui";
import { WEEKDAYS } from "@/lib/time";
import type { AdminCourtPhoto, Court, CourtHours, Venue } from "@/lib/types";

export function VenueFields({ venue }: { venue?: Venue }) {
  return (
    <>
      <Field label="Venue name">
        <input name="name" defaultValue={venue?.name} required maxLength={100} className={inputClass} />
      </Field>
      <Field label="Address">
        <input name="address" defaultValue={venue?.address} maxLength={200} className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea name="description" defaultValue={venue?.description} maxLength={1000} rows={3} className={inputClass} />
      </Field>
    </>
  );
}

export function CourtFields({ court }: { court?: Court }) {
  return (
    <>
      <Field label="Court name">
        <input name="name" defaultValue={court?.name} required maxLength={100} className={inputClass} />
      </Field>
      <Field label="Surface">
        <input name="surfaceType" defaultValue={court?.surface_type} required maxLength={100} className={inputClass} />
      </Field>
      <Field label="Hourly rate">
        <input name="hourlyRate" type="number" min={0} step="0.01" defaultValue={court?.hourly_rate} required className={inputClass} />
      </Field>
      <Field label="Status">
        <select name="status" defaultValue={court?.status ?? "active"} className={inputClass}>
          <option value="active">Active</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </Field>
      <Field label="Description" className="sm:col-span-2">
        <input name="description" defaultValue={court?.description} maxLength={1000} className={inputClass} />
      </Field>
    </>
  );
}

const hhmm = (t: string) => t.slice(0, 5);

export function HoursEditor({ hours }: { hours: CourtHours[] }) {
  const byDay = new Map(hours.map((h) => [h.weekday, h]));
  return (
    <table data-testid="hours-editor" className="w-full text-left text-sm">
      <thead>
        <tr>
          <th className="py-2 pr-3 text-[13px] font-medium text-muted-foreground">Day</th>
          <th className="py-2 pr-3 text-[13px] font-medium text-muted-foreground">Open</th>
          <th className="py-2 pr-3 text-[13px] font-medium text-muted-foreground">Close</th>
          <th className="py-2 pr-3 text-[13px] font-medium text-muted-foreground">Closed</th>
        </tr>
      </thead>
      <tbody>
        {WEEKDAYS.map((day, d) => {
          const h = byDay.get(d);
          return (
            <tr key={day} className="border-t border-border">
              <th scope="row" className="py-2 pr-3 font-normal">
                {day}
              </th>
              <td className="py-2 pr-3">
                <input type="time" name={`open_${d}`} aria-label={`Open ${day}`} defaultValue={hhmm(h?.open_time ?? "06:00")} required className={inputClass} />
              </td>
              <td className="py-2 pr-3">
                <input type="time" name={`close_${d}`} aria-label={`Close ${day}`} defaultValue={hhmm(h?.close_time ?? "22:00")} required className={inputClass} />
              </td>
              <td className="py-2">
                <input type="checkbox" name={`closed_${d}`} aria-label={`Closed ${day}`} defaultChecked={h?.is_closed} className="size-5 accent-primary" />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function PhotoManager({ courtId, photos }: { courtId: string; photos: AdminCourtPhoto[] }) {
  if (photos.length === 0) return <p className={mutedClass}>No photos yet.</p>;
  const ids = photos.map((p) => p.id);
  const order = (from: number, to: number) => {
    const next = [...ids];
    next.splice(to, 0, ...next.splice(from, 1));
    return next.join(",");
  };
  return (
    <ul className="flex flex-col gap-3">
      {photos.map((p, i) => (
        <li key={p.id} data-testid="photo-item" data-photo-id={p.id} data-cover={i === 0} className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={p.alt || `Court photo ${i + 1}`} className="size-16 rounded-md object-cover" />
          <span className="w-16 text-sm">{i === 0 ? "Cover" : `#${i + 1}`}</span>
          <div className="flex flex-wrap gap-2">
            {i > 0 && (
              <>
                <ActionForm action={setPhotoOrder} label="Set cover" variant="ghost" className="contents" fields={{ courtId, photoIds: order(i, 0) }} />
                <ActionForm action={setPhotoOrder} label="Move up" variant="ghost" className="contents" fields={{ courtId, photoIds: order(i, i - 1) }} />
              </>
            )}
            {i < photos.length - 1 && (
              <ActionForm action={setPhotoOrder} label="Move down" variant="ghost" className="contents" fields={{ courtId, photoIds: order(i, i + 1) }} />
            )}
            <ActionForm action={deleteCourtPhoto} label="Delete photo" variant="ghost" className="contents" fields={{ id: p.id }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
