
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  Activity,
  FlaskConical,
  Info,
  Pause,
  Play,
  RotateCcw,
  Wind,
  Gauge,
  Thermometer,
  Dna,
  Trash2,
  Zap,
} from 'lucide-react'

import { bacteriaTypes } from './bacteria'
import { evaluateBacteria } from './engine'
import type { Bacterium, Environment, Status } from './types'

const MAX_BACTERIA = 600
const REPRODUCTION_INTERVAL = 8500

const INITIAL_ENVIRONMENT: Environment = {
  temperature: 5,
  pressure: 25,
  oxygen: true,
}

type LogEntry = {
  id: number
  text: string
  tone: 'good' | 'bad' | 'neutral'
  time: string
}

// Характеристики бактерий для отображения в интерфейсе.
function getCharacteristics(type: (typeof bacteriaTypes)[number]) {
  return {
    temperature:
      type.temperature === 'low' ? 'Психрофил' : 'Термофил',

    pressure:
      type.pressure === 'low'
        ? 'Пьезотолерантный'
        : 'Пьезофил',

    oxygen:
      type.oxygen ? 'Аэроб' : 'Анаэроб',
  }
}

function App() {
  const [environment, setEnvironment] = useState<Environment>(
    INITIAL_ENVIRONMENT,
  )

  const [selectedTypeId, setSelectedTypeId] = useState('colwellia')
  const [isRunning, setIsRunning] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [population, setPopulation] = useState<Bacterium[]>([])
  const [log, setLog] = useState<LogEntry[]>([])

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fieldRef = useRef<HTMLDivElement>(null)
  const populationRef = useRef<Bacterium[]>([])
  const environmentRef = useRef(environment)
  const runningRef = useRef(isRunning)
  const speedRef = useRef(speed)
  const nextIdRef = useRef(1)
  const logIdRef = useRef(1)

  const selectedType =
    bacteriaTypes.find((item) => item.id === selectedTypeId) ??
    bacteriaTypes[0]

  // Синхронизация состояния для симуляции.
  useEffect(() => {
    environmentRef.current = environment
  }, [environment])

  useEffect(() => {
    runningRef.current = isRunning
  }, [isRunning])

  useEffect(() => {
    speedRef.current = speed
  }, [speed])

  useEffect(() => {
    populationRef.current = population
  }, [population])

  // Добавление записи в журнал событий.
  const addLog = useCallback(
    (text: string, tone: LogEntry['tone']) => {
      const entry: LogEntry = {
        id: logIdRef.current++,
        text,
        tone,
        time: new Date().toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      }

      setLog((current) => [entry, ...current].slice(0, 7))
    },
    [],
  )

  // Добавление бактерии в песочницу.
  const spawn = useCallback(
    (typeId: string, x: number, y: number) => {
      if (populationRef.current.length >= MAX_BACTERIA) {
        addLog('Достигнут лимит популяции — 600 особей', 'neutral')
        return
      }

      const now = performance.now()

      const bacterium: Bacterium = {
        id: nextIdRef.current++,
        typeId,
        x,
        y,
        angle: Math.random() * Math.PI * 2,
        bornAt: now,
        nextReproductionAt: now + REPRODUCTION_INTERVAL,
      }

      const next = [...populationRef.current, bacterium]

      populationRef.current = next
      setPopulation(next)

      const type = bacteriaTypes.find((item) => item.id === typeId)

      addLog(`Добавлена особь: ${type?.name ?? 'бактерия'}`, 'neutral')
    },
    [addLog],
  )

  // Обработка нажатия на Canvas.
  const handleCanvasClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()

    spawn(
      selectedTypeId,
      event.clientX - rect.left,
      event.clientY - rect.top,
    )
  }

  // Очистка песочницы.
  const clearPopulation = () => {
    populationRef.current = []
    setPopulation([])
    addLog('Песочница очищена', 'neutral')
  }

  // Сброс эксперимента.
  const resetExperiment = () => {
    setEnvironment(INITIAL_ENVIRONMENT)
    setSelectedTypeId('colwellia')
    setSpeed(1)
    clearPopulation()
    setIsRunning(true)
    setLog([])
  }

  // Симуляция размножения и гибели бактерий.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!runningRef.current) return

      const now = performance.now()
      const env = environmentRef.current
      const current = populationRef.current

      if (current.length === 0) return

      const survivors: Bacterium[] = []
      const newborns: Bacterium[] = []

      const deaths = new Map<string, number>()
      const births = new Map<string, number>()

      const step = speedRef.current

      for (const bacterium of current) {
        const type = bacteriaTypes.find(
          (item) => item.id === bacterium.typeId,
        )

        if (!type) continue

        // Проверяем соответствие бактерии текущим условиям среды.
        const result = evaluateBacteria(type, env)

        if (result.status === 'die') {
          deaths.set(
            type.name,
            (deaths.get(type.name) ?? 0) + 1,
          )
          continue
        }

        if (
          result.status === 'reproduce' &&
          now >= bacterium.nextReproductionAt &&
          survivors.length + newborns.length < MAX_BACTERIA
        ) {
          const angle = Math.random() * Math.PI * 2
          const distance = 14 + Math.random() * 18

          const bounds = fieldRef.current?.getBoundingClientRect()

          const maxX = Math.max(8, (bounds?.width ?? 1000) - 8)
          const maxY = Math.max(8, (bounds?.height ?? 435) - 8)

          newborns.push({
            id: nextIdRef.current++,
            typeId: bacterium.typeId,
            x: Math.min(
              maxX,
              Math.max(8, bacterium.x + Math.cos(angle) * distance),
            ),
            y: Math.min(
              maxY,
              Math.max(8, bacterium.y + Math.sin(angle) * distance),
            ),
            angle: Math.random() * Math.PI * 2,
            bornAt: now,
            nextReproductionAt: now + REPRODUCTION_INTERVAL / step,
          })

          survivors.push({
            ...bacterium,
            nextReproductionAt: now + REPRODUCTION_INTERVAL / step,
          })

          births.set(
            type.name,
            (births.get(type.name) ?? 0) + 1,
          )
        } else {
          survivors.push(bacterium)
        }
      }

      const next = [...survivors, ...newborns]

      populationRef.current = next
      setPopulation(next)

      deaths.forEach((count, name) => {
        addLog(`${name}: погибло особей — ${count}`, 'bad')
      })

      births.forEach((count, name) => {
        addLog(`${name}: появилось новых особей — ${count}`, 'good')
      })
    }, 500)

    return () => window.clearInterval(timer)
  }, [addLog])

  // Canvas отвечает за визуализацию бактерий.
  useEffect(() => {
    const canvas = canvasRef.current
    const field = fieldRef.current

    if (!canvas || !field) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let frame = 0
    let raf = 0
    let width = 0
    let height = 0

    const resize = () => {
      const rect = field.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1

      width = rect.width
      height = rect.height

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)

      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const observer = new ResizeObserver(resize)
    observer.observe(field)

    const draw = () => {
      frame += 1

      ctx.clearRect(0, 0, width, height)

      // Точечная сетка рабочего поля.
      ctx.fillStyle = '#e7eeeb'

      for (let x = 18; x < width; x += 24) {
        for (let y = 18; y < height; y += 24) {
          ctx.beginPath()
          ctx.arc(x, y, 1, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Отрисовка бактерий.
      for (const bacterium of populationRef.current) {
        const type = bacteriaTypes.find(
          (item) => item.id === bacterium.typeId,
        )

        if (!type) continue

        const drift = isRunning
          ? Math.sin(frame * 0.018 + bacterium.id) * 0.35
          : 0

        const angle = bacterium.angle + drift

        ctx.save()
        ctx.translate(bacterium.x, bacterium.y)
        ctx.rotate(angle)

        ctx.shadowColor = `${type.color}55`
        ctx.shadowBlur = 7
        ctx.fillStyle = type.color

        ctx.beginPath()
        ctx.roundRect(-8, -3.2, 16, 6.4, 3.2)
        ctx.fill()

        ctx.shadowBlur = 0
        ctx.fillStyle = 'rgba(255,255,255,.48)'

        ctx.beginPath()
        ctx.ellipse(-2, -1.1, 2.2, 0.8, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }

      raf = window.requestAnimationFrame(draw)
    }

    draw()

    return () => {
      window.cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [isRunning])

  // Подсчёт количества бактерий каждого вида.
  const counts = useMemo(() => {
    const result: Record<string, number> = {}

    for (const type of bacteriaTypes) {
      result[type.id] = 0
    }

    for (const item of population) {
      result[item.typeId] = (result[item.typeId] ?? 0) + 1
    }

    return result
  }, [population])

  // Определение состояния окружающей среды.
  const environmentSummary = useMemo(() => {
    const temp =
      environment.temperature < 10
        ? 'Низкая'
        : environment.temperature > 50
          ? 'Высокая'
          : 'Средняя'

    const pressure =
      environment.pressure < 0.1
        ? 'Низкое'
        : environment.pressure >= 20
          ? 'Высокое'
          : 'Среднее'

    return { temp, pressure }
  }, [environment])

  // Статус выбранной бактерии.
  const selectedStatus = evaluateBacteria(
    selectedType,
    environment,
  ).status

  const statusText: Record<Status, string> = {
    reproduce: 'Условия благоприятны — возможно размножение',
    survive: 'Одно условие не подходит — бактерии сохраняются',
    die: 'Два или более условия не подходят — гибель',
  }

  const selectedCharacteristics = getCharacteristics(selectedType)

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Micro Lab — главная">
          <span className="brand-mark">
            <FlaskConical size={19} />
          </span>

          <span>
            micro<span className="brand-light">lab</span>
          </span>
        </a>

        <div className="topbar-right">
          <span className="live-dot" />
          Интерактивная лаборатория
          <span className="topbar-divider" />
          <span className="topbar-version">Модель 1.0</span>
        </div>
      </header>

      <section className="intro" id="top">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            ВИРТУАЛЬНЫЙ ЭКСПЕРИМЕНТ
          </div>

          <h1>
            Как среда влияет на <em>бактерии?</em>
          </h1>

          <p>
            Меняйте условия окружающей среды и наблюдайте,
            как меняется жизнь микроскопических организмов.
          </p>
        </div>

        <div className="intro-note">
          <Info size={16} />
          <span>
            Выберите вид бактерии и нажмите на поле эксперимента,
            чтобы добавить особь.
          </span>
        </div>
      </section>

      <div className="workspace">
        <aside className="control-panel">

          {/* БЛОК УПРАВЛЕНИЯ СРЕДОЙ */}

          <div className="panel-heading">
            <div>
              <span className="section-kicker">01 / ПАРАМЕТРЫ</span>
              <h2>Среда обитания</h2>
            </div>

            <span className="heading-icon">
              <Activity size={18} />
            </span>
          </div>

          {/* Температура */}

          <div className="control-block">
            <div className="control-title">
              <span className="control-icon temp">
                <Thermometer size={17} />
              </span>

              <label htmlFor="temperature">Температура</label>

              <span className="control-value">
                {environment.temperature} <small>°C</small>
              </span>
            </div>

            <input
              id="temperature"
              className="range temperature-range"
              type="range"
              min="-20"
              max="100"
              step="1"
              value={environment.temperature}
              onChange={(e) =>
                setEnvironment((v) => ({
                  ...v,
                  temperature: Number(e.target.value),
                }))
              }
            />

            <div className="range-labels">
              <span>−20 °C</span>
              <span>100 °C</span>
            </div>

            <div className="range-state">
              <span
                className={`state-dot ${
                  environmentSummary.temp === 'Средняя' ? 'muted' : ''
                }`}
              />
              {environmentSummary.temp} температура
            </div>
          </div>

          {/* Давление */}

          <div className="control-block">
            <div className="control-title">
              <span className="control-icon pressure">
                <Gauge size={17} />
              </span>

              <label htmlFor="pressure">Давление</label>

              <span className="control-value">
                {environment.pressure.toLocaleString('ru-RU', {
                  maximumFractionDigits: 2,
                })}{' '}
                <small>МПа</small>
              </span>
            </div>

            <input
              id="pressure"
              className="range pressure-range"
              type="range"
              min="0"
              max="30"
              step="0.1"
              value={environment.pressure}
              onChange={(e) =>
                setEnvironment((v) => ({
                  ...v,
                  pressure: Number(e.target.value),
                }))
              }
            />

            <div className="range-labels">
              <span>0 МПа</span>
              <span>30 МПа</span>
            </div>

            <div className="range-state">
              <span
                className={`state-dot ${
                  environmentSummary.pressure === 'Среднее' ? 'muted' : ''
                }`}
              />
              {environmentSummary.pressure} давление
            </div>
          </div>

          {/* Кислород */}

          <div className="control-block oxygen-block">
            <div className="control-title">
              <span className="control-icon oxygen">
                <Wind size={17} />
              </span>

              <div className="oxygen-copy">
                <label>Кислород</label>
                <small>Наличие O₂ в среде</small>
              </div>

              <button
                className={`toggle ${environment.oxygen ? 'on' : ''}`}
                role="switch"
                aria-checked={environment.oxygen}
                onClick={() =>
                  setEnvironment((v) => ({
                    ...v,
                    oxygen: !v.oxygen,
                  }))
                }
              >
                <span />
              </button>
            </div>

            <div className="oxygen-status">
              <span
                className={`state-dot ${
                  environment.oxygen ? '' : 'muted'
                }`}
              />

              {environment.oxygen
                ? 'Кислород присутствует'
                : 'Кислород отсутствует'}
            </div>
          </div>

          <div className="panel-divider" />

          {/* СПИСОК ВИДОВ БАКТЕРИЙ */}

          <div className="panel-heading species-heading">
            <div>
              <span className="section-kicker">02 / ВЫБОР ОБЪЕКТА</span>
              <h2>Виды бактерий</h2>
            </div>

            <span className="species-count">08 видов</span>
          </div>

          <p className="panel-description">
            Выберите вид, затем нажмите на область симуляции,
            чтобы добавить особь.
          </p>

          <div className="species-list">
            {bacteriaTypes.map((type) => {
              const active = selectedTypeId === type.id
              const characteristics = getCharacteristics(type)

              return (
                <button
                  key={type.id}
                  className={`species-item ${active ? 'selected' : ''}`}
                  onClick={() => setSelectedTypeId(type.id)}
                >
                  <span
                    className="species-swatch"
                    style={{ backgroundColor: type.color }}
                  />

                  <span className="species-info">
                    <strong>{type.name}</strong>

                    <small>
                      {characteristics.temperature}
                      {' · '}
                      {characteristics.pressure}
                      {' · '}
                      {characteristics.oxygen}
                    </small>
                  </span>

                  {active && (
                    <span className="selected-check">✓</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Подробные характеристики выбранного вида */}

          <div className="panel-divider" />

          <div className="selected-details">
            <div className="selected-details-name">
              <span
                className="species-swatch"
                style={{ backgroundColor: selectedType.color }}
              />

              <strong>{selectedType.name}</strong>
            </div>

            <div className="characteristic-row">
              <span>Температурная группа</span>
              <strong>{selectedCharacteristics.temperature}</strong>
            </div>

            <div className="characteristic-row">
              <span>Отношение к давлению</span>
              <strong>{selectedCharacteristics.pressure}</strong>
            </div>

            <div className="characteristic-row">
              <span>Отношение к кислороду</span>
              <strong>{selectedCharacteristics.oxygen}</strong>
            </div>
          </div>

          {/* Результат проверки условий */}

          <div className={`selected-hint ${selectedStatus}`}>
            <span className="hint-indicator" />
            <span>{statusText[selectedStatus]}</span>
          </div>
        </aside>

        {/* ПЕСОЧНИЦА */}

        <section className="simulation-column">
          <div className="simulation-card">
            <div className="simulation-header">
              <div>
                <span className="section-kicker">03 / НАБЛЮДЕНИЕ</span>
                <h2>Песочница</h2>
              </div>

              <div className="simulation-actions">
                <span className={`run-state ${isRunning ? 'active' : ''}`}>
                  <span />
                  {isRunning ? 'Идёт эксперимент' : 'Пауза'}
                </span>

                <button
                  className="icon-button"
                  title="Очистить поле"
                  onClick={clearPopulation}
                >
                  <Trash2 size={16} />
                </button>

                <button
                  className="icon-button"
                  title="Сбросить эксперимент"
                  onClick={resetExperiment}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>

            <div className="field-meta">
              <span>
                <span className="field-dot" />
                Рабочая область
              </span>

              <span>
                Нажмите, чтобы разместить:{' '}
                <strong style={{ color: selectedType.color }}>
                  {selectedType.name}
                </strong>
              </span>
            </div>

            <div className="canvas-wrap" ref={fieldRef}>
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                aria-label="Поле симуляции бактерий. Нажмите, чтобы добавить выбранную бактерию."
              />

              {population.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">
                    <Dna size={25} />
                  </div>

                  <strong>Здесь пока пусто</strong>

                  <span>
                    Выберите бактерию слева и нажмите
                    <br />
                    в любое место этого поля
                  </span>
                </div>
              )}

              {population.length > 0 && (
                <div className="canvas-counter">
                  <span className="live-dot" />
                  {population.length} / {MAX_BACTERIA}
                </div>
              )}
            </div>

            <div className="simulation-footer">
              <div className="population-total">
                <span className="total-icon">
                  <Dna size={16} />
                </span>

                <span>
                  <strong>{population.length}</strong>
                  <small>особей в среде</small>
                </span>
              </div>

              <div className="footer-controls">
                <div className="speed-control">
                  <Zap size={14} />
                  <span>Скорость</span>

                  <select
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    aria-label="Скорость симуляции"
                  >
                    <option value={0.5}>×0,5</option>
                    <option value={1}>×1</option>
                    <option value={2}>×2</option>
                    <option value={4}>×4</option>
                  </select>
                </div>

                <button
                  className={`play-button ${isRunning ? 'paused' : ''}`}
                  onClick={() => setIsRunning((v) => !v)}
                >
                  {isRunning ? (
                    <>
                      <Pause size={15} />
                      Пауза
                    </>
                  ) : (
                    <>
                      <Play size={15} />
                      Продолжить
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* НИЖНИЕ ИНФОРМАЦИОННЫЕ БЛОКИ */}

          <div className="bottom-grid">
            <section className="info-card population-card">
              <div className="card-title-row">
                <div>
                  <span className="section-kicker">ПОПУЛЯЦИЯ</span>
                  <h3>Состав среды</h3>
                </div>

                <span className="mini-icon">
                  <Dna size={16} />
                </span>
              </div>

              <div className="population-list">
                {bacteriaTypes.map((type) => (
                  <div className="population-row" key={type.id}>
                    <span
                      className="species-swatch small"
                      style={{ backgroundColor: type.color }}
                    />

                    <span className="population-name">
                      {type.name}
                    </span>

                    <strong>{counts[type.id] ?? 0}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="info-card log-card">
              <div className="card-title-row">
                <div>
                  <span className="section-kicker">ХРОНИКА</span>
                  <h3>События эксперимента</h3>
                </div>

                <span className="mini-icon">
                  <Activity size={16} />
                </span>
              </div>

              {log.length === 0 ? (
                <div className="log-empty">
                  Пока нет событий.
                  <br />
                  Добавьте первую бактерию.
                </div>
              ) : (
                <div className="event-list">
                  {log.map((entry) => (
                    <div className="event-row" key={entry.id}>
                      <span className={`event-mark ${entry.tone}`} />
                      <span className="event-text">{entry.text}</span>
                      <time>{entry.time}</time>
                    </div>
                  ))}
                </div>
              )}

              <div className="model-note">
                <Info size={13} />
                <span>
                  Модель учебная: поведение бактерий определяется
                  заданными условиями окружающей среды.
                </span>
              </div>
            </section>
          </div>
        </section>
      </div>

      <footer className="footer">
        <span>
          MICRO LAB <span>·</span> ВИРТУАЛЬНАЯ МИКРОБИОЛОГИЧЕСКАЯ
          ЛАБОРАТОРИЯ
        </span>

        <span>Экспериментируйте · Наблюдайте · Изучайте</span>
      </footer>
    </main>
  )
}

export default App
