/**
 * web/before_after.js — TAVANAverse Beauty Before/After Comparison Slider (Roadmap v2)
 */
export class BeforeAfterSlider {
  /**
   * @param {HTMLElement} container
   * @param {HTMLImageElement|ImageBitmap|HTMLCanvasElement} before
   * @param {HTMLImageElement|ImageBitmap|HTMLCanvasElement} after
   */
  constructor(container, before, after) {
    this.container = container;
    this.before = before;
    this.after = after;
    this.pos = 0.5; // 0..1
    this._drag = false;
    this._build();
    this._bind();
    this.render();
  }

  _build() {
    const w = this.before.width || 800;
    const h = this.before.height || 600;
    this.canvas = document.createElement("canvas");
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.cssText =
      "max-width:100%;height:auto;display:block;touch-action:none;cursor:ew-resize;border-radius:12px;border:1px solid rgba(212,175,55,0.3);box-shadow:0 10px 30px rgba(0,0,0,0.5);";
    this.container.innerHTML = "";
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
  }

  _bind() {
    const move = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const x = clientX - r.left;
      this.pos = Math.max(0, Math.min(1, x / r.width));
      this.render();
    };

    this.canvas.addEventListener("pointerdown", (e) => {
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if not supported
      }
      this._drag = true;
      move(e);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (this._drag) move(e);
    });

    this.canvas.addEventListener("pointerup", () => {
      this._drag = false;
    });

    this.canvas.addEventListener("pointercancel", () => {
      this._drag = false;
    });
  }

  render() {
    const { ctx, canvas, before, after, pos } = this;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // After (Full)
    ctx.drawImage(after, 0, 0, w, h);

    // Before (Clipped up to splitX)
    const splitX = Math.round(w * pos);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, splitX, h);
    ctx.clip();
    ctx.drawImage(before, 0, 0, w, h);
    ctx.restore();

    // Golden divider line
    ctx.strokeStyle = "#D4AF37";
    ctx.lineWidth = Math.max(2, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, h);
    ctx.stroke();

    // Handle circle
    const r = Math.max(14, w * 0.025);
    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.arc(splitX, h / 2, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0B0B0F";
    ctx.font = `${Math.round(r * 1.1)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("⇔", splitX, h / 2);
  }
}
