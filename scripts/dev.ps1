$ErrorActionPreference = 'Stop'

$python = "c:/Users/Jordan/Documents/github/investiment_collector/.venv/Scripts/python.exe"

& $python manage.py bootstrap_dev --meses 12 --force --runserver
