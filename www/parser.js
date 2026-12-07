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

  /* kelompokkan blok: body, lalu window kalau menempel (jarak kecil) */
  function extract(buf) {
    var u8 = new Uint8Array(buf), roots = findRoots(buf), cars = [];
    roots.forEach(function (r) {
      var c = cars[cars.length - 1];
      if (c && r.start - c.blocks[c.blocks.length - 1].end <= 40) c.blocks.push(r);
      else cars.push({ label: carLabel(u8, r.start), blocks: [r] });
    });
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

  var api = { extract: extract, format: format, findRoots: findRoots };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FRLivery = api;
})(typeof self !== 'undefined' ? self : this);
