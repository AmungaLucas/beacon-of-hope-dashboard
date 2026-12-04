/* Drevanta UI v1.0 — standalone reference behaviors. No application/network operations. */
(function () {
  "use strict";
  let serial = 0;
  const selects = new WeakMap(),
    bindings = new WeakSet(),
    busy = new WeakMap(),
    dialogs = new WeakMap();
  const popups = new Set();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = (p) => "dv-" + p + "-" + ++serial;
  const svg = (path) =>
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    path +
    '"></path></svg>';
  const checkIcon = svg("m5 12 4 4L19 6");
  const chevronIcon = svg("m6 9 6 6 6-6");
  const closeIcon = svg("M6 6l12 12M6 18 18 6");
  const claim = (el) => {
    if (bindings.has(el)) return false;
    bindings.add(el);
    return true;
  };
  const enabled = (el) =>
    !el.disabled && el.getAttribute("aria-disabled") !== "true";
  const focusable = (root) =>
    $$("a[href],button,input,textarea,select,summary,[tabindex]", root).filter(
      (el) =>
        enabled(el) &&
        el.tabIndex >= 0 &&
        !el.closest("[hidden],[inert]") &&
        el.type !== "hidden",
    );
  function closePopups(except) {
    for (const close of Array.from(popups)) if (close !== except) close(false);
  }
  function positionPanel(trigger, panel, maxHeight = 256) {
    const r = trigger.getBoundingClientRect(),
      vw = window.innerWidth,
      vh = window.innerHeight;
    const width = Math.min(Math.max(r.width, 200), 360, vw - 16);
    const desired = Math.min(maxHeight, panel.scrollHeight || maxHeight);
    const below = vh - r.bottom - 12,
      above = r.top - 12,
      useAbove = below < desired && above > below;
    const height = Math.min(maxHeight, Math.max(40, useAbove ? above : below));
    const x = Math.max(8, Math.min(r.left, vw - width - 8));
    const actual = Math.min(desired, height);
    const y = useAbove
      ? Math.max(8, r.top - actual - 4)
      : Math.min(vh - actual - 8, r.bottom + 4);
    Object.assign(panel.style, {
      left: x + "px",
      top: Math.max(8, y) + "px",
      width: width + "px",
      maxHeight: height + "px",
    });
  }
  function optionDisabled(option) {
    return (
      option.disabled ||
      (option.parentElement?.tagName === "OPTGROUP" &&
        option.parentElement.disabled)
    );
  }
  function enhanceSelect(select) {
    if (selects.has(select)) return selects.get(select);
    const id = select.id || uid("select");
    select.id = id;
    const labels = Array.from(select.labels || []);
    const wrapper = document.createElement("span");
    wrapper.className = "ui-select";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "select-trigger";
    trigger.id = id + "-trigger";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    if (labels.length) {
      trigger.setAttribute(
        "aria-labelledby",
        labels
          .map((label) => {
            if (!label.id) label.id = uid("label");
            if (label.htmlFor === id) label.htmlFor = trigger.id;
            return label.id;
          })
          .join(" "),
      );
    } else
      trigger.setAttribute(
        "aria-label",
        select.getAttribute("aria-label") || select.name || "Choose an option",
      );
    const value = document.createElement("span");
    value.className = "select-value";
    const chevron = document.createElement("span");
    chevron.innerHTML = chevronIcon;
    chevron.firstElementChild.classList.add("select-chevron");
    trigger.append(value, chevron);
    const panel = document.createElement("div");
    panel.id = id + "-listbox";
    panel.className = "select-panel";
    panel.setAttribute("role", "listbox");
    panel.hidden = true;
    if (trigger.hasAttribute("aria-labelledby"))
      panel.setAttribute(
        "aria-labelledby",
        trigger.getAttribute("aria-labelledby"),
      );
    else panel.setAttribute("aria-label", trigger.getAttribute("aria-label"));
    trigger.setAttribute("aria-controls", panel.id);
    const required = select.required;
    select.required = false;
    select.dataset.uiRequired = String(required);
    select.before(wrapper);
    wrapper.append(trigger, select);
    select.hidden = true;
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    (wrapper.closest("dialog") || document.body).append(panel);
    let opened = false,
      active = -1,
      typeBuffer = "",
      typeTimer;
    const options = () => Array.from(select.options);
    const validIndices = () =>
      options()
        .map((o, i) => (optionDisabled(o) ? -1 : i))
        .filter((i) => i >= 0);
    function updateActive(index, scroll = true) {
      active = index;
      $$(".select-option", panel).forEach(
        (el) =>
          (el.dataset.active = String(Number(el.dataset.index) === active)),
      );
      if (active >= 0) {
        trigger.setAttribute("aria-activedescendant", id + "-option-" + active);
        if (scroll)
          $("#" + id + "-option-" + active, panel)?.scrollIntoView?.({
            block: "nearest",
          });
      } else trigger.removeAttribute("aria-activedescendant");
    }
    function refresh() {
      trigger.disabled = select.disabled;
      trigger.setAttribute("aria-required", String(required));
      for (const name of ["aria-invalid", "aria-describedby"]) {
        const v = select.getAttribute(name);
        if (v) trigger.setAttribute(name, v);
        else trigger.removeAttribute(name);
      }
      const current = select.options[select.selectedIndex];
      value.textContent = current?.textContent || "Choose an option";
      trigger.dataset.placeholder = String(!current || !current.value);
      panel.replaceChildren();
      let group = null;
      options().forEach((option, index) => {
        if (
          option.parentElement?.tagName === "OPTGROUP" &&
          option.parentElement !== group
        ) {
          group = option.parentElement;
          const heading = document.createElement("div");
          heading.className = "select-group";
          heading.setAttribute("role", "presentation");
          heading.textContent = group.label;
          panel.append(heading);
        }
        const row = document.createElement("div");
        row.className = "select-option";
        row.id = id + "-option-" + index;
        row.dataset.index = String(index);
        row.setAttribute("role", "option");
        row.setAttribute(
          "aria-selected",
          String(index === select.selectedIndex),
        );
        row.setAttribute("aria-disabled", String(optionDisabled(option)));
        const text = document.createElement("span");
        text.textContent = option.textContent;
        const mark = document.createElement("span");
        mark.className = "option-check";
        mark.innerHTML = checkIcon;
        row.append(text, mark);
        panel.append(row);
      });
      if (opened) {
        if (!validIndices().includes(active)) active = validIndices()[0] ?? -1;
        updateActive(active, false);
        positionPanel(trigger, panel);
      }
    }
    function close(commit = false) {
      if (!opened) return;
      if (
        commit &&
        active >= 0 &&
        active !== select.selectedIndex &&
        !optionDisabled(select.options[active])
      ) {
        select.selectedIndex = active;
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      opened = false;
      panel.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      trigger.removeAttribute("aria-activedescendant");
      popups.delete(close);
      typeBuffer = "";
      clearTimeout(typeTimer);
      refresh();
    }
    function open(index) {
      if (!enabled(trigger)) return;
      closePopups(close);
      opened = true;
      panel.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      popups.add(close);
      refresh();
      const enabledOptions = validIndices();
      updateActive(
        index ??
          (enabledOptions.includes(select.selectedIndex)
            ? select.selectedIndex
            : (enabledOptions[0] ?? -1)),
      );
      positionPanel(trigger, panel);
      trigger.focus();
    }
    function move(amount) {
      const indices = validIndices();
      if (!indices.length) return;
      const offset = Math.max(0, indices.indexOf(active));
      updateActive(
        indices[Math.max(0, Math.min(indices.length - 1, offset + amount))],
      );
    }
    function search(character) {
      clearTimeout(typeTimer);
      typeBuffer += character.toLowerCase();
      const repeated = Array.from(typeBuffer).every((c) => c === typeBuffer[0]);
      const text = repeated ? character.toLowerCase() : typeBuffer;
      const indices = validIndices(),
        start = repeated ? indices.indexOf(active) + 1 : 0;
      const order = indices.slice(start).concat(indices.slice(0, start));
      const match = order.find((i) =>
        select.options[i].textContent.trim().toLowerCase().startsWith(text),
      );
      if (!opened) open(match);
      else if (match !== undefined) updateActive(match);
      typeTimer = setTimeout(() => (typeBuffer = ""), 500);
    }
    trigger.addEventListener("click", () => (opened ? close(false) : open()));
    trigger.addEventListener("keydown", (e) => {
      if (!enabled(trigger)) return;
      const indices = validIndices();
      if (e.key === "Escape" && opened) {
        e.preventDefault();
        e.stopPropagation();
        close(false);
        return;
      }
      if (e.key === "Tab") {
        if (opened) close(true);
        return;
      }
      if (e.altKey && e.key === "ArrowUp" && opened) {
        e.preventDefault();
        close(true);
        return;
      }
      if (
        [
          "ArrowDown",
          "ArrowUp",
          "Home",
          "End",
          "PageDown",
          "PageUp",
          "Enter",
          " ",
        ].includes(e.key)
      ) {
        e.preventDefault();
        if (!opened) {
          open(
            e.key === "Home"
              ? indices[0]
              : e.key === "End"
                ? indices.at(-1)
                : undefined,
          );
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          close(true);
          return;
        }
        if (e.key === "Home") updateActive(indices[0] ?? -1);
        else if (e.key === "End") updateActive(indices.at(-1) ?? -1);
        else if (e.key === "ArrowDown") move(1);
        else if (e.key === "ArrowUp") move(-1);
        else move(e.key === "PageDown" ? 10 : -10);
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        search(e.key);
      }
    });
    panel.addEventListener("pointerdown", (e) => {
      const row = e.target.closest("[role=option]");
      if (!row || row.getAttribute("aria-disabled") === "true") return;
      e.preventDefault();
      updateActive(Number(row.dataset.index), false);
      close(true);
      trigger.focus();
    });
    panel.addEventListener("pointermove", (e) => {
      const row = e.target.closest("[role=option]");
      if (row && row.getAttribute("aria-disabled") !== "true")
        updateActive(Number(row.dataset.index), false);
    });
    document.addEventListener("pointerdown", (e) => {
      if (opened && !wrapper.contains(e.target) && !panel.contains(e.target))
        close(false);
    });
    trigger.addEventListener("blur", () => {
      if (opened) close(false);
    });
    select.addEventListener("change", refresh);
    select.form?.addEventListener("reset", () => setTimeout(refresh, 0));
    window.addEventListener("resize", () => {
      if (opened) positionPanel(trigger, panel);
    });
    window.addEventListener(
      "scroll",
      (e) => {
        if (opened && e.target !== panel) positionPanel(trigger, panel);
      },
      true,
    );
    const observer = new MutationObserver(() => {
      refresh();
      if (select.disabled) close(false);
    });
    observer.observe(select, {
      attributes: true,
      attributeFilter: ["disabled", "aria-invalid", "aria-describedby"],
      childList: true,
      subtree: true,
    });
    const api = { select, trigger, panel, refresh, open, close };
    selects.set(select, api);
    refresh();
    return api;
  }

  function initTabs(list) {
    if (!claim(list)) return;
    const tabs = $$("[role=tab]", list),
      enabledTabs = () => tabs.filter(enabled);
    function activate(tab) {
      if (!enabled(tab)) return;
      tabs.forEach((t) => {
        const chosen = t === tab;
        t.setAttribute("aria-selected", String(chosen));
        t.tabIndex = chosen ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !chosen;
      });
      list.dispatchEvent(
        new CustomEvent("dv:tab-change", {
          bubbles: true,
          detail: { tab: tab.id, panel: tab.getAttribute("aria-controls") },
        }),
      );
    }
    tabs.forEach((tab) =>
      tab.addEventListener("click", () => {
        activate(tab);
        tab.focus();
      }),
    );
    list.addEventListener("keydown", (e) => {
      const tab = e.target.closest("[role=tab]");
      if (!tab) return;
      const group = enabledTabs(),
        index = group.indexOf(tab);
      let next;
      const vertical = list.getAttribute("aria-orientation") === "vertical";
      if (e.key === (vertical ? "ArrowDown" : "ArrowRight"))
        next = group[(index + 1) % group.length];
      if (e.key === (vertical ? "ArrowUp" : "ArrowLeft"))
        next = group[(index - 1 + group.length) % group.length];
      if (e.key === "Home") next = group[0];
      if (e.key === "End") next = group.at(-1);
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        activate(tab);
        return;
      }
      if (next) {
        e.preventDefault();
        tabs.forEach((t) => (t.tabIndex = t === next ? 0 : -1));
        next.focus();
      }
    });
    activate(
      tabs.find(
        (t) => t.getAttribute("aria-selected") === "true" && enabled(t),
      ) || enabledTabs()[0],
    );
  }

  function showDialog(dialog, opener = document.activeElement) {
    if (!dialog || dialog.open || $$("dialog[open]").some((d) => d !== dialog))
      return false;
    closePopups();
    dialogs.set(dialog, opener);
    dialog.showModal();
    document.documentElement.classList.add("modal-open");
    const target =
      $("[data-initial-focus]", dialog) || focusable(dialog)[0] || dialog;
    if (target === dialog) dialog.tabIndex = -1;
    target.focus();
    return true;
  }
  function initDialog(dialog) {
    if (!claim(dialog)) return;
    dialog.addEventListener("close", () => {
      closePopups();
      if (!$("dialog[open]"))
        document.documentElement.classList.remove("modal-open");
      const opener = dialogs.get(dialog);
      if (opener?.isConnected && enabled(opener)) opener.focus();
    });
    dialog.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const list = focusable(dialog);
      if (!list.length) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      if (e.shiftKey && document.activeElement === list[0]) {
        e.preventDefault();
        list.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === list.at(-1)) {
        e.preventDefault();
        list[0].focus();
      }
    });
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog || dialog.dataset.dismiss !== "outside") return;
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close("cancel");
    });
  }

  function initMenu(trigger) {
    if (!claim(trigger)) return;
    const panel = document.getElementById(trigger.dataset.menu);
    if (!panel) return;
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-controls", panel.id);
    trigger.setAttribute("aria-expanded", "false");
    let opened = false;
    const items = () => $$("[role=menuitem]", panel).filter(enabled);
    function close(restore = false) {
      if (!opened) return;
      opened = false;
      panel.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      popups.delete(close);
      if (restore) trigger.focus();
    }
    function open(last = false) {
      if (!enabled(trigger)) return;
      closePopups(close);
      opened = true;
      panel.hidden = false;
      (trigger.closest("dialog") || document.body).append(panel);
      trigger.setAttribute("aria-expanded", "true");
      positionPanel(trigger, panel, 360);
      popups.add(close);
      (last ? items().at(-1) : items()[0])?.focus();
    }
    trigger.addEventListener("click", () => (opened ? close(true) : open()));
    trigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        open(e.key === "ArrowUp");
      }
    });
    panel.addEventListener("keydown", (e) => {
      const group = items(),
        index = group.indexOf(document.activeElement);
      let next;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close(true);
        return;
      }
      if (e.key === "Tab") {
        close(true);
        return;
      }
      if (e.key === "ArrowDown") next = group[(index + 1) % group.length];
      if (e.key === "ArrowUp")
        next = group[(index - 1 + group.length) % group.length];
      if (e.key === "Home") next = group[0];
      if (e.key === "End") next = group.at(-1);
      if (next) {
        e.preventDefault();
        next.focus();
      }
    });
    panel.addEventListener("click", (e) => {
      const item = e.target.closest("[role=menuitem]");
      if (!item || !enabled(item)) return;
      close(true);
      trigger.dispatchEvent(
        new CustomEvent("dv:menu-select", {
          bubbles: true,
          detail: { value: item.dataset.value, label: item.textContent.trim() },
        }),
      );
    });
    document.addEventListener("pointerdown", (e) => {
      if (opened && !panel.contains(e.target) && !trigger.contains(e.target))
        close(false);
    });
    panel.addEventListener("focusout", (e) => {
      if (
        opened &&
        e.relatedTarget &&
        !panel.contains(e.relatedTarget) &&
        e.relatedTarget !== trigger
      )
        close(false);
    });
    window.addEventListener("resize", () => {
      if (opened) positionPanel(trigger, panel, 360);
    });
    window.addEventListener(
      "scroll",
      (e) => {
        if (opened && e.target !== panel) positionPanel(trigger, panel, 360);
      },
      true,
    );
  }
  function initPopover(trigger) {
    if (!claim(trigger)) return;
    const panel = document.getElementById(trigger.dataset.popover);
    if (!panel) return;
    let opened = false;
    trigger.setAttribute("aria-controls", panel.id);
    trigger.setAttribute("aria-expanded", "false");
    const close = (restore = false) => {
      if (!opened) return;
      opened = false;
      panel.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      popups.delete(close);
      if (restore) trigger.focus();
    };
    trigger.addEventListener("click", () => {
      if (opened) {
        close(true);
        return;
      }
      closePopups(close);
      opened = true;
      panel.hidden = false;
      (trigger.closest("dialog") || document.body).append(panel);
      trigger.setAttribute("aria-expanded", "true");
      positionPanel(trigger, panel, 360);
      popups.add(close);
      ($('[tabindex="-1"]', panel) || focusable(panel)[0])?.focus();
    });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      }
    });
    panel.addEventListener("click", (e) => {
      if (e.target.closest("[data-popover-close]")) close(true);
    });
    document.addEventListener("pointerdown", (e) => {
      if (opened && !panel.contains(e.target) && !trigger.contains(e.target))
        close(false);
    });
    panel.addEventListener("focusout", (e) => {
      if (
        opened &&
        e.relatedTarget &&
        !panel.contains(e.relatedTarget) &&
        e.relatedTarget !== trigger
      )
        close(false);
    });
    window.addEventListener("resize", () => {
      if (opened) positionPanel(trigger, panel, 360);
    });
    window.addEventListener(
      "scroll",
      (e) => {
        if (opened && e.target !== panel) positionPanel(trigger, panel, 360);
      },
      true,
    );
  }
  function initTooltip(trigger) {
    if (!claim(trigger)) return;
    const tip = document.createElement("div");
    tip.id = uid("tooltip");
    tip.className = "tooltip";
    tip.setAttribute("role", "tooltip");
    tip.textContent = trigger.dataset.tooltip;
    tip.hidden = true;
    (trigger.closest("dialog") || document.body).append(tip);
    trigger.removeAttribute("title");
    trigger.setAttribute(
      "aria-describedby",
      ((trigger.getAttribute("aria-describedby") || "") + " " + tip.id).trim(),
    );
    let timer,
      hoverTrigger = false,
      hoverTip = false,
      focused = false,
      suppressed = false;
    function place() {
      const r = trigger.getBoundingClientRect(),
        tr = tip.getBoundingClientRect();
      const w = tr.width || 220,
        h = tr.height || 36;
      tip.style.left =
        Math.max(
          8,
          Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8),
        ) + "px";
      tip.style.top =
        (r.top - h - 8 >= 8
          ? r.top - h - 8
          : Math.min(window.innerHeight - h - 8, r.bottom + 8)) + "px";
    }
    function hide() {
      clearTimeout(timer);
      tip.hidden = true;
    }
    function update(delay) {
      clearTimeout(timer);
      if ((hoverTrigger || hoverTip || focused) && !suppressed)
        timer = setTimeout(() => {
          tip.hidden = false;
          place();
        }, delay);
      else timer = setTimeout(hide, 100);
    }
    trigger.addEventListener("mouseenter", () => {
      hoverTrigger = true;
      suppressed = false;
      update(400);
    });
    trigger.addEventListener("mouseleave", () => {
      hoverTrigger = false;
      update(0);
    });
    trigger.addEventListener("focus", () => {
      focused = true;
      suppressed = false;
      update(0);
    });
    trigger.addEventListener("blur", () => {
      focused = false;
      update(0);
    });
    tip.addEventListener("mouseenter", () => {
      hoverTip = true;
      update(0);
    });
    tip.addEventListener("mouseleave", () => {
      hoverTip = false;
      update(0);
    });
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && !tip.hidden) {
          suppressed = true;
          hide();
          e.stopPropagation();
        }
      },
      true,
    );
    window.addEventListener("resize", hide);
    window.addEventListener("scroll", hide, true);
  }

  const toastQueue = [];
  let toastCount = 0;
  function toast(message, kind = "info") {
    const id = uid("toast");
    toastQueue.push({
      id,
      message: String(message),
      kind: ["success", "warning", "danger", "info"].includes(kind)
        ? kind
        : "info",
      opener: document.activeElement,
    });
    pumpToasts();
    return id;
  }
  function pumpToasts() {
    let region = $(".toast-region");
    if (!region) {
      region = document.createElement("div");
      region.className = "toast-region";
      region.setAttribute("role", "region");
      region.setAttribute("aria-label", "Notifications");
      document.body.append(region);
    }
    while (toastCount < 3 && toastQueue.length) {
      const entry = toastQueue.shift();
      toastCount++;
      const el = document.createElement("div");
      el.id = entry.id;
      el.className = "toast " + entry.kind;
      el.setAttribute("role", entry.kind === "danger" ? "alert" : "status");
      el.setAttribute("aria-atomic", "true");
      const copy = document.createElement("div");
      copy.className = "toast-copy";
      copy.textContent = entry.message;
      const dismiss = document.createElement("button");
      dismiss.type = "button";
      dismiss.className = "icon-btn";
      dismiss.setAttribute("aria-label", "Dismiss notification");
      dismiss.innerHTML = closeIcon;
      el.append(copy, dismiss);
      region.append(el);
      let remaining = { success: 4000, info: 6000, warning: 8000, danger: 0 }[
          entry.kind
        ],
        started = 0,
        timer,
        closed = false,
        hover = false,
        focus = false;
      function pause() {
        if (timer) {
          clearTimeout(timer);
          timer = null;
          remaining = Math.max(0, remaining - (performance.now() - started));
        }
      }
      function resume() {
        if (!remaining || hover || focus || closed) return;
        started = performance.now();
        timer = setTimeout(() => remove(false), remaining);
      }
      function remove(restore) {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        el.remove();
        toastCount--;
        if (restore && entry.opener?.isConnected && enabled(entry.opener))
          entry.opener.focus();
        pumpToasts();
      }
      dismiss.addEventListener("click", () => remove(true));
      el.addEventListener("mouseenter", () => {
        hover = true;
        pause();
      });
      el.addEventListener("mouseleave", () => {
        hover = false;
        resume();
      });
      el.addEventListener("focusin", () => {
        focus = true;
        pause();
      });
      el.addEventListener("focusout", (e) => {
        if (!el.contains(e.relatedTarget)) {
          focus = false;
          resume();
        }
      });
      resume();
    }
  }
  function setBusy(button, loading, label = "Saving…") {
    if (loading) {
      if (busy.has(button)) return;
      busy.set(button, {
        html: button.innerHTML,
        disabled: button.getAttribute("aria-disabled"),
      });
      button.setAttribute("aria-busy", "true");
      button.setAttribute("aria-disabled", "true");
      button.replaceChildren();
      const spinner = document.createElement("span");
      spinner.className = "spinner";
      spinner.setAttribute("aria-hidden", "true");
      const text = document.createElement("span");
      text.textContent = label;
      button.append(spinner, text);
    } else if (busy.has(button)) {
      const previous = busy.get(button);
      button.innerHTML = previous.html;
      button.removeAttribute("aria-busy");
      if (previous.disabled === null) button.removeAttribute("aria-disabled");
      else button.setAttribute("aria-disabled", previous.disabled);
      busy.delete(button);
    }
  }
  function refreshRange(input) {
    const min = Number(input.min || 0),
      max = Number(input.max || 100),
      value = Number(input.value);
    input.style.setProperty(
      "--range-fill",
      Math.max(0, Math.min(100, (100 * (value - min)) / (max - min || 1))) +
        "%",
    );
    const output = input.id
      ? document.querySelector('[data-range-output="' + input.id + '"]')
      : null;
    if (output) output.textContent = input.value + (input.dataset.unit || "");
    if (input.dataset.unit)
      input.setAttribute("aria-valuetext", input.value + input.dataset.unit);
  }
  function fieldMessage(input) {
    if (
      input.disabled ||
      input.readOnly ||
      input.type === "hidden" ||
      input.type === "file"
    )
      return "";
    const required = input.required || input.dataset.uiRequired === "true";
    const value = input.value.trim();
    if (required && !value)
      return input.dataset.requiredMessage || "This field is required.";
    if (!value) return "";
    if (input.validity?.typeMismatch)
      return input.type === "email"
        ? "Enter an email address such as name@example.com."
        : "Enter a complete URL such as https://example.com.";
    if (input.validity?.badInput) return "Enter a number.";
    if (
      input.min !== "" &&
      input.min != null &&
      Number(value) < Number(input.min)
    )
      return "Enter a value of " + input.min + " or more.";
    if (
      input.max !== "" &&
      input.max != null &&
      Number(value) > Number(input.max)
    )
      return "Enter a value of " + input.max + " or less.";
    if (input.maxLength > 0 && value.length > input.maxLength)
      return "Use " + input.maxLength + " characters or fewer.";
    if (input.validity?.stepMismatch)
      return "Enter a value that matches the specified increment.";
    if (
      input.dataset.rule === "hostname" &&
      !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
        value,
      )
    )
      return "Enter a hostname such as app.example.com.";
    if (input.dataset.rule === "date") {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      const date = new Date(value + "T00:00:00Z");
      if (
        !match ||
        Number(match[1]) < 1 ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      )
        return "Enter a valid date as YYYY-MM-DD.";
    }
    if (input.pattern) {
      try {
        if (!new RegExp("^(?:" + input.pattern + ")$", "u").test(value))
          return (
            input.dataset.patternMessage ||
            "Use the format shown below the field."
          );
      } catch {
        return "The field validation rule needs configuration.";
      }
    }
    return "";
  }
  function markField(input, message) {
    const field = input.closest(".field");
    if (!field) return;
    if (!input.id) input.id = uid("field");
    const id = input.id + "-error";
    let error = document.getElementById(id);
    if (!error) {
      error = document.createElement("p");
      error.id = id;
      error.className = "error";
      error.setAttribute("role", "alert");
      field.append(error);
    }
    error.textContent = message;
    error.hidden = !message;
    const descriptions = new Set(
      (input.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(Boolean),
    );
    descriptions.add(id);
    input.setAttribute("aria-describedby", Array.from(descriptions).join(" "));
    input.setAttribute("aria-invalid", String(Boolean(message)));
    field.dataset.valid = String(!message && Boolean(input.value));
    selects.get(input)?.refresh();
  }
  function validateForm(form) {
    const inputs = $$("input,textarea,select", form).filter(
      (el) =>
        ![
          "hidden",
          "checkbox",
          "radio",
          "submit",
          "button",
          "reset",
          "file",
          "range",
        ].includes(el.type),
    );
    const errors = [];
    inputs.forEach((input) => {
      const message = fieldMessage(input);
      markField(input, message);
      if (message) errors.push({ input, message });
    });
    const summary = $("[data-error-summary]", form);
    if (summary) {
      summary.replaceChildren();
      summary.hidden = !errors.length;
      if (errors.length) {
        const heading = document.createElement("strong");
        heading.textContent =
          "Check " +
          errors.length +
          (errors.length === 1 ? " field" : " fields") +
          " before continuing.";
        summary.append(heading);
        const list = document.createElement("ul");
        errors.forEach(({ input, message }) => {
          const trigger = selects.get(input)?.trigger || input;
          const li = document.createElement("li");
          const link = document.createElement("a");
          link.href = "#" + trigger.id;
          link.textContent = message;
          link.addEventListener("click", (e) => {
            e.preventDefault();
            trigger.focus();
          });
          li.append(link);
          list.append(li);
        });
        summary.append(list);
      }
    }
    return errors;
  }
  function initForm(form) {
    if (!claim(form)) return;
    form.noValidate = true;
    form.addEventListener("submit", (e) => {
      const errors = validateForm(form);
      if (errors.length) {
        e.preventDefault();
        const summary = $("[data-error-summary]", form);
        (
          summary ||
          selects.get(errors[0].input)?.trigger ||
          errors[0].input
        ).focus();
      }
    });
    form.addEventListener("focusout", (e) => {
      if (
        e.target.matches("input,textarea") &&
        !["checkbox", "radio", "range", "file", "hidden"].includes(
          e.target.type,
        )
      ) {
        e.target.dataset.touched = "true";
        markField(e.target, fieldMessage(e.target));
      }
    });
    form.addEventListener("input", (e) => {
      if (
        e.target.dataset.touched === "true" ||
        e.target.getAttribute("aria-invalid") === "true"
      )
        markField(e.target, fieldMessage(e.target));
    });
    form.addEventListener("change", (e) => {
      if (e.target.tagName === "SELECT")
        markField(e.target, fieldMessage(e.target));
    });
    form.addEventListener("reset", () =>
      setTimeout(() => {
        const summary = $("[data-error-summary]", form);
        if (summary) {
          summary.hidden = true;
          summary.replaceChildren();
        }
        $$("input,textarea,select", form).forEach((el) => {
          el.removeAttribute("aria-invalid");
          delete el.dataset.touched;
          delete el.closest(".field")?.dataset.valid;
          const error = el.id && document.getElementById(el.id + "-error");
          if (error) {
            error.hidden = true;
            error.textContent = "";
          }
          selects.get(el)?.refresh();
        });
      }, 0),
    );
  }
  function initFileDrop(drop) {
    if (!claim(drop)) return;
    const input = document.getElementById(drop.dataset.fileInput);
    if (!input) return;
    const status = $("[data-file-status]", drop),
      error = $("[data-file-error]", drop);
    function receive(files) {
      if (drop.dataset.disabled === "true") return;
      const maxFiles = Number(drop.dataset.maxFiles || 500),
        maxBytes = Number(drop.dataset.maxBytes || 8388608);
      let message = "";
      if (files.length > maxFiles)
        message = "Choose " + maxFiles + " files or fewer.";
      else if (files.reduce((sum, f) => sum + f.size, 0) > maxBytes)
        message =
          "Choose files totaling " + maxBytes / 1048576 + " MiB or less.";
      drop.dataset.error = String(Boolean(message));
      if (error) {
        error.textContent = message;
        error.hidden = !message;
      }
      if (status)
        status.textContent = message
          ? "Selection needs attention."
          : files.length
            ? files.length +
              (files.length === 1 ? " file" : " files") +
              " selected: " +
              files
                .slice(0, 3)
                .map((f) => f.name)
                .join(", ")
            : "No files selected.";
      if (!message)
        drop.dispatchEvent(
          new CustomEvent("dv:files-selected", {
            bubbles: true,
            detail: { files },
          }),
        );
    }
    input.addEventListener("change", () => receive(Array.from(input.files)));
    drop.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (drop.dataset.disabled !== "true") drop.classList.add("dragging");
    });
    drop.addEventListener("dragleave", (e) => {
      if (!drop.contains(e.relatedTarget)) drop.classList.remove("dragging");
    });
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("dragging");
      receive(Array.from(e.dataTransfer.files));
    });
    $$("[data-browse-files]", drop).forEach((button) =>
      button.addEventListener("click", () => {
        if (drop.dataset.disabled !== "true") input.click();
      }),
    );
  }
  function init(root = document) {
    $$("select[data-ui-select]", root).forEach(enhanceSelect);
    $$("[role=tablist][data-ui-tabs]", root).forEach(initTabs);
    $$("dialog.ui-dialog", root).forEach(initDialog);
    $$("[data-menu]", root).forEach(initMenu);
    $$("[data-popover]", root).forEach(initPopover);
    $$("[data-tooltip]", root).forEach(initTooltip);
    $$("form[data-ui-validate]", root).forEach(initForm);
    $$("[data-file-input]", root).forEach(initFileDrop);
    $$("input.range", root).forEach((input) => {
      refreshRange(input);
      if (claim(input))
        input.addEventListener("input", () => refreshRange(input));
    });
    $$("[data-dialog-open]", root).forEach((button) => {
      if (claim(button))
        button.addEventListener("click", () =>
          showDialog(
            document.getElementById(button.dataset.dialogOpen),
            button,
          ),
        );
    });
    $$("[data-dialog-close]", root).forEach((button) => {
      if (claim(button))
        button.addEventListener("click", () =>
          button
            .closest("dialog")
            ?.close(button.dataset.dialogClose || "cancel"),
        );
    });
  }
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target.closest(
        "button[aria-disabled=true],a[aria-disabled=true]",
      );
      if (target) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  window.DrevantaUI = {
    init,
    enhanceSelect,
    refreshSelect: (select) => selects.get(select)?.refresh(),
    selectAPI: (select) => selects.get(select),
    showDialog,
    toast,
    setBusy,
    validateForm,
    refreshRange,
    closePopups,
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => init(), { once: true });
  else init();
})();
