.PHONY: install install-python data forecast test check build dev deploy provision github-oidc

install:
	npm ci
	python3 -m pip install --require-hashes -r requirements-dev.lock
	python3 -m pip install -e . --no-deps --no-build-isolation

install-python:
	python3 -m pip install --require-hashes -r requirements-dev.lock
	python3 -m pip install -e . --no-deps --no-build-isolation

data:
	python3 -m gridsight.pipeline

forecast: data

test:
	python3 -m pytest
	npm test

check:
	python3 -m ruff check gridsight tests
	python3 -m pytest
	npm run check

build:
	npm run build

dev:
	npm run dev

provision:
	bash scripts/provision.sh

github-oidc:
	bash scripts/configure-github-oidc.sh

deploy:
	bash scripts/deploy.sh
