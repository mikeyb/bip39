/* Bootstrap-free tab panes (data-toggle="tab"). */
(function (global) {
  "use strict";

  function tabContentForLink(link) {
    var href = link.getAttribute("href");
    if (!href || href.charAt(0) !== "#") {
      return null;
    }
    var pane = document.querySelector(href);
  if (!pane || !pane.classList.contains("tab-pane")) {
      return null;
    }
    return { href: href, pane: pane };
  }

  function navItemForLink(link) {
    var li = link.parentElement;
    if (li && li.parentElement && li.parentElement.classList.contains("nav-tabs")) {
      return li;
    }
    return null;
  }

  function siblingTabPanes(pane) {
    var parent = pane.parentElement;
    if (!parent) {
      return [];
    }
    return Array.prototype.filter.call(parent.children, function (el) {
      return el.classList && el.classList.contains("tab-pane");
    });
  }

  function fireShown(link) {
    var handlers = link.__bsTabShownHandlers;
    if (!handlers) {
      return;
    }
    for (var i = 0; i < handlers.length; i++) {
      handlers[i].call(link, { target: link });
    }
  }

  function showTabLink(link) {
    if (!link || link.getAttribute("data-toggle") !== "tab") {
      return;
    }
    var info = tabContentForLink(link);
    if (!info) {
      return;
    }
    var navTabs = link.closest ? link.closest(".nav-tabs") : null;
    if (!navTabs) {
      navTabs = link.parentElement && link.parentElement.parentElement;
    }
    if (navTabs) {
      var items = navTabs.querySelectorAll(":scope > li");
      for (var i = 0; i < items.length; i++) {
        items[i].classList.remove("active");
      }
    }
    var navItem = navItemForLink(link);
    if (navItem) {
      navItem.classList.add("active");
    }
    var panes = siblingTabPanes(info.pane);
    for (var j = 0; j < panes.length; j++) {
      panes[j].classList.remove("active");
    }
    info.pane.classList.add("active");
    fireShown(link);
  }

  global.__bip39ShowTab = function (linkOrHref) {
    if (typeof linkOrHref === "string") {
      linkOrHref = document.querySelector('a[href="' + linkOrHref + '"]');
    }
    showTabLink(linkOrHref);
  };

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) {
      return;
    }
    var link = target.closest('a[data-toggle="tab"]');
    if (!link) {
      return;
    }
    e.preventDefault();
    showTabLink(link);
  });
})(typeof window !== "undefined" ? window : globalThis);