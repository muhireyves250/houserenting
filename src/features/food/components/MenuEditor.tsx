"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { formatRWF } from "@/lib/format";
import { restaurantPhotoTicketAction } from "@/features/users/photo-actions";
import { uploadImage } from "@/lib/cloudinary-upload";
import { deleteMenuItemAction, saveMenuItemAction } from "../actions";

type Item = { id: string; section: string; name: string; description: string; price: number; available: boolean; photoUrl: string | null };
const EMPTY = { section: "", name: "", description: "", price: 0, available: true, photoUrl: null as string | null };
const input = "w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-[14px] text-ink outline-none focus:border-primary";

/** Add, edit, switch off or remove dishes; sections group them on the menu. */
export function MenuEditor({ restaurantId, items }: { restaurantId: string; items: Item[] }) {
  const t = useTranslations("Food");
  const locale = useLocale();
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(false);
  // Phones: the add-a-dish form opens on demand (always open beside the list on computers).
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const sections = [...new Set(items.map((i) => i.section).filter(Boolean))];
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  /** Dish photos go to Cloudinary; only the link is saved with the dish. */
  async function uploadPhoto(file: File | undefined, input: HTMLInputElement) {
    input.value = "";
    if (!file) return;
    setPhotoError(null);
    const ticket = await restaurantPhotoTicketAction(restaurantId).catch(() => null);
    if (!ticket) return setPhotoError(t("photoUnavailable"));
    setPhotoBusy(true);
    const uploaded = await uploadImage(ticket, file);
    setPhotoBusy(false);
    if (uploaded) setForm((f) => ({ ...f, photoUrl: uploaded.url }));
    else setPhotoError(t("photoFailed"));
  }

  const save = () =>
    start(async () => {
      const result = await saveMenuItemAction(restaurantId, editing, form);
      setError(!result.ok);
      if (result.ok) {
        setEditing(null);
        setForm(EMPTY);
        setAdding(false);
        router.refresh();
      }
    });

  return (
    // Fits the screen: the dishes scroll in their own box; on computers the form sits beside them.
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-3">
      {items.length === 0 ? (
        <p className="text-[14px] text-muted">{t("menuEmpty")}</p>
      ) : (
        <ul className="flex max-h-[min(55dvh,480px)] flex-col divide-y divide-line overflow-y-auto overscroll-contain rounded-xl border border-line">
          {items.map((item) => (
            <li key={item.id} className={cn("flex items-center gap-3 px-3 py-2.5", !item.available && "opacity-60")}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{item.name}</span>
                <span className="block truncate text-xs text-muted">
                  {[item.section, formatRWF(item.price, locale), item.available ? null : t("unavailable")].filter(Boolean).join(" · ")}
                </span>
              </span>
              <button
                type="button"
                aria-label={t("editItem", { name: item.name })}
                onClick={() => {
                  setEditing(item.id);
                  setForm({ section: item.section, name: item.name, description: item.description, price: item.price, available: item.available, photoUrl: item.photoUrl });
                }}
                className="flex size-8 items-center justify-center rounded-full text-ink hover:bg-canvas"
              >
                <Pencil className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={t("deleteItem", { name: item.name })}
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await deleteMenuItemAction(item.id);
                    router.refresh();
                  })
                }
                className="flex size-8 items-center justify-center rounded-full text-danger hover:bg-danger/5"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!adding && !editing && (
        <button type="button" onClick={() => setAdding(true)} className="self-start rounded-full bg-primary px-4 py-2 text-[13px] font-semibold text-white hover:bg-primary-hover lg:hidden">
          + {t("addDish")}
        </button>
      )}
      </div>
      <div className={cn("grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2", !adding && !editing && "max-lg:hidden")}>
        <p className="text-[13px] font-semibold text-ink sm:col-span-2">{editing ? t("editDish") : t("addDish")}</p>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          {t("dishName")}
          <input className={input} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          {t("price")}
          <input className={input} type="number" min={1} value={form.price || ""} onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          {t("section")}
          <input className={input} maxLength={40} list="menu-sections" placeholder={t("sectionHint")} value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} />
          <datalist id="menu-sections">
            {sections.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          {t("dishDescription")}
          <input className={input} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-primary-soft">
            {form.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- preview of the dish photo
              <img src={form.photoUrl} alt="" className="absolute inset-0 size-full object-cover" />
            )}
          </span>
          <label className="cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-ink hover:border-primary">
            {photoBusy ? t("photoUploading") : form.photoUrl ? t("changePhoto") : t("addDishPhoto")}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={photoBusy} onChange={(e) => void uploadPhoto(e.target.files?.[0], e.target)} />
          </label>
          {form.photoUrl && (
            <button type="button" onClick={() => setForm({ ...form, photoUrl: null })} className="text-xs font-semibold text-muted hover:text-danger">
              {t("removePhoto")}
            </button>
          )}
          {photoError && <span className="text-xs font-medium text-danger">{photoError}</span>}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[14px] text-ink sm:col-span-2">
          <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="size-4.5 accent-[var(--color-primary)]" />
          {t("availableNow")}
        </label>
        <div className="flex items-center justify-end gap-2 sm:col-span-2">
          {error && <span className="text-[13px] font-medium text-danger">{t("checkForm")}</span>}
          {(editing || adding) && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm(EMPTY);
                setAdding(false);
              }}
              className="rounded-full px-4 py-2 text-[13px] font-semibold text-muted"
            >
              {t("cancel")}
            </button>
          )}
          <button type="button" disabled={pending || form.name.trim().length < 2 || form.price < 1} onClick={save} className="rounded-full bg-primary px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50">
            {editing ? t("saveDish") : t("addDishButton")}
          </button>
        </div>
      </div>
    </div>
  );
}
