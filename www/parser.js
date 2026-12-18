/* FR Legends replay -> livery text. Tanpa dependensi, jalan offline. */
(function (root) {
  var ROOT_SIG = [0xff,0xff,0,0,0,0,0x64,0,0x64,0,0,0,0xff,0xff,0xff,0xff];
  var MAX_NODES = 6000, MAX_DEPTH = 24;

  function walk(dv, p, depth, ctx) {
    if (depth > MAX_DEPTH) throw new Error('depth');
    if (p + 18 > dv.byteLength) throw new Error('eof');
    if (++ctx.n > MAX_NODES) throw new Error('too many');
    var id = dv.getUint16(p, true), group = id === 0xffff;
    ctx.ev.push({ t: 'node', p: p, d: depth });
    p += 18;
    if (group) {
      if (p + 2 > dv.byteLength) throw new Error('eof');
      var cnt = dv.getUint16(p, true); p += 2;
      if (cnt > MAX_NODES) throw new Error('count');
      ctx.ev.push({ t: 'open', d: depth });
      for (var i = 0; i < cnt; i++) p = walk(dv, p, depth + 1, ctx);
      ctx.ev.push({ t: 'close', d: depth });
    }
    return p;
  }

  function matchSig(u8, i) {
    for (var k = 0; k < ROOT_SIG.length; k++) if (u8[i + k] !== ROOT_SIG[k]) return false;
    return true;
  }

  function findRoots(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), roots = [];
    for (var i = 0; i + 20 < u8.length; i++) {
      if (u8[i] !== 0xff || !matchSig(u8, i)) continue;
      var ctx = { n: 0, ev: [] };
      try {
        var end = walk(dv, i, 0, ctx);
        roots.push({ start: i, end: end, layers: ctx.n, ev: ctx.ev });
        i = end - 1;
      } catch (e) { /* bukan blok livery, lanjut */ }
    }
    return roots;
  }

  function carLabel(u8, pos) {
    var from = Math.max(0, pos - 8000), s = '';
    for (var i = from; i < pos; i++) s += String.fromCharCode(u8[i]);
    var re = /[A-Za-z0-9_\/\-\.]+\.prefab/g, m, last = null;
    while ((m = re.exec(s))) {
      var path = m[0];
      /* byte panjang string (kalau kebetulan karakter yang bisa dicetak) ikut ketangkap: buang */
      for (var k = 0; k < path.length - 1; k++) {
        if (path.charCodeAt(k) === path.length - k - 1) { path = path.slice(k + 1); break; }
      }
      var dir = path.split('/')[0];
      if (path.indexOf('/') > 0 && dir.charAt(0) !== '_') last = dir;
    }
    return last;
  }

  /* ---------- Info mobil: part, velg, mesin (bahasa Indonesia) ---------- */
  var MODELS = {
    'S15': 'Nissan Silvia S15', 'S14KOUKI': 'Nissan Silvia S14 Kouki', 'GT86': 'Toyota GT86', 'MIATA': 'Mazda MX-5 Miata',
    'JZX100CHASER': 'Toyota Chaser JZX100'
  };
  var TOK = {
    BODY: '', FRAME: '', STOCK: 'standar', FRONT: 'depan', REAR: 'belakang', BUMPER: 'bumper',
    HOOD: 'kap mesin (hood)', FENDER: 'fender', ROOF: 'atap', DOOR: 'pintu', MIRROR: 'spion',
    EXHAUST: 'knalpot', HEADLIGHT: 'lampu depan', TAILLIGHT: 'lampu belakang', LIGHT: 'lampu',
    FRONTFACE: 'muka depan (front face)', FACE: 'muka', STEERWHEEL: 'setir', SPEEDO: 'spidometer',
    SHIFTER: 'tuas persneling', HANDBRAKE: 'rem tangan', SEAT: 'jok', SPOILER: 'spoiler', WING: 'wing',
    SIDESKIRT: 'side skirt', TRUNK: 'bagasi', DIFFUSER: 'diffuser', LIP: 'lip', WLIP: 'dengan lip', SKIRT: 'side skirt', STEERING: 'setir', GRILLE: 'grille',
    LUGS: 'baut roda', DAMPER: 'suspensi (damper)', BRAKE: 'rem', WHEEL: 'roda', MARKII: '',
    FL: 'depan kiri', FR: 'depan kanan', RL: 'belakang kiri', RR: 'belakang kanan',
    L: 'kiri', R: 'kanan', LEFT: 'kiri', RIGHT: 'kanan', KIT: 'kit'
  };
  var TOK_EN = {
    BODY: '', FRAME: '', STOCK: 'stock', FRONT: 'front', REAR: 'rear', BUMPER: 'bumper',
    HOOD: 'hood', FENDER: 'fender', ROOF: 'roof', DOOR: 'door', MIRROR: 'mirror',
    EXHAUST: 'exhaust', HEADLIGHT: 'headlight', TAILLIGHT: 'taillight', LIGHT: 'light',
    FRONTFACE: 'front face', FACE: 'face', STEERWHEEL: 'steering wheel', SPEEDO: 'speedometer',
    SHIFTER: 'shifter', HANDBRAKE: 'handbrake', SEAT: 'seat', SPOILER: 'spoiler', WING: 'wing',
    SIDESKIRT: 'side skirt', TRUNK: 'trunk', DIFFUSER: 'diffuser', LIP: 'lip', WLIP: 'with lip', SKIRT: 'side skirt', STEERING: 'steering', GRILLE: 'grille',
    LUGS: 'wheel lugs', DAMPER: 'damper', BRAKE: 'brake', WHEEL: 'wheel', MARKII: '',
    FL: 'front left', FR: 'front right', RL: 'rear left', RR: 'rear right',
    L: 'left', R: 'right', LEFT: 'left', RIGHT: 'right', KIT: 'kit'
  };
  var MERGE = [['HEAD_LIGHT','HEADLIGHT'],['TAIL_LIGHT','TAILLIGHT'],['STEER_WHEEL','STEERWHEEL'],
    ['SIDE_SKIRT','SIDESKIRT'],['STEERING_WHEEL','STEERWHEEL'],['WHEEL_BRAKE','BRAKE'],['W_LIP','WLIP'],['FRONT_FACE','FRONTFACE'],['MARK_II','MARKII'],['SIDE_SKIRTS','SIDESKIRT']];
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }

  function stripModel(name, dir) {
    var toks = name.split('_'), acc = '', i = 0, D = dir.toUpperCase().replace(/[^A-Z0-9]/g, '');
    while (i < toks.length) {
      var t = (acc + toks[i]).toUpperCase();
      if (D.indexOf(t) === 0 && t.length <= D.length) { acc += toks[i]; i++; }
      else if (i === 0 && D.length >= 2 && t.indexOf(D) === 0) { i++; break; } /* mis. KPGC10 untuk folder KPGC */
      else if (i === 0 && t.length >= 2 && D.length > t.length && D.slice(-t.length) === t) { i++; break; } /* mis. 86 untuk folder GT86 */
      else break;
    }
    return toks.slice(i);
  }
  function idn(tokens, en) {
    var map = en ? TOK_EN : TOK;
    var str = tokens.join('_').toUpperCase();
    MERGE.forEach(function (m) { str = str.split(m[0]).join(m[1]); });
    var t = str.split('_').filter(Boolean), extra = [], words = [];
    t.forEach(function (x) {
      if (/^KIT\d+$/.test(x)) extra.push('kit ' + x.slice(3));
      else if (x === 'KOUKI' || x === 'ZENKI') extra.push((en ? 'model ' : 'model ') + cap(x.toLowerCase()));
      else if (/^\d+$/.test(x)) extra.push((en ? 'variant ' : 'varian ') + x);
      else if (Object.prototype.hasOwnProperty.call(map, x)) { if (map[x]) words.push(map[x]); }
      else if (/^[A-Z]*\d+[A-Z\d]*$/.test(x)) extra.push((en ? 'code ' : 'kode ') + x);
      else words.push(x.charAt(0) + x.slice(1).toLowerCase());
    });
    var stockW = en ? 'stock' : 'standar', fW = en ? 'front' : 'depan', rW = en ? 'rear' : 'belakang';
    var stock = words.indexOf(stockW); if (stock === 0 && words.length > 1) words.push(words.shift());
    if (!en && words.length > 1 && (words[0] === fW || words[0] === rW)) { var dr = words.shift(); words.splice(1, 0, dr); }
    var out = words.join(' ') || 'Part';
    return cap(out) + (extra.length ? ' · ' + extra.join(', ') : '');
  }
  function pretty(x) { return x.split('_').map(function (w) { return /\d/.test(w) || w.length <= 2 ? w.toUpperCase() : cap(w.toLowerCase()); }).join(' ').replace(/\bAdvan\b/, 'AdVan'); }

  function trimLen(path) { return path.length > 1 && path.charCodeAt(0) === path.length - 1 ? path.slice(1) : path; }

  function lp(u8, i) {
    var n = u8[i]; if (!n || n > 60 || i + 1 + n > u8.length) return null;
    var s = '';
    for (var k = 0; k < n; k++) { var c = u8[i + 1 + k]; if (c < 32 || c > 126) return null; s += String.fromCharCode(c); }
    return { s: s, next: i + 1 + n };
  }

  /* string dengan panjang di depan, boleh UTF-8 (nama pemain bisa huruf Jepang, emoji, dll) */
  function lpAny(u8, i) {
    var n = u8[i]; if (!n || n > 80 || i + 1 + n > u8.length) return null;
    var sub = u8.subarray(i + 1, i + 1 + n), s;
    try {
      s = (typeof TextDecoder !== 'undefined') ? new TextDecoder('utf-8', { fatal: true }).decode(sub) : String.fromCharCode.apply(null, sub);
    } catch (e) { return null; }
    if (/[\u0000-\u001f\u007f]/.test(s)) return null;
    return { s: s, next: i + 1 + n };
  }

  function enginesSections(str) {
    var re = /_Engines\/([A-Za-z0-9_]+)\.prefab/g, m, secs = [], cur = null;
    while ((m = re.exec(str))) {
      var e = { idx: m.index, end: m.index + m[0].length, name: m[1] };
      if (cur && e.idx - cur.end <= 80) { cur.items.push(e.name); cur.end = e.end; }
      else { cur = { idx: e.idx, end: e.end, items: [e.name] }; secs.push(cur); }
    }
    return secs;
  }

  function carInfo(u8, str, from, secStart, secEnd, sec) {
    var info = { player: '', title: '', model: '', parts: [], rims: [], paint: null, engine: null };
    var hdrEnd = from, found = false;
    /* penanda tetap setelah nama pemain: 00 01 ff ?? 19 00, lalu judul mobil dan kode model */
    var reSig = /\x00\x01\xff[\s\S]\x19\x00/g, ms;
    reSig.lastIndex = from;
    while (!found && (ms = reSig.exec(str)) && ms.index < secStart) {
      var sp = ms.index, name = null;
      for (var n = 1; n <= 80 && sp - 1 - n >= from; n++) {
        if (u8[sp - 1 - n] !== n) continue;
        var nm = lpAny(u8, sp - 1 - n);
        if (nm && nm.next === sp) { name = nm; break; }
      }
      var ttl = lpAny(u8, sp + 6), mdl = ttl && lpAny(u8, ttl.next);
      if (name && ttl && mdl && /^[A-Za-z0-9_]{2,}$/.test(mdl.s)) {
        info.player = name.s.trim(); info.title = ttl.s.trim(); info.model = mdl.s; hdrEnd = mdl.next; found = true;
      }
    }
    if (!found) { /* cadangan untuk susunan lain, tapi nama part tidak boleh dianggap nama pemain */
      for (var i = from; i < secStart && i < from + 400 && !found; i++) {
        var a = lp(u8, i); if (!a || a.s.trim().length < 2 || /[\/\.]/.test(a.s)) continue;
        for (var j = a.next; j <= a.next + 16 && !found; j++) {
          var b = lp(u8, j); if (!b || /[\/\.]/.test(b.s)) continue;
          for (var k = b.next; k <= b.next + 16; k++) {
            var c = lp(u8, k);
            if (c && /^[A-Za-z0-9_]{2,}$/.test(c.s) && /^[ -~]*\//.test(str.slice(c.next + 1, c.next + 80).replace(/^[^A-Za-z_]*/, ''))) {
              info.player = a.s.trim(); info.title = b.s.trim(); info.model = c.s; hdrEnd = c.next; found = true; break;
            }
          }
        }
      }
    }
    var slice = str.slice(hdrEnd, secStart), re = /[A-Za-z0-9_\/\-\.]+\.(prefab|mat)/g, m, seen = {}, found2 = [], cnt = {}, mainDir = '';
    while ((m = re.exec(slice))) {
      var pth = trimLen(m[0]); found2.push({ path: pth, pos: hdrEnd + m.index + (m[0].length - pth.length) });
      var dd = pth.split('/')[0]; if (dd.charAt(0) !== '_' && !/\.mat$/.test(pth)) cnt[dd] = (cnt[dd] || 0) + 1;
    }
    Object.keys(cnt).forEach(function (d) { if (!mainDir || cnt[d] > cnt[mainDir]) mainDir = d; });
    for (var q = 0; q < found2.length; q++) {
      var path = found2[q].path, pos = found2[q].pos;
      if (/\.mat$/.test(path)) {
        var end = pos + path.length;
        info.paint = { mat: path.replace(/\.mat$/, '') };
        if (u8[end] === 0x0f) info.paint.rgb = [u8[end + 1], u8[end + 2], u8[end + 3]];
        continue;
      }
      var segs = path.replace(/\.prefab$/, '').split('/'), dir = segs[0];
      /* part tanpa folder (mis. "HEADLIGHT.prefab"): anggap milik mobil utama */
      if (segs.length < 2) { segs = [mainDir || '', segs[0]]; dir = segs[0]; }
      if (dir === '_Rims') { info.rims.push(segs[1]); continue; }
      var part = { raw: path };
      if (dir === '_Interior') { part.cat = 'Interior'; part.name = idn(stripModel(segs[segs.length - 1], mainDir)); }
      else if (dir === '_Lugs') { part.cat = 'Baut roda'; part.name = idn(segs[1].split('_').slice(1)); }
      else if (dir === '_Dampers') { part.cat = 'Suspensi'; part.name = idn(segs[1].split('_')); }
      else if (dir === '_Brakes') { part.cat = 'Rem'; part.name = idn(segs[1].split('_')); }
      else if (dir.charAt(0) === '_') { part.cat = 'Lainnya'; part.name = idn(segs[segs.length - 1].split('_')); }
      else { part.cat = 'Body & eksterior'; part.name = idn(stripModel(segs[1], dir)); }
      (function () {
        var tk = null;
        if (dir === '_Interior') tk = stripModel(segs[segs.length - 1], mainDir);
        else if (dir === '_Lugs') tk = segs[1].split('_').slice(1);
        else if (dir === '_Dampers' || dir === '_Brakes') tk = segs[1].split('_');
        else if (dir.charAt(0) === '_') tk = segs[segs.length - 1].split('_');
        else tk = stripModel(segs[1], dir);
        part.nameEn = idn(tk, true);
      })();
      if (seen[part.raw] && part.cat !== 'Body & eksterior') { continue; }
      seen[part.raw] = 1;
      info.parts.push(part);
    }
    /* nama mobil yang dikenal */
    if (!info.model && mainDir) info.model = mainDir;
    info.modelName = MODELS[info.model] || (info.model ? pretty(info.model) : null);
    /* mesin + kit */
    if (sec) {
      var base = sec.items[0], kit = null;
      sec.items.forEach(function (x) { var k = /_KIT(\d+)$/i.exec(x); if (k) kit = k[1]; });
      info.engine = { name: base.replace(/_KIT\d+$/i, ''), kit: kit };
    }
    info.rimNames = info.rims.map(pretty);
    return info;
  }

  /* gambar tertanam (JPEG/PNG) kalau livery disimpan sebagai gambar */
  function findImages(u8) {
    var out = [], n = u8.length, i, j;
    for (i = 0; i + 8 < n; i++) {
      if (u8[i] === 0xff && u8[i + 1] === 0xd8 && u8[i + 2] === 0xff) {
        j = i + 2; var end = -1;
        while (j + 4 < n) {
          if (u8[j] !== 0xff) break;
          var mk = u8[j + 1];
          if (mk === 0xda) {
            j += 2 + ((u8[j + 2] << 8) | u8[j + 3]);
            for (; j + 1 < n; j++) if (u8[j] === 0xff && u8[j + 1] !== 0 && !(u8[j + 1] >= 0xd0 && u8[j + 1] <= 0xd7) && u8[j + 1] !== 0xff) break;
            if (u8[j + 1] === 0xd9) end = j + 2;
            break;
          }
          j += 2 + ((u8[j + 2] << 8) | u8[j + 3]);
        }
        if (end > 0) { out.push({ type: 'image/jpeg', start: i, end: end }); i = end - 1; }
      } else if (u8[i] === 0x89 && u8[i + 1] === 0x50 && u8[i + 2] === 0x4e && u8[i + 3] === 0x47) {
        j = i + 8; var fin = -1;
        while (j + 12 <= n) {
          var len = ((u8[j] << 24) | (u8[j + 1] << 16) | (u8[j + 2] << 8) | u8[j + 3]) >>> 0;
          var tp = String.fromCharCode(u8[j + 4], u8[j + 5], u8[j + 6], u8[j + 7]);
          j += 12 + len;
          if (tp === 'IEND') { fin = j; break; }
          if (len > n) break;
        }
        if (fin > 0) { out.push({ type: 'image/png', start: i, end: fin }); i = fin - 1; }
      }
    }
    return out;
  }

  /* kelompokkan: tiap mobil = satu wilayah di antara blok mesin; livery body/window ikut wilayahnya */
  function extract(buf) {
    var u8 = new Uint8Array(buf), roots = findRoots(buf), cars = [];
    var str = ''; for (var o = 0; o < u8.length; o += 65536) str += String.fromCharCode.apply(null, u8.subarray(o, Math.min(o + 65536, u8.length)));
    var secs = enginesSections(str), imgs = findImages(u8);
    if (secs.length) {
      var prevEnd = 0;
      secs.forEach(function (sec, i) {
        /* info mobil gagal dibaca tidak boleh membuat livery ikut hilang */
        var info = null; try { info = carInfo(u8, str, prevEnd, sec.idx, sec.end, sec); } catch (e) { info = null; }
        var car = { label: (info && info.model) || ('Mobil ' + (i + 1)), info: info, blocks: [] };
        roots.forEach(function (r) { if (r.start >= prevEnd && r.start < sec.idx) car.blocks.push(r); });
        car.images = imgs.filter(function (im) { return im.start >= prevEnd && im.start < (secs[i + 1] ? secs[i + 1].idx : u8.length); });
        cars.push(car);
        prevEnd = sec.end;
      });
    } else {
      roots.forEach(function (r) {
        var c = cars[cars.length - 1];
        if (c && r.start - c.blocks[c.blocks.length - 1].end <= 40) c.blocks.push(r);
        else cars.push({ label: carLabel(u8, r.start), info: null, blocks: [r], images: [] });
      });
    }
    cars.forEach(function (c, i) {
      if (!c.label) c.label = 'Mobil ' + (i + 1);
      c.blocks.forEach(function (b, j) { b.role = j === 0 ? 'body' : j === 1 ? 'window' : 'extra' + (j - 1); });
    });
    return cars;
  }

  function hex2(u8, p, swap) {
    var a = u8[p].toString(16).padStart(2, '0'), b = u8[p + 1].toString(16).padStart(2, '0');
    return (swap ? b + a : a + b).toUpperCase();
  }

  /* Format sama dengan export game: grup pembungkus (root) dibuang,
     flag ditulis apa adanya (tidak dibalik), < > di baris sendiri.
     opts: swapFlag (bool, default false), bracket 'own' | 'same' */
  function format(buf, block, opts) {
    opts = opts || {};
    var swapFlag = opts.swapFlag === true, same = opts.bracket === 'same';
    var u8 = new Uint8Array(buf), out = [], ev = block.ev;
    /* buang root: node pertama, open pertama, dan close terakhir */
    var items = ev.slice(2, ev.length - 1);
    items.forEach(function (e) {
      var d = e.d - 1, ind = new Array(d * 4 + 1).join(' ');
      if (e.t === 'node') {
        var s = '';
        for (var k = 0; k < 12; k += 2) s += hex2(u8, e.p + k, true);
        for (k = 12; k < 16; k++) s += u8[e.p + k].toString(16).padStart(2, '0').toUpperCase();
        s += hex2(u8, e.p + 16, swapFlag);
        out.push(ind + s);
      } else if (e.t === 'open') {
        if (same) out[out.length - 1] += '<'; else out.push(ind + '<');
      } else out.push(ind + '>');
    });
    return out.join('\n') + '\n';
  }

  /* header replay: jumlah frame + durasi (durasi perkiraan) */
  function replayInfo(buf) {
    if (buf.byteLength < 70) return null;
    var dv = new DataView(buf), u8 = new Uint8Array(buf), best = null;
    [0, 37].forEach(function (sh) {
      if (best || 24 + sh + 4 > buf.byteLength) return;
      var frames = dv.getUint32(12 + sh, true), t = dv.getFloat32(20 + sh, true);
      if (frames > 0 && frames < 1e7 && t > 0 && t < 36000 && t / frames > 0.005 && t / frames < 0.3) best = { frames: frames, seconds: t, shift: sh };
    });
    if (!best) return null;
    if (best.shift === 37 && u8[8] === 0x24) {
      var id = ''; for (var i = 9; i < 45; i++) id += String.fromCharCode(u8[i]);
      if (/^[0-9a-f\-]{36}$/i.test(id)) best.id = id;
    }
    return best;
  }

  var api = { replayInfo: replayInfo, extract: extract, format: format, findRoots: findRoots };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FRLivery = api;
})(typeof self !== 'undefined' ? self : this);
