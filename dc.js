/* Tiny renderer for the FUTBOLI page template: {{holes}}, <sc-if>, <sc-for>, rendered with Preact. */
(function () {
  var h = preact.h;
  function get(path, sc) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    var ps = path.split('.'), v = sc[ps[0]];
    for (var i = 1; i < ps.length && v != null; i++) v = v[ps[i]];
    return v;
  }
  function str(v) { return v == null || v === false ? '' : String(v); }
  function interp(s) {
    if (s.indexOf('{{') < 0) return function () { return s; };
    var whole = s.match(/^\{\{([^}]+)\}\}$/);
    if (whole) { var p = whole[1].trim(); return function (sc) { return get(p, sc); }; }
    var parts = s.split(/\{\{([^}]+)\}\}/);
    return function (sc) { var o = ''; for (var i = 0; i < parts.length; i++) o += i % 2 ? str(get(parts[i].trim(), sc)) : parts[i]; return o; };
  }
  function kidsOf(nodes) {
    var fs = [];
    for (var i = 0; i < nodes.length; i++) { var f = compile(nodes[i]); if (f) fs.push(f); }
    return function (sc) {
      var out = [];
      for (var i = 0; i < fs.length; i++) {
        var r = fs[i](sc);
        if (Array.isArray(r)) { for (var j = 0; j < r.length; j++) out.push(r[j]); }
        else if (r != null && r !== false && r !== '') out.push(r);
      }
      return out;
    };
  }
  function compile(n) {
    if (n.nodeType === 3) {
      var t = n.nodeValue;
      if (!t.trim() && t.indexOf('\n') >= 0) return null;
      var f = interp(t);
      return function (sc) { return str(f(sc)); };
    }
    if (n.nodeType !== 1) return null;
    var tag = n.localName;
    var kids = kidsOf(n.childNodes);
    if (tag === 'sc-if') { var c = interp(n.getAttribute('value')); return function (sc) { return c(sc) ? kids(sc) : null; }; }
    if (tag === 'sc-for') {
      var l = interp(n.getAttribute('list')), as = n.getAttribute('as');
      return function (sc) {
        var arr = l(sc) || [], out = [];
        arr.forEach(function (it) { var s2 = Object.assign({}, sc); s2[as] = it; var r = kids(s2); for (var j = 0; j < r.length; j++) out.push(r[j]); });
        return out;
      };
    }
    var attrs = [];
    for (var i = 0; i < n.attributes.length; i++) {
      var a = n.attributes[i];
      if (a.name.indexOf('hint-') === 0) continue;
      attrs.push([a.name, interp(a.value)]);
    }
    return function (sc) {
      var p = {};
      for (var i = 0; i < attrs.length; i++) {
        var k = attrs[i][0], v = attrs[i][1](sc);
        if (k.slice(0, 2) === 'on') { if (typeof v === 'function') p[k] = v; continue; }
        p[k] = v;
      }
      return h.apply(null, [tag, p].concat(kids(sc)));
    };
  }
  var tree = null;
  window.DCLogic = class extends preact.Component {
    render() {
      if (!tree) tree = kidsOf(document.getElementById('tpl').content.childNodes);
      return h.apply(null, [preact.Fragment, null].concat(tree(this.renderVals())));
    }
  };
  window.dcMount = function (Comp, props) { preact.render(h(Comp, props), document.getElementById('app')); };
})();
