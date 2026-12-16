(() => {
  "use strict";

  const columns = "sku;name;category;store;region;date;packQty;packUnit;priceType;price;stock;updatedHoursAgo".split(";");
  const maxBytes = 5 * 1024 * 1024, maxRows = 5000;
  const labels = {
    drop: "Снижение цены", pack: "Смена фасовки", card: "Цена по карте",
    out_of_stock: "Нет в наличии", stale: "Устарел", restocked: "Снова в наличии",
    below: "Ниже порога", up: "Рост цены", same: "Без изменений",
    new: "Новый товар", missing: "Нет строки"
  };
  const statusLabel = r => r.status === "card" && r.priceType === "базовая" ? "Смена типа цены" : labels[r.status];
  const keyOf = row => JSON.stringify([row.sku, row.store, row.region]);
  const cents = price => Math.round(price * 100);
  const targetUnit = unit => unit === "шт" ? 1 : 100;
  const basis = row => `${targetUnit(row.packUnit)} ${row.packUnit}`;
  const unitPrice = row => row.price * targetUnit(row.packUnit) / row.packQty;
  const price = n => Number(n.toFixed(2)).toString();
  const money = n => price(n) + " ₽";
  const signed = n => n > 0 ? "+" : "";
  const stamp = date => date.split("-").reverse().join(".");
  const pack = p => `${p.packQty} ${p.packUnit}`;
  const deltaMoney = row => `${signed(row.delta)}${money(row.delta)}`;
  const falseSignal = status => status === "pack" || status === "card";
  const ink = status => status === "drop" ? "mint" : falseSignal(status) ? "gold" : "";
  // Проценты считаем до округления цены за единицу. Сравнение порога идёт в копейках.
  function percentage(previous, current, unit = false) {
    if (!previous || !current || (unit && previous.packUnit !== current.packUnit)) return null;
    const a = BigInt(cents(previous.price)) * BigInt(unit ? current.packQty : 1);
    const b = BigInt(cents(current.price)) * BigInt(unit ? previous.packQty : 1);
    const d = b - a;
    const tenth = ((d < 0n ? -d : d) * 1000n + a / 2n) / a;
    if (tenth === 0n && d !== 0n) return (d > 0n ? "+" : "-") + "<0.1%";
    return (d > 0n ? "+" : d < 0n ? "-" : "") + `${tenth / 10n}.${tenth % 10n}%`;
  }

  function classify(before, after, threshold) {
    if (!after) return "missing";
    if (after.updatedHoursAgo > 48) return "stale";
    if (after.stock === 0) return "out_of_stock";
    if (!before) return "new";
    if (before.stock === 0) return "restocked";
    if (before.priceType !== after.priceType) return "card";
    if (before.packQty !== after.packQty || before.packUnit !== after.packUnit) return "pack";
    const old = cents(before.price), diff = old - cents(after.price);
    if (diff === 0) return "same";
    if (diff < 0) return "up";
    return diff * 100 >= threshold * old ? "drop" : "below";
  }
  function indexed(rows) {
    if (!Array.isArray(rows) || !rows.length) throw Error("Нет строк с товарами.");
    const map = new Map();
    for (const p of rows) {
      if (p.date !== rows[0].date) throw Error("В одном CSV должна быть одна дата.");
      const key = keyOf(p);
      if (map.has(key)) throw Error("Повторяется связка SKU, магазина и региона: " + p.sku + ". Оставьте одну строку.");
      map.set(key, p);
    }
    return map;
  }
  function compare(oldList, newList, threshold = 10) {
    if (!Number.isInteger(threshold) || threshold < 5 || threshold > 30) throw Error("Укажите порог от 5 до 30%.");
    const a = indexed(oldList), b = indexed(newList);
    if (oldList[0].date >= newList[0].date) throw Error("Дата «Стало» должна быть позже даты «Было». Проверьте порядок файлов.");
    const result = [];
    for (const key of new Set([...a.keys(), ...b.keys()])) {
      const before = a.get(key), after = b.get(key);
      const cur = after || before;
      result.push({
        ...cur, before, after, history: [before, after].filter(Boolean),
        status: classify(before, after, threshold),
        delta: before && after ? (cents(after.price) - cents(before.price)) / 100 : null,
        deltaPct: percentage(before, after), unitPct: percentage(before, after, true)
      });
    }
    return result;
  }

  function fromDemo(data, dayIndex) {
    return data.map(item => {
      const {history, ...info} = item;
      return {...info, ...history[dayIndex]};
    });
  }

  // Поля в кавычках допускают разделители и удвоенные кавычки. Потеря колонки считается ошибкой.
  function splitTable(text, separator) {
    const rows = [];
    let field = "", line = [], inQuotes = false, closed = false;
    const save = () => {
      const value = field.trim();
      if (value.length > 480 || [...value].length > 240) throw Error(`Строка ${rows.length + 1}: значение длиннее 240 символов.`);
      if (line.length >= columns.length) throw Error(`Строка ${rows.length + 1}: лишняя колонка. Цену с запятой возьмите в кавычки.`);
      line.push(value);
      field = "";
      closed = false;
    };
    for (let i = 0; i <= text.length; i++) {
      const c = i === text.length ? "\n" : text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else { inQuotes = false; closed = true; }
        } else field += c;
      } else if (c === '"') {
        if (field.trim() || closed) throw Error(`Строка ${rows.length + 1}: проверьте кавычки.`);
        field = "";
        inQuotes = true;
      } else if (c === separator) save();
      else if (c === "\n" || c === "\r") {
        save();
        if (line.length > 1 || line[0]) rows.push(line);
        line = [];
        if (c === "\r" && text[i + 1] === "\n") i++;
        if (rows.length > maxRows + 1) throw Error("Оставьте до 5 000 товаров в каждом CSV.");
      } else if (closed && !/\s/.test(c)) throw Error(`Строка ${rows.length + 1}: лишние символы после кавычек.`);
      else field += c;
    }
    if (inQuotes) throw Error("Не закрыты кавычки в CSV.");
    return rows;
  }
  function parseCSV(raw) {
    if (typeof raw !== "string" || !raw.trim()) throw Error("Файл пуст.");
    if (raw.length > maxBytes || new TextEncoder().encode(raw).length > maxBytes) throw Error("Файл больше 5 МБ.");
    const text = raw.replace(/^\uFEFF/, "").trimStart();
    const first = text.split(/[\r\n]/, 1)[0];
    const records = splitTable(text, first.includes(";") ? ";" : ",");
    const header = records.shift() || [];
    if (header.length !== columns.length || !columns.every(name => header.includes(name)))
      throw Error("Нужны все 12 колонок из примера без повторов и лишних полей. Используйте запятые или точки с запятой.");
    const rows = records.map((fields, i) => {
      const fail = reason => { throw Error(`Строка ${i + 2}: ${reason}.`); };
      if (fields.length !== header.length) fail("ожидается 12 полей");
      const rec = Object.fromEntries(header.map((k, j) => [k, fields[j]]));
      for (const k of columns) {
        if (!rec[k]) fail("пустое поле " + k);
        if (/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufffd]/u.test(rec[k]))
          fail("проверьте кодировку и непечатаемые символы в " + k);
      }
      for (const k of ["stock", "packQty", "updatedHoursAgo", "price"]) {
        const amount = k === "price";
        if (!(amount ? /^\d+(?:[,.]\d{1,2})?$/ : /^\d+$/).test(rec[k])) fail("неверный формат " + k);
        const n = Number(rec[k].replace(",", "."));
        if (n > 1e9 || ((amount || k === "packQty") && !n)) fail("недопустимое значение " + k);
        rec[k] = n;
      }
      if (!["базовая", "карта"].includes(rec.priceType)) fail("тип цены: базовая или карта");
      if (!["г", "мл", "шт"].includes(rec.packUnit)) fail("единица: г, мл или шт");
      if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(rec.date) || !Number.isFinite(Date.parse(rec.date)) ||
          new Date(rec.date).toISOString().slice(0, 10) !== rec.date) fail("нужна реальная дата в формате ГГГГ-ММ-ДД");
      return rec;
    });
    indexed(rows);
    return rows;
  }
  function fieldCSV(value) {
    if (value == null) return "";
    let v = String(value);
    if (typeof value === "string" && /^[\s\u200B]*[=+\-@\t\r\n＝＋－＠]/u.test(v)) v = "'" + v;
    return /[";,\r\n]/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v;
  }
  function serialize(records) {
    return "\uFEFF" + records.map(row => row.map(fieldCSV).join(";")).join("\r\n") + "\r\n";
  }
  function sampleCSV(data, dayIndex) {
    return serialize([columns, ...fromDemo(data, dayIndex).map(o => columns.map(c => o[c]))]);
  }
  function asCSV(rows, threshold = 10) {
    const fmt = n => n == null ? null : Number(n.toFixed(6));
    return serialize([
      ["sku","name","category","store","region","beforeDate","afterDate","beforePrice","afterPrice",
       "priceChangeRub","priceChangePct","beforePack","afterPack","beforePriceType","afterPriceType",
       "beforeStock","afterStock","ageHours","beforeUnitBasis","afterUnitBasis","beforeUnitPrice",
       "afterUnitPrice","unitChangePct","status","event","thresholdPct","alert"],
      ...rows.map(r => {
        const {before: a, after: b} = r;
        return [r.sku,r.name,r.category,r.store,r.region,a?.date,b?.date,a?.price,b?.price,r.delta,
          a && b ? fmt((b.price / a.price - 1) * 100) : null,
          a && pack(a),b && pack(b),a?.priceType,b?.priceType,a?.stock,b?.stock,b?.updatedHoursAgo,
          a && basis(a),b && basis(b),a && fmt(unitPrice(a)),b && fmt(unitPrice(b)),
          r.unitPct != null ? fmt((unitPrice(b) / unitPrice(a) - 1) * 100) : null,
          r.status,statusLabel(r),threshold,r.status === "drop" ? "да" : "нет"];
      })
    ]);
  }
  function alertText(r, threshold) {
    const {before: a, after: b} = r;
    const heading = r.status === "drop" ? `Снижение цены: ${r.deltaPct}` :
      r.status === "pack" ? "Ложный сигнал: смена фасовки" :
      r.status === "card" ? "Ложный сигнал: разные типы цены" :
      r.status === "out_of_stock" ? "Нет в наличии · Цена в архиве" : labels[r.status];
    const lines = [heading, `${r.name} · ${r.sku}`, `${r.store} · ${r.region}`];
    if (a && b) lines.push(`${stamp(a.date)} -> ${stamp(b.date)}`, `${money(a.price)} -> ${money(b.price)} (${deltaMoney(r)})`);
    else lines.push(`${stamp(r.date)} · ${money(r.price)}`);
    if (a && b && r.status === "pack") {
      lines.push(`${pack(a)} -> ${pack(b)}`, r.unitPct == null ? "Разные единицы" : `Цена за ${basis(b)}: ${r.unitPct}`);
    } else if (a && b && r.status === "card") lines.push(`Тип цены: ${a.priceType} -> ${b.priceType}`);
    else lines.push(`${pack(r)} · ${r.priceType}`);
    if (b) lines.push(`В наличии: ${r.stock} шт. · Порог: ${threshold}%`);
    if (r.status === "stale") lines.push(`Возраст снимка: ${r.updatedHoursAgo} ч`);
    if (r.status !== "drop") lines.push("Сигнала о снижении нет.");
    return lines.join("\n");
  }

  if (typeof module !== "undefined" && module.exports)
    module.exports = {parseCSV, compare, asCSV, sampleCSV, fromDemo, alertText, classify};
  if (typeof document === "undefined") return;

  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  const paths = {
    search: "M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0",
    layers: "M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5",
    decline: "M2 5l7 7 4-4 9 10 M15 18h7v-7",
    shield: "M12 22c5-2 8-7 8-12V5l-8-3-8 3v5c0 5 3 10 8 12z M8 12l3 3 5-6",
    box: "M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7.5 4.5 16.5 9.5",
    clock: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0 M12 6v6l4 2",
    pin: "M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
    chevron: "M6 9l6 6 6-6", right: "M9 5l7 7-7 7", close: "M6 6l12 12M6 18 18 6",
    upload: "M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4",
    download: "M12 2v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4",
    file: "M14 2H5v20h14V7l-5-5zM14 2v5h5M8 12h8M8 16h8M12 12v4",
    copy: "M9 9h12v13H9zM15 5V2H3v14h2", lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
    plane: "M2 10 22 3l-5 18-6-5-3 3 1-6 7-6-9 5z", check:"M4 13l5 5L20 6",
    card: "M2 5h20v14H2zM2 10h20M6 15h4",
    bag: "M6 3h12l-1 5 2 13H5L7 8zM7 8h10M12 11c-2-1-5 5-1 6 3 1 6-5 2-6zM11 17l2-6",
    wash: "M5 2h14v20H5zM5 7h14M8 4.5h2M16.5 14a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0M8 14c3 2 5-2 8 0",
    cup: "M3 8h14v7c0 3-3 5-7 5s-7-2-7-5zM17 9h2a3 3 0 0 1 0 6h-2M7 2v3M12 2v3",
    bottle: "M9 2h6v6l3 4v10H6V12l3-4zM9 5h6M6 13h12M6 18h12",
    plus: "M12 5v14M5 12h14",
    rise: "M2 19l7-7 4 4 9-10 M15 6h7v7"
  };
  const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.box}"/></svg>`;
  document.querySelectorAll("i[data-icon]").forEach(i => { i.outerHTML = icon(i.dataset.icon); });
  const illustration = item => {
    if (item.sku === "SKU-950") return "wash";
    if (/чай/i.test(item.name)) return "cup";
    if (item.packUnit === "мл") return "bottle";
    if (item.packUnit === "г") return "bag";
    return "box";
  };
  const shortDate = date => Number(date.slice(-2)) + " " + ["янв","фев","мар","апр","май","июн","июл","авг","сен","окт","ноя","дек"][Number(date.slice(5, 7)) - 1];
  const unitText = p => {
    const n = unitPrice(p);
    if (n < 0.01) return "<0.01 ₽";
    const scale = n < 1 ? 100 : 10;
    const den = BigInt(p.packQty) * 100n;
    const numer = BigInt(cents(p.price)) * BigInt(targetUnit(p.packUnit) * scale);
    const rounded = (numer + den / 2n) / den;
    return money(Number(rounded) / scale);
  };
  const demo = window.RADAR_DEMO;
  const demoLists = [0,1,2].map(n => fromDemo(demo, n));
  let rows = [], visible = [], local = false, filter = "all", pageSize = 40, threshold = 10;
  let copyBuffer = "", toastTimer, usingExamples = false;
  const files = [null, null], slots = ["before", "after"], versions = [0, 0];
  const panel = $("detail"), manual = $("manual");
  function download(filename, contents) {
    const url = URL.createObjectURL(new Blob([contents], {type:"text/csv;charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function copy(value, trigger) {
    try {
      await navigator.clipboard.writeText(value);
      const toast = $("toast");
      (trigger.closest("dialog") || document.body).append(toast);
      toast.hidden = false;
      toast.textContent = "Скопировано";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.hidden = true; }, 2100);
    } catch {
      $("manualText").value = value;
      manual.showModal();
      $("manualText").focus();
      $("manualText").select();
    }
  }

  function chartPoints(values, left, right, top, bottom) {
    const min = Math.min(...values), max = Math.max(...values);
    return values.map((value, i) => [
      values.length === 1 ? (left + right) / 2 : left + i * (right - left) / (values.length - 1),
      max === min ? (top + bottom) / 2 : bottom - (value - min) / (max - min) * (bottom - top)
    ]);
  }
  function spark(r) {
    const points = chartPoints(r.history.map(p => p.price),3,64,5,21);
    const [x,y] = points[points.length - 1];
    return `<svg class="spark" aria-hidden="true" viewBox="0 0 68 26" fill="none"><path d="M3 25 ${points.map(([a,b]) => `L${a} ${b}`).join(" ")} L64 25Z" fill="currentColor" opacity=".08"/><polyline points="${points.join(" ")}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="3" fill="currentColor"/></svg>`;
  }
  function drawChart(r) {
    const list = r.history;
    const mixed = list.some(p => p.packUnit !== list[0].packUnit);
    function series(values, names, title, color) {
      const coords = chartPoints(values,65,363,40,86);
      const dots = coords.map(([x,y], i) => `<circle cx="${x}" cy="${y}" r="4.8" fill="${color}" stroke="#11161e" stroke-width="2"/>
        <text x="${x}" y="${y-13}" text-anchor="middle" fill="#ecf1f7" ${names[i].length > 11 ? 'textLength="108" lengthAdjust="spacingAndGlyphs"' : ""}>${esc(names[i])}</text>
        <text x="${x}" y="115" text-anchor="middle" fill="#adb9c7">${shortDate(list[i].date)}</text>`).join("");
      return `<div class="series"><span><i class="swatch" aria-hidden="true"></i>${esc(title)}</span>
        <svg viewBox="0 0 428 126" role="img" aria-label="${esc(title + ": " + names.join(", "))}">
        <path stroke="#2b3541" fill="none" d="M12 40H416 M12 63H416 M12 86H416" stroke-dasharray="4 5"/>
        <polyline stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${coords.join(" ")}" fill="none"/>${dots}</svg></div>`;
    }
    const retail = series(list.map(p => p.price), list.map(p => money(p.price)), "Цена на полке", "#74d8c0");
    const adjusted = mixed ? '<p class="muted">Единицы измерения изменились. Общей шкалы для них нет.</p>' :
      series(list.map(unitPrice),list.map(unitText),"Цена за " + basis(r), "#fcbd56");
    return `<div class="history">${retail}${adjusted}</div>`;
  }
  function reasoning(r) {
    const {before: a, after: b} = r;
    switch (r.status) {
      case "drop": return `Фасовка и тип цены совпадают. Снижение достигает порога ${threshold}%, товар есть в обоих снимках.`;
      case "card": return `Условия изменились: ${a.priceType} -> ${b.priceType}. Сравнивать их как обычную скидку нельзя.`;
      case "pack": return r.unitPct == null ? "Разные единицы измерения. Проверьте соответствие товаров вручную." :
        `Фасовка: ${pack(a)} -> ${pack(b)}. На полке ${r.deltaPct}, за ${basis(r)} ${r.unitPct}. Смена упаковки не запускает сигнал.`;
      case "stale": return `Данным ${r.updatedHoursAgo} ч. Допустимо до 48 часов включительно. Сначала обновите выгрузку.`;
      case "out_of_stock": return "Остаток нулевой. Цена и история сохранены в архиве. Сигнала о снижении нет.";
      case "new": return "В старой выгрузке этой позиции нет. Для сравнения нужна ещё одна дата.";
      case "missing": return "В новом файле нет строки с этой связкой SKU, магазина и региона. Остаток неизвестен.";
      case "restocked": return "В прошлом снимке товара не было в наличии. Подождите ещё одну цену при наличии.";
      case "below": return `Снижение меньше порога ${threshold}%. Порог проверяем до округления.`;
      case "up": return "Цена выросла. Уведомления настроены только на снижение.";
      default: return "Цена не изменилась. Уведомлять о снижении нечего.";
    }
  }
  function badge(r, expanded = false) {
    const label = expanded && falseSignal(r.status) ? (r.status === "pack" ? "Ложный сигнал: смена фасовки" : "Ложный сигнал: разные типы цены") : statusLabel(r);
    const name = ({pack:"shield",card:"card",drop:"decline",out_of_stock:"box",stale:"clock",new:"plus",up:"rise",restocked:"box"})[r.status];
    return `<span class="badge ${r.status}">${name ? icon(name) : ""}${esc(label)}</span>`;
  }
  function showDetail(r) {
    const {before: a, after: b} = r;
    const twin = Boolean(a && b);
    copyBuffer = alertText(r,threshold);
    $("dialogId").textContent = `${local ? "Локальные CSV" : "Демо"} / ${r.sku}`;
    $("detailBody").innerHTML = `
      <h2 id="detailTitle">${esc(r.name)}</h2>
      <p class="meta">${esc(r.category)} · ${esc(r.store)} · ${esc(r.region)}</p>
      <div class="detail-grid">
        <div>
          <div class="detail-label">${badge(r,true)}</div>
          <p class="reason">${esc(reasoning(r))}</p>
          <div class="numbers">
            <div><span>Было</span><strong>${a ? money(a.price) : "Нет строки"}</strong></div>
            <i aria-hidden="true">${icon("right")}</i>
            <div><span>Стало</span><strong>${b ? money(b.price) : "Нет строки"}</strong></div>
          </div>
          ${twin ? `<div class="change ${ink(r.status)}">Цена на полке: ${esc(deltaMoney(r))} · ${esc(r.deltaPct)}</div>` : ""}
          ${drawChart(r)}
          <p class="hint">Графики используют отдельные шкалы. Возраст данных взят из выгрузки.</p>
        </div>
        <div>
          <div class="ledger">
            <div><span>Снимок</span><span>${a ? stamp(a.date) : "Нет"}</span><span>${b ? stamp(b.date) : "Нет"}</span></div>
            <div><span>Фасовка</span><span>${a ? pack(a) : "Нет"}</span><span>${b ? pack(b) : "Нет"}</span></div>
            <div><span>Тип цены</span><span>${a ? a.priceType : "Нет"}</span><span>${b ? b.priceType : "Нет"}</span></div>
            <div><span>Остаток</span><span>${a ? a.stock + " шт." : "Нет"}</span><span>${b ? b.stock + " шт." : "Нет"}</span></div>
            <div><span>Возраст</span><span>${a ? a.updatedHoursAgo + " ч" : "Нет"}</span><span>${b ? b.updatedHoursAgo + " ч" : "Нет"}</span></div>
            ${r.unitPct !== null ? `<div><span>За ${basis(r)}</span><span>${esc(unitText(a))}</span><span>${esc(unitText(b))}</span></div>` : ""}
          </div>
          ${r.unitPct !== null ? `<p class="unit ${ink(r.status)}">Изменение за ${basis(r)}: <b>${esc(r.unitPct)}</b></p>` : ""}
          <div class="telegram">
            <h3>${icon("plane")} Превью Telegram</h3>
            <div class="bubble">${esc(copyBuffer)}</div>
            <button id="copyAlert" class="ghost">${icon("copy")}Скопировать текст</button>
            <p class="hint">${r.status === "drop" ? "Только пример. Автоматической отправки нет." : "Справочная карточка. Оповещение не сработало."}</p>
          </div>
        </div>
      </div>
      <p class="hint">Только ваши или разрешённые выгрузки. Доступ к кабинету не нужен.</p>`;
    $("copyAlert").addEventListener("click", e => copy(copyBuffer, e.currentTarget));
    panel.showModal();
    panel.scrollTop = 0;
  }

  function drawRows() {
    const list = visible.slice(0,pageSize);
    $("rows").innerHTML = list.map((r, i) => {
      const {before: a, after: b} = r;
      const label = a && b && (a.packQty !== b.packQty || a.packUnit !== b.packUnit) ? `${pack(a)} -> ${pack(b)}` : pack(r);
      const note = r.status === "pack" && r.unitPct !== null ? `${esc(r.unitPct)} / ${basis(r)}` :
        r.status === "stale" ? r.updatedHoursAgo + " ч" :
        r.status === "card" ? `${a.priceType} -> ${b.priceType}` :
        r.status === "out_of_stock" ? "В архиве" : "";
      return `<button type="button" class="row grid ${ink(r.status)}" data-index="${i}" aria-haspopup="dialog">
        <span class="product"><span class="packicon">${icon(illustration(r))}</span>
          <span><b>${esc(r.name)}</b><small>${esc(r.sku)} · ${label}</small></span></span>
        <span class="store"><b>${esc(r.store)}</b><small>${esc(r.region)}</small></span>
        <span class="prev"><span class="sr">Было </span>${a ? money(a.price) : "Нет строки"}</span>
        <span class="now"><span class="sr">Стало </span>${b ? money(b.price) : "Нет строки"}</span>
        <span class="move">${r.history.length > 1 ? spark(r) : ""}<b>${esc(r.deltaPct || "Нет пары")}</b></span>
        <span class="stock"><span class="sr">Остаток </span>${b ? b.stock + " шт." : "Неизвестен"}</span>
        <span class="status">${badge(r)}${note ? `<small>${note}</small>` : ""}</span>
        <span class="arrow">${icon("right")}</span>
        </button>`;
    }).join("");
    $("empty").hidden = list.length !== 0;
    $("count").textContent = `${visible.length} из ${rows.length}`;
    $("more").hidden = visible.length <= pageSize;
    $("export").disabled = !visible.length;
  }
  function refresh() {
    const query = $("q").value.toLocaleLowerCase("ru").replace(/ё/g,"е").trim(), region = $("region").value;
    const matched = rows.filter(r => (!region || r.region === region) &&
      (!query || `${r.sku} ${r.name}`.toLocaleLowerCase("ru").replace(/ё/g,"е").includes(query)));
    const ofKind = (r, kind) => kind === "all" || (kind === "false" ? falseSignal(r.status) : r.status === kind);
    for (const [id,kind] of [["total","all"],["drops","drop"],["false","false"],["oos","out_of_stock"],["stale","stale"]])
      $(id).textContent = matched.filter(r => ofKind(r,kind)).length.toString();
    visible = matched.filter(r => ofKind(r,filter));
    for (const button of $("filters").querySelectorAll("button"))
      button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    pageSize = 40;
    drawRows();
  }
  function changeThreshold() {
    threshold = Number($("threshold").value);
    $("tValue").textContent = threshold + "%";
    $("threshold").setAttribute("aria-valuetext", threshold + "%");
    for (const r of rows) r.status = classify(r.before,r.after,threshold);
    refresh();
  }
  function loadRows(older, newer, fromFile) {
    const next = compare(older,newer,threshold);
    if (!fromFile) next.forEach((r,i) => r.history.unshift(demoLists[0][i]));
    rows = next; local = fromFile;
    $("source").hidden = !local;
    $("mode").textContent = local ? "Мои CSV" : "Демо";
    $("dates").textContent = `${stamp(older[0].date)} -> ${stamp(newer[0].date)}`;
    $("region").replaceChildren(new Option("Все регионы",""));
    for (const place of [...new Set(rows.map(r => r.region))].sort((a,b) => a.localeCompare(b,"ru")))
      $("region").add(new Option(place,place));
    $("dataNote").textContent = local ? "Данные из ваших CSV хранятся только в этой вкладке. В отчёт попадут все строки текущего фильтра." :
      "Вымышленные товары и магазины. Возраст данных зафиксирован в снимках.";
    $("q").value = "";
    filter = "all";
    refresh();
  }
  function toggleCSV(open = $("import").hidden) {
    $("import").hidden = !open;
    $("csvSwitch").setAttribute("aria-expanded", String(open));
    if (open) $("importHeading").focus();
    else $("csvSwitch").focus();
  }
  function report(message, fail = false) {
    $("csvResult").textContent = message;
    $("csvResult").classList.toggle("error",fail);
  }
  function fileStatus(n, value, ready = false) {
    $(slots[n] + "State").textContent = value;
    $(slots[n]).closest("label").classList.toggle("ready",ready);
  }
  function reset() {
    usingExamples = false;
    slots.forEach((id,n) => {
      versions[n]++; files[n] = null; $(id).value = "";
      fileStatus(n,"Выберите CSV или перетащите файл");
    });
    report("После выбора двух файлов сравнение начнётся автоматически. Ниже пока показано демо.");
    loadRows(demoLists[1],demoLists[2],false);
    if (panel.open) panel.close();
    $("manualText").value = "";
    copyBuffer = "";
  }
  function compareFiles() {
    if (!files.every(Boolean)) {
      report("Выберите второй CSV. До проверки обоих файлов таблица показывает демо.");
      return;
    }
    loadRows(files[0],files[1],true);
    const unmatched = rows.filter(r => !r.before || !r.after).length;
    report(`Готово. Совпало позиций: ${rows.length - unmatched}. Без пары: ${unmatched}. Результат в таблице ниже.`);
  }
  async function pick(n, list) {
    if (!list.length) return;
    // Встроенную пару можно заменить только двумя собственными файлами.
    if (usingExamples) reset();
    const ticket = ++versions[n];
    const f = list[0];
    files[n] = null;
    $(slots[n]).value = "";
    if (local) loadRows(demoLists[1],demoLists[2],false);
    fileStatus(n,"Проверяю файл...");
    try {
      if (list.length !== 1) throw Error("Выберите один файл для этого поля.");
      if (!/\.csv$/i.test(f.name)) throw Error("Нужен файл CSV. Сохраните таблицу Excel в формате CSV UTF-8.");
      if (f.size > maxBytes) throw Error("Файл больше 5 МБ.");
      const bytes = await f.arrayBuffer();
      if (ticket !== versions[n]) return;
      let raw;
      try { raw = new TextDecoder("utf-8",{fatal:true}).decode(bytes); }
      catch { throw Error("Пересохраните файл в кодировке UTF-8."); }
      files[n] = parseCSV(raw);
      fileStatus(n,`${f.name} · ${stamp(files[n][0].date)} · ${files[n].length} SKU`, true);
      compareFiles();
    } catch (e) {
      if (ticket !== versions[n]) return;
      if (!files[n]) fileStatus(n,"Файл не принят. Выберите другой CSV.");
      report(`Ошибка: ${e.message} Внизу остаётся демо.`,true);
    }
  }

  $("q").addEventListener("input",refresh);
  $("region").addEventListener("change",refresh);
  $("threshold").addEventListener("input",changeThreshold);
  $("filters").addEventListener("click", e => {
    const button = e.target.closest("button");
    if (button) { filter = button.dataset.filter; refresh(); }
  });
  $("rows").addEventListener("click", e => {
    const el = e.target.closest("button[data-index]");
    if (el) showDetail(visible[Number(el.dataset.index)]);
  });
  $("more").addEventListener("click",() => {
    const next = pageSize;
    pageSize += 40;
    drawRows();
    $("rows").children[next]?.focus({preventScroll:true});
  });
  $("resetFilter").addEventListener("click", () => {
    $("q").value = ""; $("region").value = ""; filter = "all";
    $("threshold").value = "10"; changeThreshold(); $("q").focus();
  });
  $("export").addEventListener("click", () => download(local ? "price_radar_diff.csv" : "price_radar_demo_diff.csv",asCSV(visible,threshold)));
  $("csvSwitch").addEventListener("click",() => toggleCSV());
  $("hideCSV").addEventListener("click",() => toggleCSV(false));
  $("resetDemo").addEventListener("click",reset);
  $("returnDemo").addEventListener("click",() => { reset(); $("csvSwitch").focus(); });
  $("dlBefore").addEventListener("click", () => download("snapshot_before.csv",sampleCSV(demo,1)));
  $("dlAfter").addEventListener("click", () => download("snapshot_after.csv",sampleCSV(demo,2)));
  $("examples").addEventListener("click",() => {
    reset();
    slots.forEach((_,n) => {
      files[n] = parseCSV(sampleCSV(demo,n+1));
      fileStatus(n,`Пример · ${stamp(files[n][0].date)} · ${files[n].length} SKU`,true);
    });
    compareFiles();
    usingExamples = true;
    $("mode").textContent = "Тест CSV";
    $("dataNote").textContent = "Вымышленные данные из двух примеров CSV. В отчёт попадут строки текущего фильтра.";
  });
  slots.forEach((id,n) => {
    const input = $(id), label = input.closest("label");
    input.addEventListener("change", () => pick(n,Array.from(input.files)));
    label.addEventListener("dragover",e => { e.preventDefault(); label.classList.add("over"); });
    label.addEventListener("dragleave",() => label.classList.remove("over"));
    label.addEventListener("drop",e => {
      e.preventDefault(); label.classList.remove("over");
      pick(n,Array.from(e.dataTransfer.files));
    });
  });
  document.addEventListener("dragover", e => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); });
  document.addEventListener("drop", e => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); });
  $("brief").addEventListener("click", e => copy([
    "Интересует пилот PriceRadar до 200 артикулов за 15 000 ₽. Обсудим в чате, без созвона.",
    "Источник и формат разрешённых выгрузок: ...",
    "Сколько SKU и какой регион: ...",
    "Даты двух снимков и тип цены: ...",
    `Порог снижения: ${threshold}%.`,
    "Кто согласует результат и оплату: ...",
    "Подтвердите формат отчёта и срок 24 ч после проверки двух файлов. Доступ к кабинету не передаю."
  ].join("\n"),e.currentTarget));
  $("close").addEventListener("click",() => panel.close());
  $("closeManual").addEventListener("click",() => manual.close());
  manual.addEventListener("close",() => { $("manualText").value = ""; });
  panel.addEventListener("close",() => { copyBuffer = ""; $("detailBody").replaceChildren(); $("dialogId").textContent = ""; });
  for (const dialog of [panel,manual]) dialog.addEventListener("click",e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
  loadRows(demoLists[1],demoLists[2],false);
})();
