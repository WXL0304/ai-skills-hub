# Contributing

This is a personal inventory, so skill records come only from the owner's own scan. Bug reports and fixes for the scripts or dashboard are welcome.

Before opening a pull request, run:

```
python scripts/validate_inventory.py
python scripts/scorecards.py --check
python scripts/security_check.py
python -m unittest discover tests
python scripts/run_evaluations.py --check
```

Do not include secrets, personal paths or third-party skill source code.
