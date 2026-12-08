/**
 * Right Margin Rail Layout & Interactive Marginalia Controller
 *
 * Progressive enhancement for Book Codex (:layout: book) pages:
 *  1. Prevents vertical overlaps among right-margin canonical loci (.margin-locus),
 *     deductive justifications (.margin-just), and marginalia (.margin-note).
 *  2. Ensures bottom margin clearance so tall trailing marginalia never overlap footer.
 *  3. Connects inline marginalia toggles (.margin-toggle) with hover highlights on desktop
 *     and tap-to-expand disclosure on narrow/mobile screens.
 */
(function (window, document) {
  'use strict';

  var MARGIN_GAP_PX = 8;
  var BOTTOM_PAD_PX = 24;

  function isRailActive(el) {
    if (!el || !el.isConnected) return false;
    var cs = window.getComputedStyle(el);
    return cs.position === 'absolute' && cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  function collectRailItems(root) {
    var selector = '.margin-locus, .justification.margin-just, .margin-note';
    var all = root.querySelectorAll(selector);
    var items = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (
        el.closest('table, aside.footnote, .footnote-list, .geom-steps-viewport, details.book-collapse')
      ) {
        continue;
      }
      if (isRailActive(el)) {
        items.push(el);
      } else {
        el.style.transform = '';
        if (el.classList.contains('margin-note')) {
          el.style.top = '';
        }
      }
    }
    return items;
  }

  function alignInlineMarginNote(note) {
    var wrap = note.parentElement;
    if (!wrap || !wrap.classList.contains('margin-note-wrap')) return;
    var anchor = wrap.querySelector('.margin-toggle');
    var parent = note.offsetParent;
    if (!anchor || !parent) return;
    var aRect = anchor.getBoundingClientRect();
    var pRect = parent.getBoundingClientRect();
    if (aRect.height === 0 && aRect.top === 0) return;
    var tweak = anchor.classList.contains('is-custom-mark') ? 4 : 2;
    note.style.top = Math.max(0, Math.round(aRect.top - pRect.top + tweak)) + 'px';
  }

  function layoutMarginRail() {
    var root = document.querySelector('.book-reading-pane .book-content');
    if (!root) return;

    // Ensure helper classes exist even if page was rendered without server-side detection
    var anyItem = root.querySelector('.margin-locus, .justification.margin-just, .margin-note');
    if (anyItem) {
      root.classList.add('has-margin-rail');
      if (root.querySelector('.margin-note')) {
        root.classList.add('has-margin-notes');
      }
    }

    var items = collectRailItems(root);
    root.style.removeProperty('padding-bottom');
    if (!items.length) return;

    // 1. Reset prior collision shifts & snap inline marginalia to their exact anchor line
    for (var i = 0; i < items.length; i++) {
      items[i].style.transform = '';
      if (items[i].classList.contains('margin-note')) {
        alignInlineMarginNote(items[i]);
      }
    }

    // 2. Measure natural top/height in document coordinates and sort top-to-bottom
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var measured = [];
    for (var j = 0; j < items.length; j++) {
      var rect = items[j].getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) continue;
      measured.push({
        el: items[j],
        top: rect.top + scrollY,
        bottom: rect.bottom + scrollY,
        height: rect.height,
        order: j,
      });
    }

    measured.sort(function (a, b) {
      if (Math.abs(a.top - b.top) > 1.5) return a.top - b.top;
      return a.order - b.order;
    });

    // 3. Push down colliding items greedily while preserving order
    var lastBottom = -Infinity;
    var maxBottom = -Infinity;
    for (var k = 0; k < measured.length; k++) {
      var entry = measured[k];
      var placedTop = entry.top;
      if (placedTop < lastBottom + MARGIN_GAP_PX) {
        var shift = lastBottom + MARGIN_GAP_PX - placedTop;
        entry.el.style.transform = 'translateY(' + Math.round(shift) + 'px)';
        placedTop += shift;
      }
      var placedBottom = placedTop + entry.height;
      lastBottom = placedBottom;
      if (placedBottom > maxBottom) {
        maxBottom = placedBottom;
      }
    }

    // 4. Guard against trailing margin notes overflowing into footer.book-footer
    var rootRect = root.getBoundingClientRect();
    var rootBottom = rootRect.bottom + scrollY;
    if (maxBottom > rootBottom) {
      var extra = Math.ceil(maxBottom - rootBottom + BOTTOM_PAD_PX);
      root.style.setProperty('padding-bottom', extra + 'px', 'important');
    }
  }

  function bindInteractions() {
    var root = document.querySelector('.book-reading-pane .book-content');
    if (!root || root.dataset.marginRailBound === '1') return;
    root.dataset.marginRailBound = '1';

    // Mobile/narrow tap-to-toggle for inline :margin: notes
    root.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.margin-toggle') : null;
      if (!btn) return;
      var wrap = btn.closest('.margin-note-wrap');
      if (!wrap) return;
      var note = wrap.querySelector('.margin-note');
      // On wide screens where the margin note is already visible in the right rail, pulse highlight
      if (note && isRailActive(note)) {
        wrap.classList.add('is-hover');
        window.setTimeout(function () {
          wrap.classList.remove('is-hover');
        }, 900);
        return;
      }
      var open = wrap.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Bidirectional hover coupling between inline marker and right-margin sidenote
    var wraps = root.querySelectorAll('.margin-note-wrap');
    for (var i = 0; i < wraps.length; i++) {
      (function (wrap) {
        var onEnter = function () {
          wrap.classList.add('is-hover');
        };
        var onLeave = function () {
          wrap.classList.remove('is-hover');
        };
        wrap.addEventListener('mouseenter', onEnter);
        wrap.addEventListener('mouseleave', onLeave);
      })(wraps[i]);
    }
  }

  function init() {
    bindInteractions();
    layoutMarginRail();

    var rafId = 0;
    function scheduleLayout() {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        layoutMarginRail();
      });
    }

    window.addEventListener('resize', scheduleLayout, { passive: true });
    window.addEventListener('load', scheduleLayout, { passive: true });

    var root = document.querySelector('.book-reading-pane .book-content');
    if (root && typeof window.ResizeObserver === 'function') {
      var lastWidth = root.getBoundingClientRect().width;
      var ro = new window.ResizeObserver(function () {
        var curWidth = root.getBoundingClientRect().width;
        if (Math.abs(curWidth - lastWidth) >= 1) {
          lastWidth = curWidth;
          scheduleLayout();
        }
      });
      ro.observe(root);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleLayout).catch(function () {});
    }

    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(scheduleLayout).catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.PhotonMarginRail = {
    layout: layoutMarginRail,
  };
})(window, document);
