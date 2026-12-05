import { useState } from 'react';
import { addMonths } from '../../../core/calendarGrid';
import { MonthCalendar } from '../../components/MonthCalendar';
import { Screen } from '../../components/Screen';

export function Calendar() {
  const today = new Date();
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });

  return (
    <Screen title="Calendar">
      <MonthCalendar
        year={view.year}
        month={view.month}
        today={today}
        onPrev={() => setView(addMonths(view.year, view.month, -1))}
        onNext={() => setView(addMonths(view.year, view.month, 1))}
        onToday={() => setView({ year: today.getFullYear(), month: today.getMonth() })}
      />
    </Screen>
  );
}
