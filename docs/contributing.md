# Contributing

This is a personal inventory, so skill records come only from the owner's own scan. Bug reports and fixes for the scripts or dashboard are welcome.

Before opening a pull request, run:

```
python scripts/validate_inventory.py
python scripts/scorecards.py --check
python scripts/security_check.py
python -m unittest discover tests
python scripts/run_evaluations.py --check
node --test mascot/tests/logic.test.mjs
python scripts/generate_dashboard.py && node --test tests/search.test.mjs
node mascot/tests/lab.browser.mjs
```

The last two are for changes to the XL-01 robot. After a change to the layout or the robot guide, also build the site and run `node tests/browser/quality.mjs` and `node tests/browser/measure.mjs`.

Do not include secrets, personal paths or third-party skill source code.
