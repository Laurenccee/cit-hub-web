"use client";

import { cn } from "@/lib/utils";
import styles from "./EventCover.module.css";

interface EventCoverProps {
  cover?: string;
  className?: string;
  rounded?: string;
}

/**
 * Pure-CSS cover art for event cards and the hero banner.
 * Stylized scenes stand in for photography until real images are uploaded.
 */
export default function EventCover({ cover, className, rounded = "rounded-none" }: EventCoverProps) {
  return (
    <div className={cn("relative w-full overflow-hidden", rounded, className)} aria-hidden="true">
      <CoverScene cover={cover} />
      {/* vignette */}
      <div className={cn("absolute inset-0", styles.vignette)} />
    </div>
  );
}

function DotTexture({ className }: { className?: string }) {
  return (
    <div className={cn("absolute inset-0", styles.dots, className)} />
  );
}

function CoverScene({ cover }: { cover?: string }) {
  switch (cover) {
    case "symposium":
      return (
        <div className={cn("absolute inset-0", styles.symposium)}>
          {/* stage screen glow */}
          <div className={cn("absolute right-[8%] top-[10%] h-[62%] w-[30%] rounded-sm", styles.screen)} />
          {/* light beams */}
          <div className="absolute left-[30%] top-[-20%] h-[140%] w-10 rotate-24 bg-white/10 blur-[2px]" />
          <div className="absolute left-[44%] top-[-20%] h-[140%] w-5 rotate-24 bg-white/10 blur-[2px]" />
          {/* speaker silhouette */}
          <div className="absolute bottom-0 right-[16%] h-[70%] w-10 rounded-t-full bg-black/70" />
          <div className="absolute bottom-[62%] right-[15%] h-8 w-12 rounded-full bg-black/70" />
          {/* crowd */}
          <div className="absolute inset-x-0 bottom-0 h-[42%] opacity-70">
            <DotTexture />
            <div className={cn("absolute inset-0", styles.crowdFade)} />
          </div>
        </div>
      );
    case "robotics":
      return (
        <div className={cn("absolute inset-0", styles.robotics)}>
          {/* workbench */}
          <div className={cn("absolute inset-x-0 bottom-0 h-[34%]", styles.workbench)} />
          <div className={cn("absolute inset-x-0 bottom-[34%] h-1.5", styles.workbenchEdge)} />
          {/* laptop glow */}
          <div className="absolute bottom-[36%] right-[14%] h-[26%] w-[22%] rounded-sm bg-slate-900">
            <div className="absolute inset-[12%] rounded-[2px] bg-sky-200/80" />
          </div>
          {/* rover bot */}
          <div className="absolute bottom-[36%] left-[16%] h-[20%] w-[30%] rounded-md bg-slate-800/90" />
          <div className="absolute bottom-[30%] left-[19%] h-[8%] w-[6%] rounded-full bg-slate-950 ring-2 ring-slate-500" />
          <div className="absolute bottom-[30%] left-[37%] h-[8%] w-[6%] rounded-full bg-slate-950 ring-2 ring-slate-500" />
          {/* people silhouettes */}
          <div className={cn("absolute bottom-[36%] left-[6%] h-[44%] w-[9%] rounded-t-full", styles.roboticsPerson1)} />
          <div className={cn("absolute bottom-[36%] left-[52%] h-[48%] w-[10%] rounded-t-full", styles.roboticsPerson2)} />
          <div className={cn("absolute bottom-[36%] right-[38%] h-[42%] w-[9%] rounded-t-full", styles.roboticsPerson3)} />
          <DotTexture className={styles.darkDots} />
        </div>
      );
    case "expo":
      return (
        <div className={cn("absolute inset-0", styles.expo)}>
          {/* booth panels */}
          {["left-[6%]", "left-[30%]", "left-[54%]", "left-[78%]"].map((left, i) => (
            <div
              key={left}
              className={cn("absolute top-[8%] h-[70%] w-[18%] rounded-[2px]", left, styles.booth, i % 2 === 1 && styles.boothAlternate)}
            />
          ))}
          {/* crowd heads */}
          <div className="absolute inset-x-0 bottom-0 h-[30%]">
            <DotTexture className={styles.crowdDots} />
          </div>
        </div>
      );
    case "gala":
      return (
        <div className={cn("absolute inset-0", styles.gala)}>
          {/* hall arches */}
          <div className="absolute bottom-[26%] left-[10%] h-[52%] w-[16%] rounded-t-full border-[3px] border-amber-200/40" />
          <div className="absolute bottom-[26%] left-[31%] h-[58%] w-[16%] rounded-t-full border-[3px] border-amber-200/40" />
          <div className="absolute bottom-[26%] right-[31%] h-[58%] w-[16%] rounded-t-full border-[3px] border-amber-200/40" />
          <div className="absolute bottom-[26%] right-[10%] h-[52%] w-[16%] rounded-t-full border-[3px] border-amber-200/40" />
          {/* stage glow + orchestra */}
          <div
            className="absolute bottom-[24%] left-1/2 h-[16%] w-[70%] -translate-x-1/2 rounded-[50%] bg-amber-200/30 blur-md"
          />
          <div className="absolute inset-x-0 bottom-0 h-[26%] bg-black/70">
            <DotTexture />
          </div>
        </div>
      );
    case "pioneers":
      return (
        <BrandedScene
          backgroundClassName={styles.pioneers}
          mark="CIT"
          label="STUDENT PIONEERS"
        />
      );
    case "ctf":
      return (
        <div className={cn("absolute inset-0", styles.ctf)}>
          <DotTexture className={styles.greenDots} />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
            <span className="rounded-none border border-green-400/50 bg-green-400/10 px-3 py-1 text-sm font-bold tracking-widest text-green-300">
              CTF
            </span>
            <span className="text-2xs font-semibold tracking-[0.28em] text-green-400/80">
              CYBER DEFENSE LAB
            </span>
          </div>
        </div>
      );
    case "energy":
      return (
        <BrandedScene
          backgroundClassName={styles.energy}
          mark="EE"
          label="ELECTRICAL ENGINEERING"
          glowClassName={styles.energyGlow}
        />
      );
    default:
      return (
        <div className={cn("absolute inset-0", styles.default)}>
          <DotTexture />
        </div>
      );
  }
}

function BrandedScene({
  backgroundClassName,
  mark,
  label,
  glowClassName = styles.glow,
}: {
  backgroundClassName: string;
  mark: string;
  label: string;
  glowClassName?: string;
}) {
  return (
    <div className={cn("absolute inset-0", backgroundClassName)}>
      <div className={cn("absolute -right-10 -top-14 h-44 w-44 rounded-full", glowClassName)} />
      <div
        className="absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-black/30"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <span className="rounded-none border border-white/30 bg-white/10 px-3.5 py-1.5 text-sm font-bold tracking-wider text-white backdrop-blur-[1px]">
          {mark}
        </span>
        <span className="px-4 text-center text-2xs font-bold tracking-[0.22em] text-white/85">
          {label}
        </span>
      </div>
    </div>
  );
}
