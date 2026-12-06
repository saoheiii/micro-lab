import type { BacteriaType, Environment, Status } from './types'

export function classifyTemperature(value: number): 'low' | 'middle' | 'high' {
  if (value < 10) return 'low'
  if (value > 50) return 'high'
  return 'middle'
}

export function classifyPressure(value: number): 'low' | 'middle' | 'high' {
  if (value < 0.1) return 'low'
  if (value >= 20) return 'high'
  return 'middle'
}

export function evaluateBacteria(type: BacteriaType, environment: Environment): { status: Status; violations: number } {
  const temperatureMatches = classifyTemperature(environment.temperature) === type.temperature
  const pressureMatches = classifyPressure(environment.pressure) === type.pressure
  const oxygenMatches = environment.oxygen === type.oxygen
  const violations = [temperatureMatches, pressureMatches, oxygenMatches].filter((match) => !match).length

  if (violations === 0) return { status: 'reproduce', violations }
  if (violations === 1) return { status: 'survive', violations }
  return { status: 'die', violations }
}
