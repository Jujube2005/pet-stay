"use client";

import { useMemo, useState } from "react";
import { Check, LocateFixed, MapPin, X } from "lucide-react";
import { thaiProvinces, type ThaiProvince } from "@/lib/thai-provinces";
import { PetStayMapPicker, type Coordinates } from "@/components/petstay-map-picker";

export type LocationSelection = {
  label: string;
  mode: "province" | "nearby" | "pin";
  province: ThaiProvince | null;
  coordinates: Coordinates | null;
};

type PetStayLocationSearchProps = {
  value: LocationSelection;
  onChange: (selection: LocationSelection) => void;
};

export function PetStayLocationSearch({ value, onChange }: PetStayLocationSearchProps) {
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapDraft, setMapDraft] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  const suggestions = useMemo(() => {
    const query = value.label.trim().toLocaleLowerCase();
    const matching = query
      ? thaiProvinces.filter((province) => `${province.thai} ${province.english}`.toLocaleLowerCase().includes(query))
      : thaiProvinces;
    return matching.slice(0, 8);
  }, [value.label]);

  const useCurrentLocation = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const coordinates = { lat: coords.latitude, lng: coords.longitude };
        onChange({ label: "ตำแหน่งปัจจุบัน", mode: "nearby", province: null, coordinates });
        setLocating(false);
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "กรุณาอนุญาตให้ใช้ตำแหน่ง เพื่อค้นหาโรงแรมใกล้คุณ"
          : error.code === error.POSITION_UNAVAILABLE
            ? "ไม่พบตำแหน่งอุปกรณ์ ลองเลือกจังหวัดหรือปักหมุดบนแผนที่"
            : "ระบุตำแหน่งไม่สำเร็จ ลองอีกครั้งหรือเลือกจังหวัดแทน";
        setLocationError(message);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const openMap = () => {
    setMapDraft(value.coordinates);
    setLocationError("");
    setMapOpen(true);
  };

  const chooseProvince = (province: ThaiProvince) => {
    onChange({ label: province.thai, mode: "province", province, coordinates: null });
    setSuggestionsOpen(false);
    setLocationError("");
  };

  return (
    <>
      <div className="search-field relative" onKeyDown={(event) => { if (event.key === "Escape") setSuggestionsOpen(false); }}>
        <label htmlFor="petstay-location" className="field-label"><MapPin size={15} /> Location · จังหวัดในประเทศไทย</label>
        <div className="relative">
          <input
            id="petstay-location"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestionsOpen && suggestions.length > 0}
            aria-controls="petstay-province-options"
            aria-label="Search Thai provinces"
            autoComplete="off"
            value={value.label}
            placeholder="ค้นหาจังหวัด · Search a province"
            onFocus={() => setSuggestionsOpen(true)}
            onChange={(event) => {
              onChange({ label: event.target.value, mode: "province", province: null, coordinates: null });
              setSuggestionsOpen(true);
              setLocationError("");
            }}
            onKeyDown={(event) => { if (event.key === "Escape") setSuggestionsOpen(false); }}
          />
          {suggestionsOpen && suggestions.length > 0 && (
            <ul id="petstay-province-options" role="listbox" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-[#e8dfd9] bg-white p-1.5 shadow-[0_14px_35px_rgba(69,48,39,.16)]">
              {suggestions.map((province) => (
                <li key={province.english} role="option" aria-selected={value.province?.english === province.english}>
                  <button type="button" className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-[#F8F1ED] focus-visible:bg-[#F8F1ED] focus-visible:outline-none" onPointerDown={(event) => event.preventDefault()} onClick={() => chooseProvince(province)}>
                    <span><span className="font-medium text-[#63463F]">{province.thai}</span><span className="ml-2 text-[#8b7c75]">{province.english}</span></span>
                    {value.province?.english === province.english && <Check size={16} className="text-[#C8877F]" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={useCurrentLocation} disabled={locating} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e3d6d0] bg-white px-3 text-sm font-medium text-[#79594f] transition hover:border-[#C8877F] hover:bg-[#FCF8F5] disabled:cursor-wait disabled:opacity-60">
          <LocateFixed size={16} /> {locating ? "กำลังค้นหาตำแหน่ง…" : "ใช้ตำแหน่งปัจจุบัน · Near me"}
        </button>
        <button type="button" onClick={openMap} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e3d6d0] bg-white px-3 text-sm font-medium text-[#79594f] transition hover:border-[#C8877F] hover:bg-[#FCF8F5]">
          <MapPin size={16} /> ปักหมุดบนแผนที่ · Choose on map
        </button>
      </div>

      {locationError && <p role="alert" className="text-sm text-red-700">{locationError}</p>}
      {value.coordinates && <p className="text-xs text-[#887870]">พิกัดค้นหา: {value.coordinates.lat.toFixed(5)}, {value.coordinates.lng.toFixed(5)}</p>}

      {mapOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30221f]/55 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMapOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="petstay-map-title" className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl" onKeyDown={(event) => { if (event.key === "Escape") setMapOpen(false); }}>
            <header className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
              <div><h2 id="petstay-map-title" className="text-lg font-semibold">ปักหมุดค้นหาโรงแรม</h2><p className="mt-1 text-sm text-[#83756e]">คลิกบนแผนที่เพื่อเลือกตำแหน่ง · Click to drop a pin</p></div>
              <button type="button" aria-label="Close map" onClick={() => setMapOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#725c54] transition hover:bg-[#F8F1ED]"><X size={18} /></button>
            </header>
            <div className="px-3 sm:px-5"><PetStayMapPicker initialCoordinates={mapDraft} onPick={(coordinates) => { setMapDraft(coordinates); setLocationError(""); }} onInvalidPick={() => setLocationError("เลือกตำแหน่งภายในประเทศไทย")}/></div>
            <footer className="flex flex-col-reverse gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p aria-live="polite" className={`text-xs ${locationError ? "text-red-700" : "text-[#887870]"}`}>{locationError || (mapDraft ? `${mapDraft.lat.toFixed(5)}, ${mapDraft.lng.toFixed(5)}` : "เลือกตำแหน่งบนแผนที่ก่อนยืนยัน")}</p>
              <div className="flex gap-2"><button type="button" onClick={() => setMapOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#725c54] transition hover:bg-[#F8F1ED]">ยกเลิก</button><button type="button" disabled={!mapDraft} onClick={() => { if (!mapDraft) return; onChange({ label: "ตำแหน่งที่ปักหมุด", mode: "pin", province: null, coordinates: mapDraft }); setMapOpen(false); }} className="rounded-xl bg-[#C8877F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b8746c] disabled:cursor-not-allowed disabled:opacity-50">ใช้ตำแหน่งนี้</button></div>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
