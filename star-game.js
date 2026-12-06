const dayLength = 86_400_000;
const roundEndHour = 20;

export function shiftDay(day, offset) {
  return new Date(Date.parse(day) + offset * dayLength).toISOString().slice(0, 10);
}

export function validZone(value) {
  if (typeof value !== 'string' || value.length > 100) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function roundEndsOn(now, timeZone) {
  const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  const day = values.year + '-' + values.month + '-' + values.day;
  const weekday = new Date(day).getUTCDay();
  const untilSunday = (7 - weekday) % 7;
  return shiftDay(day, !untilSunday && Number(values.hour) >= roundEndHour ? 7 : untilSunday);
}

export function standings(people, stars, round) {
  const counts = Object.fromEntries(people.map(person => [person.id, 0]));
  for (const star of stars) {
    if (star.round === round && Object.hasOwn(counts, star.person)) counts[star.person]++;
  }
  return counts;
}

export function starGame(people, stars, now, timeZone) {
  const round = roundEndsOn(now, timeZone);
  const previous = shiftDay(round, -7);
  const previousCounts = standings(people, stars, previous);
  const winningScore = Math.max(0, ...Object.values(previousCounts));
  return {
    round,
    roundEndTime: String(roundEndHour).padStart(2, '0') + ':00',
    timeZone,
    counts: standings(people, stars, round),
    previous: {
      round: previous,
      score: winningScore,
      winners: people.filter(person => winningScore && previousCounts[person.id] === winningScore).map(person => person.id)
    },
    activity: stars.slice(0, 50)
  };
}
