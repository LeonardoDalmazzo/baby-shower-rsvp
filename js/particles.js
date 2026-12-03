// A posição de cada brilho depende apenas da cena, da viewport e do progresso.
function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const BURST_POSITIONS = [
  [.18, .30, .05], [.78, .25, .19], [.83, .68, .34],
  [.22, .75, .45], [.53, .17, .54], [.62, .83, .66],
];

function makeEffects() {
  const random = seededRandom(52748);
  const bursts = BURST_POSITIONS.map(([x, y, start]) => ({
    x, y, start,
    rays: Array.from({ length: 10 }, (_, index) => ({
      angle: (index + random() * .65) * Math.PI / 5,
      distance: .054 + random() * .08,
      size: .9 + random() * 1.25,
      color: index % 3,
    })),
  }));
  const stars = Array.from({ length: 74 }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const radius = .72 + random() * .4;

    return {
      x: .5 + Math.cos(angle) * radius * .45,
      y: .5 + Math.sin(angle) * radius * .45,
      start: random() * .74,
      duration: .18 + random() * .23,
      size: .7 + random() * 2.8,
      color: index % 3,
      twinkle: index % 3 === 0,
    };
  });
  return { bursts, stars };
}

function drawSpark(context, x, y, size) {
  const inset = size * .22;
  context.beginPath();
  context.moveTo(x, y - size);
  context.quadraticCurveTo(x + inset, y - inset, x + size, y);
  context.quadraticCurveTo(x + inset, y + inset, x, y + size);
  context.quadraticCurveTo(x - inset, y + inset, x - size, y);
  context.quadraticCurveTo(x - inset, y - inset, x, y - size);
  context.fill();
}

export function createCelebration(stage, canvas) {
  const context = canvas.getContext("2d");
  if (!context) return { invalidateSize() {}, render() {} };

  const { bursts, stars } = makeEffects();
  const styles = getComputedStyle(stage);
  const colors = ["--gold", "--cream", "--orange-light"].map((token) => styles.getPropertyValue(token).trim());
  let needsResize = true;
  let width = 0;
  let height = 0;

  function resize() {
    const density = Math.min(window.devicePixelRatio || 1, 1.75);
    width = stage.clientWidth;
    height = stage.clientHeight;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    needsResize = false;
  }

  function render(progress) {
    if (progress === null) {
      canvas.hidden = true;
      return;
    }

    if (needsResize) resize();
    canvas.hidden = false;
    context.clearRect(0, 0, width, height);

    const length = Math.min(width, height);
    const unit = Math.max(.74, Math.min(length / 650, 1.7));
    const envelope = Math.min(1, progress * 12, (1 - progress) * 6);

    for (const star of stars) {
      const age = (progress - star.start) / star.duration;
      if (age <= 0 || age >= 1) continue;
      const glow = Math.sin(age * Math.PI);
      const x = star.x * width;
      const y = star.y * height - age * 10 * unit;
      const size = star.size * unit;

      context.fillStyle = colors[star.color];
      context.globalAlpha = glow * envelope * .78;
      if (star.twinkle) {
        drawSpark(context, x, y, size * (1.3 + glow));
      } else {
        context.beginPath();
        context.arc(x, y, size * .58, 0, Math.PI * 2);
        context.fill();
      }
    }

    for (const burst of bursts) {
      const age = (progress - burst.start) / .36;
      if (age <= 0 || age >= 1) continue;
      const x = burst.x * width;
      const y = burst.y * height;
      const spread = 1 - (1 - age) ** 2;
      const flashRadius = (7 + spread * 19) * unit;
      const flash = context.createRadialGradient(x, y, 0, x, y, flashRadius);
      flash.addColorStop(0, colors[1]);
      flash.addColorStop(1, "transparent");
      context.globalAlpha = Math.max(0, 1 - age * 3) * .35 * envelope;
      context.fillStyle = flash;
      context.fillRect(x - flashRadius, y - flashRadius, flashRadius * 2, flashRadius * 2);

      context.lineCap = "round";
      for (const ray of burst.rays) {
        const dx = Math.cos(ray.angle) * ray.distance * length * spread;
        const dy = Math.sin(ray.angle) * ray.distance * length * spread;
        const fall = age * age * 13 * unit;
        context.globalAlpha = Math.sin(age * Math.PI) * envelope * .9;
        context.strokeStyle = colors[ray.color];
        context.lineWidth = ray.size * unit;
        context.beginPath();
        context.moveTo(x + dx * .72, y + dy * .72 + fall);
        context.lineTo(x + dx, y + dy + fall);
        context.stroke();
      }
    }
    context.globalAlpha = 1;
  }

  return {
    invalidateSize() { needsResize = true; },
    render,
  };
}
