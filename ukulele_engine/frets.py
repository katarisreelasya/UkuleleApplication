"""Find the easiest string and fret for every note of a tune (dynamic programming)."""

from .shapes import OPEN_STRINGS

MAX_FRET = 12
LOWEST = min(OPEN_STRINGS)
HIGHEST = max(OPEN_STRINGS) + MAX_FRET

Position = tuple[int, int]  # (string 0-3 in G-C-E-A order, fret)
Shape = tuple[int, ...]  # frets held on G C E A


def positions(midi: int) -> list[Position]:
    return [(s, midi - o) for s, o in enumerate(OPEN_STRINGS) if 0 <= midi - o <= MAX_FRET]


def _in_shape(place: Position, shape: Shape | None) -> bool:
    return shape is not None and shape[place[0]] == place[1]


def _move_cost(a: Position, b: Position, shape: Shape | None) -> float:
    if _in_shape(a, shape) and _in_shape(b, shape):
        return 0.1 * abs(a[0] - b[0])  # the fretting hand stays put
    slide = abs(a[1] - b[1]) if a[1] and b[1] else 0  # open strings are free
    return slide + 0.5 * abs(a[0] - b[0])


def line_path(notes: list[tuple[int, int | None]]) -> list[Position]:
    """Positions for a tune of (note, slid to) pairs, played along the strings.

    A slide has to stay on one string, and a tune is easier to follow and sing out when its
    neighbours do too. So changing string costs more here than in `best_path`.
    """
    def cost(string: int, fret: int, end: int) -> float:
        return 0.18 * fret + 0.05 * abs(end - fret)

    layers = [
        [(s, f, f + (to - midi if to is not None else 0)) for s, f in positions(midi)
         if to is None or 0 <= f + to - midi <= MAX_FRET]
        for midi, to in notes
    ]
    if not notes:
        return []
    if not all(layers):
        raise ValueError("note out of range: transpose first")
    best = {p: (cost(*p), [p[:2]]) for p in layers[0]}
    for layer in layers[1:]:
        best = {
            p: min(
                ((total + 0.5 * abs(p[1] - q[2]) + 2 * abs(p[0] - q[0]) + cost(*p), path + [p[:2]])
                 for q, (total, path) in best.items()),
                key=lambda option: option[0],
            )
            for p in layer
        }
    return min(best.values(), key=lambda option: option[0])[1]


def best_path(notes: list[int], held: list[Shape | None] | None = None) -> list[Position]:
    """Cheapest position for each MIDI note. Every note must be on the instrument.

    `held` gives the chord shape under each note, if any. Its own frets are free to use.
    """
    held = held or [None] * len(notes)

    def reach(place: Position, shape: Shape | None) -> float:
        return 0 if _in_shape(place, shape) else 0.3 * place[1]

    if not notes:
        return []
    layers = [positions(n) for n in notes]
    if not all(layers):
        raise ValueError("note out of range: transpose first")
    best = {p: (reach(p, held[0]), [p]) for p in layers[0]}
    for layer, shape in zip(layers[1:], held[1:]):
        best = {
            p: min(
                ((cost + _move_cost(q, p, shape) + reach(p, shape), path + [p])
                 for q, (cost, path) in best.items()),
                key=lambda option: option[0],
            )
            for p in layer
        }
    return min(best.values(), key=lambda option: option[0])[1]
