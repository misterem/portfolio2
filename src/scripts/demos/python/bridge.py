"""Lets the page drive the original Random Walker code without its desktop window.

Walker.py draws on a Tk canvas. Here a small stand-in records the lines instead,
and the page draws them.
"""

import json
import sys

sys.path.insert(0, ".")
import Walker


class Canvas:
    def __init__(self):
        self.lines = []
        self.shapes = {}

    def create_line(self, points, fill=None):
        (x0, y0), (x1, y1) = points[0], points[1]
        self.lines += [x0, y0, x1, y1]

    def coords(self, shape):
        return self.shapes[shape]


class App:
    def __init__(self):
        self.canvas = Canvas()
        self.walls = []
        self.portals = {}


app = App()
walkers = []


def reset():
    global app
    app = App()
    walkers.clear()


def create(name, kind, color, chances):
    walkers.append(
        Walker.Walker(name, kind, color, True, app, json.loads(chances))
    )
    return len(walkers) - 1


def steps(index, count):
    app.canvas.lines = []
    for _ in range(count):
        walkers[index].step()
    return json.dumps(app.canvas.lines)


def wall(x0, y0, x1, y1):
    shape = len(app.canvas.shapes) + 1
    app.canvas.shapes[shape] = [x0, y0, x1, y1]
    app.walls.append(shape)


def stats(index):
    s = walkers[index].stats
    return json.dumps(
        [
            [s.distance_from_center],
            [s.distance_from_x, s.distance_from_y],
            [s.radius_steps],
            [s.times_crossed_x, s.times_crossed_y],
        ]
    )
