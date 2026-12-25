(() => {
  const byId = id => document.getElementById(id);
  const offset = byId("offset"), limit = byId("limit");
  if (offset && limit) {
    const draw = () => {
      const x = Number(offset.value), threshold = Number(limit.value);
      const intersection = Math.max(0, 100 - x);
      const union = 200 - intersection;
      const suppress = 100 * intersection > threshold * union;
      byId("moving").setAttribute("x", 10 + x);
      byId("dx").textContent = x + " px";
      byId("cutoff").textContent = (threshold / 100).toFixed(2);
      byId("decision").textContent = "IoU = " + (intersection / union).toFixed(3)
        + (suppress ? "　只保留蓝框" : "　两个框都保留");
    };
    [offset, limit].forEach(el => el.addEventListener("input", draw));
    draw();
  }
  for (const holder of document.querySelectorAll("[data-photo]")) {
    const img = new Image();
    img.alt = holder.dataset.alt;
    img.onload = () => holder.prepend(img);
    holder.textContent = img.alt;
    img.src = "media/" + holder.dataset.photo;
  }
})();

(() => {
  const el = name => document.getElementById(name);
  const listen = (names, paint) => {
    if (!el(names[0])) return;
    for (const name of names) el(name).addEventListener("input", paint);
    paint();
  };
  function even(value) {
    const n = Math.floor(value);
    return value - n === 0.5 ? n + n % 2 : Math.round(value);
  }
  listen(["fw", "fh"], () => {
    const w = +el("fw").value, h = +el("fh").value;
    const scale = 640 / Math.max(w, h);
    const width = Math.max(1, even(w * scale)), height = Math.max(1, even(h * scale));
    const x = Math.floor((640-width)/2), y = Math.floor((640-height)/2);
    el("fw-out").textContent = w + " px";
    el("fh-out").textContent = h + " px";
    for (const [key, value] of Object.entries({x,y,width,height})) {
      el("fit-area").setAttribute(key, value * 220 / 640);
    }
    el("fit-report").textContent = "有效画面 " + width + " × " + height +
      "，缩放 " + scale.toFixed(4) + " 倍。补边像素：左 " + x + "，右 " + (640-x-width) +
      "，上 " + y + "，下 " + (640-y-height) + "。";
  });
  listen(["z", "threshold"], () => {
    const z = el("z").value / 100, threshold = el("threshold").value / 100;
    const p = 1 / (1 + Math.exp(-z));
    el("z-out").textContent = z.toFixed(2);
    el("threshold-out").textContent = threshold.toFixed(2);
    el("probability").textContent = "sigmoid(z) = " + p.toFixed(5) +
      (p >= threshold ? "　保留候选" : "　低于阈值，丢弃");
  });
  listen(["eval-choice"], () => {
    const choice = el("eval-choice").value;
    const [tp,fp,fn] = {"0.10":[2,3,3],"0.25":[1,1,4],"0.35":[1,0,4],"0.70":[0,0,5]}[choice];
    el("eval-counts").textContent = "正确 " + tp + "　误检 " + fp + "　漏检 " + fn;
    const precision = tp+fp ? Math.round(100*tp/(tp+fp)) + "%" : "未定义";
    el("eval-metrics").textContent = "精确率 " + precision + "　召回率 " + 100*tp/(tp+fn) + "%";
    const img = el("eval-image");
    img.onload = () => { img.hidden = false; };
    img.onerror = () => { img.hidden = true; };
    img.src = "media/desk-" + choice + ".png";
  });
})();
