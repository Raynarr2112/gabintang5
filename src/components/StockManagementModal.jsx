import React, { useState, useEffect } from 'react';
import { useOrder } from '../context/OrderContext';
import { FLAVORS, TOPPINGS } from '../data/flavors';
import { X, Check, Ban, PackageCheck, AlertTriangle, Save, CheckCircle2 } from 'lucide-react';

export default function StockManagementModal({ isOpen, onClose }) {
  const {
    soldOutFlavors = [],
    soldOutToppings = [],
    toggleFlavorSoldOut,
    toggleToppingSoldOut,
    getFlavorStockInfo,
    restockFlavors,
  } = useOrder();

  // Local input draft for per-flavor numeric stock: { [flavorId]: string }
  // Empty string '' means unlimited (tidak dibatasi angka)
  const [stockInputs, setStockInputs] = useState({});
  const [dirtyFlavors, setDirtyFlavors] = useState({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initialInputs = {};
      FLAVORS.forEach(f => {
        const info = getFlavorStockInfo ? getFlavorStockInfo(f.id) : null;
        initialInputs[f.id] = info && info.isLimited ? String(info.remaining) : '';
      });
      setStockInputs(initialInputs);
      setDirtyFlavors({});
      setSavedNotice(false);
    }
    // Only initialize when modal opens so live polling doesn't overwrite what Admin is typing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const totalSoldOut = soldOutFlavors.length + soldOutToppings.length;
  const dirtyCount = Object.keys(dirtyFlavors).length;

  const handleStockInputChange = (flavorId, rawVal) => {
    const cleaned = String(rawVal || '').replace(/[^\d]/g, '');
    setStockInputs(prev => ({ ...prev, [flavorId]: cleaned }));
    setDirtyFlavors(prev => ({ ...prev, [flavorId]: true }));
    if (savedNotice) setSavedNotice(false);
  };

  const handleApplyRestock = (onlyFlavorId = null) => {
    const targetIds = onlyFlavorId ? [onlyFlavorId] : Object.keys(dirtyFlavors);
    if (targetIds.length === 0) return;

    const updates = {};
    targetIds.forEach(id => {
      const raw = stockInputs[id];
      updates[id] = raw === '' || raw === undefined ? null : Number(raw);
    });

    restockFlavors(updates);

    if (onlyFlavorId) {
      setDirtyFlavors(prev => {
        const copy = { ...prev };
        delete copy[onlyFlavorId];
        return copy;
      });
    } else {
      setDirtyFlavors({});
    }

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSaveAndClose = () => {
    if (dirtyCount > 0) {
      handleApplyRestock();
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl p-5 shadow-2xl border-2 border-cream-200 max-h-[90vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-cream-200 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-amber-100 text-amber-800">
                <PackageCheck className="w-4 h-4" />
              </span>
              <h2 className="font-fredoka text-lg sm:text-xl font-bold text-icechoco-900">
                Kelola Stok &amp; Restok Menu 📦
              </h2>
            </div>
            <p className="text-xs text-icechoco-600 font-medium mt-0.5">
              Angka stok hanya tampil di Admin. Jika sisa stok <span className="text-rose-600 font-bold">0</span> atau ditandai <span className="text-rose-600 font-bold">Habis</span>, menu otomatis terkunci di pembeli.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl text-icechoco-500 hover:text-icechoco-900 hover:bg-cream-100 transition-all shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 no-scrollbar">
          {/* Section 1: Flavors with Numeric Stock & Restock */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-fredoka font-bold text-sm text-icechoco-900 flex items-center gap-1.5">
                <span>🍦</span>
                <span>Stok Varian Rasa Es Krim</span>
              </h3>
              <span className="text-[11px] text-icechoco-600 font-semibold">
                {FLAVORS.length - soldOutFlavors.length} / {FLAVORS.length} Tersedia
              </span>
            </div>

            <p className="text-[11px] text-stone-500 bg-[#FAF6F0] border border-stone-200 rounded-xl px-3 py-2">
              Isi jumlah porsi untuk membatasi stok &amp; restok per varian (otomatis berkurang tiap ada pesanan masuk). Kosongkan jika stok tidak dibatasi.
            </p>

            <div className="space-y-2.5">
              {FLAVORS.map(flavor => {
                const isSoldOut = soldOutFlavors.includes(flavor.id);
                const stockInfo = getFlavorStockInfo
                  ? getFlavorStockInfo(flavor.id)
                  : { isLimited: false, limit: null, used: 0, remaining: null };
                const isDirty = Boolean(dirtyFlavors[flavor.id]);

                return (
                  <div
                    key={flavor.id}
                    className={`p-3 rounded-2xl border-2 space-y-2.5 transition-all ${
                      isSoldOut
                        ? 'bg-rose-50/60 border-rose-300'
                        : 'bg-white border-cream-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl shrink-0">{flavor.emoji}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-fredoka font-bold text-xs sm:text-sm text-icechoco-900">
                              {flavor.name}
                            </h4>
                            {isSoldOut && (
                              <span className="px-2 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                Habis
                              </span>
                            )}
                            {stockInfo.isLimited ? (
                              <span
                                className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ${
                                  stockInfo.remaining <= 0
                                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                                    : stockInfo.remaining <= 5
                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                Sisa {stockInfo.remaining} / {stockInfo.limit} porsi
                              </span>
                            ) : (
                              <span className="px-2 py-0.2 rounded-full bg-stone-100 text-stone-600 text-[10px] font-semibold border border-stone-200">
                                Tanpa Batas
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-icechoco-500 truncate">
                            {stockInfo.isLimited && stockInfo.used > 0
                              ? `Terpesan ${stockInfo.used} porsi sejak restok terakhir`
                              : flavor.tagline}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleFlavorSoldOut(flavor.id)}
                        className={`px-3 py-1.5 rounded-xl font-fredoka font-bold text-xs transition-all active:scale-95 flex items-center gap-1 shadow-xs shrink-0 ${
                          isSoldOut
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {isSoldOut ? (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>Habis</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Tersedia</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Numeric Stock & Restock Row */}
                    <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold text-stone-600">
                        Stok / Restok Porsi:
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={stockInputs[flavor.id] ?? ''}
                          onChange={e => handleStockInputChange(flavor.id, e.target.value)}
                          placeholder="∞ (Tanpa batas)"
                          className="w-32 px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs font-bold text-[#2C1810] text-center focus:outline-none focus:border-[#2C1810] placeholder:font-normal placeholder:text-stone-400"
                        />
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => handleApplyRestock(flavor.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#2C1810] hover:bg-[#3F2419] text-white font-fredoka font-semibold text-[11px] transition-all active:scale-95 shrink-0"
                          >
                            Update
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Toppings (UNCHANGED — Simple Tersedia / Habis Toggle) */}
          <div className="space-y-3.5 pt-2 border-t border-cream-200">
            <div className="flex items-center justify-between">
              <h3 className="font-fredoka font-bold text-sm text-icechoco-900 flex items-center gap-1.5">
                <span>🍪</span>
                <span>Varian Topping (Tabur, Buah &amp; Selai)</span>
              </h3>
              <span className="text-[11px] text-icechoco-600 font-semibold">
                {TOPPINGS.length - soldOutToppings.length} / {TOPPINGS.length} Tersedia
              </span>
            </div>

            {[
              { key: 'tabur', label: 'Topping Tabur' },
              { key: 'buah', label: 'Topping Buah' },
              { key: 'selai', label: 'Topping Selai' },
            ].map(group => (
              <div key={group.key} className="space-y-2">
                <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-lg border border-rose-200 inline-block">
                  {group.label}
                </span>
                {TOPPINGS.filter(t => t.category === group.key).map(topping => {
                  const isSoldOut = soldOutToppings.includes(topping.id);

                  return (
                    <div
                      key={topping.id}
                      className={`p-3 rounded-2xl border-2 flex items-center justify-between transition-all ${
                        isSoldOut
                          ? 'bg-rose-50/60 border-rose-300'
                          : 'bg-white border-cream-200 hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">{topping.icon}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-fredoka font-bold text-xs sm:text-sm text-icechoco-900">
                              {topping.name}
                            </h4>
                            {isSoldOut && (
                              <span className="px-2 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                Habis
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleToppingSoldOut(topping.id)}
                        className={`px-3 py-1.5 rounded-xl font-fredoka font-bold text-xs transition-all active:scale-95 flex items-center gap-1 shadow-xs ${
                          isSoldOut
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {isSoldOut ? (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>Habis</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Tersedia</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-cream-200 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs text-icechoco-600 font-medium">
            {savedNotice ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Stok berhasil diperbarui!
              </span>
            ) : totalSoldOut > 0 ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {totalSoldOut} menu habis
              </span>
            ) : (
              'Semua menu tersedia'
            )}
          </span>

          <button
            type="button"
            onClick={handleSaveAndClose}
            className="px-5 py-2.5 rounded-2xl bg-icechoco-900 hover:bg-icechoco-800 text-cream-100 font-fredoka font-bold text-xs shadow-md transition-all active:scale-95 flex items-center gap-1.5"
          >
            {dirtyCount > 0 && <Save className="w-3.5 h-3.5" />}
            <span>{dirtyCount > 0 ? 'Simpan Stok & Selesai' : 'Selesai'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
