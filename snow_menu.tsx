import { useMemo, useState } from "react";
import LampaPreview from "./LampaPreview";
import pluginSource from "./plugin/snow_menu.js?raw";

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(id);
    setTimeout(() => setCopied((c) => (c === id ? null : c)), 1800);
  };
  return { copied, copy };
}

export default function App() {
  const { copied, copy } = useCopy();
  const [showCode, setShowCode] = useState(false);

  const pluginUrl = useMemo(() => new URL("snow_menu.js", window.location.href).href, []);
  const loader = `Lampa.Utils.putScriptAsync(["${pluginUrl}"], function () {})`;

  const download = () => {
    const blob = new Blob([pluginSource], { type: "text/javascript" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "snow_menu.js";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const lines = pluginSource.split("\n").length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b1220] via-[#101a2e] to-[#0b1220] text-white">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
        {/* hero */}
        <header className="mb-10 max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1 text-sm text-sky-200">
            ❄️ плагин для Lampa · v1.0
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Снег в главном меню</h1>
          <p className="mt-4 text-lg text-white/70">
            Лёгкий canvas-снегопад поверх бокового меню Lampa. Без зависимостей, один файл на ES5, работает на ТВ,
            компьютере и телефоне. Когда меню закрыто, анимация сама ставится на паузу и не нагружает слабые
            приставки.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#install" className="rounded-full bg-sky-400 px-5 py-2.5 font-semibold text-slate-900 transition hover:bg-sky-300">
              Установить
            </a>
            <button onClick={download} className="rounded-full bg-white/10 px-5 py-2.5 font-semibold transition hover:bg-white/20">
              Скачать snow_menu.js
            </button>
          </div>
        </header>

        {/* live demo */}
        <section className="mb-14">
          <h2 className="mb-1 text-2xl font-bold">Живая демонстрация</h2>
          <p className="mb-5 text-white/60">
            Здесь настоящий файл плагина работает на имитации Lampa с теми же классами и API. Откройте меню и
            поиграйте с настройками.
          </p>
          <LampaPreview />
        </section>

        {/* install */}
        <section id="install" className="mb-14 scroll-mt-6">
          <h2 className="mb-5 text-2xl font-bold">Установка</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="mb-3 text-lg font-semibold">Способ 1. Через настройки</h3>
              <ol className="list-decimal space-y-2 pl-5 text-white/75">
                <li>Выложите <code className="rounded bg-white/10 px-1.5 py-0.5 text-sky-200">snow_menu.js</code> на любой хостинг или локальный сервер.</li>
                <li>В Lampa откройте <b>Настройки → Расширения</b>.</li>
                <li>Выберите «Добавить плагин» и вставьте ссылку на файл.</li>
                <li>Перезапустите Lampa. В настройках появится раздел <b>«Снег в меню»</b>.</li>
              </ol>
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-black/30 p-2 pl-3 text-sm">
                <code className="min-w-0 flex-1 truncate text-sky-200">{pluginUrl}</code>
                <button
                  onClick={() => copy("url", pluginUrl)}
                  className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 font-medium transition hover:bg-white/20"
                >
                  {copied === "url" ? "Скопировано ✓" : "Копировать"}
                </button>
              </div>
              <p className="mt-2 text-xs text-white/40">Подставьте адрес, по которому вы разместили файл.</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="mb-3 text-lg font-semibold">Способ 2. Для отладки</h3>
              <p className="mb-3 text-white/75">
                Выполните в консоли браузера, когда Lampa уже запущена (например, на Lampa в браузере или в DevTools
                ТВ):
              </p>
              <pre className="overflow-x-auto rounded-xl bg-black/40 p-3 text-xs leading-relaxed text-emerald-200">{loader}</pre>
              <button
                onClick={() => copy("loader", loader)}
                className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium transition hover:bg-white/20"
              >
                {copied === "loader" ? "Скопировано ✓" : "Копировать команду"}
              </button>
              <p className="mt-4 text-sm text-white/55">
                Чтобы вшить плагин в сборку, положите файл в <code className="text-sky-200">plugins/snow_menu/</code> в{" "}
                <code className="text-sky-200">lampa-source</code>.
              </p>
            </div>
          </div>
        </section>

        {/* how it works */}
        <section className="mb-14">
          <h2 className="mb-5 text-2xl font-bold">Как это работает</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["🎯", "Находит меню", "Ищет .wrap__left. На телефоне, где меню открывается в окне, переносит снег в .menu-modal."],
              ["⏸️", "Экономит ресурсы", "Раз в 250 мс проверяет, видно ли меню. Если нет, останавливает requestAnimationFrame."],
              ["🧊", "Лёгкая графика", "Одна заранее нарисованная снежинка, до 140 штук, плотность до 1.5x DPR."],
              ["⚙️", "Настройки", "Раздел в Lampa через SettingsApi: вкл/выкл и количество снега. Значения хранит Storage."],
            ].map(([icon, title, text]) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="mb-2 text-2xl">{icon}</div>
                <div className="mb-1 font-semibold">{title}</div>
                <p className="text-sm leading-relaxed text-white/60">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* source */}
        <section className="mb-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">
              Исходный код <span className="text-base font-normal text-white/40">· snow_menu.js, {lines} строк</span>
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => copy("src", pluginSource)}
                className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium transition hover:bg-white/20"
              >
                {copied === "src" ? "Скопировано ✓" : "Копировать код"}
              </button>
              <button onClick={download} className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium transition hover:bg-white/20">
                Скачать
              </button>
              <button
                onClick={() => setShowCode((s) => !s)}
                className="rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-sky-300"
              >
                {showCode ? "Скрыть" : "Показать"}
              </button>
            </div>
          </div>
          {showCode && (
            <pre className="max-h-[560px] overflow-auto rounded-2xl border border-white/10 bg-black/40 p-5 text-xs leading-relaxed text-slate-200">
              {pluginSource}
            </pre>
          )}
        </section>

        <footer className="mt-12 text-center text-sm text-white/30">
          Сделано по документации <code>lampa-source/docs</code> · ❄️
        </footer>
      </div>
    </div>
  );
}
