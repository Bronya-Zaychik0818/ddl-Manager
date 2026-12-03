// C 模块的静态配置：宠物与徽章。配色、名称均按团队最终确认版本。
import type { PetDef, BadgeDef } from './types'

export const PETS: PetDef[] = [
  { key: 'cat', name: '橘猫', color: '#C86A2E' },
  { key: 'dog', name: '金毛', color: '#E0A83C' },
  { key: 'seal', name: '海豹', color: '#5C6165' },
]

// need 为解锁所需经验；按序点亮，经验达标即解锁。
export const BADGES: BadgeDef[] = [
  { key: 'novice', name: '专注新星', cond: '每完成 1 轮专注', need: 0, color: '#E07A3F' },
  { key: 'learn', name: '学习学徒', cond: '累计专注 30 分钟', need: 30, color: '#C9A227' },
  { key: 'achieve', name: '专注达人', cond: '经验达到 60', need: 60, color: '#6E9E7C' },
  { key: 'star', name: '闪耀之星', cond: '经验达到 100', need: 100, color: '#4E86B8' },
  { key: 'featured', name: '学习先锋', cond: '经验达到 150', need: 150, color: '#C2703E' },
  { key: 'owner', name: '专注大师', cond: '经验达到 220', need: 220, color: '#C25B6B' },
]

// 每完成一轮专注固定获得的经验。
export const XP_PER_SESSION = 20
