"""Chord names, the notes in them, and how to finger them on a high-G ukulele.

Chord names are a sharp-spelled root plus "", "m" or "7" (C, F#m, A#7). "N" means
no chord. Frets and fingers are always in G-C-E-A order.
"""

from dataclasses import dataclass

NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
QUALITIES = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10)}
CHORD_NAMES = [note + quality for quality in QUALITIES for note in NOTES]
NO_CHORD = "N"
OPEN_STRINGS = (67, 60, 64, 69)  # MIDI numbers for G C E A

_FLAT_SPELLING = {"D#": "Eb", "G#": "Ab", "A#": "Bb"}


@dataclass(frozen=True)
class Shape:
    frets: tuple[int, int, int, int]
    fingers: tuple[int, int, int, int]  # 0 open, 1 index ... 4 little
    tip: str

    @property
    def is_barre(self) -> bool:
        used = [f for f in self.fingers if f]
        return len(used) != len(set(used))


def _shape(frets: str, fingers: str, tip: str) -> Shape:
    return Shape(tuple(map(int, frets)), tuple(map(int, fingers)), tip)


_BARRE = "Lay your index finger flat and roll it slightly onto its bony side."

SHAPES: dict[str, Shape] = {
    # The 12 beginner chords
    "C": _shape("0003", "0003", "Use your ring finger, so your index is free for the next chord."),
    "Am": _shape("2000", "2000", "One finger only. Keep it there and add your index for F."),
    "F": _shape("2010", "2010", "Arch your index finger so the open A string still rings."),
    "G": _shape("0232", "0132", "Make a small triangle, and set all three fingers down together."),
    "G7": _shape("0212", "0213", "The triangle of G turned round: index sits nearest the nut."),
    "Dm": _shape("2210", "2310", "Hold F, then add your ring finger on the C string."),
    "A": _shape("2100", "2100", "Keep your wrist low so the open E and A strings ring."),
    "D": _shape("2220", "1230", "Squeeze three fingers in a row and lean them towards the nut side."),
    "Em": _shape("0432", "0321", "Walk down the frets like stairs: ring, middle, index."),
    "C7": _shape("0001", "0001", "One index fingertip, close behind the first fret."),
    "A7": _shape("0100", "0100", "One index fingertip on the C string. Let the rest ring open."),
    "E7": _shape("1202", "1203", "Leave the E string open and arch over it."),
    # Every other chord the detector can name
    "C#": _shape("1114", "1114", _BARRE),
    "D#": _shape("0331", "0231", "Place your index first, then stack the other two at fret 3."),
    "E": _shape("4442", "3331", "Flatten your ring finger across three strings at fret 4."),
    "F#": _shape("3121", "3121", _BARRE),
    "G#": _shape("5343", "3121", "The F# shape moved up two frets."),
    "A#": _shape("3211", "3211", "Barre the E and A strings only, then add the other two fingers."),
    "B": _shape("4322", "3211", "The Bb shape moved up one fret."),
    "Cm": _shape("0333", "0111", "Barre three strings at fret 3 and leave G open."),
    "C#m": _shape("1104", "1204", "Reach for fret 4 with your little finger."),
    "D#m": _shape("3321", "3421", "Set your index at fret 1 first, then build back from it."),
    "Fm": _shape("1013", "1024", "Place your little finger last."),
    "F#m": _shape("2120", "2130", "Hold A, then add your ring finger on the E string."),
    "Gm": _shape("0231", "0231", "Start from the index finger at fret 1 on the A string."),
    "G#m": _shape("4342", "3241", "Set your index at fret 2 first. It anchors the shape."),
    "A#m": _shape("3111", "3111", _BARRE),
    "Bm": _shape("4222", "3111", "The Bbm shape moved up one fret."),
    "C#7": _shape("1112", "1112", _BARRE),
    "D7": _shape("2223", "1112", _BARRE),
    "D#7": _shape("3334", "1112", "The D7 shape moved up one fret."),
    "F7": _shape("2313", "2314", "Set your index at fret 1 first."),
    "F#7": _shape("3424", "2314", "The F7 shape moved up one fret."),
    "G#7": _shape("1323", "1324", "Hold your index at fret 1 and spread the rest."),
    "A#7": _shape("1211", "1211", _BARRE),
    "B7": _shape("2322", "1211", "The Bb7 shape moved up one fret."),
}

BEGINNER_CHORDS = ["C", "Am", "F", "G", "G7", "Dm", "A", "D", "Em", "C7", "A7", "E7"]


def split_chord(name: str) -> tuple[str, str]:
    """Return (root, quality), raising ValueError for a name we do not know."""
    if name not in CHORD_NAMES:
        raise ValueError(f"unknown chord: {name}")
    root = name[:2] if name[1:2] == "#" else name[:1]
    return root, name[len(root):]


def chord_pitch_classes(name: str) -> set[int]:
    root, quality = split_chord(name)
    return {(NOTES.index(root) + step) % 12 for step in QUALITIES[quality]}


def sounding_pitch_classes(shape: Shape) -> set[int]:
    return {(open_note + fret) % 12 for open_note, fret in zip(OPEN_STRINGS, shape.frets)}


def display_name(name: str) -> str:
    """Spell the root the way ukulele songbooks do (Bb, not A#)."""
    if name == NO_CHORD:
        return "No chord"
    root, quality = split_chord(name)
    return _FLAT_SPELLING.get(root, root) + quality


def transpose(name: str, semitones: int) -> str:
    if name == NO_CHORD:
        return name
    root, quality = split_chord(name)
    return NOTES[(NOTES.index(root) + semitones) % 12] + quality


def difficulty(name: str) -> float:
    """Rough effort to hold a chord: fingers used, plus barres and high frets."""
    if name == NO_CHORD:
        return 0.0
    shape = SHAPES[name]
    fingers = len({f for f in shape.fingers if f})
    return fingers + (2.0 if shape.is_barre else 0.0) + (1.0 if max(shape.frets) > 3 else 0.0)
