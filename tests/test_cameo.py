"""THE CHRONICLER's cameos (phase 2 of the visual upgrade): short bubbles, cues inside the scene, at most two besides the opening one, and they reach the composition."""
from pathlib import Path

from services.motion_generator import CameoModel, MotionProject, clean_cameo, limit_cameos

SCRIPT = Path(__file__).resolve().parent.parent / "data" / "scripts" / "edison_tesla_duel.json"


def project() -> MotionProject:
    return MotionProject.model_validate_json(SCRIPT.read_text(encoding="utf-8"))


def test_bubble_is_five_words_and_cue_inside_the_scene():
    p = project()
    s = p.scenes[3]
    s.cameo = CameoModel(say="one two three four five six seven", at=99, mood="surprise")
    clean_cameo(s)
    assert s.cameo.say == "one two three four five" and s.cameo.at is None


def test_at_most_two_cameos_after_the_opening():
    p = project()
    for s in p.scenes:
        s.cameo = CameoModel(mood="point")
    limit_cameos(p)
    assert p.scenes[0].cameo is not None
    assert sum(1 for s in p.scenes[1:] if s.cameo) == 2


def test_cameo_reaches_the_props():
    props = project().to_props()
    cameos = [s["cameo"] for s in props["scenes"] if "cameo" in s]
    assert {"say": "Over a thousand!", "mood": "surprise"} in cameos
