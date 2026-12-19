"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, LoaderCircle, MapPin, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PetStayMapPicker, type Coordinates } from "@/components/petstay-map-picker";
import { createClient } from "@/lib/supabase/client";
import { thaiProvinces } from "@/lib/thai-provinces";

const PROPERTY_IMAGES_BUCKET = "property-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type SelectedImage = { id: string; file: File; previewUrl: string };

function safeFileName(name: string) {
  return name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "property-image";
}

export function AddHotelForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());
  const [propertyName, setPropertyName] = useState("");
  const [address, setAddress] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [description, setDescription] = useState("");
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [mapDraft, setMapDraft] = useState<Coordinates | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [createdPropertyId, setCreatedPropertyId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  function selectImages(fileList: FileList | null) {
    if (!fileList) return;
    const accepted: SelectedImage[] = [];
    const problems: string[] = [];

    for (const file of Array.from(fileList)) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        problems.push(`${file.name}: choose a JPEG, PNG, or WebP image.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        problems.push(`${file.name}: image must be 5 MB or smaller.`);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      accepted.push({ id: crypto.randomUUID(), file, previewUrl });
    }

    if (accepted.length) setImages((current) => [...current, ...accepted]);
    setErrorMessage(problems.join(" "));
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeImage(id: string) {
    setImages((current) => {
      const image = current.find((item) => item.id === id);
      if (image) {
        URL.revokeObjectURL(image.previewUrl);
        previewUrls.current.delete(image.previewUrl);
      }
      return current.filter((item) => item.id !== id);
    });
  }

  async function cleanupUploads(supabase: ReturnType<typeof createClient>, paths: string[]) {
    if (!paths.length) return [];
    const { error } = await supabase.storage.from(PROPERTY_IMAGES_BUCKET).remove(paths);
    return error ? paths : [];
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setErrorMessage("");
    setSuccessMessage("");
    setUploadProgress("");

    if (!createdPropertyId) {
      if (!propertyName.trim() || !address.trim() || !province) {
        setErrorMessage("Property name, address, and province are required.");
        return;
      }
      if (images.some(({ file }) => !ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_FILE_SIZE)) {
        setErrorMessage("Please remove images that do not meet the supported type and 5 MB size limit.");
        return;
      }
    }

    setIsSaving(true);
    const supabase = createClient();
    let propertyId = createdPropertyId;

    try {
      if (!propertyId) {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) {
          setErrorMessage("Your session has expired. Please sign in again.");
          return;
        }
        if (authData.user.app_metadata?.account_type !== "Property Owner") {
          setErrorMessage("Only authenticated Property Owner accounts can create a hotel.");
          return;
        }

        const { data, error } = await supabase
          .from("properties")
          .insert({
            owner_id: authData.user.id,
            property_name: propertyName.trim(),
            description: description.trim() || null,
            address: address.trim(),
            province,
            district: district.trim() || null,
            latitude: coordinates?.lat ?? null,
            longitude: coordinates?.lng ?? null,
          })
          .select("property_id")
          .single();

        if (error || !data) {
          setErrorMessage(error?.message || "The property could not be created. Check your access and try again.");
          return;
        }

        propertyId = data.property_id;
        setCreatedPropertyId(propertyId);
      }

      if (images.length) {
        const uploadedPaths: string[] = [];
        try {
          for (const [index, image] of images.entries()) {
            const path = `${propertyId}/${crypto.randomUUID()}-${safeFileName(image.file.name)}`;
            uploadedPaths.push(path);
            setUploadProgress(`Uploading image ${index + 1} of ${images.length}…`);
            const { error } = await supabase.storage
              .from(PROPERTY_IMAGES_BUCKET)
              .upload(path, image.file, {
                cacheControl: "3600",
                contentType: image.file.type,
                upsert: false,
              });
            if (error) throw new Error(`${image.file.name}: ${error.message}`);
          }

          const imageRows = uploadedPaths.map((storagePath, displayOrder) => ({
            property_id: propertyId,
            storage_path: storagePath,
            display_order: displayOrder,
          }));
          const { error: imageRecordError } = await supabase.from("property_images").insert(imageRows);
          if (imageRecordError) throw new Error(imageRecordError.message);
        } catch (mediaError) {
          const failedCleanupPaths = await cleanupUploads(supabase, uploadedPaths);
          const detail = mediaError instanceof Error ? mediaError.message : "Unknown image processing error.";
          const cleanupMessage = failedCleanupPaths.length
            ? ` Cleanup also failed; check these Storage paths: ${failedCleanupPaths.join(", ")}.`
            : " Uploaded files were removed where possible.";
          setErrorMessage(`Property ${propertyId} was created with Pending status, but its images were not fully saved: ${detail}.${cleanupMessage} You can retry without creating a duplicate property.`);
          setUploadProgress("");
          return;
        }
      }

      setUploadProgress("");
      setSuccessMessage("Hotel created successfully. Returning to your properties…");
      window.setTimeout(() => {
        try {
          window.sessionStorage.setItem("petstay-owner-hotel-created", "1");
        } catch {
          // The success message on this form remains visible if session storage is unavailable.
        }
        router.replace("/owner/hotels");
        router.refresh();
      }, 900);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The hotel could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  const propertyLocked = Boolean(createdPropertyId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-[#eadfd7] bg-white p-5 shadow-[0_8px_24px_rgba(82,58,48,.06)] sm:p-7">
      {propertyLocked && (
        <p className="rounded-xl bg-[#f6eee5] p-4 text-sm leading-6 text-[#755d52]">
          Property <strong>{createdPropertyId}</strong> is saved as Pending. Retry below to finish saving its selected images without creating another property.
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="property-name">Property name <span className="text-[#ad6254]">*</span></Label>
          <Input id="property-name" autoComplete="organization" required disabled={propertyLocked || isSaving} value={propertyName} onChange={(event) => setPropertyName(event.target.value)} placeholder="e.g. Happy Paws Pet Hotel" className="h-11 rounded-xl border-[#e5d9d1] px-3" />
        </div>

        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="property-address">Address <span className="text-[#ad6254]">*</span></Label>
          <Input id="property-address" autoComplete="street-address" required disabled={propertyLocked || isSaving} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street address and area" className="h-11 rounded-xl border-[#e5d9d1] px-3" />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="property-province">Province <span className="text-[#ad6254]">*</span></Label>
          <select id="property-province" required disabled={propertyLocked || isSaving} value={province} onChange={(event) => setProvince(event.target.value)} className="h-11 rounded-xl border border-[#e5d9d1] bg-white px-3 text-sm text-[#63463f] outline-none focus-visible:ring-2 focus-visible:ring-[#c8877f] disabled:opacity-60">
            <option value="">Select a province</option>
            {thaiProvinces.map((item) => <option key={item.english} value={item.english}>{item.thai}</option>)}
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="property-district">District <span className="font-normal text-[#9a8981]">(optional)</span></Label>
          <Input id="property-district" disabled={propertyLocked || isSaving} value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="District" className="h-11 rounded-xl border-[#e5d9d1] px-3" />
        </div>

        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="property-description">Description <span className="font-normal text-[#9a8981]">(optional)</span></Label>
          <textarea id="property-description" disabled={propertyLocked || isSaving} value={description} onChange={(event) => setDescription(event.target.value)} rows={4} placeholder="Tell pet owners about your hotel" className="w-full resize-y rounded-xl border border-[#e5d9d1] bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-[#aaa09a] focus-visible:ring-2 focus-visible:ring-[#c8877f] disabled:opacity-60" />
        </div>

      </div>

      <section className="border-t border-[#eee7e1] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Map location <span className="font-normal text-[#9a8981]">(optional)</span></h2>
            <p className="mt-1 text-sm text-[#88766e]">Helps nearby searches sort your hotel by distance.</p>
          </div>
          <Button type="button" variant="outline" disabled={propertyLocked || isSaving} onClick={() => { setMapDraft(coordinates); setLocationError(""); setMapOpen(true); }} className="h-10 rounded-lg border-[#d8c5b9] text-[#76584e]">
            <MapPin size={16} /> {coordinates ? "Change map location" : "Choose on map"}
          </Button>
        </div>
        {coordinates && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#76645b]">
            <span>Selected location: {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}</span>
            {!propertyLocked && <button type="button" disabled={isSaving} onClick={() => setCoordinates(null)} className="text-[#a45e51] underline underline-offset-2">Remove location</button>}
          </div>
        )}
        {locationError && <p role="alert" className="mt-3 text-sm text-red-700">{locationError}</p>}
      </section>

      {mapOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30221f]/60 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMapOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="hotel-map-title" className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl" onKeyDown={(event) => { if (event.key === "Escape") setMapOpen(false); }}>
            <div className="flex items-start justify-between gap-4 px-4 py-4 sm:px-6">
              <div>
                <h2 id="hotel-map-title" className="text-lg font-semibold">Choose hotel location</h2>
                <p className="mt-1 text-sm text-[#88766e]">Select a point inside Thailand on the map.</p>
              </div>
              <button type="button" onClick={() => setMapOpen(false)} className="rounded-lg px-3 py-1.5 text-sm text-[#76584e] hover:bg-[#f8f6f0]">Close</button>
            </div>
            <div className="px-3 sm:px-5">
              <PetStayMapPicker
                initialCoordinates={mapDraft}
                onPick={(value) => { setMapDraft(value); setLocationError(""); }}
                onInvalidPick={() => setLocationError("Choose a location inside Thailand.")}
              />
            </div>
            {locationError && <p role="alert" className="px-5 pt-3 text-sm text-red-700">{locationError}</p>}
            <div className="flex justify-end gap-2 px-4 py-4 sm:px-6">
              <Button type="button" variant="ghost" onClick={() => setMapOpen(false)} className="text-[#76584e]">Cancel</Button>
              <Button type="button" disabled={!mapDraft} onClick={() => { if (!mapDraft) return; setCoordinates(mapDraft); setMapOpen(false); }} className="rounded-lg bg-[#c8877f] text-white hover:bg-[#b8746c]">Use this location</Button>
            </div>
          </section>
        </div>
      )}

      <section className="border-t border-[#eee7e1] pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-semibold">Property images <span className="font-normal text-[#9a8981]">(optional)</span></h2>
            <p className="mt-1 text-sm text-[#88766e]">JPEG, PNG, or WebP. Maximum 5 MB per image.</p>
          </div>
          <label htmlFor="property-images" className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#d8c5b9] px-3 py-2 text-sm font-medium text-[#76584e] transition hover:bg-[#fbf7f3] ${isSaving ? "pointer-events-none opacity-60" : ""}`}>
            <ImagePlus size={17} aria-hidden="true" /> Select images
          </label>
          <input ref={inputRef} id="property-images" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={isSaving} onChange={(event) => selectImages(event.currentTarget.files)} className="sr-only" />
        </div>

        {images.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image) => (
              <li key={image.id} className="overflow-hidden rounded-xl border border-[#e8ded7] bg-[#faf7f4]">
                {/* Local object URLs are intentionally rendered without Next's remote image optimizer. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.previewUrl} alt={`Preview of ${image.file.name}`} className="aspect-[4/3] w-full object-cover" />
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="min-w-0 truncate text-xs text-[#76645b]">{image.file.name}</span>
                  <button type="button" onClick={() => removeImage(image.id)} disabled={isSaving} aria-label={`Remove ${image.file.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#a45e51] hover:bg-[#f3e4df] disabled:opacity-50">
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {uploadProgress && <p role="status" className="inline-flex items-center gap-2 text-sm text-[#76584e]"><LoaderCircle size={16} className="animate-spin" aria-hidden="true" />{uploadProgress}</p>}
      {errorMessage && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-800">{errorMessage}</p>}
      {successMessage && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{successMessage}</p>}

      <div className="flex flex-col-reverse gap-3 border-t border-[#eee7e1] pt-5 sm:flex-row sm:justify-between">
        <Button type="button" variant="outline" disabled={isSaving} onClick={() => router.push("/owner/hotels")} className="h-11 rounded-xl border-[#d8c5b9] px-5 text-[#76584e]">Cancel</Button>
        <Button type="submit" disabled={isSaving || Boolean(successMessage)} className="h-11 rounded-xl bg-[#789579] px-6 text-white hover:bg-[#68886a]">
          {isSaving ? <><LoaderCircle size={17} className="animate-spin" />Saving…</> : propertyLocked ? "Retry image save" : "Create Hotel"}
        </Button>
      </div>
    </form>
  );
}
