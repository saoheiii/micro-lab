export type TemperaturePreference = 'low' | 'high'
export type PressurePreference = 'low' | 'high'
export type Status = 'reproduce' | 'survive' | 'die'

export interface BacteriaType {
  id: string
  name: string
  temperature: TemperaturePreference
  oxygen: boolean
  pressure: PressurePreference
  color: string
}

export interface Bacterium {
  id: number
  typeId: string
  x: number
  y: number
  angle: number
  bornAt: number
  nextReproductionAt: number
}

export interface Environment {
  temperature: number
  pressure: number
  oxygen: boolean
}
