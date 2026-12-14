import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  useEffect(() => {
    let cancel = false;
    const raf = requestAnimationFrame(() => {
      if (cancel || document.getElementById("game")) return;
      const game = document.createElement("div");
      game.id = "game";
      const ui = document.createElement("div");
      ui.id = "ui";
      ui.innerHTML =
        '<div class="boot-screen splash" id="boot-splash"><h1>VALANGA</h1></div>' +
        '<div class="boot-screen load" id="boot-loading" hidden><h1>VALANGA</h1><div class="boot-track"><div id="boot-fill"></div></div><div id="boot-pct">0%</div></div>';
      document.body.append(game, ui);
      const fb = document.querySelector("main.boot-fallback") as HTMLElement | null;
      if (fb) fb.style.display = "none";
      const w = window as unknown as { __valangaSplash?: boolean; __valangaLoading?: boolean };
      if (!w.__valangaSplash) {
        w.__valangaSplash = true;
        const splash = document.getElementById("boot-splash");
        window.setTimeout(() => {
          splash?.classList.add("out");
          window.setTimeout(() => {
            if (splash) splash.style.display = "none";
            const load = document.getElementById("boot-loading") as HTMLElement | null;
            if (load) {
              load.hidden = false;
              load.removeAttribute("hidden");
            }
            w.__valangaLoading = true;
            window.dispatchEvent(new Event("valanga-loading"));
          }, 350);
        }, 1400);
      }
      void import("@/valanga/main").then((m) => m.startValanga());
    });
    return () => {
      cancel = true;
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <main className="boot-fallback" aria-hidden="true">
      <h1>VALANGA</h1>
    </main>
  );
}
