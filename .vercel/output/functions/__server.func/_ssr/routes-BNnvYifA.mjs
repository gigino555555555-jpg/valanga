import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BNnvYifA.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	(0, import_react.useEffect)(() => {
		let cancel = false;
		const raf = requestAnimationFrame(() => {
			if (cancel || document.getElementById("game")) return;
			const game = document.createElement("div");
			game.id = "game";
			const ui = document.createElement("div");
			ui.id = "ui";
			ui.innerHTML = "<div class=\"title\" id=\"boot-splash\"><h1>VALANGA</h1><p>La valle si sta svegliando…</p></div>";
			document.body.append(game, ui);
			import("./main-BXxSQgo5.mjs").then((m) => m.startValanga());
		});
		return () => {
			cancel = true;
			cancelAnimationFrame(raf);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "boot-fallback",
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "title",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "VALANGA" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "La valle si sta svegliando…" })]
		})
	});
}
//#endregion
export { Home as component };
