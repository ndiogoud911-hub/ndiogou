import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Clock3 } from 'lucide-react';

const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dayLabel = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const monthLabel = (date) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(date);
const typeClass = (type = '') => /permission/i.test(type) ? 'calendar-event-permission' : /congé|maternité|paternité|annuel/i.test(type) ? 'calendar-event-leave' : 'calendar-event-other';

export default function CalendarBoard({ events, filterable = false }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => iso(new Date()));
  const [typeFilter, setTypeFilter] = useState('Tous les types');
  const visibleEvents = useMemo(() => events.filter((event) => typeFilter === 'Tous les types' || event.title === typeFilter), [events, typeFilter]);
  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const key = iso(date);
      return { date, key, inMonth: date.getMonth() === month.getMonth(), events: visibleEvents.filter((event) => event.start <= key && event.end >= key) };
    });
  }, [month, visibleEvents]);
  const selectedEvents = visibleEvents.filter((event) => event.start <= selectedDate && event.end >= selectedDate);
  const monthEvents = visibleEvents.filter((event) => event.start <= iso(new Date(month.getFullYear(), month.getMonth() + 1, 0)) && event.end >= iso(month));
  const eventTypes = [...new Set(events.map((event) => event.title))];

  const moveMonth = (amount) => {
    const next = new Date(month.getFullYear(), month.getMonth() + amount, 1);
    setMonth(next);
    setSelectedDate(iso(next));
  };
  const goToToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(iso(now));
  };

  return (
    <section className="calendar-board">
      <div className="calendar-toolbar">
        <div className="calendar-month-nav">
          <button type="button" className="calendar-icon-button" aria-label="Mois précédent" onClick={() => moveMonth(-1)}><ArrowLeft size={16} /></button>
          <h2>{monthLabel(month)}</h2>
          <button type="button" className="calendar-icon-button" aria-label="Mois suivant" onClick={() => moveMonth(1)}><ArrowRight size={16} /></button>
        </div>
        <div className="calendar-toolbar-right">{filterable && <select aria-label="Filtrer le calendrier par type" className="calendar-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option>Tous les types</option>{eventTypes.map((type) => <option key={type}>{type}</option>)}</select>}<span>{monthEvents.length} absence{monthEvents.length === 1 ? '' : 's'} ce mois</span><button type="button" className="calendar-today-button" onClick={goToToday}>Aujourd’hui</button></div>
      </div>
      <div className="calendar-layout">
        <div className="calendar-grid-wrap">
          <div className="calendar-weekdays">{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day) => <div key={day}>{day}</div>)}</div>
          <div className="calendar-grid">
            {cells.map((cell) => <button key={cell.key} type="button" className={`calendar-day${cell.inMonth ? '' : ' outside-month'}${cell.key === selectedDate ? ' selected-day' : ''}`} onClick={() => setSelectedDate(cell.key)} aria-label={`${dayLabel(cell.key)} : ${cell.events.length} absence(s)`} aria-pressed={cell.key === selectedDate}>
              <span className="calendar-day-number">{cell.date.getDate()}</span>
              <span className="calendar-day-events">{cell.events.slice(0, 2).map((event) => <span key={event.id} title={`${event.person} · ${event.title}`} className={`calendar-event ${typeClass(event.title)}`}><i />{event.person} · {event.title}</span>)}{cell.events.length > 2 && <span className="calendar-more">+{cell.events.length - 2} autres</span>}</span>
            </button>)}
          </div>
        </div>
        <aside className="calendar-detail">
          <div className="calendar-detail-heading"><div className="calendar-detail-icon"><CalendarDays size={18} /></div><div><span>JOUR SÉLECTIONNÉ</span><h3>{dayLabel(selectedDate)}</h3></div></div>
          {selectedEvents.length ? <div className="calendar-detail-list">{selectedEvents.map((event) => <article className="calendar-detail-event" key={event.id}><span className={`calendar-detail-dot ${typeClass(event.title)}`} /><div><strong>{event.person}</strong><span>{event.title}</span><small><Clock3 size={12} />{event.start === event.end ? 'Toute la journée' : `${event.start} → ${event.end}`}</small></div></article>)}</div> : <div className="calendar-empty"><CalendarDays size={22} /><p>Aucune absence prévue ce jour.</p></div>}
          <div className="calendar-legend"><span><i className="legend-leave" />Congés</span><span><i className="legend-permission" />Permissions</span><span><i className="legend-other" />Absences</span></div>
        </aside>
      </div>
    </section>
  );
}