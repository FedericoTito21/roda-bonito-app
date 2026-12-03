// Motor de la pizarra táctica de fútbol 7 (SVG con fichas arrastrables, flechas y animación por pasos).
// Trabaja sobre el marcado de PizarraTactica.jsx; devuelve una API para que React guarde y cargue jugadas.

const FORMACIONES = {
  "2-3-1": [[0.04, 0.5], [0.17, 0.3], [0.17, 0.7], [0.3, 0.14], [0.3, 0.5], [0.3, 0.86], [0.43, 0.5]],
  "3-2-1": [[0.04, 0.5], [0.17, 0.2], [0.17, 0.5], [0.17, 0.8], [0.3, 0.33], [0.3, 0.67], [0.43, 0.5]],
  "3-1-2": [[0.04, 0.5], [0.17, 0.2], [0.17, 0.5], [0.17, 0.8], [0.28, 0.5], [0.41, 0.32], [0.41, 0.68]],
  "2-1-2-1": [[0.04, 0.5], [0.16, 0.3], [0.16, 0.7], [0.25, 0.5], [0.34, 0.18], [0.34, 0.82], [0.44, 0.5]],
  "3-3": [[0.04, 0.5], [0.18, 0.2], [0.18, 0.5], [0.18, 0.8], [0.38, 0.2], [0.38, 0.5], [0.38, 0.8]],
  "1-3-2": [[0.04, 0.5], [0.15, 0.5], [0.27, 0.18], [0.27, 0.5], [0.27, 0.82], [0.41, 0.34], [0.41, 0.66]],
};

const CLAVE_ACTUAL = "pizarraF7.actual";
const PISTAS = {
  mover: "Toca una ficha sin moverla para ponerle nombre y dorsal.",
  run: "Arrastra sobre el campo para dibujar una carrera (línea continua).",
  pass: "Arrastra sobre el campo para dibujar un pase (línea discontinua).",
  goma: "Toca una flecha para borrarla.",
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const equipo = (f, espejo) => FORMACIONES[f].map(([x, y], i) => ({ x: espejo ? 1 - x : x, y: espejo ? 1 - y : y, n: i + 1, name: "" }));
const nuevo = () => ({ a: equipo("2-3-1"), b: equipo("3-2-1", true), ball: { x: 0.5, y: 0.5 }, arrows: [], showB: true, fa: "2-3-1", fb: "3-2-1", steps: [] });
const cp = (o) => JSON.parse(JSON.stringify(o));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const cl = (v) => Math.max(-0.02, Math.min(1.02, v));

function valido(s) {
  return s && Array.isArray(s.a) && s.a.length === 7 && Array.isArray(s.b) && s.b.length === 7 && s.ball;
}

export function crearPizarra(root) {
  const $ = (s) => root.querySelector(s);
  const svg = $(".pt-pitch"), gF = $(".pt-field"), gA = $(".pt-arrows"), gT = $(".pt-tokens");

  let S = nuevo(), hist = [], tool = "mover", sel = null, vert = false, drag = null, cur = -1, playing = false, raf = 0;
  let plantilla = [];
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE_ACTUAL));
    if (valido(s)) S = s;
  } catch {
    // Sin estado guardado: se empieza de cero.
  }
  S.steps = S.steps || [];

  const map = (nx, ny) => (vert ? [20 + ny * 400, 20 + (1 - nx) * 600] : [20 + nx * 600, 20 + ny * 400]);
  const unmap = (x, y) => (vert ? [(620 - y) / 600, (x - 20) / 400] : [(x - 20) / 600, (y - 20) / 400]);
  const snap = () => {
    hist.push(JSON.stringify(S));
    if (hist.length > 80) hist.shift();
  };
  const persist = () => {
    if (playing) return;
    try {
      localStorage.setItem(CLAVE_ACTUAL, JSON.stringify(S));
    } catch {
      // Navegador sin almacenamiento: la pizarra funciona igual.
    }
  };
  const say = (t) => ($(".pt-hint").textContent = t);

  function drawField() {
    svg.setAttribute("viewBox", vert ? "0 0 440 640" : "0 0 640 440");
    let st = "";
    for (let i = 0; i < 10; i++) st += `<rect x="${20 + i * 60}" y="20" width="60" height="400" fill="${i % 2 ? "#2f8a3e" : "#349645"}"/>`;
    const L = 'fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.5"';
    gF.setAttribute("transform", vert ? "translate(0 640) rotate(-90)" : "");
    gF.innerHTML = `<rect x="0" y="0" width="640" height="440" fill="#276f33"/>${st}
 <rect x="20" y="20" width="600" height="400" ${L}/><line x1="320" y1="20" x2="320" y2="420" ${L}/>
 <circle cx="320" cy="220" r="60" ${L}/><circle cx="320" cy="220" r="3.5" fill="#fff"/>
 <rect x="20" y="90" width="120" height="260" ${L}/><rect x="500" y="90" width="120" height="260" ${L}/>
 <rect x="20" y="160" width="40" height="120" ${L}/><rect x="580" y="160" width="40" height="120" ${L}/>
 <circle cx="110" cy="220" r="3.5" fill="#fff"/><circle cx="530" cy="220" r="3.5" fill="#fff"/>
 <rect x="5" y="190" width="15" height="60" ${L}/><rect x="620" y="190" width="15" height="60" ${L}/>
 <path d="M20 30A10 10 0 0 0 30 20M610 20A10 10 0 0 0 620 30M620 410A10 10 0 0 0 610 420M30 420A10 10 0 0 0 20 410" ${L}/>`;
  }

  function tok(p, k, gk, col) {
    const [x, y] = map(p.x, p.y), on = sel === k;
    const fill = gk ? (k[0] === "a" ? "#f2c230" : "#9b59d0") : col;
    const tc = gk && k[0] === "a" ? "#1b1b1b" : "#fff";
    return `<g class="pt-tk${drag && drag.k === k ? " drag" : ""}" data-k="${k}" transform="translate(${x} ${y})">
 <circle r="22" fill="transparent"/><ellipse cx="0" cy="15" rx="15" ry="4" fill="#000" opacity=".25"/>
 <circle r="17" fill="${fill}" stroke="${on ? "#ffd43b" : "#fff"}" stroke-width="${on ? 4 : 2.5}"/>
 <text fill="${tc}">${esc(p.n)}</text>${p.name ? `<text class="nm" y="31">${esc(p.name)}</text>` : ""}</g>`;
  }

  const getSel = () => (sel ? (S[sel[0]] || [])[+sel.slice(1)] : null);

  function render() {
    gA.innerHTML = S.arrows
      .map((r, i) => {
        const [x1, y1] = map(...r.a), [x2, y2] = map(...r.b), p = r.t === "pass";
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${p ? "#ffd43b" : "#fff"}" stroke-width="3.5" stroke-linecap="round" ${p ? 'stroke-dasharray="10 8"' : ""} marker-end="url(#${p ? "ptPass" : "ptRun"})"/>
  <line data-k="r${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="22" style="cursor:${tool === "goma" ? "pointer" : "inherit"}"/>`;
      })
      .join("");
    let h = S.a.map((p, i) => tok(p, "a" + i, i === 0, "#d81c34")).join("");
    if (S.showB) h += S.b.map((p, i) => tok(p, "b" + i, i === 0, "#1f5fd1")).join("");
    const [bx, by] = map(S.ball.x, S.ball.y);
    h += `<g class="pt-tk${drag && drag.k === "ball" ? " drag" : ""}" data-k="ball" transform="translate(${bx} ${by})"><circle r="18" fill="transparent"/><circle r="8" fill="url(#ptBall)" stroke="#1b1b1b" stroke-width="1.5"/><path d="M-3-2l3-2.5 3 2.5-1.2 3.4h-3.6z" fill="#1b1b1b"/></g>`;
    gT.innerHTML = h;
    $(".pt-fa").value = S.fa || "";
    $(".pt-fb").value = S.fb || "";
    $(".pt-showb").checked = S.showB;
    renderSteps();
    const p = getSel();
    $(".pt-selform").hidden = !p;
    $(".pt-selempty").hidden = !!p;
    $(".pt-plantilla-row").hidden = !p || sel[0] !== "a" || plantilla.length === 0;
    if (p && document.activeElement !== $(".pt-selname") && document.activeElement !== $(".pt-selnum")) {
      $(".pt-selnum").value = p.n;
      $(".pt-selname").value = p.name;
    }
    persist();
  }

  function pt(e) {
    const m = svg.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    const [x, y] = unmap(q.x, q.y);
    return [cl(x), cl(y)];
  }

  const on = (el, ev, fn) => {
    el.addEventListener(ev, fn);
    limpiezas.push(() => el.removeEventListener(ev, fn));
  };
  const limpiezas = [];

  on(svg, "pointerdown", (e) => {
    const t = e.target.closest("[data-k]"), k = t && t.dataset.k, [x, y] = pt(e);
    if (tool === "goma") {
      if (k && k[0] === "r") {
        snap();
        S.arrows.splice(+k.slice(1), 1);
        render();
      }
      return;
    }
    if (tool === "mover") {
      if (!k || k[0] === "r") return;
      svg.setPointerCapture(e.pointerId);
      snap();
      const o = k === "ball" ? S.ball : S[k[0]][+k.slice(1)];
      drag = { k, o, dx: o.x - x, dy: o.y - y, sx: e.clientX, sy: e.clientY, moved: false };
      return;
    }
    svg.setPointerCapture(e.pointerId);
    snap();
    S.arrows.push({ a: [x, y], b: [x, y], t: tool });
    drag = { arrow: S.arrows[S.arrows.length - 1] };
    render();
  });
  on(svg, "pointermove", (e) => {
    if (!drag) return;
    const [x, y] = pt(e);
    if (drag.arrow) {
      drag.arrow.b = [x, y];
      render();
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
    drag.moved = true;
    drag.o.x = cl(x + drag.dx);
    drag.o.y = cl(y + drag.dy);
    render();
  });
  const end = () => {
    if (!drag) return;
    if (drag.arrow) {
      const r = drag.arrow;
      if (Math.hypot(r.b[0] - r.a[0], (r.b[1] - r.a[1]) * 0.67) < 0.025) {
        S.arrows.pop();
        hist.pop();
      }
    } else if (!drag.moved) {
      hist.pop();
      if (drag.k !== "ball") {
        sel = sel === drag.k ? null : drag.k;
        if (sel) setTimeout(() => $(".pt-selname")?.focus({ preventScroll: true }), 0);
      }
    }
    drag = null;
    render();
  };
  on(svg, "pointerup", end);
  on(svg, "pointercancel", end);

  root.querySelectorAll("[data-tool]").forEach((b) =>
    on(b, "click", () => {
      tool = b.dataset.tool;
      root.querySelectorAll("[data-tool]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      say(PISTAS[tool]);
      render();
    })
  );
  const deshacer = () => {
    if (hist.length && !playing) {
      S = JSON.parse(hist.pop());
      S.steps = S.steps || [];
      cur = Math.min(cur, S.steps.length - 1);
      render();
    }
  };
  on($(".pt-undo"), "click", deshacer);
  on(document, "keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "z" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault();
      deshacer();
    }
  });
  on($(".pt-clear"), "click", () => {
    if (S.arrows.length) {
      snap();
      S.arrows = [];
      render();
    }
  });
  on($(".pt-reset"), "click", () => {
    if (playing) stop();
    snap();
    S = nuevo();
    sel = null;
    cur = -1;
    render();
  });

  const opts = Object.keys(FORMACIONES).map((f) => `<option value="${f}">${f}</option>`).join("");
  $(".pt-fa").innerHTML = '<option value="">Libre</option>' + opts;
  $(".pt-fb").innerHTML = '<option value="">Libre</option>' + opts;
  const applyF = (t, f) => {
    if (!f) return;
    snap();
    const nw = equipo(f, t === "b");
    S[t].forEach((p, i) => {
      p.x = nw[i].x;
      p.y = nw[i].y;
    });
    S["f" + t] = f;
    render();
  };
  on($(".pt-fa"), "change", (e) => applyF("a", e.target.value));
  on($(".pt-fb"), "change", (e) => applyF("b", e.target.value));
  on($(".pt-showb"), "change", (e) => {
    snap();
    S.showB = e.target.checked;
    if (!S.showB && sel && sel[0] === "b") sel = null;
    render();
  });
  on($(".pt-selname"), "input", (e) => {
    const p = getSel();
    if (p) {
      p.name = e.target.value;
      render();
    }
  });
  on($(".pt-selnum"), "input", (e) => {
    const p = getSel();
    if (p) {
      p.n = e.target.value.slice(0, 2);
      render();
    }
  });
  on($(".pt-plantilla"), "change", (e) => {
    const p = getSel(), j = plantilla.find((x) => x.id === e.target.value);
    e.target.value = "";
    if (!p || !j) return;
    snap();
    p.n = j.dorsal ?? p.n;
    p.name = j.nombre.slice(0, 14);
    $(".pt-selnum").value = p.n;
    $(".pt-selname").value = p.name;
    render();
  });

  // ---- Animación por pasos ----
  const cap = () => ({ a: S.a.map((p) => [p.x, p.y]), b: S.b.map((p) => [p.x, p.y]), ball: [S.ball.x, S.ball.y], arrows: cp(S.arrows) });
  const put = (st) => {
    S.a.forEach((p, i) => {
      p.x = st.a[i][0];
      p.y = st.a[i][1];
    });
    S.b.forEach((p, i) => {
      p.x = st.b[i][0];
      p.y = st.b[i][1];
    });
    S.ball.x = st.ball[0];
    S.ball.y = st.ball[1];
    S.arrows = cp(st.arrows);
  };
  let liveIdx = -1, stepsSig = "";
  function renderSteps() {
    const sig = S.steps.length + "|" + cur + "|" + liveIdx + "|" + playing;
    if (sig === stepsSig) return;
    stepsSig = sig;
    $(".pt-steps").innerHTML = S.steps.length
      ? S.steps.map((s, i) => `<button type="button" class="pt-chip${i === cur ? " on" : ""}${i === liveIdx ? " live" : ""}" data-step="${i}" aria-label="Ir al paso ${i + 1}">${i + 1}</button>`).join("")
      : '<span class="pt-none">Sin pasos todavía</span>';
    $(".pt-play").textContent = playing ? "❚❚" : "▶";
    $(".pt-play").setAttribute("aria-label", playing ? "Parar" : "Reproducir");
  }
  on($(".pt-addstep"), "click", () => {
    if (playing) return;
    snap();
    S.steps.push(cap());
    cur = S.steps.length - 1;
    render();
    say(S.steps.length === 1 ? "Paso 1 guardado. Ahora mueve las fichas y guarda el paso 2." : `Paso ${S.steps.length} guardado. Dale a ▶ para verlo en movimiento.`);
  });
  on($(".pt-delstep"), "click", () => {
    if (playing || !S.steps.length) return;
    snap();
    const i = cur >= 0 ? cur : S.steps.length - 1;
    S.steps.splice(i, 1);
    cur = Math.min(i, S.steps.length - 1);
    if (cur >= 0) put(S.steps[cur]);
    render();
    say(`Paso ${i + 1} quitado.`);
  });
  on($(".pt-steps"), "click", (e) => {
    const b = e.target.closest("[data-step]");
    if (!b || playing) return;
    snap();
    cur = +b.dataset.step;
    put(S.steps[cur]);
    render();
    say(`Estás en el paso ${cur + 1}. Si mueves fichas aquí, guarda un paso nuevo para conservarlas.`);
  });
  function stop() {
    cancelAnimationFrame(raf);
    playing = false;
    liveIdx = -1;
    svg.classList.remove("playing");
    cur = S.steps.length - 1;
    if (cur >= 0) put(S.steps[cur]);
    render();
  }
  function play() {
    if (playing) {
      stop();
      return;
    }
    if (S.steps.length < 2) {
      say("Necesitas al menos 2 pasos: coloca fichas, «Guardar paso», muévelas y vuelve a guardar.");
      return;
    }
    sel = null;
    playing = true;
    svg.classList.add("playing");
    cur = -1;
    const dur = +$(".pt-speed").value, hold = 280, seg = dur + hold, n = S.steps.length - 1;
    let t0 = null;
    put(S.steps[0]);
    const frame = (now) => {
      if (!playing) return;
      if (t0 === null) t0 = now;
      const el = now - t0, i = Math.floor(el / seg);
      if (i >= n) {
        stop();
        say("Fin de la jugada. Toca ▶ para verla otra vez.");
        return;
      }
      const A = S.steps[i], B = S.steps[i + 1], k = Math.max(0, (el - i * seg - hold) / dur), e2 = ease(Math.min(1, k));
      S.a.forEach((p, j) => {
        p.x = lerp(A.a[j][0], B.a[j][0], e2);
        p.y = lerp(A.a[j][1], B.a[j][1], e2);
      });
      S.b.forEach((p, j) => {
        p.x = lerp(A.b[j][0], B.b[j][0], e2);
        p.y = lerp(A.b[j][1], B.b[j][1], e2);
      });
      const kb = Math.min(1, k);
      S.ball.x = lerp(A.ball[0], B.ball[0], kb);
      S.ball.y = lerp(A.ball[1], B.ball[1], kb);
      S.arrows = k <= 0 ? cp(A.arrows) : [];
      liveIdx = k <= 0 ? i : i + 1;
      render();
      raf = requestAnimationFrame(frame);
    };
    render();
    raf = requestAnimationFrame(frame);
  }
  on($(".pt-play"), "click", play);

  const ro = new ResizeObserver(() => {
    const v = $(".pt-pitchbox").clientWidth < 620;
    if (v !== vert) {
      vert = v;
      drawField();
      render();
    }
  });
  drawField();
  render();
  ro.observe($(".pt-pitchbox"));

  return {
    // Estado actual (con sus pasos) como texto, para guardarlo como jugada.
    estado: () => JSON.stringify(S),
    cargar(json) {
      const s = JSON.parse(json);
      if (!valido(s)) throw new Error("La jugada no tiene un formato válido.");
      if (playing) stop();
      snap();
      S = s;
      S.steps = S.steps || [];
      sel = null;
      cur = -1;
      render();
      say("Jugada cargada.");
    },
    // Jugadores de la plantilla para asignarlos a las fichas rojas.
    setPlantilla(lista) {
      plantilla = lista;
      $(".pt-plantilla").innerHTML =
        '<option value="">Elegir de la plantilla…</option>' +
        lista.map((j) => `<option value="${esc(j.id)}">${j.dorsal != null ? esc(j.dorsal) + " · " : ""}${esc(j.nombre)}</option>`).join("");
      render();
    },
    destruir() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      limpiezas.forEach((f) => f());
    },
  };
}
