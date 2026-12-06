import type { BacteriaType } from './types'

export const bacteriaTypes: BacteriaType[] = [
  { id: 'colwellia', name: 'Colwellia piezophile', temperature: 'low', oxygen: true, pressure: 'high', color: '#85CED1' },
  { id: 'polaromonas', name: 'Polaromonas vacuolata', temperature: 'low', oxygen: true, pressure: 'low', color: '#E5A36F' },
  { id: 'shawanella', name: 'Shawanella benthica', temperature: 'low', oxygen: false, pressure: 'high', color: '#9B91D8' },
  { id: 'clostridium-psychro', name: 'Clostridium psychrophilum', temperature: 'low', oxygen: false, pressure: 'low', color: '#D889A8' },
  { id: 'piezobacter', name: 'Piezobacter thermophilius', temperature: 'high', oxygen: true, pressure: 'high', color: '#6E9FD0' },
  { id: 'thermus', name: 'Thermus aquaticus', temperature: 'high', oxygen: true, pressure: 'low', color: '#D6B84F' },
  { id: 'clostridium-paradoxum', name: 'Clostridium paradoxum', temperature: 'high', oxygen: false, pressure: 'high', color: '#7EAE83' },
  { id: 'thermoanaerobacter', name: 'Thermoanaerobacter tengcongensis', temperature: 'high', oxygen: false, pressure: 'low', color: '#C58D68' },
]
