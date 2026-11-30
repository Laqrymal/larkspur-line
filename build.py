"""Rebuild index.html after editing its chapter fragments. No dependencies."""
from pathlib import Path

root = Path(__file__).resolve().parent
def read(name):
    return (root / name).read_text(encoding="utf-8")

shell = read("shell.html")
journey = read("journey.html")
marker = '<section id="timetable"'
assert journey.count(marker) == 1
journey = journey.replace(marker, read("post-office.html") + "\n" + marker)
assert shell.count("<!-- JOURNEY -->") == shell.count("<!-- NIGHT -->") == 1
shell = shell.replace("<!-- JOURNEY -->", journey + "\n" + read("dead-letter.html"))
(root / "index.html").write_text(shell.replace("<!-- NIGHT -->", read("night.html")), encoding="utf-8")
