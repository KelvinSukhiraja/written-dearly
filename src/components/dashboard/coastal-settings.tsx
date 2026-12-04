"use client";

import {
  coastalPalettes,
  type DressColour,
  type VendorFooter,
} from "@/lib/invitations/coastal-options";
import { MediaUpload } from "./media-upload";
import { Field, Icon, IconButton, Toggle } from "./editor/controls";

export function CoastalPaletteEditor({
  colors,
  onChange,
}: {
  colors: DressColour[];
  onChange: (colors: DressColour[]) => void;
}) {
  const preset = coastalPalettes.find(
    (p) =>
      p.colors.length === colors.length &&
      p.colors.every(
        (c, i) => c.name === colors[i].name && c.color === colors[i].color,
      ),
  );
  return (
    <div className="space-y-5">
      <fieldset className="palette-options">
        <legend>Suggested colours</legend>
        {coastalPalettes.map((p) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={preset?.name === p.name}
            onClick={() => onChange(p.colors.map((c) => ({ ...c })))}
          >
            <span aria-hidden="true">
              {p.colors.map((c) => (
                <i key={c.name} style={{ background: c.color }} />
              ))}
            </span>
            {p.name}
          </button>
        ))}
      </fieldset>
      <ul className="swatch-list">
        {colors.map((c, i) => (
          <li key={i}>
            <input
              type="color"
              aria-label={`Colour ${i + 1}`}
              value={c.color}
              onChange={(e) =>
                onChange(
                  colors.map((v, n) =>
                    n === i ? { ...v, color: e.target.value.toUpperCase() } : v,
                  ),
                )
              }
            />
            <input
              className="input"
              aria-label={`Colour ${i + 1} name`}
              value={c.name}
              maxLength={40}
              onChange={(e) =>
                onChange(
                  colors.map((v, n) =>
                    n === i ? { ...v, name: e.target.value } : v,
                  ),
                )
              }
            />
            <IconButton
              icon="trash"
              label={`Remove colour ${i + 1}`}
              disabled={colors.length <= 1}
              onClick={() => onChange(colors.filter((_, n) => n !== i))}
            />
          </li>
        ))}
      </ul>
      <button
        className="btn btn-secondary"
        type="button"
        disabled={colors.length >= 6}
        onClick={() =>
          onChange([
            ...colors,
            { color: "#D5CABC", name: `Colour ${colors.length + 1}` },
          ])
        }
      >
        <Icon name="plus" /> Add colour
      </button>
    </div>
  );
}

export function CoastalFooterEditor({
  footer,
  onChange,
  userId,
  invitationId,
  previewOnly,
  onBusy,
}: {
  footer: VendorFooter;
  onChange: (footer: VendorFooter) => void;
  userId: string;
  invitationId: string;
  previewOnly: boolean;
  onBusy: (busy: boolean) => void;
}) {
  return (
    <div className="space-y-6">
      <Toggle
        label="Credit a vendor"
        hint="Shows a name or logo with WhatsApp and Instagram links at the end of the Coastal design. The copyright line always stays."
        checked={footer.enabled}
        onChange={(enabled) => onChange({ ...footer, enabled })}
      />
      {footer.enabled && (
        <>
          <Field
            label="Vendor name"
            hint="Also describes the logo to guests using a screen reader."
            value={footer.vendor_name}
            maxLength={100}
            onChange={(vendor_name) => onChange({ ...footer, vendor_name })}
          />
          <fieldset disabled={previewOnly} className="min-w-0">
            <MediaUpload
              label="Vendor logo"
              value={footer.logo_url}
              onChange={(logo_url) => onChange({ ...footer, logo_url })}
              userId={userId}
              invitationId={invitationId}
              preview="original"
              imagePurpose="logo"
              onBusy={onBusy}
            />
            <p className="edit-hint mt-2">
              A transparent PNG or WebP works best on the brown footer.
            </p>
          </fieldset>
          <div className="edit-grid">
            <Field
              label="WhatsApp link"
              type="url"
              value={footer.whatsapp_url}
              placeholder="https://wa.me/628123456789"
              onChange={(whatsapp_url) => onChange({ ...footer, whatsapp_url })}
            />
            <Field
              label="Instagram link"
              type="url"
              value={footer.instagram_url}
              placeholder="https://www.instagram.com/yourvendor/"
              onChange={(instagram_url) =>
                onChange({ ...footer, instagram_url })
              }
            />
          </div>
        </>
      )}
    </div>
  );
}
