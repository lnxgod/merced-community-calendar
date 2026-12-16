"""Regression checks for the static Christmas show tutorial and practice kit."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase
from zipfile import ZipFile
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1] / "public"
GUIDE = ROOT / "toydrive" / "how-it-was-made"
WORKSHOP = "https://gamechangersai.org/assets/education/workshops/xlights.html"


class LessonPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.assets = []
        self.lessons = []
        self.topics = []
        self.labels = []

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if "id" in props:
            self.ids.add(props["id"])
        if tag == "article":
            self.topics.append(props["id"])
        if tag == "a" and "watch" in props.get("class", "").split():
            self.lessons.append(props["href"])
        for key in ("src", "href"):
            url = props.get(key, "")
            if url.startswith("./"):
                self.assets.append(GUIDE / url)
            elif url.startswith("/assets/"):
                self.assets.append(ROOT / url[1:])

    def handle_data(self, data):
        if data.startswith("Lesson "):
            self.labels.append(data.strip())


class LightLessons(TestCase):
    def test_workshop_links_after_show_and_before_lessons(self):
        show = (GUIDE.parent / "index.html").read_text(encoding="utf-8")
        self.assertEqual(show.count('id="making-title"'), 1)
        after_watch = show.split('id="watch"', 1)[1].split("</section>", 1)[1]
        feature = after_watch.split("</section>", 1)[0]
        self.assertIn('id="making-title"', feature)
        self.assertIn(f'class="button primary" href="{WORKSHOP}">Start the free workshop</a>', feature)
        self.assertIn('href="/toydrive/how-it-was-made/"', feature)

        guide = (GUIDE / "index.html").read_text(encoding="utf-8")
        intro = guide.split('id="lessons"', 1)[1].split("<article", 1)[0]
        self.assertIn(f'href="{WORKSHOP}"', intro)

    def test_lesson_order_and_legacy_links(self):
        page = LessonPage()
        html = (GUIDE / "index.html").read_text(encoding="utf-8")
        page.feed(html)
        self.assertTrue({"main", "process-title", "time-title"} <= page.ids)
        videos = ("-6IjRCp_ebg", "cIIX0_gARwI", "OgL6j0ArX_4")
        self.assertEqual(page.topics, ["computer-use", "map", "song"])
        self.assertEqual(page.labels, ["Lesson 1 · Optional", "Lesson 2", "Lesson 3"])
        self.assertEqual(page.lessons, ["https://youtu.be/" + video for video in videos])
        for label, (minutes, seconds) in zip(page.labels, ((2, 20), (4, 3), (5, 1))):
            self.assertIn(f'{label} <time datetime="PT{minutes}M{seconds}S">{minutes}:{seconds:02}</time>', html)
        self.assertIn("https://www.youtube.com/watch_videos?video_ids=" + ",".join(videos) + '"', html)
        self.assertNotIn("PLGCd0qFfpRUs", html)
        self.assertIn('href="#map">Skip to lesson 2</a>', html)
        self.assertIn('href="#song">Start with lesson 3</a>', html)
        self.assertIn("https://youtu.be/NGKmWb0b-AM", html)
        self.assertIn("103.5 FM", html)
        self.assertIn(GUIDE / "xlights-practice.zip", page.assets)
        for path in page.assets:
            self.assertTrue(path.is_file(), path)

    def test_pattern_approval_and_separate_song_template(self):
        guide = (GUIDE / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("glowdeck", guide.casefold())
        mapping = guide.split('id="map"', 1)[1].split("</article>", 1)[0]
        self.assertIn("Output to Lights off until I approve", mapping)
        self.assertIn("only one player", guide)
        self.assertIn("send the test patterns through xLights", guide)
        song = guide.split('id="time-title"', 1)[1].split("</section>", 1)[0]
        self.assertIn("You Make It Feel Like Christmas", song)
        self.assertIn("no music", song)
        self.assertIn("your own matching recording", song)
        self.assertIn('href="https://gamechangersai.org/assets/education/workshops/song-24-template.zip"', song)
        self.assertNotIn("xlights-practice.zip", song)
        self.assertEqual(guide.count("song-24-template.zip"), 1)
        for path in (GUIDE / "index.html", GUIDE.parent / "index.html"):
            self.assertIn('href="https://gamechangersai.org/assets/education/workshops/xlights.html#sequences"', path.read_text(encoding="utf-8"))

    def test_sample_has_only_inactive_practice_outputs(self):
        with ZipFile(GUIDE / "xlights-practice.zip") as kit:
            self.assertIsNone(kit.testzip())
            self.assertNotIn("glowdeck", kit.read("Start here.md").decode("utf-8").casefold())
            self.assertEqual(len([n for n in kit.namelist() if n.endswith(".xsq")]), 3)
            network = ElementTree.fromstring(kit.read("Practice/xlights_networks.xml"))
            controllers = list(network.iter("Controller"))
            self.assertEqual(len(controllers), 1)
            self.assertEqual(controllers[0].get("Type"), "Null")
            self.assertEqual(controllers[0].get("ActiveState"), "Inactive")
            self.assertEqual([n.get("NetworkType") for n in network.iter("network")], ["NULL"])
