interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") {
      values[part.type] = Number(part.value);
    }
  }

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

function getOffsetMs(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const truncated = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - truncated;
}

/**
 * Convierte una fecha/hora local ("YYYY-MM-DDTHH:mm") en una zona IANA
 * a UTC ISO. Lanza un error si la fecha o la zona no son válidas.
 */
export function zonedLocalToUtc(
  localDateTime: string,
  timeZone: string,
): string {
  if (!isValidTimeZone(timeZone)) {
    throw new Error("Zona horaria inválida.");
  }

  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
      localDateTime,
    );

  if (!match) {
    throw new Error("Formato de fecha y hora inválido.");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;

  if (year < 2000 || year > 2100) {
    throw new Error("El año debe estar entre 2000 y 2100.");
  }

  const targetUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(targetUtc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) {
    throw new Error("Fecha y hora inválidas.");
  }

  let guess = targetUtc;
  for (let i = 0; i < 4; i += 1) {
    const offset = getOffsetMs(new Date(guess), timeZone);
    const next = targetUtc - offset;
    if (next === guess) break;
    guess = next;
  }

  const resolved = new Date(guess);
  const parts = getZonedParts(resolved, timeZone);
  if (
    parts.year !== year ||
    parts.month !== month ||
    parts.day !== day ||
    parts.hour !== hour ||
    parts.minute !== minute ||
    parts.second !== second
  ) {
    throw new Error("La fecha no existe en la zona horaria elegida.");
  }

  return resolved.toISOString();
}
