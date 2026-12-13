/**
 * Drivers.js - Extended wrapper library for Driver.js
 * Features:
 *  - popover.outofrange (boolean): Control whether clicking the dark overlay closes the tour
 *  - popover.style ("usually" | "black" | "white"): Built-in popover themes
 *  - .arrange(d => { ... }): Dynamic hook with d.step.{start, now, end}, d.steptext, d.isPopover
 */
(function (global) {
  "use strict";

  const DRIVER_JS_CDN = "https://cdn.jsdelivr.net/npm/driver.js@1.3.1/dist/driver.js.iife.js";
  const DRIVER_CSS_CDN = "https://cdn.jsdelivr.net/npm/driver.js@1.3.1/dist/driver.css";
  const VALID_STYLES = ["usually", "black", "white"];

  // Capture native driver.js factory if already loaded before Drivers.js
  let nativeDriverFactory =
    global.driver && global.driver.js && typeof global.driver.js.driver === "function"
      ? global.driver.js.driver
      : null;

  let loadPromise = null;
  let currentActiveContext = null;
  let globalPopoverVisible = false;

  // Provide global `isPopover` getter safely if not already defined
  if (!Object.prototype.hasOwnProperty.call(global, "isPopover")) {
    try {
      Object.defineProperty(global, "isPopover", {
        configurable: true,
        enumerable: false,
        get: function () {
          return globalPopoverVisible;
        }
      });
    } catch (_e) {
      // Ignore if environment forbids defining global properties
    }
  }

  function injectThemeStyles() {
    if (typeof document === "undefined") return;
    if (document.getElementById("drivers-js-theme-styles")) return;

    const styleEl = document.createElement("style");
    styleEl.id = "drivers-js-theme-styles";
    styleEl.textContent = `
      /* ===== Drivers.js Theme: usually (Standard) ===== */
      .driver-popover.drivers-theme-usually {
        background-color: #ffffff;
        color: #2d2d2d;
        border-radius: 8px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
      }

      /* ===== Drivers.js Theme: black (Cool Dark) ===== */
      .driver-popover.drivers-theme-black {
        background: linear-gradient(145deg, #161b26 0%, #0d1117 100%);
        color: #f3f4f6;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 12px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(56, 189, 248, 0.12);
      }
      .driver-popover.drivers-theme-black .driver-popover-title {
        color: #ffffff;
        font-weight: 700;
        letter-spacing: 0.01em;
      }
      .driver-popover.drivers-theme-black .driver-popover-description {
        color: #cbd5e1;
      }
      .driver-popover.drivers-theme-black .driver-popover-progress-text {
        color: #94a3b8;
        font-weight: 600;
      }
      .driver-popover.drivers-theme-black .driver-popover-close-btn {
        color: #94a3b8;
      }
      .driver-popover.drivers-theme-black .driver-popover-close-btn:hover {
        color: #ffffff;
      }
      .driver-popover.drivers-theme-black .driver-popover-footer button {
        border-radius: 6px;
        text-shadow: none;
        font-weight: 600;
        transition: transform 0.12s ease, opacity 0.12s ease, background-color 0.15s ease;
      }
      .driver-popover.drivers-theme-black .driver-popover-prev-btn {
        background-color: #1e293b;
        color: #e2e8f0;
        border: 1px solid rgba(255, 255, 255, 0.15);
      }
      .driver-popover.drivers-theme-black .driver-popover-prev-btn:hover {
        background-color: #334155;
      }
      .driver-popover.drivers-theme-black .driver-popover-next-btn {
        background: linear-gradient(135deg, #38bdf8 0%, #6366f1 100%);
        color: #ffffff;
        border: none;
      }
      .driver-popover.drivers-theme-black .driver-popover-next-btn:hover {
        opacity: 0.92;
      }
      .driver-popover.drivers-theme-black .driver-popover-arrow-side-left.driver-popover-arrow {
        border-left-color: #111620;
      }
      .driver-popover.drivers-theme-black .driver-popover-arrow-side-right.driver-popover-arrow {
        border-right-color: #111620;
      }
      .driver-popover.drivers-theme-black .driver-popover-arrow-side-top.driver-popover-arrow {
        border-top-color: #111620;
      }
      .driver-popover.drivers-theme-black .driver-popover-arrow-side-bottom.driver-popover-arrow {
        border-bottom-color: #111620;
      }

      /* ===== Drivers.js Theme: white (Clean Minimal) ===== */
      .driver-popover.drivers-theme-white {
        background-color: #ffffff;
        color: #1f2937;
        border: 1px solid #e5e7eb;
        border-radius: 14px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.10), 0 2px 6px rgba(15, 23, 42, 0.04);
      }
      .driver-popover.drivers-theme-white .driver-popover-title {
        color: #111827;
        font-weight: 700;
      }
      .driver-popover.drivers-theme-white .driver-popover-description {
        color: #4b5563;
      }
      .driver-popover.drivers-theme-white .driver-popover-progress-text {
        color: #6b7280;
        font-weight: 500;
      }
      .driver-popover.drivers-theme-white .driver-popover-close-btn {
        color: #9ca3af;
      }
      .driver-popover.drivers-theme-white .driver-popover-close-btn:hover {
        color: #111827;
      }
      .driver-popover.drivers-theme-white .driver-popover-footer button {
        border-radius: 8px;
        text-shadow: none;
        font-weight: 600;
        transition: background-color 0.15s ease;
      }
      .driver-popover.drivers-theme-white .driver-popover-prev-btn {
        background-color: #f9fafb;
        color: #374151;
        border: 1px solid #d1d5db;
      }
      .driver-popover.drivers-theme-white .driver-popover-prev-btn:hover {
        background-color: #f3f4f6;
      }
      .driver-popover.drivers-theme-white .driver-popover-next-btn {
        background-color: #111827;
        color: #ffffff;
        border: 1px solid #111827;
      }
      .driver-popover.drivers-theme-white .driver-popover-next-btn:hover {
        background-color: #374151;
      }
      .driver-popover.drivers-theme-white .driver-popover-arrow-side-left.driver-popover-arrow {
        border-left-color: #ffffff;
      }
      .driver-popover.drivers-theme-white .driver-popover-arrow-side-right.driver-popover-arrow {
        border-right-color: #ffffff;
      }
      .driver-popover.drivers-theme-white .driver-popover-arrow-side-top.driver-popover-arrow {
        border-top-color: #ffffff;
      }
      .driver-popover.drivers-theme-white .driver-popover-arrow-side-bottom.driver-popover-arrow {
        border-bottom-color: #ffffff;
      }
    `;
    document.head.appendChild(styleEl);
  }

  function installOverlayGuard() {
    if (typeof document === "undefined") return;
    if (global.__driversJsOverlayGuardInstalled) return;
    global.__driversJsOverlayGuardInstalled = true;

    const blockIfOutOfRangeDisabled = function (event) {
      if (!currentActiveContext) return;
      if (currentActiveContext.currentOutOfRange !== false) return;

      const target = event.target;
      if (!target || typeof target.closest !== "function") return;

      const isOverlayClick =
        target.classList.contains("driver-overlay") ||
        Boolean(target.closest(".driver-overlay"));

      if (isOverlayClick) {
        event.stopImmediatePropagation();
        event.stopPropagation();
        event.preventDefault();
      }
    };

    document.addEventListener("pointerdown", blockIfOutOfRangeDisabled, true);
    document.addEventListener("mousedown", blockIfOutOfRangeDisabled, true);
    document.addEventListener("touchstart", blockIfOutOfRangeDisabled, true);
    document.addEventListener("click", blockIfOutOfRangeDisabled, true);
  }

  function ensureNativeDriver() {
    if (nativeDriverFactory) {
      return Promise.resolve(nativeDriverFactory);
    }
    if (global.driver && global.driver.js && typeof global.driver.js.driver === "function") {
      nativeDriverFactory = global.driver.js.driver;
      return Promise.resolve(nativeDriverFactory);
    }
    if (loadPromise) {
      return loadPromise;
    }

    loadPromise = new Promise(function (resolve, reject) {
      if (typeof document === "undefined") {
        reject(new Error("Drivers.js requires a browser document environment."));
        return;
      }

      if (!document.querySelector('link[href*="driver.css"]')) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = DRIVER_CSS_CDN;
        document.head.appendChild(link);
      }

      const script = document.createElement("script");
      script.src = DRIVER_JS_CDN;
      script.async = true;
      script.onload = function () {
        if (global.driver && global.driver.js && typeof global.driver.js.driver === "function") {
          nativeDriverFactory = global.driver.js.driver;
          // Re-expose wrapped driver after CDN script sets global.driver
          exposePublicApi();
          resolve(nativeDriverFactory);
        } else {
          reject(new Error("Failed to initialize Driver.js from CDN."));
        }
      };
      script.onerror = function () {
        reject(new Error("Failed to load Driver.js script from CDN."));
      };
      document.head.appendChild(script);
    });

    return loadPromise;
  }

  function resolveStyle(stepObj, rootConfig) {
    const stepStyle = stepObj && stepObj.popover ? stepObj.popover.style : undefined;
    const rootPopoverStyle = rootConfig && rootConfig.popover ? rootConfig.popover.style : undefined;
    const rootStyle = rootConfig ? rootConfig.style : undefined;
    const candidate = stepStyle || rootPopoverStyle || rootStyle || "usually";
    return VALID_STYLES.indexOf(candidate) !== -1 ? candidate : "usually";
  }

  function resolveOutOfRange(stepObj, rootConfig) {
    if (stepObj && stepObj.popover && typeof stepObj.popover.outofrange === "boolean") {
      return stepObj.popover.outofrange;
    }
    if (rootConfig && rootConfig.popover && typeof rootConfig.popover.outofrange === "boolean") {
      return rootConfig.popover.outofrange;
    }
    if (rootConfig && typeof rootConfig.outofrange === "boolean") {
      return rootConfig.outofrange;
    }
    return true;
  }

  function createDriversInstance(userConfig) {
    injectThemeStyles();
    installOverlayGuard();

    const rawConfig = userConfig ? Object.assign({}, userConfig) : {};
    const arrangeCallbacks = [];
    let nativeInstance = null;
    let lastPopoverDOM = null;
    let lastRenderOpts = null;
    let customStepTextOverride = null;

    const context = {
      currentOutOfRange: resolveOutOfRange(null, rawConfig)
    };

    function getStepMetrics(opts) {
      const steps = Array.isArray(rawConfig.steps) ? rawConfig.steps : [];
      const total = steps.length > 0 ? steps.length : 1;
      let activeIndex = 0;

      if (nativeInstance && typeof nativeInstance.getActiveIndex === "function") {
        const idx = nativeInstance.getActiveIndex();
        if (typeof idx === "number" && idx >= 0) {
          activeIndex = idx;
        }
      } else if (opts && opts.state && typeof opts.state.activeIndex === "number") {
        activeIndex = opts.state.activeIndex;
      }

      return {
        start: 1,
        now: Math.min(activeIndex + 1, total),
        end: total
      };
    }

    function applyStepTextToDOM(popoverDOM, text) {
      if (!popoverDOM) return;
      let progressEl = popoverDOM.progress;
      if (!progressEl && popoverDOM.wrapper) {
        progressEl = popoverDOM.wrapper.querySelector(".driver-popover-progress-text");
      }
      if (!progressEl && popoverDOM.footer) {
        progressEl = document.createElement("span");
        progressEl.className = "driver-popover-progress-text";
        popoverDOM.footer.insertBefore(progressEl, popoverDOM.footer.firstChild);
      }
      if (progressEl) {
        progressEl.style.display = "";
        progressEl.textContent = String(text);
      }
    }

    function runArrangeCallbacks(isVisible, popoverDOM, opts) {
      globalPopoverVisible = isVisible;
      const metrics = getStepMetrics(opts);
      const currentProgressText =
        popoverDOM && popoverDOM.progress ? popoverDOM.progress.textContent : `${metrics.now} / ${metrics.end}`;

      let localStepText = customStepTextOverride !== null ? customStepTextOverride : currentProgressText;

      const d = {
        step: metrics,
        isPopover: isVisible,
        driver: wrapper,
        get steptext() {
          return localStepText;
        },
        set steptext(val) {
          localStepText = String(val);
          customStepTextOverride = localStepText;
          if (isVisible && popoverDOM) {
            applyStepTextToDOM(popoverDOM, localStepText);
          }
        }
      };

      for (let i = 0; i < arrangeCallbacks.length; i++) {
        arrangeCallbacks[i](d);
      }
    }

    function buildSanitizedConfig() {
      const sanitized = Object.assign({}, rawConfig);
      delete sanitized.outofrange;
      delete sanitized.style;

      if (sanitized.popover && typeof sanitized.popover === "object") {
        const cleanRootPopover = Object.assign({}, sanitized.popover);
        delete cleanRootPopover.outofrange;
        delete cleanRootPopover.style;
        sanitized.popover = cleanRootPopover;
      }

      if (Array.isArray(rawConfig.steps)) {
        sanitized.steps = rawConfig.steps.map(function (step) {
          const cleanStep = Object.assign({}, step);
          if (step && step.popover && typeof step.popover === "object") {
            const cleanPopover = Object.assign({}, step.popover);
            delete cleanPopover.outofrange;
            delete cleanPopover.style;
            cleanStep.popover = cleanPopover;
          }
          return cleanStep;
        });
      }

      const userOnPopoverRender = rawConfig.onPopoverRender;
      sanitized.onPopoverRender = function (popover, opts) {
        lastPopoverDOM = popover;
        lastRenderOpts = opts;
        currentActiveContext = context;

        const currentStep = opts && opts.step ? opts.step : null;
        context.currentOutOfRange = resolveOutOfRange(currentStep, rawConfig);

        const activeStyle = resolveStyle(currentStep, rawConfig);
        if (popover && popover.wrapper) {
          VALID_STYLES.forEach(function (s) {
            popover.wrapper.classList.remove("drivers-theme-" + s);
          });
          popover.wrapper.classList.add("drivers-theme-" + activeStyle);
        }

        customStepTextOverride = null;
        runArrangeCallbacks(true, popover, opts);

        if (typeof userOnPopoverRender === "function") {
          userOnPopoverRender(popover, opts);
        }
      };

      const userOnDestroyed = rawConfig.onDestroyed;
      sanitized.onDestroyed = function (element, step, opts) {
        lastPopoverDOM = null;
        lastRenderOpts = null;
        if (currentActiveContext === context) {
          currentActiveContext = null;
        }
        runArrangeCallbacks(false, null, opts);

        if (typeof userOnDestroyed === "function") {
          userOnDestroyed(element, step, opts);
        }
      };

      return sanitized;
    }

    function getOrCreateNative(factory) {
      if (!nativeInstance) {
        nativeInstance = factory(buildSanitizedConfig());
      }
      return nativeInstance;
    }

    const wrapper = {
      arrange: function (callback) {
        if (typeof callback === "function") {
          arrangeCallbacks.push(callback);
          if (globalPopoverVisible && lastPopoverDOM) {
            runArrangeCallbacks(true, lastPopoverDOM, lastRenderOpts);
          }
        }
        return wrapper;
      },

      set steptext(val) {
        customStepTextOverride = String(val);
        if (globalPopoverVisible && lastPopoverDOM) {
          applyStepTextToDOM(lastPopoverDOM, customStepTextOverride);
        }
      },

      get steptext() {
        if (customStepTextOverride !== null) return customStepTextOverride;
        if (lastPopoverDOM && lastPopoverDOM.progress) {
          return lastPopoverDOM.progress.textContent;
        }
        return "";
      },

      drive: function (stepIndex) {
        ensureNativeDriver().then(function (factory) {
          getOrCreateNative(factory).drive(stepIndex);
        });
        return wrapper;
      },

      highlight: function (step) {
        ensureNativeDriver().then(function (factory) {
          const cleanStep = Object.assign({}, step);
          if (step && step.popover && typeof step.popover === "object") {
            const p = Object.assign({}, step.popover);
            delete p.outofrange;
            delete p.style;
            cleanStep.popover = p;
          }
          context.currentOutOfRange = resolveOutOfRange(step, rawConfig);
          getOrCreateNative(factory).highlight(cleanStep);
        });
        return wrapper;
      },

      destroy: function () {
        if (nativeInstance) nativeInstance.destroy();
        return wrapper;
      },

      moveNext: function () {
        if (nativeInstance) nativeInstance.moveNext();
        return wrapper;
      },

      movePrevious: function () {
        if (nativeInstance) nativeInstance.movePrevious();
        return wrapper;
      },

      moveTo: function (index) {
        if (nativeInstance) nativeInstance.moveTo(index);
        return wrapper;
      },

      hasNextStep: function () {
        return nativeInstance ? nativeInstance.hasNextStep() : false;
      },

      hasPreviousStep: function () {
        return nativeInstance ? nativeInstance.hasPreviousStep() : false;
      },

      isActive: function () {
        return nativeInstance ? nativeInstance.isActive() : false;
      },

      getActiveIndex: function () {
        return nativeInstance ? nativeInstance.getActiveIndex() : undefined;
      },

      getActiveStep: function () {
        return nativeInstance ? nativeInstance.getActiveStep() : undefined;
      },

      getActiveElement: function () {
        return nativeInstance ? nativeInstance.getActiveElement() : undefined;
      },

      refresh: function () {
        if (nativeInstance) nativeInstance.refresh();
        return wrapper;
      }
    };

    return wrapper;
  }

  function exposePublicApi() {
    const driversFn = function (config) {
      return createDriversInstance(config);
    };
    driversFn.js = { driver: driversFn };
    driversFn.version = "1.0.0";

    global.Drivers = driversFn;
    global.driver = driversFn;
  }

  exposePublicApi();
  // Preload native driver.js immediately if not already loaded
  if (typeof document !== "undefined" && !nativeDriverFactory) {
    ensureNativeDriver().catch(function () {
      // Handled gracefully when drive/highlight is invoked
    });
  }
})(typeof window !== "undefined" ? window : globalThis);
