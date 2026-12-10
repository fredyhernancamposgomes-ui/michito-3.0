import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Crown,
  Drumstick,
  Eye,
  EyeOff,
  Hammer,
  Heart,
  Megaphone,
  Moon,
  Pause,
  Pickaxe,
  Shield,
  Sparkles,
  Sprout,
  SquareDashedMousePointer,
  Sun,
  Trash2,
  Trees,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getItemDef } from '../game/gameData';
import { HudSnapshot } from '../game/gameEngine';
import { isHotbarConsumable } from '../game/gameRules';
import {
  isBoneMealItem,
  isPlaceableWorkstationItem,
  isPlantableItem,
  isSaplingItem,
} from '../game/minecraftProgression';
import {
  WORK_ZONE_META,
  WorkZoneKind,
  ZONE_BUILD_OPTIONS,
  ZONE_CROP_OPTIONS,
  ZoneBuildOption,
  ZoneCropOption,
} from '../game/workZones';
import { WorldGen } from '../game/worldGen';
import { getItemTierStyle, ItemIcon } from './GameArtIcons';
import { ItemTooltip } from './ItemTooltip';
import { Minimap } from './Minimap';

interface GameHudProps {
  hud: HudSnapshot;
  worldGen: WorldGen | null;
  onTriggerAbility: () => void;
  onTriggerInteract: () => void;
  onSoundHorn: () => void;
  onToggleZoneMode: () => void;
  onToggleShowZones: () => void;
  onConfirmPendingZone: (
    kind: WorkZoneKind,
    opts?: { cropKind?: ZoneCropOption; buildKind?: ZoneBuildOption }
  ) => void;
  onCancelPendingZone: () => void;
  onClearAllZones: () => void;
  onSelectHotbar: (itemId: string) => void;
  onSelectHotbarIndex: (index: number) => void;
  onSwapHotbarSlots: (fromIndex: number, toIndex: number) => void;
  onOpenModal: (modal: 'inventory' | 'pause' | 'map' | 'king') => void;
  onToggleMute: () => void;
}

const ARMOR_TIER_SHIELDS: Record<string, number> = {
  ninguna: 0,
  cuero: 3,
  hierro: 6,
  oro: 8,
  cristal: 10,
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  worldGen,
  onTriggerAbility,
  onTriggerInteract,
  onSoundHorn,
  onToggleZoneMode,
  onToggleShowZones,
  onConfirmPendingZone,
  onCancelPendingZone,
  onClearAllZones,
  onSelectHotbar,
  onSelectHotbarIndex,
  onSwapHotbarSlots,
  onOpenModal,
  onToggleMute,
}) => {
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [zoneSubMenu, setZoneSubMenu] = useState<'granja' | 'construccion' | null>(null);
  const [hoveredHotbar, setHoveredHotbar] = useState<{
    itemId: string;
    count: number;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (!hud.pendingZone) {
      setZoneSubMenu(null);
    }
  }, [hud.pendingZone]);

  useEffect(() => {
    if (dragFromIdx === null) return;
    const cancel = () => {
      setDragFromIdx(null);
      setDragOverIdx(null);
    };
    window.addEventListener('pointerup', cancel);
    return () => window.removeEventListener('pointerup', cancel);
  }, [dragFromIdx]);
  // Classic 10-heart Minecraft survival health bar (supports full + half hearts!)
  const totalHearts = 10;
  const hpRatio = Math.max(0, Math.min(1, hud.health / Math.max(1, hud.maxHealth)));
  const halfHearts = Math.ceil(hpRatio * totalHearts * 2);
  const lowHp = hpRatio <= 0.25;

  // Classic Minecraft armor row directly above hearts (when wearing armor)
  const armorShields = ARMOR_TIER_SHIELDS[hud.buffs.armorTier] ?? 0;

  // Right-side 10-icon survival morale/sustenance bar (classic Minecraft hunger slot!)
  const moraleSlots = Math.round((Math.max(0, Math.min(100, hud.morale)) / 100) * 10);

  // Era/XP progress bar directly beneath hearts & morale (iconic Minecraft green/gold bar!)
  const eraProgress = Math.min(100, Math.max(8, (hud.era / 4) * 100));

  const isPilotingTank = Boolean(hud.activeTankKind);
  const activeAbilityCd = isPilotingTank ? hud.activeTankRamCd : hud.heroAbilityCd;
  const activeAbilityMaxCd = isPilotingTank ? 5 : hud.heroAbilityMaxCd;
  const abilityReady = activeAbilityCd <= 0.05;
  const cdPercent =
    activeAbilityMaxCd > 0
      ? Math.min(100, Math.max(0, (activeAbilityCd / activeAbilityMaxCd) * 100))
      : 0;
  const tankHpRatio =
    hud.activeTankMaxHp > 0
      ? Math.max(0, Math.min(1, hud.activeTankHp / hud.activeTankMaxHp))
      : 0;

  const foodTotal =
    (hud.inventory.pan ?? 0) +
    (hud.inventory.trigo ?? 0) +
    (hud.inventory.bayas ?? 0) +
    (hud.inventory.miel ?? 0) +
    (hud.inventory.pescado ?? 0) +
    (hud.inventory.queso ?? 0) +
    (hud.inventory.jugo_bayas ?? 0) +
    (hud.inventory.sopa_hongos ?? 0) +
    (hud.inventory.pastel_miel ?? 0);

  // Exact 9-slot movable Minecraft hotbar backed by hud.slots[0..8] (no forced paw icon!)
  const hotbarSlots = Array.from({ length: 9 }, (_, i) => hud.slots?.[i] ?? null);
  const activeSlot = hotbarSlots[hud.selectedHotbarIndex] ?? null;
  const activeItemId = activeSlot?.itemId ?? '';

  const selectedDef = activeItemId ? getItemDef(activeItemId) : null;
  const selectedIsConsumable = Boolean(activeItemId && isHotbarConsumable(activeItemId));
  const selectedIsPlaceable = Boolean(activeItemId && isPlaceableWorkstationItem(activeItemId));
  const selectedIsPlantable = Boolean(activeItemId && isPlantableItem(activeItemId));
  const selectedIsSapling = Boolean(activeItemId && isSaplingItem(activeItemId));
  const selectedIsBoneMeal = Boolean(activeItemId && isBoneMealItem(activeItemId));
  const selectedIsHoe = Boolean(selectedDef?.tool === 'hoe');

  const selectedLabel = activeItemId
    ? selectedIsConsumable && !selectedIsPlaceable && !selectedIsPlantable
      ? `${selectedDef?.name ?? activeItemId} · Clic der. para comer/usar`
      : selectedDef?.name ?? activeItemId
    : 'Mano Libre';

  const handActionBanner = hud.buildMode
    ? selectedIsPlantable
      ? 'Clic o arrastra para sembrar · Shift+Der. recoge · Clic rueda: Pick Block'
      : selectedIsPlaceable
        ? 'Clic izq./der. coloca · Shift+Der. recoge · Clic rueda: Pick Block'
        : 'Clic en el suelo para construir · Clic derecho o Esc para cancelar'
    : selectedIsSapling
      ? 'Clic o arrastra para plantar brote · Shift+Der. recoge · Clic rueda: Pick Block'
      : selectedIsBoneMeal
        ? 'Clic sobre un brote o cultivo para acelerar su crecimiento (+55%)'
        : selectedIsHoe
          ? 'Clic der. en pasto para arar Tierra Fértil · Clic izq. cosecha cultivos'
          : '';

  // Shared classic Minecraft beveled stone-slot border styling
  const mcSlotBevel =
    'shadow-[inset_2px_2px_0_rgba(12,10,8,0.88),inset_-2px_-2px_0_rgba(122,112,98,0.38)]';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* TOP-LEFT: Ultra-clean King identity & 4 basic resources (hearts moved above hotbar like Minecraft!) */}
      <div className="absolute top-3 left-3.5 flex flex-col gap-1 max-w-[56vw]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#fbf1d6] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap">
          <Crown className="h-3.5 w-3.5 text-[#ffd166]" />
          <span>Rey {hud.heroName}</span>
          <span aria-hidden="true" className="text-[#b9a786]">·</span>
          <span className="text-[#f3dfb2]">Era {hud.eraRoman}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-bold text-[#f6ebd0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] tabular-nums">
          <span title="Madera" className="flex items-center gap-1">
            <ItemIcon itemId="madera" size={15} />
            {hud.inventory.madera ?? 0}
          </span>
          <span title="Piedra" className="flex items-center gap-1">
            <ItemIcon itemId="piedra" size={15} />
            {hud.inventory.piedra ?? 0}
          </span>
          <span title="Comida" className="flex items-center gap-1">
            <ItemIcon itemId="pan" size={15} />
            {foodTotal}
          </span>
          <span title="Lingotes de Hierro" className="flex items-center gap-1">
            <ItemIcon itemId="lingote" size={15} />
            {hud.inventory.lingote ?? 0}
          </span>
        </div>

        {hud.progressionHint && (
          <button
            type="button"
            onClick={() => onOpenModal('inventory')}
            title={hud.progressionHint.detail}
            className="pointer-events-auto mt-1 flex items-center gap-1.5 self-start border border-[#6e6456]/80 bg-[#1e1a16]/85 px-2 py-0.5 text-[11px] font-semibold text-[#f3e6c8] shadow-[0_3px_10px_rgba(0,0,0,0.65)] hover:border-[#ffd166] transition cursor-pointer"
          >
            <span className="font-mono text-[10px] font-bold text-[#ffd166]">
              Paso {hud.progressionHint.stepNumber}/{hud.progressionHint.totalSteps}
            </span>
            <span aria-hidden="true" className="text-[#8e806b]">·</span>
            <span className="truncate max-w-[260px]">{hud.progressionHint.title}</span>
          </button>
        )}
      </div>

      {/* TOP-RIGHT: Zone Name, Clock, Mute/Pause & Minimap */}
      <div className="absolute top-3 right-3.5 flex flex-col items-end gap-1">
        <div
          className="max-w-[200px] truncate font-serif text-sm sm:text-base font-bold uppercase tracking-[0.1em] text-[#f7ecd0] text-right"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.92), 0 1px 0 #1f1912' }}
        >
          {hud.biomeName}
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <span className="flex items-center gap-1 text-[11px] font-semibold text-[#eee3c7] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] tabular-nums">
            {hud.isNight ? (
              <Moon className="h-3 w-3 text-[#9fd4ff]" />
            ) : (
              <Sun className="h-3 w-3 text-[#ffd166]" />
            )}
            Día {hud.day} · {hud.clock}
          </span>

          {hud.waveActive && (
            <span className="border-2 border-[#ff8066]/80 bg-[#4a1814]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#ffd2c7] tabular-nums">
              Oleada {hud.waveNumber} · {hud.enemiesAlive}
            </span>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Activar sonido' : 'Silenciar sonido'}
            className={`flex h-7 w-7 items-center justify-center border-2 border-[#5b5348] bg-[#2a2520]/90 text-[#efe4cb] hover:border-[#f0e5cc] cursor-pointer ${mcSlotBevel}`}
          >
            {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('pause')}
            aria-label="Pausar juego"
            className={`flex h-7 w-7 items-center justify-center border-2 border-[#5b5348] bg-[#2a2520]/90 text-[#efe4cb] hover:border-[#f0e5cc] cursor-pointer ${mcSlotBevel}`}
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
        </div>

        {worldGen && (
          <div className="pointer-events-auto">
            <Minimap
              worldGen={worldGen}
              heroX={hud.heroX}
              heroY={hud.heroY}
              heroFacingX={hud.heroFacingX}
              heroFacingY={hud.heroFacingY}
              michis={hud.michiPositions}
              structures={hud.structurePositions}
              workZones={hud.workZones}
              clearedLandmarks={hud.clearedLandmarks}
              onOpenWorldMap={() => onOpenModal('map')}
            />
          </div>
        )}
      </div>

      {/* FLOATING ZONE ASSIGNMENT BAR (appears right over the Windows-style blue marquee on release!) */}
      {hud.pendingZone && (() => {
        const vw = typeof window !== 'undefined' ? window.innerWidth : 780;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 540;
        const left = Math.max(196, Math.min(vw - 196, hud.pendingZone.screenX));
        const top = Math.max(66, Math.min(vh - 205, hud.pendingZone.screenY - 12));
        return (
          <div
            data-testid="zone-assign-bar"
            onPointerDown={(e) => e.stopPropagation()}
            style={{ left, top }}
            className="pointer-events-auto fixed z-30 -translate-x-1/2 -translate-y-full w-[382px] max-w-[94vw] border-2 border-[#6ec4ff] bg-[#141d29]/96 p-2 shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#2c435c]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#e6f5ff]">
                <SquareDashedMousePointer className="h-3.5 w-3.5 text-[#6ec4ff]" />
                <span>
                  Asignar Zona {hud.pendingZone.cols}×{hud.pendingZone.rows}
                </span>
                <span className="text-[10px] font-semibold text-[#8fc7ef]">
                  ({hud.pendingZone.cols * hud.pendingZone.rows} casillas)
                </span>
              </div>
              <button
                type="button"
                onClick={onCancelPendingZone}
                aria-label="Cancelar selección de zona"
                className="flex h-5 w-5 items-center justify-center border border-[#3a5572] bg-[#1b2838] text-[#b9d9f5] hover:border-[#ff8e7a] hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-1.5 grid grid-cols-5 gap-1">
              <button
                type="button"
                data-testid="zone-pick-granja"
                onClick={() => setZoneSubMenu((prev) => (prev === 'granja' ? null : 'granja'))}
                className={`flex flex-col items-center gap-0.5 border px-1 py-1.5 text-[10px] font-bold transition cursor-pointer ${
                  zoneSubMenu === 'granja'
                    ? 'border-[#9be85d] bg-[#2a451c] text-[#ecffdc]'
                    : 'border-[#3b5230] bg-[#1c2b16] text-[#c8f2a2] hover:border-[#9be85d]'
                }`}
              >
                <Sprout className="h-3.5 w-3.5 text-[#9be85d]" />
                <span>Granja</span>
              </button>

              <button
                type="button"
                data-testid="zone-pick-bosque"
                onClick={() => onConfirmPendingZone('bosque')}
                className="flex flex-col items-center gap-0.5 border border-[#245940] bg-[#143023] px-1 py-1.5 text-[10px] font-bold text-[#a9f5cd] hover:border-[#4ce092] hover:bg-[#1b422f] transition cursor-pointer"
              >
                <Trees className="h-3.5 w-3.5 text-[#4ce092]" />
                <span>Bosque</span>
              </button>

              <button
                type="button"
                data-testid="zone-pick-despeje"
                onClick={() => onConfirmPendingZone('despeje')}
                className="flex flex-col items-center gap-0.5 border border-[#61451e] bg-[#332411] px-1 py-1.5 text-[10px] font-bold text-[#ffe0a3] hover:border-[#f8be5c] hover:bg-[#473216] transition cursor-pointer"
              >
                <Pickaxe className="h-3.5 w-3.5 text-[#f8be5c]" />
                <span>Despeje</span>
              </button>

              <button
                type="button"
                data-testid="zone-pick-construccion"
                onClick={() => setZoneSubMenu((prev) => (prev === 'construccion' ? null : 'construccion'))}
                className={`flex flex-col items-center gap-0.5 border px-1 py-1.5 text-[10px] font-bold transition cursor-pointer ${
                  zoneSubMenu === 'construccion'
                    ? 'border-[#6ec4ff] bg-[#1c3d5e] text-[#e8f6ff]'
                    : 'border-[#2b4d6e] bg-[#15283d] text-[#b4dfff] hover:border-[#6ec4ff]'
                }`}
              >
                <Hammer className="h-3.5 w-3.5 text-[#6ec4ff]" />
                <span>Obra</span>
              </button>

              <button
                type="button"
                data-testid="zone-pick-guardia"
                onClick={() => onConfirmPendingZone('guardia')}
                className="flex flex-col items-center gap-0.5 border border-[#68282b] bg-[#361618] px-1 py-1.5 text-[10px] font-bold text-[#ffc6c6] hover:border-[#ff7a7a] hover:bg-[#4b1e21] transition cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5 text-[#ff7a7a]" />
                <span>Guardia</span>
              </button>
            </div>

            {zoneSubMenu === 'granja' && (
              <div className="mt-1.5 border-t border-[#2c435c] pt-1.5">
                <div className="mb-1 text-[10px] font-semibold text-[#c5e5a8]">
                  Elige qué sembrarán y cosecharán tus Michis aquí:
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {ZONE_CROP_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      data-testid={`zone-crop-${opt.kind}`}
                      onClick={() => onConfirmPendingZone('granja', { cropKind: opt.kind })}
                      className="flex items-center justify-center gap-1 border border-[#4a6e34] bg-[#203416] px-1.5 py-1 text-[10px] font-bold text-[#efffe0] hover:border-[#a3f770] hover:bg-[#2c471e] cursor-pointer"
                    >
                      <ItemIcon itemId={opt.seedItem} size={14} />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {zoneSubMenu === 'construccion' && (
              <div className="mt-1.5 border-t border-[#2c435c] pt-1.5">
                <div className="mb-1 text-[10px] font-semibold text-[#b4dfff]">
                  Relleno interior (Pisos) o perímetro automático (Murallas):
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ZONE_BUILD_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      data-testid={`zone-build-${opt.kind}`}
                      onClick={() => onConfirmPendingZone('construccion', { buildKind: opt.kind })}
                      className="flex items-center gap-1.5 border border-[#325b82] bg-[#162d44] px-2 py-1 text-[10px] font-bold text-[#e6f5ff] hover:border-[#78cbff] hover:bg-[#1f3e5d] cursor-pointer"
                    >
                      <ItemIcon itemId={opt.itemId} size={15} />
                      <span className="truncate">{opt.label}</span>
                      <span className="ml-auto text-[9px] text-[#8dc7f0]">
                        {opt.mode === 'fill' ? 'Relleno' : 'Borde'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!zoneSubMenu && (
              <div className="mt-1.5 text-[9.5px] text-[#9cb8d4]">
                {WORK_ZONE_META.bosque.short}, {WORK_ZONE_META.despeje.short} y {WORK_ZONE_META.guardia.short} se asignan con 1 clic · Granja y Obra permiten elegir detalle.
              </div>
            )}
          </div>
        );
      })()}

      {/* BOTTOM-CENTER: Classic Minecraft Survival HUD Cluster */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none max-w-[98vw]">
        {/* Contextual Prompt & Toast */}
        {(hud.contextHint || hud.toast) && (
          <div className="flex flex-col items-center gap-1 mb-0.5">
            {hud.toast && (
              <div className="border-2 border-[#c9a968]/75 bg-[#1b1713]/92 px-3 py-1 text-xs font-semibold text-[#fdf2d6] shadow-lg">
                {hud.toast}
              </div>
            )}
            {hud.contextHint && (
              <button
                type="button"
                onClick={onTriggerInteract}
                className="pointer-events-auto border-2 border-[#9be6ff]/75 bg-[#121c21]/92 px-3 py-1 text-xs font-bold text-[#e5f8ff] shadow-lg hover:bg-[#1a2b33] cursor-pointer"
              >
                {hud.contextHint}
              </button>
            )}
          </div>
        )}

        {/* Zone Marquee Mode Banner OR Build / Living Hand Action Banner */}
        {hud.zoneMode ? (
          <div className="pointer-events-auto flex items-center gap-2 border-2 border-[#6ec4ff] bg-[#122030]/94 px-3 py-1 text-xs font-semibold text-[#e5f5ff] shadow-lg">
            <span>
              Manta de Zonas: arrastra clic izq. en el terreno · Clic der. borra zona · Esc sale
            </span>
            {hud.workZones.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onToggleShowZones}
                  title={hud.showZones ? 'Ocultar bordes de zonas' : 'Mostrar bordes de zonas'}
                  className="flex items-center gap-1 border border-[#4a7ba6] bg-[#1a3147] px-1.5 py-0.5 text-[10px] font-bold text-[#d4eeff] hover:border-[#8ad2ff] cursor-pointer"
                >
                  {hud.showZones ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {hud.workZones.length}
                </button>
                <button
                  type="button"
                  onClick={onClearAllZones}
                  title="Borrar todas las zonas"
                  className="flex items-center gap-1 border border-[#7c3535] bg-[#3a1919] px-1.5 py-0.5 text-[10px] font-bold text-[#ffc9c9] hover:border-[#ff8080] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </>
            )}
          </div>
        ) : (
          handActionBanner && (
            <div className="border-2 border-[#ffd166]/80 bg-[#251d12]/92 px-3 py-1 text-xs font-semibold text-[#ffe8a3] shadow-lg">
              {handActionBanner}
            </div>
          )
        )}

        {/* Floating Minecraft Item Nameplate */}
        <div
          className="text-[11px] font-bold tracking-wide text-[#fff7e2] leading-none"
          style={{ textShadow: '1px 1px 0 #14110e, 0 2px 6px rgba(0,0,0,0.95)' }}
        >
          {selectedLabel}
        </div>

        {/* Minecraft Survival Bars Row (aligned directly over the 9-slot hotbar!) */}
        <div className="flex flex-col gap-1 w-[368px] sm:w-[404px] max-w-[92vw]">
          {/* Armor shields row (only shown when wearing armor, just like Minecraft!) */}
          {armorShields > 0 && (
            <div className="flex items-center gap-[2px]" aria-label={`Armadura nivel ${hud.buffs.armorTier}`}>
              {Array.from({ length: 10 }).map((_, i) => (
                <Shield
                  key={i}
                  className={`h-3 w-3 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] ${
                    i < armorShields
                      ? 'fill-[#c7d3e3] text-[#222830]'
                      : 'fill-[#1e1b18]/65 text-[#141210]'
                  }`}
                  strokeWidth={2.2}
                />
              ))}
            </div>
          )}

          {/* Left: 10 Classic Hearts | Right: Tank Armor Bar OR 10 Morale/Sustenance Icons */}
          <div className="flex items-center justify-between gap-2">
            <div
              className={`flex items-center gap-[1.5px] ${lowHp ? 'animate-pulse' : ''}`}
              aria-label={`Salud ${hud.health} de ${hud.maxHealth}`}
            >
              {Array.from({ length: totalHearts }).map((_, i) => {
                const slotVal = halfHearts - i * 2;
                const full = slotVal >= 2;
                const half = slotVal === 1;
                return (
                  <Heart
                    key={i}
                    className={`h-3.5 w-3.5 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.95)] ${
                      full
                        ? 'fill-[#e63946] text-[#260b0e]'
                        : half
                          ? 'fill-[#ff858d] text-[#260b0e]'
                          : 'fill-[#231d1b]/75 text-[#141110]'
                    }`}
                    strokeWidth={2.2}
                  />
                );
              })}
            </div>

            {isPilotingTank ? (
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#ffe6a3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                <Shield className="h-3.5 w-3.5 text-[#f4c95d] shrink-0" />
                <div className="h-2.5 w-24 overflow-hidden border border-[#241c12] bg-[#1a1612]/90">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.round(tankHpRatio * 100)}%`,
                      backgroundColor: tankHpRatio > 0.35 ? '#f2c14e' : '#e85d5d',
                    }}
                  />
                </div>
                <span>{Math.ceil(hud.activeTankHp)}</span>
              </div>
            ) : (
              <div
                className="flex items-center gap-[1.5px]"
                title={`Moral y sustento del Reino: ${hud.morale}%`}
                aria-label={`Moral ${hud.morale}%`}
              >
                {Array.from({ length: 10 }).map((_, i) => {
                  const filled = 9 - i < moraleSlots;
                  return (
                    <Drumstick
                      key={i}
                      className={`h-3.5 w-3.5 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.95)] ${
                        filled
                          ? 'fill-[#d98a3c] text-[#291709]'
                          : 'fill-[#231d1b]/75 text-[#141110]'
                      }`}
                      strokeWidth={2.1}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Classic Minecraft XP / Era Progress Strip */}
          <div className="relative flex items-center">
            <div className="h-[6px] w-full overflow-hidden border border-[#141210] bg-[#1c1a17]/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]">
              <div
                className="h-full bg-gradient-to-r from-[#5ec73a] via-[#80e84d] to-[#b5ff6b] transition-all duration-300"
                style={{ width: `${eraProgress}%` }}
              />
            </div>
            <span
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[6px] text-[10px] font-extrabold text-[#9cf75c] tabular-nums"
              style={{ textShadow: '1px 1px 0 #0d140a, -1px -1px 0 #0d140a, 1px -1px 0 #0d140a, -1px 1px 0 #0d140a' }}
            >
              {hud.era}
            </span>
          </div>
        </div>

        {/* Main Bottom Row: [Q][R] + [9-Slot Minecraft Hotbar] + [I][K] */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Left Michi Actions (Q Poder, R Reunir) in matching beveled stone slots */}
          <div className="flex items-center gap-1 border-2 border-[#4d463d] bg-[#26221e]/94 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
            <button
              type="button"
              onClick={onTriggerAbility}
              title={
                isPilotingTank
                  ? 'Embestida Blindada (Q)'
                  : `${hud.heroAbilityName}: ${hud.heroAbilityDesc} (Q)`
              }
              aria-label={isPilotingTank ? 'Usar Embestida Blindada' : `Usar habilidad ${hud.heroAbilityName}`}
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center overflow-hidden border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.heroAbilityActive && !isPilotingTank
                  ? 'border-[#f8f3e3] bg-[#4a391e]'
                  : abilityReady
                    ? 'border-[#3a342d] bg-[#363029] hover:border-[#e6d5ad]'
                    : 'border-[#2e2923] bg-[#1e1b18]'
              }`}
            >
              {!abilityReady && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/65"
                  style={{ height: `${cdPercent}%` }}
                />
              )}
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#e6cf99]">Q</span>
              {isPilotingTank ? (
                <Shield className="h-4 w-4 text-[#ffd166] relative z-10" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#ffd166] relative z-10" />
              )}
              <span className="text-[7.5px] font-bold text-[#f3e8ce] relative z-10 leading-none mt-0.5">
                {abilityReady ? (isPilotingTank ? 'Embiste' : 'Poder') : `${activeAbilityCd.toFixed(0)}s`}
              </span>
            </button>

            <button
              type="button"
              onClick={onSoundHorn}
              title={hud.hornRallied ? 'Soltar michis a sus oficios (R)' : 'Reunir michis junto al Rey (R)'}
              aria-label="Reunir o soltar michis"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.hornRallied
                  ? 'border-[#f8f3e3] bg-[#4f3a18]'
                  : 'border-[#3a342d] bg-[#363029] hover:border-[#e6d5ad]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#e6cf99]">R</span>
              <Megaphone className="h-4 w-4 text-[#ffd166]" />
              <span className="text-[7.5px] font-bold text-[#f3e8ce] leading-none mt-0.5">
                {hud.hornRallied ? 'Soltar' : 'Reunir'}
              </span>
            </button>

            <button
              type="button"
              data-testid="hud-zone-btn"
              onClick={onToggleZoneMode}
              title="Manta de Selección de Zonas de Trabajo para tus Michis (Z)"
              aria-label="Activar selección de zonas de trabajo"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.zoneMode
                  ? 'border-[#78cbff] bg-[#183854] shadow-[0_0_10px_rgba(92,184,255,0.45)]'
                  : 'border-[#3a342d] bg-[#363029] hover:border-[#78cbff]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#9fd8ff]">Z</span>
              {hud.workZones.length > 0 && (
                <span className="absolute top-0.5 right-1 text-[8px] font-mono font-extrabold text-[#78cbff]">
                  {hud.workZones.length}
                </span>
              )}
              <SquareDashedMousePointer className="h-4 w-4 text-[#6ec4ff]" />
              <span className="text-[7.5px] font-bold text-[#e5f5ff] leading-none mt-0.5">Zonas</span>
            </button>
          </div>

          {/* Iconic 9-Slot Minecraft Beveled Hotbar (Keys 1–9) */}
          <div
            className="flex items-center border-2 border-[#5b5349] bg-[#2a2520]/95 p-[3px] shadow-[0_8px_24px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.12)]"
            role="toolbar"
            aria-label="Barra rápida estilo Minecraft"
          >
            {hotbarSlots.map((slot, idx) => {
              const isEmpty = !slot || slot.count <= 0;
              const itemId = slot?.itemId ?? '';
              const selected = idx === hud.selectedHotbarIndex;
              const isDragTarget = dragFromIdx !== null && dragFromIdx !== idx && dragOverIdx === idx;
              const isDragSource = dragFromIdx === idx;
              const qty = slot?.count ?? 0;
              const showCount = Boolean(!isEmpty && qty > 1);
              const tier = itemId ? getItemTierStyle(itemId) : null;

              return (
                <button
                  key={idx}
                  type="button"
                  data-testid={`hud-hotbar-slot-${idx}`}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || isEmpty) return;
                    setDragFromIdx(idx);
                    setDragOverIdx(idx);
                  }}
                  onPointerEnter={(e) => {
                    if (dragFromIdx !== null) {
                      setDragOverIdx(idx);
                    }
                    if (!isEmpty) {
                      setHoveredHotbar({ itemId, count: qty, x: e.clientX, y: e.clientY });
                    }
                  }}
                  onPointerMove={(e) => {
                    if (!isEmpty) {
                      setHoveredHotbar({ itemId, count: qty, x: e.clientX, y: e.clientY });
                    }
                  }}
                  onPointerLeave={() => {
                    setHoveredHotbar((prev) => (prev?.itemId === itemId ? null : prev));
                  }}
                  onPointerUp={() => {
                    if (dragFromIdx !== null && dragFromIdx !== idx) {
                      onSwapHotbarSlots(dragFromIdx, idx);
                      setDragFromIdx(null);
                      setDragOverIdx(null);
                    }
                  }}
                  onClick={() => {
                    if (dragFromIdx !== null && dragFromIdx !== idx) return;
                    if (selected && !isEmpty && isHotbarConsumable(itemId)) {
                      onSelectHotbar(itemId);
                    } else {
                      onSelectHotbarIndex(idx);
                    }
                  }}
                  className={`relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center transition-transform cursor-pointer shrink-0 ${
                    isDragTarget
                      ? 'z-20 scale-[1.08] border-[3px] border-[#ffd166] bg-[#524328]'
                      : isDragSource
                        ? 'opacity-70 border-2 border-[#ffd166] bg-[#3a3122]'
                        : selected
                          ? 'z-10 scale-[1.07] border-[3px] border-[#f8f3e3] bg-[#4a4136] shadow-[0_0_0_1px_#12100e,inset_0_0_10px_rgba(255,236,178,0.26)]'
                          : `border border-[#3d3730] bg-[#211d19] hover:bg-[#2c2721] ${mcSlotBevel}`
                  }`}
                >
                  {/* Subtle slot index 1–9 */}
                  <span
                    className={`absolute top-[2px] left-[3px] text-[8px] font-mono font-bold leading-none ${
                      selected ? 'text-[#fff3cc]' : 'text-[#8c806f]'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {/* Subtle tier dot for crafted tools/weapons */}
                  {tier && itemId && !isHotbarConsumable(itemId) && (
                    <span
                      className="absolute top-[3px] right-[3px] h-1.5 w-1.5 opacity-85"
                      style={{ backgroundColor: tier.corner }}
                    />
                  )}

                  {/* Item artwork */}
                  {!isEmpty && <ItemIcon itemId={itemId} size={26} />}

                  {/* Classic Minecraft stack counter bottom-right */}
                  {showCount && (
                    <span
                      className="absolute right-[3px] bottom-[1px] text-[10px] font-extrabold text-[#ffffff] leading-none tabular-nums"
                      style={{ textShadow: '1px 1px 0 #12100e, -1px 0 0 #12100e' }}
                    >
                      {qty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Menus (I Mochila/Crafteo, K Reino) in matching beveled stone slots */}
          <div className="flex items-center gap-1 border-2 border-[#4d463d] bg-[#26221e]/94 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
            <button
              type="button"
              onClick={() => onOpenModal('inventory')}
              title="Mochila, Crafteo y Estructuras (I / B / C)"
              aria-label="Abrir Mochila, Crafteo y Estructuras"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 transition cursor-pointer shrink-0 ${mcSlotBevel} ${
                hud.buildMode
                  ? 'border-[#f8f3e3] bg-[#4a391e]'
                  : 'border-[#3a342d] bg-[#363029] hover:border-[#e6d5ad]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#e6cf99]">I</span>
              <Backpack className="h-4 w-4 text-[#ffd166]" />
              <span className="text-[7.5px] font-bold text-[#f3e8ce] leading-none mt-0.5">Mochila</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('king')}
              title="Reino: Oficios, Ejército Banana, Eras y Santuario (K)"
              aria-label="Abrir Reino"
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center border-2 border-[#8c6e35] bg-[#3d2e17] hover:border-[#ffe599] transition cursor-pointer shrink-0 ${mcSlotBevel}`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono font-bold text-[#ffe6a3]">K</span>
              <Crown className="h-4 w-4 text-[#ffd166]" />
              <span className="text-[7.5px] font-bold text-[#fff3d1] leading-none mt-0.5">Reino</span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating Minecraft Tooltip when hovering a hotbar item */}
      {hoveredHotbar && dragFromIdx === null && (
        <ItemTooltip
          itemId={hoveredHotbar.itemId}
          count={hoveredHotbar.count}
          x={hoveredHotbar.x}
          y={hoveredHotbar.y}
        />
      )}
    </div>
  );
};
