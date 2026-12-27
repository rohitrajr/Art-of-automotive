import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCw, Upload, X } from 'lucide-react';
import {
  createCarDoc,
  formatUserFriendlyFirestoreError,
  updateCarDoc,
} from '../../firebase';
import { readFileAsDataUrl, rotateAndCompressImage } from '../../utils/imageCompress';
import type { CarRecord, ScenePreset } from '../../types/fleet';

interface CarFormModalProps {
  open: boolean;
  editingCar: CarRecord | null;
  nextSortOrder: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export const CarFormModal: React.FC<CarFormModalProps> = ({
  open,
  editingCar,
  nextSortOrder,
  onClose,
  onSaved,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [details, setDetails] = useState('');
  const [ridePrice, setRidePrice] = useState('');
  const [rentPrice, setRentPrice] = useState('');
  const [available, setAvailable] = useState(true);
  const [scenePreset, setScenePreset] = useState<ScenePreset>('standard');

  const [rawImageSource, setRawImageSource] = useState('');
  const [rotationDeg, setRotationDeg] = useState(0);
  const [compressedDataUrl, setCompressedDataUrl] = useState('');
  const [compressedBytes, setCompressedBytes] = useState<number | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setRotationDeg(0);
    setCompressedBytes(null);
    if (editingCar) {
      setName(editingCar.name);
      setDetails(editingCar.details);
      setRidePrice(editingCar.ridePrice !== null && editingCar.ridePrice > 0 ? String(editingCar.ridePrice) : '');
      setRentPrice(editingCar.rentPrice !== null && editingCar.rentPrice > 0 ? String(editingCar.rentPrice) : '');
      setAvailable(Boolean(editingCar.available));
      setScenePreset(editingCar.scenePreset || 'standard');
      setRawImageSource(editingCar.image);
      setCompressedDataUrl(editingCar.image);
    } else {
      setName('');
      setDetails('');
      setRidePrice('');
      setRentPrice('');
      setAvailable(true);
      setScenePreset('standard');
      setRawImageSource('');
      setCompressedDataUrl('');
    }
  }, [open, editingCar]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const processImage = async (src: string, nextRot: number) => {
    setPhotoBusy(true);
    setError(null);
    try {
      const result = await rotateAndCompressImage(src, nextRot);
      setCompressedDataUrl(result.dataUrl);
      setCompressedBytes(result.byteSize);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compress image.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    setPhotoBusy(true);
    setError(null);
    try {
      const raw = await readFileAsDataUrl(file);
      setRawImageSource(raw);
      setRotationDeg(0);
      await processImage(raw, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected file.');
      setPhotoBusy(false);
    }
  };

  const handleRotate = async () => {
    if (!rawImageSource) return;
    const nextRot = (rotationDeg + 90) % 360;
    setRotationDeg(nextRot);
    await processImage(rawImageSource, nextRot);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedDetails = details.trim();
    const parsedRide = Number(ridePrice);
    const parsedRent = Number(rentPrice);

    if (trimmedName.length < 2) {
      setError('Car name is required (at least 2 characters).');
      return;
    }
    if (!compressedDataUrl) {
      setError('Please upload a photo for the car.');
      return;
    }
    if (trimmedDetails.length < 10) {
      setError('Please provide car details (at least 10 characters).');
      return;
    }
    if (!ridePrice.trim() || !Number.isFinite(parsedRide) || parsedRide <= 0) {
      setError('Ride price is required and must be a positive number.');
      return;
    }
    if (!rentPrice.trim() || !Number.isFinite(parsedRent) || parsedRent <= 0) {
      setError('Rent price per day is required and must be a positive number.');
      return;
    }
    if (compressedBytes !== null && compressedBytes >= 500 * 1024) {
      setError('Photo must be compressed under 500 KB before saving.');
      return;
    }

    setSaving(true);
    try {
      if (editingCar) {
        await updateCarDoc(editingCar.id, {
          name: trimmedName,
          details: trimmedDetails,
          image: compressedDataUrl,
          ridePrice: parsedRide,
          rentPrice: parsedRent,
          available,
          scenePreset,
        });
        onSaved(`Updated "${trimmedName}" successfully.`);
      } else {
        await createCarDoc({
          name: trimmedName,
          details: trimmedDetails,
          image: compressedDataUrl,
          ridePrice: parsedRide,
          rentPrice: parsedRent,
          available,
          hidden: false,
          scenePreset,
          sortOrder: nextSortOrder,
        });
        onSaved(`Added "${trimmedName}" to the live fleet.`);
      }
      onClose();
    } catch (err) {
      setError(formatUserFriendlyFirestoreError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-form-title"
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#111111]/45 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-[#111111]/12 text-[#111111] shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#111111]/10">
          <div>
            <p className="text-xs font-semibold text-[#F45116]">
              {editingCar ? 'Edit Fleet Car' : 'Add New Car'}
            </p>
            <h2 id="car-form-title" className="font-display text-2xl font-bold tracking-tight text-[#111111]">
              {editingCar ? editingCar.name : 'Create Fleet Listing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close car form"
            className="w-10 h-10 rounded-full border border-[#111111]/15 flex items-center justify-center hover:border-[#F45116] hover:text-[#F45116] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-5" noValidate>
          {/* Photo Upload + Preview + Rotate + <500KB Readout */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#3F3B36]">
                Car Photo * (auto-compressed under 500 KB)
              </span>
              {compressedBytes !== null && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {(compressedBytes / 1024).toFixed(0)} KB / 500 KB
                </span>
              )}
            </div>

            <div className="rounded-xl border border-[#111111]/12 bg-[#FAF8F4] p-4 flex flex-col sm:flex-row gap-4 items-center">
              <div className="w-full sm:w-56 h-36 rounded-lg bg-[#EDE8DF] border border-[#111111]/10 flex items-center justify-center overflow-hidden shrink-0">
                {compressedDataUrl ? (
                  <img
                    src={compressedDataUrl}
                    alt="Car preview"
                    className="max-w-full max-h-full w-auto h-auto object-contain"
                  />
                ) : (
                  <p className="text-xs text-[#5C5852] px-3 text-center">No photo selected</p>
                )}
              </div>

              <div className="flex flex-col gap-2.5 w-full">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#111111]/15 hover:border-[#F45116] text-xs font-semibold text-[#111111] cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4 text-[#F45116]" aria-hidden="true" />
                  <span>{photoBusy ? 'Compressing...' : 'Upload from Phone or Computer'}</span>
                </button>

                <button
                  type="button"
                  disabled={!rawImageSource || photoBusy}
                  onClick={handleRotate}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#111111]/15 hover:border-[#F45116] text-xs font-semibold text-[#111111] bg-white cursor-pointer disabled:opacity-40"
                >
                  <RotateCw className="w-4 h-4" aria-hidden="true" />
                  <span>Rotate 90° ({rotationDeg}°)</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-[#3F3B36]">Car Name *</span>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Nissan GT-R R35 Track Edition"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#3F3B36]">Ride Price (USD) *</span>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={ridePrice}
                onChange={(e) => setRidePrice(e.target.value)}
                placeholder="Enter positive amount"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none tabular-nums"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#3F3B36]">
                Rent Price per Day (USD) *
              </span>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={rentPrice}
                onChange={(e) => setRentPrice(e.target.value)}
                placeholder="Enter positive amount"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#3F3B36]">Details & Highlights *</span>
            <textarea
              required
              rows={3}
              maxLength={800}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the build, aero kit, cabin, and experience..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none resize-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#3F3B36]">Scroll Scene Style</span>
              <select
                value={scenePreset}
                onChange={(e) => setScenePreset(e.target.value as ScenePreset)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
              >
                <option value="standard">Standard (Zoom + Parallax)</option>
                <option value="graffiti-drift">Urban Drift + Tire Smoke</option>
                <option value="mountain-hairpin">Mountain Hairpin + Speed Lines</option>
                <option value="illustrated-turn">Stylized Illustrated Turn</option>
                <option value="yellow-jump">Launch, Jump & Bounce</option>
              </select>
            </label>

            <label className="flex items-center gap-3 pt-5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="w-5 h-5 accent-[#F45116]"
              />
              <span className="text-sm font-medium text-[#111111]">
                Available for visitor bookings
              </span>
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-[#111111]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 min-h-[44px] rounded-full border border-[#111111]/20 hover:border-[#111111] text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || photoBusy}
              className="px-6 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] disabled:bg-[#111111]/12 disabled:text-[#111111]/40 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : editingCar ? 'Save Changes' : 'Publish Car'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
