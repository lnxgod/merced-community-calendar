"""Keep retired collection data off the public show page."""
from pathlib import Path
import unittest


class RetiredToyDriveTests(unittest.TestCase):
    def test_public_show_has_no_donation_tracker(self):
        page = (Path(__file__).resolve().parents[1] / "public/toydrive/index.html").read_text()
        for marker in ("paypal-total:start", "total-raised", "cash-donations", "donor-gifts",
                       "toy-dropoff-count", "ring-press-count", "gift-card-count", 'href="#donate"'):
            with self.subTest(marker=marker):
                self.assertNotIn(marker, page)
