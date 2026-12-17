import { fest, venue, schedule } from '../config/festData'

const day = (d) => d.toISOString().slice(0, 10).replace(/-/g, '')
const text = (s) => s.replace(/([,;\\])/g, '\\$1')

/** Saves an .ics file with the fest as an all-day event. Nothing leaves the device. */
export function addToCalendar() {
  const first = new Date(`${fest.startsAt.slice(0, 10)}T00:00:00Z`)
  const after = new Date(first.getTime() + schedule.length * 864e5) // the end date is not included
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//INVENTUM//Fest dates//EN',
    'BEGIN:VEVENT',
    'UID:inventum-fest-dates',
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${day(first)}`,
    `DTEND;VALUE=DATE:${day(after)}`,
    `SUMMARY:${text(`${fest.name}, ${fest.department} fest, ${fest.institution}`)}`,
    `LOCATION:${text(`${venue.full}, ${venue.address}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: 'inventum.ics' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
