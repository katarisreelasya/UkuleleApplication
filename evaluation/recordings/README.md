# Your labelled recordings

Put about 10 short recordings of your own playing here. For each one, add a text file with the
same name ending in `.lab`: start second, end second and chord on every line.

`blue-verse.wav` goes with `blue-verse.lab`:

```
0.00 2.40 C
2.40 4.80 Am
4.80 7.20 F
7.20 9.60 N
```

Use sharps (`A#`, not `Bb`), `m` for minor, `7` for a seventh and `N` for silence.

Then run `uv run python scripts/evaluate_chords.py --save` from the project folder. Git ignores
the audio and keeps the labels.
