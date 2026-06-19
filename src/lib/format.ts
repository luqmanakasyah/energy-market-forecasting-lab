export const formatNumber = (value: number, digits = 0) => new Intl.NumberFormat('en-SG', { maximumFractionDigits: digits }).format(value)
export const formatDate = (value: string) => new Intl.DateTimeFormat('en-SG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Singapore' }).format(new Date(`${value}T00:00:00+08:00`))
export const formatTimestamp = (value: string) => new Intl.DateTimeFormat('en-SG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Singapore', timeZoneName: 'short' }).format(new Date(value))
