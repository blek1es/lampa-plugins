/**
 * Lampa plugin: Snow in the main menu
 * Снег в главном меню
 *
 * Draws a light canvas snowfall over the side menu (.wrap__left).
 * - works on desktop (slide-out menu), TV ("menu always visible") and
 *   mobile (menu opened inside a modal window)
 * - animation is paused automatically while the menu is not visible
 * - settings: Settings -> "Снег в меню" (on/off, density)
 *
 * Plain ES5 on purpose: old Tizen / webOS browsers.
 */
(function () {
    'use strict'

    if (window.plugin_snow_menu_ready) return
    window.plugin_snow_menu_ready = true

    var COMPONENT = 'snow_menu'
    var KEY_ENABLED = 'snow_menu_enabled'
    var KEY_DENSITY = 'snow_menu_density'

    var DENSITY = { low: 0.5, medium: 1, high: 1.8 }
    var MAX_FLAKES = 140
    var POLL_MS = 250

    var canvas = null
    var ctx = null
    var host = null
    var sprite = null
    var flakes = []
    var width = 0
    var height = 0
    var dpr = 1
    var unit = 1
    var raf = 0
    var last = 0
    var frames = 0
    var poll = 0
    var running = false

    /* ───────────────────────── settings ───────────────────────── */

    function isEnabled() {
        var v = Lampa.Storage.field(KEY_ENABLED)
        return !(v === false || v === 'false')
    }

    function density() {
        var v = Lampa.Storage.field(KEY_DENSITY)
        return DENSITY[v] ? v : 'medium'
    }

    /* ───────────────────────── sprite ───────────────────────── */

    // One soft white dot, drawn once and reused for every flake (cheap on weak TVs)
    function makeSprite() {
        var c = document.createElement('canvas')
        var s = 64
        c.width = c.height = s
        var g = c.getContext('2d')
        var grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
        grad.addColorStop(0, 'rgba(255,255,255,1)')
        grad.addColorStop(0.35, 'rgba(255,255,255,0.9)')
        grad.addColorStop(0.6, 'rgba(255,255,255,0.25)')
        grad.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = grad
        g.fillRect(0, 0, s, s)
        return c
    }

    /* ───────────────────────── flakes ───────────────────────── */

    function rand(a, b) {
        return a + Math.random() * (b - a)
    }

    function createFlake(anywhere) {
        var size = rand(0.8, 3)
        return {
            x: rand(0, width),
            y: anywhere ? rand(-20, height) : rand(-30, -4),
            r: size * unit,
            vy: (14 + size * 13 + rand(0, 10)) * unit,
            sway: rand(5, 16) * unit,
            freq: rand(0.6, 1.6),
            phase: rand(0, Math.PI * 2),
            alpha: Math.min(1, 0.35 + size * 0.22)
        }
    }

    function targetCount() {
        var base = (width * height) / 9000
        var n = Math.round(base * DENSITY[density()])
        return Math.max(12, Math.min(MAX_FLAKES, n))
    }

    function fitFlakes() {
        var n = targetCount()
        while (flakes.length < n) flakes.push(createFlake(true))
        if (flakes.length > n) flakes.length = n
    }

    function step(dt) {
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i]
            f.phase += f.freq * dt
            f.y += f.vy * dt
            f.x += Math.sin(f.phase) * f.sway * dt

            if (f.y - f.r * 2 > height) {
                flakes[i] = createFlake(false)
            } else if (f.x < -10) {
                f.x = width + 10
            } else if (f.x > width + 10) {
                f.x = -10
            }
        }
    }

    function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, width, height)

        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i]
            var d = f.r * 4
            ctx.globalAlpha = f.alpha
            ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d)
        }

        ctx.globalAlpha = 1
    }

    /* ───────────────────────── canvas / host ───────────────────────── */

    function findHost() {
        // mobile: the menu lives inside a modal window
        var box = document.querySelector('.menu-modal')

        if (box) {
            var el = box
            while (el && el !== document.body) {
                if (el.classList && el.classList.contains('modal__content')) return el
                el = el.parentNode
            }
            return box
        }

        return document.querySelector('.wrap__left')
    }

    function isVisible(el) {
        if (!el || !el.getBoundingClientRect) return false
        if (el.classList.contains('wrap__left--hidden')) return false

        var r = el.getBoundingClientRect()
        if (r.width < 2 || r.height < 2) return false

        return r.right > 1 && r.left < window.innerWidth - 1 && r.bottom > 1 && r.top < window.innerHeight - 1
    }

    function createCanvas() {
        canvas = document.createElement('canvas')
        canvas.className = 'snow-menu-canvas'
        canvas.setAttribute('aria-hidden', 'true')
        canvas.style.cssText =
            'position:absolute;left:0;top:0;width:100%;height:100%;' +
            'pointer-events:none;z-index:20;border-radius:inherit;'
        ctx = canvas.getContext('2d')
        if (!sprite) sprite = makeSprite()
    }

    function attach(el) {
        if (canvas.parentNode === el) return

        if (window.getComputedStyle(el).position === 'static') el.style.position = 'relative'

        el.appendChild(canvas)
        host = el
        width = height = 0 // force resize
        flakes = []
    }

    function resize() {
        if (!host) return

        var w = host.clientWidth
        var h = host.clientHeight

        if (!w || !h) return
        if (w === width && h === height) return

        width = w
        height = h
        dpr = Math.min(window.devicePixelRatio || 1, 1.5)

        // flake size follows Lampa's em-based scaling (TV vs phone)
        var font = parseFloat(window.getComputedStyle(document.body).fontSize) || 16
        unit = Math.max(0.8, Math.min(2.5, font / 16))

        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)

        flakes = []
        fitFlakes()
    }

    /* ───────────────────────── loop ───────────────────────── */

    function frame(ts) {
        if (!running) return

        var dt = last ? Math.min((ts - last) / 1000, 0.1) : 0.016
        last = ts
        frames++

        // cheap periodic checks instead of observers
        if (frames % 20 === 0) {
            if (!isEnabled() || !isVisible(host)) return stop()
            resize()
            if (flakes.length !== targetCount()) fitFlakes()
        }

        step(dt)
        draw()
        raf = window.requestAnimationFrame(frame)
    }

    function start() {
        if (running) return

        resize()
        running = true
        last = 0
        raf = window.requestAnimationFrame(frame)
    }

    function stop() {
        running = false
        if (raf) window.cancelAnimationFrame(raf)
        raf = 0
    }

    function teardown() {
        stop()

        if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas)

        canvas = ctx = host = null
        flakes = []
    }

    /* ───────────────────────── sync ───────────────────────── */

    // Called by a light timer and right after a setting changes
    function sync() {
        if (document.hidden) return

        if (!isEnabled()) {
            if (canvas) teardown()
            return
        }

        var el = findHost()
        if (!el) return

        if (!canvas) createCanvas()
        attach(el)

        if (isVisible(el)) start()
        else stop()
    }

    /* ───────────────────────── Lampa integration ───────────────────────── */

    function addSettings() {
        Lampa.Lang.add({
            snow_menu_title: { ru: 'Снег в меню', en: 'Menu snow', uk: 'Сніг у меню' },
            snow_menu_enabled: { ru: 'Снегопад', en: 'Snowfall', uk: 'Снігопад' },
            snow_menu_enabled_descr: {
                ru: 'Падающий снег в главном меню',
                en: 'Falling snow in the main menu',
                uk: 'Сніг, що падає в головному меню'
            },
            snow_menu_density: { ru: 'Количество снега', en: 'Amount of snow', uk: 'Кількість снігу' },
            snow_menu_low: { ru: 'Лёгкий', en: 'Light', uk: 'Легкий' },
            snow_menu_medium: { ru: 'Средний', en: 'Medium', uk: 'Середній' },
            snow_menu_high: { ru: 'Метель', en: 'Blizzard', uk: 'Хуртовина' }
        })

        Lampa.SettingsApi.addComponent({
            component: COMPONENT,
            name: Lampa.Lang.translate('snow_menu_title'),
            icon:
                '<svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                '<g stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M22 6v32M8.1 14l27.8 16M8.1 30l27.8-16"/>' +
                '<path d="M17 8l5 4 5-4M17 36l5-4 5 4"/>' +
                '<path d="M6.5 18.5l6-1 1 6M37.5 25.5l-6 1-1-6"/>' +
                '<path d="M6.5 25.5l6 1 1-6M37.5 18.5l-6-1-1 6"/>' +
                '</g></svg>'
        })

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: KEY_ENABLED, type: 'trigger', default: true },
            field: {
                name: Lampa.Lang.translate('snow_menu_enabled'),
                description: Lampa.Lang.translate('snow_menu_enabled_descr')
            },
            onChange: sync
        })

        var values = {}
        values.low = Lampa.Lang.translate('snow_menu_low')
        values.medium = Lampa.Lang.translate('snow_menu_medium')
        values.high = Lampa.Lang.translate('snow_menu_high')

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: KEY_DENSITY, type: 'select', values: values, default: 'medium' },
            field: { name: Lampa.Lang.translate('snow_menu_density') },
            onChange: function () {
                if (canvas) fitFlakes()
                sync()
            }
        })
    }

    function init() {
        addSettings()
        sync()
        poll = window.setInterval(sync, POLL_MS)
    }

    if (window.appready) init()
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type == 'ready') init()
        })
    }
})()
