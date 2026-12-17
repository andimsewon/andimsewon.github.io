// Interactive career map: skills → projects → places, drawn as a small
// neural network. Content is plain HTML (see _includes/neural-map.html);
// this script adds the lines, selection, signal pulses and keyboard moves.
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var reduceMotion = !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function NeuralMap(root) {
    this.root = root;
    this.stage = root.querySelector('.nmap-stage');
    this.svg = root.querySelector('.nmap-edges');
    this.panel = root.querySelector('.nmap-panel');
    this.isKO = root.getAttribute('data-lang') === 'ko';
    this.nodes = {};
    this.cards = {};
    this.edges = [];
    this.adj = {};
    this.selected = null;
    this.pulses = [];
    this.visible = false;
    this.lastAmbient = 0;
    this.init();
  }

  NeuralMap.prototype.init = function () {
    var self = this;
    var buttons = this.root.querySelectorAll('.nmap-node');
    var i;
    for (i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      var id = b.getAttribute('data-node');
      this.nodes[id] = { id: id, el: b, layer: b.getAttribute('data-layer'), label: b.textContent.trim() };
      this.adj[id] = [];
    }
    var cards = this.root.querySelectorAll('.nmap-card');
    for (i = 0; i < cards.length; i++) this.cards[cards[i].getAttribute('data-card')] = cards[i];

    // Edges come from the project nodes: a link to a skill points in, a link
    // to a place points out. "related" draws a dashed lateral edge.
    for (var key in this.nodes) {
      if (!Object.prototype.hasOwnProperty.call(this.nodes, key)) continue;
      var n = this.nodes[key];
      var links = (n.el.getAttribute('data-links') || '').split(/\s+/).filter(Boolean);
      var related = (n.el.getAttribute('data-related') || '').split(/\s+/).filter(Boolean);
      for (var j = 0; j < links.length; j++) {
        var other = this.nodes[links[j]];
        if (!other) continue;
        if (other.layer === 'skill') this.addEdge(other.id, n.id, false);
        else this.addEdge(n.id, other.id, false);
      }
      for (var k = 0; k < related.length; k++) {
        if (this.nodes[related[k]]) this.addEdge(n.id, related[k], true);
      }
    }

    this.buildChips();
    this.root.classList.add('is-ready');
    this.layout();

    // Interaction
    for (var id2 in this.nodes) {
      if (!Object.prototype.hasOwnProperty.call(this.nodes, id2)) continue;
      (function (node) {
        node.el.addEventListener('click', function () { self.select(node.id, true); });
        node.el.addEventListener('keydown', function (e) { self.onKey(e, node); });
        if (finePointer) {
          node.el.addEventListener('mouseenter', function () { self.preview(node.id); });
          node.el.addEventListener('mouseleave', function () { self.preview(null); });
        }
      })(this.nodes[id2]);
    }

    if ('ResizeObserver' in window) {
      var pending = false;
      new ResizeObserver(function () {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(function () { pending = false; self.layout(); });
      }).observe(this.stage);
    } else {
      window.addEventListener('resize', function () { self.layout(); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { self.layout(); });

    var initial = this.root.getAttribute('data-default');
    this.select(initial, false, true);

    // Fire the first signal when the map scrolls into view, and keep ambient
    // pulses running only while it is on screen.
    if ('IntersectionObserver' in window) {
      var firstView = true;
      new IntersectionObserver(function (entries) {
        self.visible = entries[0].isIntersecting;
        if (self.visible && firstView) {
          firstView = false;
          self.select(self.selected, false);
        }
        if (self.visible) self.startLoop();
      }, { threshold: 0.25 }).observe(this.stage);
    } else {
      this.visible = true;
      this.startLoop();
    }
  };

  NeuralMap.prototype.addEdge = function (a, b, dashed) {
    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', 'nmap-edge' + (dashed ? ' is-dashed' : ''));
    this.svg.appendChild(path);
    var edge = { a: a, b: b, dashed: dashed, el: path, len: 0 };
    this.edges.push(edge);
    this.adj[a].push({ id: b, edge: edge });
    this.adj[b].push({ id: a, edge: edge });
  };

  // Where an edge meets a node: skills connect on their right, places on
  // their left, projects take input on the left and send output on the right.
  NeuralMap.prototype.port = function (id, side, box) {
    var r = this.nodes[id].el.getBoundingClientRect();
    var y = r.top + r.height / 2 - box.top;
    var x = side === 'left' ? r.left - box.left : r.right - box.left;
    return { x: x, y: y };
  };

  NeuralMap.prototype.layout = function () {
    var box = this.stage.getBoundingClientRect();
    if (!box.width) return;
    this.svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    this.svg.setAttribute('width', box.width);
    this.svg.setAttribute('height', box.height);
    for (var i = 0; i < this.edges.length; i++) {
      var e = this.edges[i];
      var d;
      if (e.dashed) {
        // Lateral link inside the project column: a soft arc to the right.
        var p1 = this.port(e.a, 'right', box);
        var p2 = this.port(e.b, 'right', box);
        var bulge = Math.min(46, Math.abs(p2.y - p1.y) * 0.6 + 14);
        d = 'M' + p1.x + ',' + p1.y + ' C' + (p1.x + bulge) + ',' + p1.y + ' ' + (p2.x + bulge) + ',' + p2.y + ' ' + p2.x + ',' + p2.y;
      } else {
        var from = this.port(e.a, 'right', box);
        var to = this.port(e.b, 'left', box);
        var dx = Math.max(18, (to.x - from.x) * 0.5);
        d = 'M' + from.x + ',' + from.y + ' C' + (from.x + dx) + ',' + from.y + ' ' + (to.x - dx) + ',' + to.y + ' ' + to.x + ',' + to.y;
      }
      e.el.setAttribute('d', d);
      e.len = e.el.getTotalLength ? e.el.getTotalLength() : 0;
      e.el.style.setProperty('--len', e.len.toFixed(1));
    }
  };

  // Which nodes and edges light up for a selection, with a hop number so the
  // signal can travel outwards in order.
  NeuralMap.prototype.reach = function (id) {
    var node = this.nodes[id];
    var litNodes = {};
    var litEdges = [];
    litNodes[id] = 0;
    var self = this;
    function hop(fromId, depth, allow) {
      var list = self.adj[fromId];
      for (var i = 0; i < list.length; i++) {
        var nb = self.nodes[list[i].id];
        if (!allow(nb, list[i].edge)) continue;
        if (!(nb.id in litNodes) || litNodes[nb.id] > depth) litNodes[nb.id] = depth;
        if (litEdges.indexOf(list[i].edge) === -1) {
          list[i].edge.hop = depth;
          list[i].edge.forward = list[i].edge.a === fromId;
          litEdges.push(list[i].edge);
        }
      }
    }
    if (node.layer === 'project') {
      hop(id, 1, function () { return true; });
    } else {
      hop(id, 1, function (nb, edge) { return nb.layer === 'project' && !edge.dashed; });
      var targetLayer = node.layer === 'skill' ? 'context' : 'skill';
      for (var pid in litNodes) {
        if (Object.prototype.hasOwnProperty.call(litNodes, pid) && litNodes[pid] === 1) {
          hop(pid, 2, function (nb, edge) { return nb.layer === targetLayer && !edge.dashed; });
        }
      }
    }
    return { nodes: litNodes, edges: litEdges };
  };

  NeuralMap.prototype.apply = function (state, cls) {
    var prefix = cls === 'preview' ? 'is-preview' : 'is-lit';
    for (var id in this.nodes) {
      if (!Object.prototype.hasOwnProperty.call(this.nodes, id)) continue;
      this.nodes[id].el.classList.toggle(prefix, !!(state && id in state.nodes));
    }
    for (var i = 0; i < this.edges.length; i++) {
      var e = this.edges[i];
      var on = !!(state && state.edges.indexOf(e) !== -1);
      e.el.classList.toggle(prefix, on);
      if (on && cls !== 'preview') e.el.style.setProperty('--hop', String(e.hop || 1));
    }
  };

  NeuralMap.prototype.select = function (id, fromUser, silent) {
    if (!id || !this.nodes[id]) return;
    var self = this;
    var prev = this.selected;
    this.selected = id;
    for (var key in this.nodes) {
      if (!Object.prototype.hasOwnProperty.call(this.nodes, key)) continue;
      var isSel = key === id;
      this.nodes[key].el.classList.toggle('is-selected', isSel);
      this.nodes[key].el.setAttribute('aria-pressed', isSel ? 'true' : 'false');
    }
    var state = this.reach(id);
    this.stage.classList.add('has-selection');

    // Restart the draw animation by removing the class for one frame.
    this.stage.classList.remove('is-drawing');
    this.apply(state, 'lit');
    if (!reduceMotion && !silent) {
      void this.stage.offsetWidth;
      this.stage.classList.add('is-drawing');
      this.firePath(state);
    }

    for (var c in this.cards) {
      if (!Object.prototype.hasOwnProperty.call(this.cards, c)) continue;
      this.cards[c].classList.toggle('is-active', c === id);
    }
    if (fromUser && prev !== id && finePointer === false) {
      // On touch screens the panel sits below the map: bring it into view.
      var card = this.cards[id];
      if (card && card.getBoundingClientRect().top > window.innerHeight) {
        card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }
    }
  };

  NeuralMap.prototype.preview = function (id) {
    if (!id || id === this.selected) {
      this.stage.classList.remove('is-previewing');
      this.apply(null, 'preview');
      return;
    }
    this.stage.classList.add('is-previewing');
    this.apply(this.reach(id), 'preview');
  };

  // Chips under each card: the directly connected nodes, as buttons.
  NeuralMap.prototype.buildChips = function () {
    var self = this;
    var labels = this.isKO
      ? { skill: '쓰인 프로젝트', project: '연결', context: '이곳의 프로젝트' }
      : { skill: 'Used in', project: 'Connected to', context: 'Projects here' };
    for (var id in this.cards) {
      if (!Object.prototype.hasOwnProperty.call(this.cards, id) || !this.nodes[id]) continue;
      var holder = this.cards[id].querySelector('[data-card-links]');
      if (!holder) continue;
      var list = this.adj[id].slice().sort(function (x, y) {
        var order = { skill: 0, project: 1, context: 2 };
        return order[self.nodes[x.id].layer] - order[self.nodes[y.id].layer];
      });
      if (!list.length) continue;
      var title = document.createElement('p');
      title.className = 'nmap-card-links-title';
      title.textContent = labels[this.nodes[id].layer];
      holder.appendChild(title);
      var wrap = document.createElement('div');
      wrap.className = 'nmap-chips';
      for (var i = 0; i < list.length; i++) {
        (function (target) {
          var chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'nmap-chip';
          chip.setAttribute('data-layer', target.layer);
          chip.textContent = target.label;
          chip.addEventListener('click', function () {
            self.select(target.id, true);
            var heading = self.cards[target.id] && self.cards[target.id].querySelector('.nmap-card-title');
            if (heading) heading.focus({ preventScroll: true });
          });
          wrap.appendChild(chip);
        })(this.nodes[list[i].id]);
      }
      holder.appendChild(wrap);
    }
  };

  // Arrow keys walk the network: up/down within a layer, left/right along a
  // connection into the neighbouring layer.
  NeuralMap.prototype.onKey = function (e, node) {
    var key = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(key) === -1) return;
    e.preventDefault();
    var next = null;
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      var same = this.root.querySelectorAll('.nmap-col[data-layer="' + node.layer + '"] .nmap-node');
      var arr = Array.prototype.slice.call(same);
      var idx = arr.indexOf(node.el) + (key === 'ArrowDown' ? 1 : -1);
      if (idx >= 0 && idx < arr.length) next = arr[idx];
    } else {
      var order = ['skill', 'project', 'context'];
      var want = order[order.indexOf(node.layer) + (key === 'ArrowRight' ? 1 : -1)];
      var nbs = this.adj[node.id];
      for (var i = 0; i < nbs.length; i++) {
        if (this.nodes[nbs[i].id].layer === want && !nbs[i].edge.dashed) { next = this.nodes[nbs[i].id].el; break; }
      }
    }
    if (next) {
      next.focus();
      this.select(next.getAttribute('data-node'), true);
    }
  };

  // ----- Signal pulses -----
  NeuralMap.prototype.spawn = function (edge, delay, forward, strong) {
    if (!edge.len) return;
    var dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('r', strong ? '3.2' : '2.4');
    dot.setAttribute('class', 'nmap-pulse' + (strong ? ' is-strong' : ''));
    dot.style.opacity = '0';
    this.svg.appendChild(dot);
    this.pulses.push({ edge: edge, el: dot, start: performance.now() + delay, dur: strong ? 720 : 1500, forward: forward !== false });
    this.startLoop();
  };

  NeuralMap.prototype.firePath = function (state) {
    for (var i = 0; i < state.edges.length; i++) {
      var e = state.edges[i];
      this.spawn(e, (e.hop - 1) * 380 + 120, e.forward, true);
    }
  };

  NeuralMap.prototype.ambient = function () {
    // One quiet signal from a random skill, through a project, to a place.
    var skills = [];
    for (var id in this.nodes) {
      if (Object.prototype.hasOwnProperty.call(this.nodes, id) && this.nodes[id].layer === 'skill') skills.push(id);
    }
    var s = skills[Math.floor(Math.random() * skills.length)];
    var outs = this.adj[s].filter(function (x) { return !x.edge.dashed; });
    if (!outs.length) return;
    var first = outs[Math.floor(Math.random() * outs.length)];
    this.spawn(first.edge, 0, true, false);
    var p = first.id;
    var self = this;
    var nexts = this.adj[p].filter(function (x) { return self.nodes[x.id].layer === 'context'; });
    if (nexts.length) this.spawn(nexts[0].edge, 1450, true, false);
  };

  NeuralMap.prototype.startLoop = function () {
    if (reduceMotion || this.running) return;
    this.running = true;
    var self = this;
    function frame(now) {
      if (!self.visible && !self.pulses.length) { self.running = false; return; }
      if (self.visible && !document.hidden && now - self.lastAmbient > 1700) {
        self.lastAmbient = now;
        self.ambient();
      }
      for (var i = self.pulses.length - 1; i >= 0; i--) {
        var p = self.pulses[i];
        var t = (now - p.start) / p.dur;
        if (t < 0) continue;
        if (t >= 1) {
          if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
          self.pulses.splice(i, 1);
          continue;
        }
        var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var at = p.forward ? eased : 1 - eased;
        var pt = p.edge.el.getPointAtLength(at * p.edge.len);
        p.el.setAttribute('cx', pt.x.toFixed(1));
        p.el.setAttribute('cy', pt.y.toFixed(1));
        p.el.style.opacity = String(Math.sin(Math.PI * t).toFixed(3));
      }
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  };

  function boot() {
    var maps = document.querySelectorAll('[data-nmap]');
    for (var i = 0; i < maps.length; i++) {
      if (!maps[i].__nmap) maps[i].__nmap = new NeuralMap(maps[i]);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
