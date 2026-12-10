import React from 'react';
import { Flame, ArrowRight, X, Sparkles } from 'lucide-react';
import { getItemDef } from '../game/gameData';
import {
  FURNACE_FUEL_SECONDS,
  FURNACE_SMELT_RECIPES,
  FurnaceState,
  isFurnaceFuel,
  isSmeltableItem,
} from '../game/minecraftProgression';
import { ItemIcon, StructureIcon } from './GameArtIcons';

interface FurnaceModalProps {
  furnaceId: string;
  furnace: FurnaceState;
  backpack: Record<string, number>;
  onClose: () => void;
  onInsertInput: (furnaceId: string, itemId: string, amount: number) => void;
  onInsertFuel: (furnaceId: string, itemId: string, amount: number) => void;
  onRemoveSlot: (furnaceId: string, slot: 'input' | 'fuel' | 'output') => void;
}

const MC_PANEL =
  'border-2 border-[#6e665b] bg-[#2a2520] shadow-[0_24px_65px_rgba(0,0,0,0.84),inset_2px_2px_0_rgba(255,248,232,0.14),inset_-2px_-2px_0_rgba(10,8,6,0.75)]';

const MC_SLOT =
  'border border-[#15120f] bg-[#1e1b17] shadow-[inset_2px_2px_0_rgba(9,8,6,0.9),inset_-2px_-2px_0_rgba(136,126,112,0.34)]';

export const FurnaceModal: React.FC<FurnaceModalProps> = ({
  furnaceId,
  furnace,
  backpack,
  onClose,
  onInsertInput,
  onInsertFuel,
  onRemoveSlot,
}) => {
  const burnRatio =
    furnace.maxBurnTime > 0 ? Math.max(0, Math.min(1, furnace.burnTime / furnace.maxBurnTime)) : 0;
  const cookRatio =
    furnace.cookDuration > 0
      ? Math.max(0, Math.min(1, furnace.cookTime / furnace.cookDuration))
      : 0;

  const activeRecipe = furnace.input ? FURNACE_SMELT_RECIPES[furnace.input.itemId] ?? null : null;

  const smeltableInBag = Object.entries(backpack)
    .filter(([id, qty]) => qty > 0 && isSmeltableItem(id))
    .sort((a, b) => b[1] - a[1]);

  const fuelInBag = Object.entries(backpack)
    .filter(([id, qty]) => qty > 0 && isFurnaceFuel(id))
    .sort((a, b) => (FURNACE_FUEL_SECONDS[b[0]] ?? 0) - (FURNACE_FUEL_SECONDS[a[0]] ?? 0));

  const handleBagClick = (itemId: string, qty: number, target: 'input' | 'fuel', shiftKey: boolean) => {
    const amount = shiftKey ? Math.min(qty, 16) : 1;
    if (target === 'input') {
      onInsertInput(furnaceId, itemId, amount);
    } else {
      onInsertFuel(furnaceId, itemId, amount);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Horno de Piedra"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-3 sm:p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`w-full max-w-[540px] text-[#f3ead5] ${MC_PANEL}`}>
        {/* Top bar */}
        <div className="flex items-center justify-between border-b-2 border-[#463f37] bg-[#211d19] px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <StructureIcon kind="horno" size={28} />
            <div>
              <h2 className="font-serif text-base font-bold tracking-wide text-[#fbf1d6]">
                Horno de Piedra
              </h2>
              <p className="text-[11px] text-[#bfb297]">
                Coloca un material arriba y combustible abajo para fundir en tiempo real.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Horno"
            className="flex h-8 w-8 items-center justify-center border-2 border-[#5c5449] bg-[#363029] text-[#efe4cb] hover:border-[#dfd3b8] hover:bg-[#433b32] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Classic Minecraft 3-Slot Smelting Diagram */}
        <div className="flex flex-col items-center gap-3 border-b-2 border-[#463f37] bg-[#25211c] px-5 py-5">
          <div className="flex items-center justify-center gap-6">
            {/* Left column: Input + Flame + Fuel */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#cfc2a6]">
                  Material
                </span>
                <button
                  type="button"
                  onClick={() => furnace.input && onRemoveSlot(furnaceId, 'input')}
                  aria-label={
                    furnace.input
                      ? `Sacar ${getItemDef(furnace.input.itemId)?.name ?? furnace.input.itemId} de Entrada`
                      : 'Ranura de material vacía'
                  }
                  title={
                    furnace.input
                      ? `${getItemDef(furnace.input.itemId)?.name ?? furnace.input.itemId} (Clic para retirar)`
                      : 'Haz clic en un material fundible abajo'
                  }
                  className={`relative flex h-14 w-14 items-center justify-center ${MC_SLOT} ${
                    furnace.input ? 'hover:border-[#ffe082] cursor-pointer' : 'opacity-85'
                  }`}
                >
                  {furnace.input ? (
                    <>
                      <ItemIcon itemId={furnace.input.itemId} size={34} />
                      <span className="absolute right-1 bottom-0.5 font-mono-num text-[11px] font-bold text-[#fff5dc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                        {furnace.input.count}
                      </span>
                    </>
                  ) : (
                    <span className="text-[10px] text-[#786e60]">Mineral</span>
                  )}
                </button>
              </div>

              {/* Animated Flame Meter */}
              <div
                className="relative flex h-8 w-8 items-center justify-center"
                title={
                  burnRatio > 0
                    ? `Fuego activo (${Math.ceil(furnace.burnTime)}s)`
                    : 'Sin fuego — agrega carbón o madera'
                }
              >
                <Flame className="h-6 w-6 text-[#473d34]" />
                {burnRatio > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-1 flex items-end justify-center overflow-hidden"
                    style={{ height: `${Math.max(18, Math.round(burnRatio * 24))}px` }}
                  >
                    <Flame className="h-6 w-6 shrink-0 fill-[#ff8c2b] text-[#ffd166]" />
                  </div>
                )}
              </div>

              {/* Fuel Slot */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => furnace.fuel && onRemoveSlot(furnaceId, 'fuel')}
                  aria-label={
                    furnace.fuel
                      ? `Sacar ${getItemDef(furnace.fuel.itemId)?.name ?? furnace.fuel.itemId} de Combustible`
                      : 'Ranura de combustible vacía'
                  }
                  title={
                    furnace.fuel
                      ? `${getItemDef(furnace.fuel.itemId)?.name ?? furnace.fuel.itemId} (Clic para retirar)`
                      : 'Haz clic en carbón o madera abajo'
                  }
                  className={`relative flex h-14 w-14 items-center justify-center ${MC_SLOT} ${
                    furnace.fuel ? 'hover:border-[#ffe082] cursor-pointer' : 'opacity-85'
                  }`}
                >
                  {furnace.fuel ? (
                    <>
                      <ItemIcon itemId={furnace.fuel.itemId} size={34} />
                      <span className="absolute right-1 bottom-0.5 font-mono-num text-[11px] font-bold text-[#fff5dc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                        {furnace.fuel.count}
                      </span>
                    </>
                  ) : (
                    <span className="text-[10px] text-[#786e60]">Fuego</span>
                  )}
                </button>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#cfc2a6]">
                  Combustible
                </span>
              </div>
            </div>

            {/* Center Progress Arrow */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative h-5 w-20 overflow-hidden border border-[#14110e] bg-[#1a1714]">
                <div
                  className="h-full bg-gradient-to-r from-[#ff9f43] to-[#ffd166] transition-[width] duration-150"
                  style={{ width: `${Math.round(cookRatio * 100)}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <ArrowRight className="h-3.5 w-3.5 text-[#f7ecd0] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]" />
                </div>
              </div>
              <span className="text-[10px] font-semibold text-[#cbbd9f]">
                {activeRecipe
                  ? burnRatio > 0
                    ? `Fundiendo… ${Math.round(cookRatio * 100)}%`
                    : 'Falta combustible'
                  : 'Listo'}
              </span>
            </div>

            {/* Right Output Slot */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#ffe082]">
                Resultado
              </span>
              <button
                type="button"
                onClick={() => furnace.output && onRemoveSlot(furnaceId, 'output')}
                aria-label={
                  furnace.output
                    ? `Recoger ${furnace.output.count} ${getItemDef(furnace.output.itemId)?.name ?? furnace.output.itemId}`
                    : 'Ranura de resultado vacía'
                }
                className={`relative flex h-16 w-16 items-center justify-center border-2 ${
                  furnace.output
                    ? 'border-[#ffe082] bg-[#362b19] shadow-[0_0_16px_rgba(255,209,102,0.28)] hover:bg-[#47381f] cursor-pointer'
                    : 'border-[#15120f] bg-[#1e1b17] shadow-[inset_2px_2px_0_rgba(9,8,6,0.9)]'
                }`}
              >
                {furnace.output ? (
                  <>
                    <ItemIcon itemId={furnace.output.itemId} size={38} />
                    <span className="absolute right-1 bottom-0.5 font-mono-num text-xs font-bold text-[#fff8e2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {furnace.output.count}
                    </span>
                  </>
                ) : (
                  <Sparkles className="h-5 w-5 text-[#544b3f]" />
                )}
              </button>
              <span className="text-[10px] text-[#bfb297]">
                {furnace.output ? 'Clic para recoger' : 'Vacío'}
              </span>
            </div>
          </div>

          {activeRecipe && (
            <div className="rounded border border-[#564c3e] bg-[#1d1915] px-2.5 py-1 text-[11px] font-semibold text-[#e6d7b6]">
              {activeRecipe.label}
            </div>
          )}
        </div>

        {/* Quick-load from Backpack (2 clean columns: Smeltable + Fuel) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#dfd1b2]">
                Para Fundir / Cocinar
              </span>
              <span className="text-[10px] text-[#a99c84]">Clic +1 · Shift +16</span>
            </div>
            {smeltableInBag.length === 0 ? (
              <p className="border border-[#3d362e] bg-[#1f1b17] p-2.5 text-[11px] text-[#9b8f7a]">
                No tienes minerales, arcilla ni harina en tu mochila.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-1.5">
                {smeltableInBag.map(([id, qty]) => {
                  const def = getItemDef(id);
                  const recipe = FURNACE_SMELT_RECIPES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={(e) => handleBagClick(id, qty, 'input', e.shiftKey)}
                      title={`${def?.name ?? id} → ${getItemDef(recipe.outputId)?.name ?? recipe.outputId}`}
                      aria-label={`Meter ${def?.name ?? id} al horno`}
                      className={`relative flex h-12 flex-col items-center justify-center ${MC_SLOT} hover:border-[#ffd166] hover:bg-[#2c261f] cursor-pointer`}
                    >
                      <ItemIcon itemId={id} size={26} />
                      <span className="absolute right-1 bottom-0.5 font-mono-num text-[10px] font-bold text-[#f7ecd0]">
                        {qty}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ffb86c]">
                Combustible
              </span>
              <span className="text-[10px] text-[#a99c84]">Clic +1 · Shift +16</span>
            </div>
            {fuelInBag.length === 0 ? (
              <p className="border border-[#3d362e] bg-[#1f1b17] p-2.5 text-[11px] text-[#9b8f7a]">
                Necesitas Carbón, Madera, Tablones o Palos como fuego.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-1.5">
                {fuelInBag.map(([id, qty]) => {
                  const def = getItemDef(id);
                  const secs = FURNACE_FUEL_SECONDS[id] ?? 0;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={(e) => handleBagClick(id, qty, 'fuel', e.shiftKey)}
                      title={`${def?.name ?? id} (${secs}s de fuego)`}
                      aria-label={`Usar ${def?.name ?? id} como combustible`}
                      className={`relative flex h-12 flex-col items-center justify-center ${MC_SLOT} hover:border-[#ff9f43] hover:bg-[#2f241c] cursor-pointer`}
                    >
                      <ItemIcon itemId={id} size={26} />
                      <span className="absolute right-1 bottom-0.5 font-mono-num text-[10px] font-bold text-[#f7ecd0]">
                        {qty}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
