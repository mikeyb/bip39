/* Minimal DOM helpers (jQuery/Bootstrap-free). Used by index.js and tabs.js. */
(function (global) {
  "use strict";

  function isElement(node) {
    return node && node.nodeType === 1;
  }

  function isDocument(node) {
    return node && node.nodeType === 9;
  }

  function parseHtml(html) {
    var template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstChild;
  }

  function collectNodes(selector, context) {
    if (selector == null) {
      return [];
    }
    if (selector instanceof Dom) {
      return selector.nodes.slice();
    }
    if (isElement(selector) || selector.nodeType === 3 || selector.nodeType === 8) {
      return [selector];
    }
    if (selector === document || selector === global) {
      return [document.documentElement];
    }
    if (typeof selector === "string") {
      if (selector.charAt(0) === "<") {
        var el = parseHtml(selector);
        return el ? [el] : [];
      }
      var root = context && (isElement(context) || isDocument(context)) ? context : document;
      if (selector === "body") {
        return [document.body];
      }
      return Array.prototype.slice.call(root.querySelectorAll(selector));
    }
    return [];
  }

  function Dom(nodes) {
    this.nodes = nodes.filter(Boolean);
    this.length = this.nodes.length;
  }

  Dom.prototype._el = function (index) {
    return this.nodes[index == null ? 0 : index];
  };

  Object.defineProperty(Dom.prototype, "0", {
    get: function () {
      return this.nodes[0];
    },
  });

  Dom.prototype.each = function (fn) {
    for (var i = 0; i < this.nodes.length; i++) {
      if (fn.call(this.nodes[i], i, this.nodes[i]) === false) {
        break;
      }
    }
    return this;
  };

  Dom.prototype.find = function (selector) {
    var found = [];
    this.each(function () {
      found = found.concat(Array.prototype.slice.call(this.querySelectorAll(selector)));
    });
    return new Dom(found);
  };

  Dom.prototype.filter = function (selector) {
    if (typeof selector === "function") {
      return new Dom(this.nodes.filter(selector));
    }
    var out = [];
    for (var i = 0; i < this.nodes.length; i++) {
      var node = this.nodes[i];
      if (node.matches && node.matches(selector)) {
        out.push(node);
      }
    }
    return new Dom(out);
  };

  Dom.prototype.last = function () {
    if (this.nodes.length === 0) {
      return new Dom([]);
    }
    return new Dom([this.nodes[this.nodes.length - 1]]);
  };

  Dom.prototype.children = function () {
    var kids = [];
    this.each(function () {
      kids = kids.concat(Array.prototype.slice.call(this.children));
    });
    return new Dom(kids);
  };

  function readValue(els) {
    var el = els._el();
    if (!el) {
      return undefined;
    }
    if (el.tagName === "SELECT") {
      return el.value;
    }
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      return el.value;
    }
    return el.value != null ? el.value : el.textContent;
  }

  function writeValue(els, value) {
    return els.each(function () {
      if (this.tagName === "SELECT" || this.tagName === "TEXTAREA" || this.tagName === "INPUT") {
        this.value = value == null ? "" : value;
      }
    });
  }

  Dom.prototype.val = function (value) {
    if (arguments.length === 0) {
      return readValue(this);
    }
    return writeValue(this, value);
  };

  Dom.prototype.text = function (value) {
    if (arguments.length === 0) {
      var el = this._el();
      return el ? el.textContent : "";
    }
    return this.each(function () {
      this.textContent = value == null ? "" : value;
    });
  };

  Dom.prototype.html = function (value) {
    if (arguments.length === 0) {
      var el = this._el();
      return el ? el.innerHTML : "";
    }
    return this.each(function () {
      this.innerHTML = value == null ? "" : value;
    });
  };

  Dom.prototype.addClass = function (name) {
    if (!name) {
      return this;
    }
    return this.each(function () {
      this.classList.add(name);
    });
  };

  Dom.prototype.removeClass = function (name) {
    if (!name) {
      return this;
    }
    return this.each(function () {
      this.classList.remove(name);
    });
  };

  Dom.prototype.toggleClass = function (name) {
    return this.each(function () {
      this.classList.toggle(name);
    });
  };

  Dom.prototype.hasClass = function (name) {
    for (var i = 0; i < this.nodes.length; i++) {
      if (this.nodes[i].classList && this.nodes[i].classList.contains(name)) {
        return true;
      }
    }
    return false;
  };

  Dom.prototype.prop = function (name, value) {
    if (arguments.length === 1) {
      var el = this._el();
      if (!el) {
        return undefined;
      }
      if (name === "checked" || name === "readonly" || name === "disabled" || name === "selected") {
        return !!el[name];
      }
      return el[name];
    }
    return this.each(function () {
      if (name === "checked" || name === "readonly" || name === "disabled" || name === "selected") {
        this[name] = !!value;
      } else {
        this[name] = value;
      }
    });
  };

  Dom.prototype.attr = function (name, value) {
    if (arguments.length === 1) {
      var el = this._el();
      return el ? el.getAttribute(name) : undefined;
    }
    return this.each(function () {
      if (value === false || value == null) {
        this.removeAttribute(name);
        if (name === "checked") {
          this.checked = false;
        } else if (name === "disabled") {
          this.disabled = false;
        } else if (name === "selected") {
          this.selected = false;
        }
      } else {
        this.setAttribute(name, String(value));
        if (name === "checked") {
          this.checked = value === true || value === "checked";
        } else if (name === "disabled") {
          this.disabled = true;
        } else if (name === "selected") {
          this.selected = true;
        }
      }
    });
  };

  Dom.prototype.on = function (events, handler) {
    var parts = events.split(/\s+/);
    return this.each(function () {
      var node = this;
      for (var i = 0; i < parts.length; i++) {
        var ev = parts[i];
        if (ev === "shown.bs.tab") {
          if (!node.__bsTabShownHandlers) {
            node.__bsTabShownHandlers = [];
          }
          node.__bsTabShownHandlers.push(handler);
        } else {
          node.addEventListener(ev, handler);
        }
      }
    });
  };

  Dom.prototype.off = function () {
    return this;
  };

  Dom.prototype.trigger = function (eventName) {
    return this.each(function () {
      var ev;
      if (eventName === "click") {
        if (typeof this.click === "function") {
          this.click();
          return;
        }
      }
      ev = new Event(eventName, { bubbles: true, cancelable: true });
      this.dispatchEvent(ev);
    });
  };

  Dom.prototype.append = function (child) {
    var nodes;
    if (child instanceof Dom) {
      nodes = child.nodes;
    } else if (isElement(child)) {
      nodes = [child];
    } else if (child && child.nodeType) {
      nodes = [child];
    } else {
      nodes = [];
    }
    return this.each(function () {
      for (var i = 0; i < nodes.length; i++) {
        this.appendChild(nodes[i]);
      }
    });
  };

  Dom.prototype.empty = function () {
    return this.each(function () {
      while (this.firstChild) {
        this.removeChild(this.firstChild);
      }
    });
  };

  Dom.prototype.show = function () {
    return this.each(function () {
      this.style.display = "";
      if (this.classList.contains("hidden")) {
        this.classList.remove("hidden");
      }
    });
  };

  Dom.prototype.hide = function () {
    return this.each(function () {
      this.style.display = "none";
    });
  };

  Dom.prototype.focus = function () {
    var el = this._el();
    if (el && typeof el.focus === "function") {
      el.focus();
    }
    return this;
  };

  Dom.prototype.tab = function (action) {
    if (action === "show" && global.__bip39ShowTab) {
      this.each(function () {
        global.__bip39ShowTab(this);
      });
    }
    return this;
  };

  function $(selector, context) {
    return new Dom(collectNodes(selector, context));
  }

  global.$ = $;
  global.Dom = Dom;
})(typeof window !== "undefined" ? window : globalThis);