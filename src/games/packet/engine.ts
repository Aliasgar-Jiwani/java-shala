/** Packet Trip: choose TCP or UDP for a bad network, and put the socket calls in order. */
export type Protocol = 'TCP' | 'UDP';
/** need "all": every packet must arrive, in order. need "fresh": it must be quick, and a few lost packets are fine. */
export type Mission = { text: string; need: 'all' | 'fresh'; packets: number; lost: number[]; swapped?: boolean; limit: number; why: string };
export type Level =
  | { kind: 'choose'; title: string; intro: string; trip: number; missions: Mission[] }
  | { kind: 'order'; title: string; intro: string; cards: { id: string; text: string; after: string[] }[]; extra?: { id: string; text: string; why: string }[] };
export type Trip = { arrived: number[]; time: number; ok: boolean; events: string[] };

/** TCP: 1.5 trips to connect, and a lost packet is sent again after a pause. UDP: send and forget. */
export function deliver(m: Mission, protocol: Protocol, trip: number): Trip {
  const all = Array.from({ length: m.packets }, (_, i) => i + 1);
  if (protocol === 'TCP') {
    const time = Math.round(trip * 1.5 * 2 + trip + (m.packets - 1) * trip * 0.2 + m.lost.length * trip * 4);
    return { arrived: all, time, ok: m.need === 'all' || time <= m.limit, events: ['Connected first', ...m.lost.map((n) => `Packet ${n} was lost and sent again`), 'All packets arrived in order'] };
  }
  const arrived = all.filter((n) => !m.lost.includes(n));
  if (m.swapped && arrived.length > 1) arrived.push(arrived.splice(arrived.length - 2, 1)[0]!);
  const time = Math.round(trip + (m.packets - 1) * trip * 0.2);
  const whole = arrived.length === m.packets && arrived.every((n, i) => n === i + 1);
  return { arrived, time, ok: m.need === 'all' ? whole : time <= m.limit && arrived.length >= m.packets * 0.6, events: ['No connection', ...m.lost.map((n) => `Packet ${n} was lost, and nobody noticed`), ...(m.swapped ? ['Two packets changed places'] : [])] };
}
export const right = (m: Mission, trip: number): Protocol => (deliver(m, 'UDP', trip).ok ? 'UDP' : 'TCP');

type Order = Extract<Level, { kind: 'order' }>;
/** May this card come next? Returns the ids that are still missing. */
export function missing(level: Order, placed: string[], id: string): string[] {
  return level.cards.find((c) => c.id === id)?.after.filter((a) => !placed.includes(a)) ?? [];
}
export const complete = (level: Order, placed: string[]) => placed.length === level.cards.length && placed.every((id, i) => missing(level, placed.slice(0, i), id).length === 0);
