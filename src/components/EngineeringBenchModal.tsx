import React, { useMemo, useState } from 'react';
import { Blocks, Cog, Compass, Crosshair, Cpu, ShieldAlert, X } from 'lucide-react';
import { getItemDef, RECIPES, RecipeDef } from '../game/gameData';
import { hasItems } from '../game/gameRules';
import { ItemIcon, StructureIcon } from './GameArtIcons';
import { ItemTooltip } from './ItemTooltip';

interface EngineeringBenchModalProps {
  inventory: Record<string, number>;
  onClose: () => void;
  onCraft: (recipeId: string) => void;
  onCraftBulk: (recipeId: string, times: number) => void;
}

type EngCategory = 'todo' | 'maquinas' | 'bloques' | 'mecanica' | 'armas' | 'tanques';

const BLOCK_RECIPE_IDS = new Set([
  'piso_piedra_item',
  'piso_lab_item',
  'muralla_madera_item',
  'muro_piedra_item',
  'porton_item',
  'mesa_crafteo_item',
  'horno_item',
  'cofre_item',
  'yunque_item',
  'mesa_ingenieria_item',
  'antorcha',
  'linterna',
]);

const MECHANICS_RECIPE_IDS = new Set([
  'placa_acero',
  'engranaje_manual',
  'polvora',
  'martillo_constructor',
  'llave_inglesa',
  'ladrillo',
  'vidrio',
  'lingote_bronce',
  'lingote_oro',
]);

const TECH_WEAPON_IDS = new Set(['ballesta', 'mosquete_chispa', 'canon_mano']);

const TANK_PART_IDS = new Set([
  'orugas',
  'chasis_tanque',
  'motor_vapor',
  'torreta_canon',
  'municion_tanque',
]);

const MACHINE_RECIPE_IDS = new Set([
  'cinta_item',
  'tolva_item',
  'cebo_mobs_item',
  'trituradora_item',
  'taladro_item',
  'cosechadora_item',
  'catapulta_item',
]);

const ALL_ENG_IDS = new Set([
  ...MACHINE_RECIPE_IDS,
  ...BLOCK_RECIPE_IDS,
  ...MECHANICS_RECIPE_IDS,
  ...TECH_WEAPON_IDS,
  ...TANK_PART_IDS,
]);

const BLUEPRINT_PANEL =
  'border-2 border-[#4d7591] bg-[#17232e] shadow-[0_24px_65px_rgba(0,0,0,0.86),inset_2px_2px_0_rgba(160,218,255,0.14),inset_-2px_-2px_0_rgba(8,14,20,0.82)]';

export const EngineeringBenchModal: React.FC<EngineeringBenchModalProps> = ({
  inventory,
  onClose,
  onCraft,
  onCraftBulk,
}) => {
  const [category, setCategory] = useState<EngCategory>('todo');
  const [hovered, setHovered] = useState<{ itemId: string; x: number; y: number } | null>(null);

  const recipes = useMemo(() => {
    return RECIPES.filter((r) => {
      if (category === 'maquinas') return MACHINE_RECIPE_IDS.has(r.id);
      if (category === 'bloques') return BLOCK_RECIPE_IDS.has(r.id);
      if (category === 'mecanica') return MECHANICS_RECIPE_IDS.has(r.id);
      if (category === 'armas') return TECH_WEAPON_IDS.has(r.id);
      if (category === 'tanques') return TANK_PART_IDS.has(r.id);
      return ALL_ENG_IDS.has(r.id);
    });
  }, [category]);

  const computeMaxTimes = (cost: Record<string, number>): number => {
    let maxT = Infinity;
    for (const [id, need] of Object.entries(cost)) {
      if (need <= 0) continue;
      maxT = Math.min(maxT, Math.floor((inventory[id] ?? 0) / need));
    }
    return Number.isFinite(maxT) ? maxT : 0;
  };

  const handleHover = (e: React.MouseEvent, itemId: string) => {
    setHovered({ itemId, x: e.clientX, y: e.clientY });
  };

  const renderBlueprintCard = (r: RecipeDef) => {
    const def = getItemDef(r.out);
    const affordable = hasItems(inventory, r.cost);
    const maxTimes = computeMaxTimes(r.cost);
    const owned = inventory[r.out] ?? 0;

    return (
      <div
        key={r.id}
        onMouseEnter={(e) => handleHover(e, r.out)}
        onMouseMove={(e) => handleHover(e, r.out)}
        onMouseLeave={() => setHovered(null)}
        className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 transition-colors ${
          affordable
            ? 'border-[#3d637d] bg-[#1e2f3d] hover:border-[#78c6f2]'
            : 'border-[#273a4a] bg-[#16222c] opacity-85'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center border border-[#101921] bg-[#121c24]">
            <ItemIcon itemId={r.out} size={26} />
            {owned > 0 && (
              <span className="absolute right-0.5 bottom-0 font-mono text-[9px] font-bold text-[#7ce2ff] tabular-nums">
                {owned}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-bold text-[#edf7ff]">
                {def?.name ?? r.out}
              </span>
              {r.amount > 1 && (
                <span className="shrink-0 font-mono text-[10px] font-bold text-[#ffd166] tabular-nums">
                  ×{r.amount}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] tabular-nums">
              {Object.entries(r.cost).map(([ingId, qty]) => {
                const have = inventory[ingId] ?? 0;
                return (
                  <span
                    key={ingId}
                    className={`inline-flex items-center gap-0.5 font-semibold ${
                      have >= qty ? 'text-[#b7d6e8]' : 'text-[#f29182]'
                    }`}
                  >
                    <ItemIcon itemId={ingId} size={13} />
                    <span>
                      {have}/{qty}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={!affordable}
            onClick={() => onCraft(r.id)}
            className={`whitespace-nowrap border px-2 py-1 text-[11px] font-bold transition-colors ${
              affordable
                ? 'border-[#72c4f0] bg-[#1f5070] text-[#ebf8ff] hover:bg-[#27638a] cursor-pointer'
                : 'border-[#2c3f4f] bg-[#17232d] text-[#607687] cursor-not-allowed'
            }`}
          >
            Crear
          </button>
          {maxTimes >= 2 && (
            <button
              type="button"
              onClick={() => onCraftBulk(r.id, Math.min(5, maxTimes))}
              title={`Fabricar lote de ${Math.min(5, maxTimes)}`}
              className="whitespace-nowrap border border-[#4c8db5] bg-[#183b52] px-1.5 py-1 font-mono text-[10px] font-bold text-[#a7e0ff] hover:bg-[#214f6e] cursor-pointer tabular-nums"
            >
              ×{Math.min(5, maxTimes)}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mesa de Ingeniería"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-2.5 sm:p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`flex max-h-[92vh] w-full max-w-[680px] flex-col text-[#e8f4fc] ${BLUEPRINT_PANEL}`}>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#325169] bg-[#121c26] px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <StructureIcon kind="mesa_ingenieria" size={28} />
            <div className="min-w-0">
              <h2 className="font-serif text-sm sm:text-base font-bold tracking-wide text-[#eff8ff]">
                Mesa de Ingeniería
              </h2>
              <p className="truncate text-[11px] text-[#9ec0d6]">
                Planos modulares de castillos y laboratorios, piezas mecánicas y módulos de tanque en lote.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Mesa de Ingeniería"
            className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#466c87] bg-[#1e3140] text-[#e2f2fc] hover:border-[#8fd4fa] hover:bg-[#274054] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-[#2b4559] bg-[#15202b] px-3.5 py-1.5">
          {(
            [
              { id: 'todo', label: 'Todo', icon: Compass },
              { id: 'maquinas', label: 'Máquinas', icon: Cpu },
              { id: 'bloques', label: 'Bloques', icon: Blocks },
              { id: 'mecanica', label: 'Mecánica', icon: Cog },
              { id: 'armas', label: 'Armas', icon: Crosshair },
              { id: 'tanques', label: 'Tanques', icon: ShieldAlert },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = category === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border border-[#72c4f0] bg-[#1e435c] text-[#f0f9ff]'
                    : 'border border-transparent text-[#98b8ce] hover:bg-[#1d2e3d] hover:text-[#e8f4fc]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Blueprints Grid */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-y-auto p-3 sm:grid-cols-2">
          {recipes.map(renderBlueprintCard)}
        </div>
      </div>

      {hovered && (
        <ItemTooltip
          itemId={hovered.itemId}
          count={inventory[hovered.itemId]}
          x={hovered.x}
          y={hovered.y}
        />
      )}
    </div>
  );
};
