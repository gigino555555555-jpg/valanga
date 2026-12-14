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
        '<div class="title" id="boot-splash"><h1>VALANGA</h1><p>La valle si sta svegliando…</p></div>';
      document.body.append(game, ui);
      void import("@/valanga/main").then((m) => m.startValanga());
    });
    return () => {
      cancel = true;
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <main className="boot-fallback" aria-hidden="true">
      <div className="title">
        <h1>VALANGA</h1>
        <p>La valle si sta svegliando…</p>
      </div>
    </main>
  );
}
