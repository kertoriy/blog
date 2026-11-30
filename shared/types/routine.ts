export interface RoutinePlanItem {
  id: string
  time: string
  start: string
  end: string
  title: string
  desc: string
  advice?: string
  category: '生活' | '工作' | '休整' | '就餐' | '学习' | '娱乐' | '睡眠'
  icon: string
}

// Studio 确认实际时间后写入 completed，保留旧状态以读取历史记录。
export type RoutineCheckStatus = 'completed' | 'on-time' | 'early' | 'delayed' | 'pending' | 'skipped'

export interface RoutineCheckItem {
  planId: string
  actualTime: string
  status: RoutineCheckStatus
  statusText: string
  note: string
}

export interface RoutineDailyLog {
  date: string
  weekday: string
  tag: string
  summary: string
  completionRate: number
  items: RoutineCheckItem[]
}

export interface RoutineMeta {
  title: string
  subtitle: string
  targetWakeup: string
  targetBedtime: string
  targetSleepHours: number
  targetDeepWorkHours: number
  streakDays: number
}
