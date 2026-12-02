import React, { useState, useEffect } from 'react';
import { useOrder } from '../context/OrderContext';
import { FLAVORS, TOPPINGS } from '../data/flavors';
import { formatRupiah } from '../utils/formatters';
import { getDefaultPriceConfig } from '../utils/priceSettings';
import { X, Tag, Save, RotateCcw, CheckCircle2 } from 'lucide-react';

export default function PriceManagementModal({ isOpen, onClose }) {
  const { priceConfig, updatePriceConfig } = useOrder();

  const [flavorPrices, setFlavorPrices] = useState(() => ({ ...(priceConfig?.flavorPrices || {}) }));
  const [toppingPrices, setToppingPrices] = useState(() => ({ ...(priceConfig?.toppingPrices || {}) }));
  const [bulkBasePrice, setBulkBasePrice] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFlavorPrices({ ...(priceConfig?.flavorPrices || getDefaultPriceConfig().flavorPrices) });
      setToppingPrices({ ...(priceConfig?.toppingPrices || getDefaultPriceConfig().toppingPrices) });
      setBulkBasePrice('');
      setSavedSuccess(false);
    }
  }, [isOpen, priceConfig]);

  if (!isOpen) return null;

  const parseNumericInput = (val) => {
    const cleaned = String(val || '').replace(/[^\d]/g, '');
    return cleaned === '' ? '' : Number(cleaned);
  };

  const handleApplyBulkBase = () => {
    const num = Number(bulkBasePrice);
    if (!Number.isFinite(num) || num < 0 || bulkBasePrice === '') return;
    const next = {};
    FLAVORS.forEach(f => {
      next[f.id] = Math.round(num);
    });
    setFlavorPrices(next);
  };

  const handleResetDefault = () => {
    const defaults = getDefaultPriceConfig();
    setFlavorPrices({ ...defaults.flavorPrices });
    setToppingPrices({ ...defaults.toppingPrices });
    setBulkBasePrice('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const defaults = getDefaultPriceConfig();
    const sanitizedFlavors = {};
    FLAVORS.forEach(f => {
      const val = flavorPrices[f.id];
      sanitizedFlavors[f.id] = val === '' || val === undefined ? defaults.flavorPrices[f.id] : Math.max(0, Math.round(Number(val) || 0));
    });

    const sanitizedToppings = {};
    TOPPINGS.forEach(t => {
      const val = toppingPrices[t.id];
      sanitizedToppings[t.id] = val === '' || val === undefined ? defaults.toppingPrices[t.id] : Math.max(0, Math.round(Number(val) || 0));
    });

    updatePriceConfig({
      flavorPrices: sanitizedFlavors,
      toppingPrices: sanitizedToppings,
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 900);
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
              <span className="p-1.5 rounded-xl bg-emerald-100 text-emerald-800">
                <Tag className="w-4 h-4" />
              </span>
              <h2 className="font-fredoka text-lg sm:text-xl font-bold text-icechoco-900">
                Atur Harga Menu &amp; Topping
              </h2>
            </div>
            <p className="text-xs text-icechoco-600 font-medium mt-0.5">
              Perubahan harga otomatis tersinkron ke halaman pembeli.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl text-icechoco-500 hover:text-icechoco-900 hover:bg-cream-100 transition-all shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 no-scrollbar">
            {/* Section 1: Base Flavor Prices */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-fredoka font-bold text-sm text-icechoco-900 flex items-center gap-1.5">
                  <span>🍦</span>
                  <span>Harga Dasar Varian Rasa</span>
                </h3>
                <span className="text-[11px] text-stone-500 font-medium">
                  Per porsi (tanpa topping)
                </span>
              </div>

              {/* Bulk Set All Flavors */}
              <div className="p-3 rounded-2xl bg-[#FAF6F0] border border-stone-200 flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-[#2C1810] block">
                    Ubah Semua Rasa Sekaligus
                  </span>
                  <span className="text-[10px] text-stone-500">
                    Isi nominal lalu klik Terapkan
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-stone-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={bulkBasePrice}
                      onChange={e => setBulkBasePrice(parseNumericInput(e.target.value))}
                      placeholder="10000"
                      className="w-28 pl-8 pr-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs font-bold text-[#2C1810] focus:outline-none focus:border-[#2C1810]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyBulkBase}
                    disabled={bulkBasePrice === ''}
                    className="px-3 py-1.5 rounded-xl bg-[#2C1810] hover:bg-[#3F2419] disabled:opacity-40 text-white font-fredoka font-semibold text-xs transition-all active:scale-95 shrink-0"
                  >
                    Terapkan
                  </button>
                </div>
              </div>

              {/* Individual Flavor Prices */}
              <div className="space-y-2">
                {FLAVORS.map(flavor => (
                  <div
                    key={flavor.id}
                    className="p-3 rounded-2xl border border-stone-200 bg-white flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl shrink-0">{flavor.emoji}</span>
                      <div className="min-w-0">
                        <h4 className="font-fredoka font-bold text-xs sm:text-sm text-[#2C1810] truncate">
                          Gabin {flavor.name}
                        </h4>
                        <span className="text-[10px] text-stone-500">
                          Saat ini: {formatRupiah(Number(flavorPrices[flavor.id] || 0))}
                        </span>
                      </div>
                    </div>

                    <div className="relative shrink-0">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-stone-500">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={flavorPrices[flavor.id] ?? ''}
                        onChange={e =>
                          setFlavorPrices(prev => ({
                            ...prev,
                            [flavor.id]: parseNumericInput(e.target.value),
                          }))
                        }
                        className="w-28 pl-8 pr-2.5 py-1.5 rounded-xl border border-stone-300 bg-[#FAF6F0]/60 focus:bg-white text-xs font-bold text-[#2C1810] text-right focus:outline-none focus:border-[#2C1810]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2: Topping Prices */}
            <div className="space-y-3 pt-2 border-t border-cream-200">
              <div className="flex items-center justify-between">
                <h3 className="font-fredoka font-bold text-sm text-icechoco-900 flex items-center gap-1.5">
                  <span>🍪</span>
                  <span>Harga Topping Tambahan</span>
                </h3>
                <span className="text-[11px] text-stone-500 font-medium">
                  Per topping
                </span>
              </div>

              {[
                { key: 'tabur', label: 'Topping Tabur' },
                { key: 'buah', label: 'Topping Buah' },
                { key: 'selai', label: 'Topping Selai' },
              ].map(group => (
                <div key={group.key} className="space-y-2">
                  <span className="text-[11px] font-bold text-[#C83E4D] bg-rose-50 px-2.5 py-0.5 rounded-lg border border-rose-200 inline-block">
                    {group.label}
                  </span>

                  {TOPPINGS.filter(t => t.category === group.key).map(topping => (
                    <div
                      key={topping.id}
                      className="p-2.5 px-3 rounded-2xl border border-stone-200 bg-white flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg shrink-0">{topping.icon}</span>
                        <div className="min-w-0">
                          <h4 className="font-fredoka font-bold text-xs sm:text-sm text-[#2C1810] truncate">
                            {topping.name}
                          </h4>
                          <span className="text-[10px] text-stone-500">
                            +{formatRupiah(Number(toppingPrices[topping.id] || 0))}
                          </span>
                        </div>
                      </div>

                      <div className="relative shrink-0">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-stone-500">
                          Rp
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={toppingPrices[topping.id] ?? ''}
                          onChange={e =>
                            setToppingPrices(prev => ({
                              ...prev,
                              [topping.id]: parseNumericInput(e.target.value),
                            }))
                          }
                          className="w-28 pl-8 pr-2.5 py-1.5 rounded-xl border border-stone-300 bg-[#FAF6F0]/60 focus:bg-white text-xs font-bold text-[#2C1810] text-right focus:outline-none focus:border-[#2C1810]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-cream-200 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDefault}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:text-[#2C1810] hover:bg-stone-100 flex items-center gap-1.5 transition-all"
              title="Kembalikan semua harga ke standar awal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>

            <button
              type="submit"
              className={`px-5 py-2.5 rounded-2xl font-fredoka font-bold text-xs shadow-md transition-all flex items-center gap-1.5 active:scale-95 ${
                savedSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#2C1810] hover:bg-[#3F2419] text-[#FAF6F0]'
              }`}
            >
              {savedSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Harga Tersimpan!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Simpan Perubahan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
