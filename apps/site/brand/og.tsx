import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import HeroScene from "@/components/hero-scene";
import { services } from "@/site";
import "@/index.css";

function OgCard() {
  return (
    <div className="relative isolate flex h-[630px] w-[1200px] overflow-hidden bg-[#05070d] text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_75%_40%,rgb(76_70_200/0.45),transparent_70%),radial-gradient(40%_50%_at_100%_100%,rgb(255_194_26/0.14),transparent_70%),radial-gradient(50%_60%_at_0%_0%,rgb(47_91_216/0.3),transparent_70%)]" />
      <div className="flex w-[640px] flex-col justify-between py-16 pl-20">
        <div className="flex items-center gap-3 text-2xl font-bold">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-12" />
          <span>
            모두다 AI <span className="text-[0.8em] font-semibold text-white/70">(모두다아이)</span>
          </span>
          <span className="ml-2 rounded-full border border-white/20 px-3 py-1 text-base font-medium text-white/75">
            비공식 Chrome 확장
          </span>
        </div>
        <div>
          <h1 className="text-[76px] leading-[1.08] font-extrabold tracking-[-0.04em]">
            한 번 물으면
            <br />
            <span className="bg-gradient-to-r from-[#6aa2ff] via-[#a78bfa] to-[#ffd25c] bg-clip-text text-transparent">
              세 AI가 답해요.
            </span>
          </h1>
          <p className="mt-7 flex items-center gap-4 text-[26px] font-semibold">
            {services.map((s) => (
              <span key={s.name} className="flex items-center gap-2">
                <span className="size-3 rounded-full" style={{ background: s.hex }} />
                {s.name}
              </span>
            ))}
          </p>
        </div>
        <p className="text-xl text-white/60">moduda-ai.gracefullight.dev</p>
      </div>
      <div className="absolute top-0 right-0 h-[630px] w-[620px] [mask-image:radial-gradient(ellipse_50%_50%_at_center,black_65%,transparent)]">
        <HeroScene />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <OgCard />
    </StrictMode>,
  );
